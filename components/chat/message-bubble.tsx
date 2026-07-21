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

/**
 * Normalise assistant content to plain Markdown.
 *
 * The LLM sometimes returns a JSON object instead of plain Markdown:
 *   { "executive_summary": "...", "full_answer": "## Heading\n\n..." }
 *
 * We prefer `full_answer` (pre-formatted Markdown).
 * If that is absent we fall back to `executive_summary`.
 * If the content is not JSON at all, we return it as-is.
 */
function normaliseContent(content: string): string {
  console.log("before content -> ",content);
  const trimmed = content.trim();

  // Only bother trying to parse if it looks like a JSON object
  if (!trimmed.startsWith('{')) return content;

  try {
    const parsed = JSON.parse(trimmed);
    console.log("parsed -> ",parsed);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      console.log("parsed");
      return content;
    }

    // Prefer the full pre-formatted Markdown answer
    if (typeof parsed.full_answer === 'string' && parsed.full_answer.trim()) {
      console.log("parsed full_answer");
      return parsed.full_answer;
    }

    // Fall back to the executive summary
    if (typeof parsed.executive_summary === 'string' && parsed.executive_summary.trim()) {
      console.log("parsed executive_summary");
      return `## Summary\n\n${parsed.executive_summary}`;
    }

    console.log("after content -> ",content);
    // Unknown JSON shape — return as-is so nothing is silently swallowed
    return content;
  } catch {
    // Not valid JSON — return the raw string
    return content;
  }
}

export function MessageBubble({ message, isStreaming, agentStatus }: MessageBubbleProps) {
  const isUser = message.role === 'user';
  const content = isUser ? message.content : normaliseContent(message.content);
  console.log("content -> ",content);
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
      <div className={`${isUser ? 'max-w-[75%] items-end' : 'flex-1 items-start'} flex flex-col gap-1`}>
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
