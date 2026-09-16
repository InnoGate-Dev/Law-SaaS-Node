'use client';

import { useRef, KeyboardEvent, useMemo, useEffect } from 'react';
import { Send, Square, AlertTriangle, Brain } from 'lucide-react';

// Rough token estimation: ~4 characters per token (GPT-style heuristic)
const CHARS_PER_TOKEN = 4;

// Token limits per plan (must match Python config values)
export const PLAN_TOKEN_LIMITS: Record<string, number> = {
  free: 300,
  'pro-individual': 1200,
  'pro-team': 1200,
};

const PRO_PLANS = new Set(['pro-individual', 'pro-team']);

interface ChatInputProps {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  onStop: () => void;
  isStreaming: boolean;
  disabled?: boolean;
  /** Subscription plan of the current user — drives token limit display */
  subscription?: string;
  /** Whether reasoning mode is currently enabled (pro-only) */
  reasoning?: boolean;
  /** Called when the user flips the reasoning toggle */
  onReasoningChange?: (enabled: boolean) => void;
  /** Number of user messages sent in this conversation so far */
  messageCount?: number;
  /** Max user messages allowed for this plan (defaults to Infinity for pro) */
  messageLimit?: number;
}

export function ChatInput({
  value,
  onChange,
  onSend,
  onStop,
  isStreaming,
  disabled,
  subscription = 'free',
  reasoning = false,
  onReasoningChange,
  messageCount = 0,
  messageLimit = Infinity,
}: ChatInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const isPro = PRO_PLANS.has(subscription);

  /** Whether the user has reached their per-conversation message limit */
  const isLimitReached = !isPro && messageCount >= messageLimit;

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

  // Reset/adjust textarea height automatically whenever value changes
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    if (value) {
      el.style.height = Math.min(el.scrollHeight, 200) + 'px';
    }
  }, [value]);

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey && !isStreaming && !disabled && !isOverLimit) {
      e.preventDefault();
      if (value.trim()) onSend();
    }
  }

  const canSend = value.trim().length > 0 && !disabled && !isOverLimit && !isLimitReached;

  return (
    <div className="border-t border-border bg-background px-4 py-4">
      <div className="max-w-3xl mx-auto">
      {/* Message limit banner — shown when free user exhausts the conversation cap */}
        {isLimitReached && (
          <div className="flex items-start gap-2 mb-3 px-3 py-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 text-xs font-medium animate-in fade-in slide-in-from-top-1 duration-200">
            <AlertTriangle className="size-3.5 shrink-0 mt-0.5" />
            <span>
              You&apos;ve reached the{' '}
              <span className="font-bold">{messageLimit}-message</span> limit for
              this conversation on the Free plan.
              {/* PRICING DISABLED:
              {' '}<a
                href="/pricing"
                className="underline underline-offset-2 hover:text-amber-500 transition-colors"
              >
                Upgrade to Pro
              </a>{' '}
              for unlimited messages and advanced features.
              */}
            </span>
          </div>
        )}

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
              plan.
              {/* PRICING DISABLED:
              {subscription === 'free' && (
                <>
                  {' '}<a
                    href="/pricing"
                    className="underline underline-offset-2 hover:text-red-400 transition-colors"
                  >
                    Upgrade to Pro
                  </a>{' '}
                  for a higher limit.
                </>
              )}
              */}
            </span>
          </div>
        )}

        {/* Pro-only Reasoning Toggle */}
        {isPro && (
          <div className="flex flex-wrap items-center gap-2 justify-between mb-3 px-1">
            <button
              id="reasoning-toggle"
              aria-label="Toggle deep reasoning mode"
              aria-pressed={reasoning}
              disabled={isStreaming}
              onClick={() => onReasoningChange?.(!reasoning)}
              className={`
                group flex items-center gap-2.5 px-3 py-1.5 rounded-xl border text-xs font-medium
                transition-all duration-200 select-none
                ${reasoning
                  ? 'bg-violet-500/10 border-violet-500/40 text-violet-400 shadow-[0_0_12px_0px_rgba(139,92,246,0.25)]'
                  : 'bg-muted border-border text-muted-foreground hover:border-violet-500/30 hover:text-violet-400'
                }
                disabled:opacity-50 disabled:cursor-not-allowed
              `}
            >
              {/* Toggle pill */}
              <span
                className={`
                  relative inline-flex h-4 w-7 items-center rounded-full transition-colors duration-200
                  ${reasoning ? 'bg-violet-500' : 'bg-gray-300 dark:bg-gray-600'}
                `}
              >
                <span
                  className={`
                    absolute h-3 w-3 rounded-full bg-white shadow-sm transition-transform duration-200
                    ${reasoning ? 'translate-x-3.5' : 'translate-x-0.5'}
                  `}
                />
              </span>

              <Brain className={`size-3.5 transition-colors ${reasoning ? 'text-violet-400' : 'text-muted-foreground group-hover:text-violet-400'}`} />

              <span>
                {reasoning ? 'Deep Reasoning ON' : 'Deep Reasoning'}
              </span>

              {reasoning && (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-violet-500/20 text-[9px] font-semibold text-violet-300 tracking-wide uppercase">
                  Active
                </span>
              )}
            </button>

            <span className="text-[10px] text-muted-foreground hidden sm:inline">
              {reasoning
                ? 'Using DeepSeek-Reasoner · slower but more accurate'
                : 'Pro · enable for step-by-step legal reasoning'}
            </span>
          </div>
        )}

        <div
          className={`relative flex items-end gap-2 bg-muted border rounded-2xl px-4 py-3 focus-within:ring-1 transition-all ${
            isOverLimit
              ? 'border-red-500/60 focus-within:border-red-500/80 focus-within:ring-red-500/30'
              : reasoning
              ? 'border-violet-500/40 focus-within:border-violet-500/60 focus-within:ring-violet-500/20'
              : 'border-border focus-within:border-amber-500/60 focus-within:ring-amber-500/30'
          }`}
        >
          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => {
              onChange(e.target.value);
            }}
            onKeyDown={handleKeyDown}
            disabled={isStreaming || disabled || isLimitReached}
            placeholder={
              isLimitReached
                ? 'Message limit reached. Upgrade to Pro to continue this conversation.'
                : reasoning
                ? 'Ask Nithi AI — deep reasoning will analyse every statute step by step…'
                : 'Ask Nithi AI about Sri Lankan law, cases, acts…'
            }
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
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all disabled:opacity-40 disabled:cursor-not-allowed ${
                  reasoning
                    ? 'bg-violet-500 hover:bg-violet-400 text-white'
                    : 'bg-amber-500 hover:bg-amber-400 text-slate-900'
                }`}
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
