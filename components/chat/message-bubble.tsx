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
  console.log(`[MB:readJSONString] called — start=${start} rawLen=${raw.length}`);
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
  console.log(`[MB:readJSONString] done — extracted ${result.length} chars:`, result.slice(0, 80));
  return result;
}

// Find the opening quote of a JSON string value for a given key.
// Returns the index AFTER the opening `"`, or -1 if not found.
function findJSONValue(raw: string, key: string, from = 0): number {
  console.log(`[MB:findJSONValue] looking for key="${key}" from=${from}`);
  const keyStr = `"${key}"`;
  const keyIdx = raw.indexOf(keyStr, from);
  if (keyIdx === -1) { console.log(`[MB:findJSONValue] key "${key}" NOT found`); return -1; }
  const colonIdx = raw.indexOf(':', keyIdx + keyStr.length);
  if (colonIdx === -1) { console.log(`[MB:findJSONValue] colon after "${key}" NOT found`); return -1; }
  const quoteIdx = raw.indexOf('"', colonIdx + 1);
  if (quoteIdx === -1) { console.log(`[MB:findJSONValue] opening quote for "${key}" NOT found`); return -1; }
  console.log(`[MB:findJSONValue] found "${key}" value at pos ${quoteIdx + 1}`);
  return quoteIdx + 1;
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
  console.log('[MB:renderParsedJSON] called — top-level keys:', Object.keys(parsed));
  const parts: string[] = [];

  // Some model variants include a pre-formatted full_answer — prefer that
  if (typeof parsed.full_answer === 'string' && parsed.full_answer.trim()) {
    console.log('[MB:renderParsedJSON] ✅ found full_answer — returning directly');
    return parsed.full_answer;
  }
  console.log('[MB:renderParsedJSON] no full_answer field');

  if (typeof parsed.executive_summary === 'string' && parsed.executive_summary.trim()) {
    console.log('[MB:renderParsedJSON] ✅ found executive_summary:', parsed.executive_summary.slice(0, 80));
    parts.push(`## Summary\n\n${parsed.executive_summary}`);
  } else {
    console.log('[MB:renderParsedJSON] no executive_summary field');
  }

  const subAnswers = parsed.sub_answers as Array<Record<string, unknown>> | undefined;
  if (Array.isArray(subAnswers)) {
    console.log(`[MB:renderParsedJSON] found sub_answers — ${subAnswers.length} item(s)`);
    for (const [idx, sub] of subAnswers.entries()) {
      const question = (sub.question_addressed as string) || '';
      const answer   = (sub.answer as string) || '';
      const sources  = sub.cited_sources as string[] | undefined;
      console.log(`[MB:renderParsedJSON]   sub[${idx}] question="${question.slice(0, 60)}" answerLen=${answer.length} sources=${Array.isArray(sources) ? sources.length : 0}`);

      if (question) parts.push(`\n### ${question}`);
      if (answer)   parts.push(answer);
      if (Array.isArray(sources) && sources.length > 0) {
        parts.push('\n**Sources:**\n' + sources.map((s) => `- ${s}`).join('\n'));
      }
    }
  } else {
    console.log('[MB:renderParsedJSON] no sub_answers array');
  }

  const result = parts.join('\n\n');
  console.log(`[MB:renderParsedJSON] done — output ${result.length} chars`);
  return result;
}

// ─────────────────────────────────────────────────────────────────────────────
// Fallback extractor for TRUNCATED JSON (token limit hit mid-response).
// JSON.parse throws "Unterminated string" in this case.
// We extract whatever fields are readable using findJSONValue + readJSONString.
// ─────────────────────────────────────────────────────────────────────────────
function extractFromTruncated(raw: string): string {
  console.log(`[MB:extractFromTruncated] called — rawLen=${raw.length}`);
  const parts: string[] = [];

  // Extract executive_summary (appears first — usually complete)
  const summaryStart = findJSONValue(raw, 'executive_summary');
  if (summaryStart !== -1) {
    const summary = readJSONString(raw, summaryStart);
    if (summary.trim()) {
      console.log('[MB:extractFromTruncated] ✅ extracted executive_summary:', summary.slice(0, 80));
      parts.push(`## Summary\n\n${summary}`);
    } else {
      console.log('[MB:extractFromTruncated] executive_summary was empty after read');
    }
  } else {
    console.log('[MB:extractFromTruncated] executive_summary key not found');
  }

  // Extract each sub_answer's question + answer
  let searchFrom = 0;
  let subIdx = 0;
  while (true) {
    const qStart = findJSONValue(raw, 'question_addressed', searchFrom);
    if (qStart === -1) { console.log(`[MB:extractFromTruncated] no more question_addressed after pos ${searchFrom}`); break; }

    const question = readJSONString(raw, qStart);
    console.log(`[MB:extractFromTruncated] sub[${subIdx}] question:`, question.slice(0, 80));

    const aStart = findJSONValue(raw, 'answer', qStart);
    if (aStart === -1) {
      console.log(`[MB:extractFromTruncated] sub[${subIdx}] answer key NOT found — stopping loop`);
      if (question.trim()) parts.push(`\n### ${question}`);
      break;
    }
    const answer = readJSONString(raw, aStart);
    console.log(`[MB:extractFromTruncated] sub[${subIdx}] answer len=${answer.length}`);

    if (question.trim()) parts.push(`\n### ${question}`);
    if (answer.trim())   parts.push(answer);

    searchFrom = aStart + answer.length;
    subIdx++;
  }

  if (parts.length > 0) {
    console.log(`[MB:extractFromTruncated] ✅ extracted ${parts.length} part(s) from truncated JSON`);
    parts.push('\n\n---\n*Note: This response was cut short due to length limits. Please start a new conversation or ask a more specific question.*');
    return parts.join('\n\n');
  }

  console.log('[MB:extractFromTruncated] ❌ nothing extracted — returning empty');
  return '';
}

