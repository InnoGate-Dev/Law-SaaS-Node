'use client';

import { Scale } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { AgentStatus } from './agent-status';

export type Message = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
};

interface MessageBubbleProps {
  message: Message;
  isStreaming?: boolean;
  agentStatus?: string | null;
}

// ─────────────────────────────────────────────────────────────────────────────
// JSON string reader — walks raw JSON text char-by-char from `start`, handles
// escape sequences, and stops at the closing unescaped `"`.
// Works on truncated JSON strings (just returns whatever was read so far).
// ─────────────────────────────────────────────────────────────────────────────
function readJSONString(raw: string, start: number): string {
  let result = '';
  let i = start;
  while (i < raw.length) {
    const ch = raw[i];
    if (ch === '\\' && i + 1 < raw.length) {
      const next = raw[i + 1];
      switch (next) {
        case 'n':  result += '\n'; break;
        case 't':  result += '\t'; break;
        case 'r':  result += '\r'; break;
        case '"':  result += '"';  break;
        case '\\': result += '\\'; break;
        default:   result += next;
      }
      i += 2;
    } else if (ch === '"') {
      break; // end of JSON string value
    } else {
      result += ch;
      i++;
    }
  }
  return result;
}

// Find the opening quote of a JSON string value for a given key.
// Returns the index AFTER the opening `"`, or -1 if not found.
function findJSONValue(raw: string, key: string, from = 0): number {
  const keyStr = `"${key}"`;
  const keyIdx = raw.indexOf(keyStr, from);
  if (keyIdx === -1) return -1;
  // Skip past the key, colon, optional whitespace, then the opening quote
  const colonIdx = raw.indexOf(':', keyIdx + keyStr.length);
  if (colonIdx === -1) return -1;
  const quoteIdx = raw.indexOf('"', colonIdx + 1);
  if (quoteIdx === -1) return -1;
  return quoteIdx + 1; // position after opening quote
}

// ─────────────────────────────────────────────────────────────────────────────
// Convert a COMPLETE parsed JSON object to Markdown.
// Actual LLM response shape:
//   {
//     "executive_summary": "...",
//     "sub_answers": [
//       { "question_addressed": "...", "answer": "...", "cited_sources": [...] }
//     ]
//   }
// ─────────────────────────────────────────────────────────────────────────────
function renderParsedJSON(parsed: Record<string, unknown>): string {
  const parts: string[] = [];

  // Some model variants include a pre-formatted full_answer — prefer that
  if (typeof parsed.full_answer === 'string' && parsed.full_answer.trim()) {
    return parsed.full_answer;
  }

  if (typeof parsed.executive_summary === 'string' && parsed.executive_summary.trim()) {
    parts.push(`## Summary\n\n${parsed.executive_summary}`);
  }

  const subAnswers = parsed.sub_answers as Array<Record<string, unknown>> | undefined;
  if (Array.isArray(subAnswers)) {
    for (const sub of subAnswers) {
      const question = (sub.question_addressed as string) || '';
      const answer   = (sub.answer as string) || '';
      const sources  = sub.cited_sources as string[] | undefined;

      if (question) parts.push(`\n### ${question}`);
      if (answer)   parts.push(answer);
      if (Array.isArray(sources) && sources.length > 0) {
        parts.push('\n**Sources:**\n' + sources.map((s) => `- ${s}`).join('\n'));
      }
    }
  }

  return parts.join('\n\n');
}

// ─────────────────────────────────────────────────────────────────────────────
// Fallback extractor for TRUNCATED JSON (token limit hit mid-response).
// JSON.parse throws "Unterminated string" in this case.
// We extract whatever fields are readable using findJSONValue + readJSONString.
// ─────────────────────────────────────────────────────────────────────────────
function extractFromTruncated(raw: string): string {
  const parts: string[] = [];

  // Extract executive_summary (appears first — usually complete)
  const summaryStart = findJSONValue(raw, 'executive_summary');
  if (summaryStart !== -1) {
    const summary = readJSONString(raw, summaryStart);
    if (summary.trim()) parts.push(`## Summary\n\n${summary}`);
  }

  // Extract each sub_answer's question + answer
  let searchFrom = 0;
  while (true) {
    const qStart = findJSONValue(raw, 'question_addressed', searchFrom);
    if (qStart === -1) break;

    const question = readJSONString(raw, qStart);

    // Find the "answer" key that comes after this question
    const aStart = findJSONValue(raw, 'answer', qStart);
    if (aStart === -1) {
      // No answer found — still show the question heading
      if (question.trim()) parts.push(`\n### ${question}`);
      break;
    }
    const answer = readJSONString(raw, aStart);

    if (question.trim()) parts.push(`\n### ${question}`);
    if (answer.trim())   parts.push(answer);

    // Advance past this sub_answer block
    searchFrom = aStart + answer.length;
  }

  if (parts.length > 0) {
    parts.push('\n\n---\n*Note: This response was cut short due to length limits. Please start a new conversation or ask a more specific question.*');
    return parts.join('\n\n');
  }

  return '';
}

