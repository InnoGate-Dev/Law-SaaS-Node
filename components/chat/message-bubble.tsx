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
  /** Whether this specific bubble is the currently-streaming one */
  isStreaming?: boolean;
  /** Current agent status string (passed only to the in-progress bubble) */
  agentStatus?: string | null;
}

// Convert a structured JSON answer object to readable Markdown
function jsonAnswerToMarkdown(parsed: Record<string, unknown>): string {
  // ── Highest priority: full_answer already contains pre-formatted Markdown ──
  const fullAnswer = parsed.full_answer as string | undefined;
  if (fullAnswer) return fullAnswer;

  const lines: string[] = [];

  const summary =
    (parsed.executive_summary as string) ||
    (parsed.summary as string) ||
    (parsed.answer as string);
  if (summary) lines.push(`## Summary\n\n${summary}\n`);

  const subAnswers = (parsed.sub_answers || parsed.answers) as Array<Record<string, unknown>> | undefined;
  if (Array.isArray(subAnswers)) {
    subAnswers.forEach((sub, idx) => {
      const question =
        (sub.question_addressed as string) ||
        (sub.question as string) ||
        `Question ${idx + 1}`;
      const answer = (sub.answer as string) || (sub.content as string) || '';
      const sources = (sub.cited_sources || sub.sources) as string[] | undefined;

      lines.push(`### ${question}\n\n${answer}\n`);
      if (Array.isArray(sources) && sources.length > 0) {
        lines.push('**Sources:**');
        sources.forEach((s) => lines.push(`- ${s}`));
        lines.push('');
      }
    });
  }

  if (lines.length === 0) {
    // Generic fallback — use any text-like field
    const fallback =
      (parsed.full_answer as string) ||
      (parsed.output as string) ||
      (parsed.text as string) ||
      (parsed.content as string) ||
      (parsed.response as string);
    return fallback ?? JSON.stringify(parsed, null, 2);
  }

  return lines.join('\n');
}

// Clean up code fences and convert JSON-structured responses to Markdown
function extractStreamingJSON(text: string): string {
  // Look for "full_answer": "
  const fullAnswerRegex = /"full_answer"\s*:\s*"/;
  const match = text.match(fullAnswerRegex);
  if (match && match.index !== undefined) {
    const startIndex = match.index + match[0].length;
    let val = text.substring(startIndex);
    
    // Clean up trailing quotes/braces if it finished but was malformed
    val = val.trim();
    if (val.endsWith('}')) val = val.substring(0, val.length - 1).trim();
    if (val.endsWith('"')) val = val.substring(0, val.length - 1);
    
    return val.replace(/\\n/g, '\n').replace(/\\"/g, '"').replace(/\\\\/g, '\\').replace(/\\t/g, '\t');
  }
  
  // Look for "executive_summary": " (useful while streaming before full_answer arrives)
  const summaryRegex = /"(?:executive_)?summary"\s*:\s*"/;
  const summaryMatch = text.match(summaryRegex);
  if (summaryMatch && summaryMatch.index !== undefined) {
    const startIndex = summaryMatch.index + summaryMatch[0].length;
    let val = text.substring(startIndex);
    
    // Cut off at the next unescaped quote (if we have a complete summary)
    // We use a simple loop to find an unescaped quote
    let endQuoteIdx = -1;
    for (let i = 0; i < val.length; i++) {
      if (val[i] === '"' && (i === 0 || val[i-1] !== '\\')) {
        endQuoteIdx = i;
        break;
      }
    }
    
    if (endQuoteIdx !== -1) {
      val = val.substring(0, endQuoteIdx);
    }
    
    return "## Summary\n\n" + val.replace(/\\n/g, '\n').replace(/\\"/g, '"').replace(/\\\\/g, '\\').replace(/\\t/g, '\t');
  }

  return text;
}

// Clean up code fences and convert JSON-structured responses to Markdown
function cleanContent(content: string) {
  const stripped = content.trim();

  // Strip ```markdown ... ``` fences
  const markdownFence = stripped.match(/^```(?:markdown|MARKDOWN)\s*\n([\s\S]*?)\n?```\s*$/);
  if (markdownFence) return markdownFence[1].trim();

  let jsonString = '';
  // Strip ```json ... ``` fences
  const jsonFence = stripped.match(/^```(?:json|JSON)\s*\n([\s\S]*?)\n?```\s*$/);
  
  if (jsonFence) {
    jsonString = jsonFence[1].trim();
  } else if (stripped.startsWith('{')) {
    jsonString = stripped;
  }

  if (jsonString) {
    try {
      const parsed = JSON.parse(jsonString);
      if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
        return jsonAnswerToMarkdown(parsed as Record<string, unknown>);
      }
    } catch {
      // Not valid JSON — might be streaming or truncated by token limit
      const extracted = extractStreamingJSON(jsonString);
      if (extracted !== jsonString) return extracted;
    }
  }

  return content;
}

export function MessageBubble({ message, isStreaming, agentStatus }: MessageBubbleProps) {
  const isUser = message.role === 'user';
  const content = isUser ? message.content : cleanContent(message.content);

  /**
   * TRUE  → assistant message exists but has no content yet (agent is working)
   * FALSE → content has started arriving (streaming tokens)
   */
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
      <div className={`max-w-[75%] ${isUser ? 'items-end' : 'items-start'} flex flex-col gap-1`}>
        <span className="text-xs text-muted-foreground px-1">
          {isUser ? 'You' : 'Nithi AI'}
        </span>

        {/* ── PENDING: show the agent status panel ── */}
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
            {/* ── STREAMING SKELETON while first tokens arrive ── */}
            {!isUser && isStreaming && content.trim() === '' ? null : (
              <div className="prose prose-sm dark:prose-invert max-w-none prose-p:leading-relaxed prose-pre:bg-gray-800 prose-pre:text-gray-100">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
              </div>
            )}

            {/* Blinking text cursor while streaming tokens */}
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