// ─────────────────────────────────────────────────────────────────────────────
// Main normaliser — strips optional ```json fences, then:
//   1. Tries JSON.parse (fast path for complete responses)
//   2. Falls back to character-by-character extraction (truncated responses)
// ─────────────────────────────────────────────────────────────────────────────
function normaliseContent(content: string): string {
  console.log('[MB:normaliseContent] ── START ──────────────────────────────');
  console.log('[MB:normaliseContent] input len:', content?.length, '| first 120:', content?.slice(0, 120));

  if (!content || typeof content !== 'string') {
    console.log('[MB:normaliseContent] ⚠️ invalid input — returning as-is');
    return content;
  }

  let cleaned = content.trim();

  // 1. Handle double-stringified JSON payload from production gateways
  if (
    (cleaned.startsWith('"') && cleaned.endsWith('"')) ||
    (cleaned.startsWith("'") && cleaned.endsWith("'"))
  ) {
    console.log('[MB:normaliseContent] step 1: detected double-stringified — unwrapping');
    try {
      cleaned = JSON.parse(cleaned);
      console.log('[MB:normaliseContent] step 1: ✅ unwrapped successfully');
    } catch (e) {
      console.log('[MB:normaliseContent] step 1: ❌ unwrap failed:', (e as Error).message);
    }
  } else {
    console.log('[MB:normaliseContent] step 1: not double-stringified — skip');
  }

  // 2. Strip ```json ... ``` code fences
  const fenceMatch = cleaned.match(/```(?:json|JSON)?\s*([\s\S]*?)\s*```/i);
  if (fenceMatch) {
    console.log('[MB:normaliseContent] step 2: ✅ code fence detected — stripping');
    cleaned = fenceMatch[1].trim();
    console.log('[MB:normaliseContent] step 2: after strip first 120:', cleaned.slice(0, 120));
  } else {
    console.log('[MB:normaliseContent] step 2: no code fence found');
  }

  // 3. Find JSON boundaries
  const firstBrace = cleaned.indexOf('{');
  const lastBrace  = cleaned.lastIndexOf('}');
  console.log(`[MB:normaliseContent] step 3: firstBrace=${firstBrace} lastBrace=${lastBrace} cleanedLen=${cleaned.length}`);

  if (firstBrace !== -1 && lastBrace > firstBrace) {
    console.log('[MB:normaliseContent] step 3: ✅ complete braces found — slicing');
    cleaned = cleaned.substring(firstBrace, lastBrace + 1);
  } else if (firstBrace !== -1) {
    console.log('[MB:normaliseContent] step 3: ⚠️ only opening brace — likely truncated JSON');
    cleaned = cleaned.substring(firstBrace);
  } else {
    console.log('[MB:normaliseContent] step 3: ❌ no JSON object detected — returning raw content');
    return content;
  }

  // 4. Fast path: try JSON.parse
  console.log('[MB:normaliseContent] step 4: attempting JSON.parse on', cleaned.length, 'chars');
  try {
    const parsed = JSON.parse(cleaned) as Record<string, unknown>;
    if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
      console.log('[MB:normaliseContent] step 4: ✅ JSON.parse succeeded — calling renderParsedJSON');
      const md = renderParsedJSON(parsed);
      if (md.trim()) {
        console.log('[MB:normaliseContent] step 4: ✅ renderParsedJSON returned', md.length, 'chars — done');
        return md;
      }
      console.log('[MB:normaliseContent] step 4: ⚠️ renderParsedJSON returned empty — falling through');
    }
  } catch (err) {
    // 5. Fallback: manual extraction for truncated JSON
    console.warn('[MB:normaliseContent] step 4: ❌ JSON.parse failed:', (err as Error).message);
    console.log('[MB:normaliseContent] step 5: attempting extractFromTruncated');
    const extracted = extractFromTruncated(cleaned);
    if (extracted.trim()) {
      console.log('[MB:normaliseContent] step 5: ✅ extracted', extracted.length, 'chars from truncated JSON');
      return extracted;
    }
    console.log('[MB:normaliseContent] step 5: ❌ extractFromTruncated returned empty — returning raw');
  }

  console.log('[MB:normaliseContent] ── END: returning original content ──');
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