// ─────────────────────────────────────────────────────────────────────────────
// Main normaliser — strips optional ```json fences, then:
//   1. Tries JSON.parse (fast path for complete responses)
//   2. Falls back to character-by-character extraction (truncated responses)
// ─────────────────────────────────────────────────────────────────────────────
function normaliseContent(content: string): string {
  if (!content || typeof content !== 'string') return content;

  let cleaned = content.trim();

  // 1. Handle double-stringified JSON payload from production gateways
  if (
    (cleaned.startsWith('"') && cleaned.endsWith('"')) ||
    (cleaned.startsWith("'") && cleaned.endsWith("'"))
  ) {
    try {
      cleaned = JSON.parse(cleaned);
    } catch {
      // If parsing fails, keep cleaned as-is
    }
  }

  // 2. Strip ```json ... ``` code fences loosely (handles missing newlines & surrounding text)
  const fenceMatch = cleaned.match(/```(?:json|JSON)?\s*([\s\S]*?)\s*```/i);
  if (fenceMatch) {
    cleaned = fenceMatch[1].trim();
  }

  // 3. Find JSON boundaries (ignore preamble or trailing text)
  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');

  if (firstBrace !== -1 && lastBrace > firstBrace) {
    cleaned = cleaned.substring(firstBrace, lastBrace + 1);
  } else if (firstBrace !== -1) {
    // Likely truncated JSON starting at firstBrace
    cleaned = cleaned.substring(firstBrace);
  } else {
    // No JSON structure detected
    return content;
  }

  // 4. Fast path: try parsing complete JSON
  try {
    const parsed = JSON.parse(cleaned) as Record<string, unknown>;
    if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
      const md = renderParsedJSON(parsed);
      if (md.trim()) return md;
    }
  } catch (err) {
    // 5. Fallback path: manual extraction for truncated JSON
    console.warn(
      '[MessageBubble] JSON parse failed — falling back to manual extraction.',
      (err as Error).message
    );
    const extracted = extractFromTruncated(cleaned);
    if (extracted.trim()) return extracted;
  }

  return content;
}

// ─────────────────────────────────────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────────────────────────────────────
export function MessageBubble({ message, isStreaming, agentStatus }: MessageBubbleProps) {
  const isUser = message.role === 'user';
  const content = isUser ? message.content : normaliseContent(message.content);

  const isPending = !isUser && isStreaming && content.trim() === '';

  return (
    <div className={`flex gap-3 mb-6 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
      {/* Avatar */}
      {isUser ? (
        <Avatar className="size-8 shrink-0 mt-1">
          <AvatarFallback className="bg-indigo-600 text-white text-xs font-semibold">
            U
          </AvatarFallback>
        </Avatar>
      ) : (
        <div
          className={`size-8 shrink-0 mt-1 rounded-full border flex items-center justify-center transition-all duration-300 ${
            isStreaming
              ? 'bg-amber-500/30 border-amber-500/60 ring-2 ring-amber-500/20 ring-offset-background ring-offset-1 animate-pulse'
              : 'bg-amber-500/20 border-amber-500/30'
          }`}
          title="Nithi AI Assistant"
        >
          <Scale className="size-4 text-amber-500" />
        </div>
      )}

      {/* Bubble */}
      <div className={`${isUser ? 'max-w-[75%] items-end' : 'flex-1 items-start'} flex flex-col gap-1`}>
        <span className="text-xs text-muted-foreground px-1">
          {isUser ? 'You' : 'Nithi AI'}
        </span>

        {isPending ? (
          <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
            <AgentStatus status={agentStatus ?? null} />
          </div>
        ) : (
          <div
            className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
              isUser
                ? 'bg-indigo-600 text-white rounded-tr-sm'
                : 'bg-muted border border-border text-foreground rounded-tl-sm'
            }`}
          >
            {!isUser && isStreaming && content.trim() === '' ? null : (
              <div className="prose prose-sm dark:prose-invert max-w-none prose-p:leading-relaxed prose-pre:bg-gray-800 prose-pre:text-gray-100">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
              </div>
            )}

            {!isUser && isStreaming && content.trim() !== '' && (
              <span
                className="inline-block w-0.5 h-4 bg-amber-500 ml-0.5 align-text-bottom animate-[blink_1s_step-end_infinite]"
                aria-hidden="true"
              />
            )}
          </div>
        )}

        <span className="text-xs text-muted-foreground/60 px-1">
          {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </span>
      </div>
    </div>
  );
}
