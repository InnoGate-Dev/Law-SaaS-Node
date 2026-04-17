'use client';

import { useRef, KeyboardEvent, useMemo } from 'react';
import { Send, Square, AlertTriangle } from 'lucide-react';

// Rough token estimation: ~4 characters per token (GPT-style heuristic)
const CHARS_PER_TOKEN = 4;

// Token limits per plan (must match Python config values)
export const PLAN_TOKEN_LIMITS: Record<string, number> = {
  free: 300,
  'pro-individual': 1200,
  'pro-team': 1200,
};

interface ChatInputProps {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  onStop: () => void;
  isStreaming: boolean;
  disabled?: boolean;
  /** Subscription plan of the current user — drives token limit display */
  subscription?: string;
}

export function ChatInput({
  value,
  onChange,
  onSend,
  onStop,
  isStreaming,
  disabled,
  subscription = 'free',
}: ChatInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  /** Maximum input tokens allowed for this plan */
  const maxTokens = PLAN_TOKEN_LIMITS[subscription] ?? PLAN_TOKEN_LIMITS.free;

  /** Estimated token count of the current input */
  const estimatedTokens = useMemo(
    () => Math.ceil(value.length / CHARS_PER_TOKEN),
    [value]
  );

  const remaining = maxTokens - estimatedTokens;
  const usageRatio = estimatedTokens / maxTokens;

  /** Over the hard limit → block submission */
  const isOverLimit = estimatedTokens > maxTokens;

  /** Visual state for the counter */
  const counterState: 'ok' | 'warn' | 'danger' =
    usageRatio >= 1 ? 'danger' : usageRatio >= 0.85 ? 'warn' : 'ok';

  const counterColorClass = {
    ok: 'text-muted-foreground',
    warn: 'text-amber-500',
    danger: 'text-red-500 font-semibold',
  }[counterState];

  // Only show the counter once the user has typed something
  const showCounter = value.length > 0;

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey && !isStreaming && !disabled && !isOverLimit) {
      e.preventDefault();
      if (value.trim()) onSend();
    }
  }

  function handleInput() {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 200) + 'px';
  }

  const canSend = value.trim().length > 0 && !disabled && !isOverLimit;

  return (
    <div className="border-t border-border bg-background px-4 py-4">
      <div className="max-w-3xl mx-auto">
        {/* Over-limit warning banner */}
        {isOverLimit && (
          <div className="flex items-center gap-2 mb-2 px-3 py-2 rounded-xl bg-red-500/10 border border-red-500/30 text-red-500 text-xs font-medium animate-in fade-in slide-in-from-top-1 duration-200">
            <AlertTriangle className="size-3.5 shrink-0" />
            <span>
              Message exceeds the{' '}
              <span className="font-bold">{maxTokens}-token</span> limit for
              your{' '}
              <span className="capitalize">
                {subscription === 'free' ? 'Free' : 'Pro'}
              </span>{' '}
              plan.{' '}
              {subscription === 'free' && (
                <a
                  href="/pricing"
                  className="underline underline-offset-2 hover:text-red-400 transition-colors"
                >
                  Upgrade to Pro
                </a>
              )}{' '}
              for a higher limit.
            </span>
          </div>
        )}

        <div
          className={`relative flex items-end gap-2 bg-muted border rounded-2xl px-4 py-3 focus-within:ring-1 transition-all ${
            isOverLimit
              ? 'border-red-500/60 focus-within:border-red-500/80 focus-within:ring-red-500/30'
              : 'border-border focus-within:border-amber-500/60 focus-within:ring-amber-500/30'
          }`}
        >
          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => {
              onChange(e.target.value);
              handleInput();
            }}
            onKeyDown={handleKeyDown}
            disabled={isStreaming || disabled}
            placeholder="Ask Nithi AI about Sri Lankan law, cases, acts…"
            rows={1}
            className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground resize-none outline-none leading-relaxed max-h-[200px] overflow-y-auto py-0.5 disabled:opacity-50"
          />

          <div className="flex items-center gap-2 shrink-0 pb-0.5">
            {isStreaming ? (
              <button
                onClick={onStop}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-500 dark:text-red-400 text-xs font-medium transition-all"
              >
                <Square className="size-3 fill-current" />
                Stop
              </button>
            ) : (
              <button
                onClick={onSend}
                disabled={!canSend}
                title={isOverLimit ? `Message exceeds ${maxTokens}-token limit` : 'Send message'}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-900 text-xs font-semibold transition-all disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Send className="size-3" />
                Send
              </button>
            )}
          </div>
        </div>

        {/* Token counter row */}
        <div className="flex items-center justify-between mt-1.5 px-1">
          <p className="text-[10px] text-muted-foreground">
            Press Enter to send · Shift+Enter for new line
          </p>

          {showCounter && (
            <span
              className={`text-[10px] tabular-nums transition-colors ${counterColorClass}`}
              title={`Estimated tokens: ${estimatedTokens} / ${maxTokens}`}
            >
              {isOverLimit
                ? `${Math.abs(remaining)} tokens over limit`
                : `${estimatedTokens} / ${maxTokens} tokens`}
            </span>
          )}
        </div>

        {/* Disclaimer */}
        <p className="text-[10px] text-muted-foreground text-center leading-relaxed mt-0.5">
          Nithi AI provides legal information only. Not a substitute for professional advice. AI can make mistakes.
        </p>
      </div>
    </div>
  );
}
