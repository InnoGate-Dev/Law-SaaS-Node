'use client';

import { useEffect, useState } from 'react';
import {
  Brain,
  Search,
  Lightbulb,
  PenLine,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';

// Map status text from backend → a normalized step key
function resolveStep(status: string | null): StepKey {
  if (!status) return 'planning';
  const s = status.toLowerCase();
  if (s.includes('retriev') || s.includes('search') || s.includes('fetch') || s.includes('lookup'))
    return 'retrieving';
  if (s.includes('reason') || s.includes('analyz') || s.includes('think') || s.includes('evaluat'))
    return 'reasoning';
  if (s.includes('generat') || s.includes('writ') || s.includes('draft') || s.includes('compil'))
    return 'writing';
  return 'planning';
}

type StepKey = 'planning' | 'retrieving' | 'reasoning' | 'writing';

const STEPS: { key: StepKey; label: string; icon: React.FC<{ className?: string }>; color: string; bg: string; border: string }[] = [
  {
    key: 'planning',
    label: 'Planning',
    icon: Brain,
    color: 'text-violet-500',
    bg: 'bg-violet-500/10',
    border: 'border-violet-500/30',
  },
  {
    key: 'retrieving',
    label: 'Retrieving',
    icon: Search,
    color: 'text-sky-500',
    bg: 'bg-sky-500/10',
    border: 'border-sky-500/30',
  },
  {
    key: 'reasoning',
    label: 'Reasoning',
    icon: Lightbulb,
    color: 'text-amber-500',
    bg: 'bg-amber-500/10',
    border: 'border-amber-500/30',
  },
  {
    key: 'writing',
    label: 'Writing',
    icon: PenLine,
    color: 'text-emerald-500',
    bg: 'bg-emerald-500/10',
    border: 'border-emerald-500/30',
  },
];

interface AgentStatusProps {
  status: string | null;
  /** When true, show completed state briefly then fade out */
  completed?: boolean;
}

export function AgentStatus({ status, completed }: AgentStatusProps) {
  const activeStep = resolveStep(status);
  const activeIndex = STEPS.findIndex((s) => s.key === activeStep);

  // Elapsed timer
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    setElapsed(0);
    const id = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(id);
  }, []);

  const active = STEPS[activeIndex];

  return (
    <div className="agent-status-panel rounded-xl border border-border bg-background/80 backdrop-blur-sm p-4 space-y-3 w-full max-w-sm shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="size-3.5 text-amber-500 animate-pulse" />
          <span className="text-[11px] font-semibold text-foreground/70 uppercase tracking-wider">
            Nithi AI is working
          </span>
        </div>
        <span className="text-[10px] font-mono text-muted-foreground tabular-nums">
          {elapsed}s
        </span>
      </div>

      {/* Step track */}
      <div className="flex items-center gap-1.5">
        {STEPS.map((step, idx) => {
          const isDone = idx < activeIndex;
          const isCurrent = idx === activeIndex;
          const isUpcoming = idx > activeIndex;
          const Icon = step.icon;

          return (
            <div key={step.key} className="flex items-center gap-1.5 flex-1 min-w-0">
              <div
                className={`
                  flex items-center justify-center size-6 rounded-full border transition-all duration-500
                  ${isDone ? 'bg-emerald-500/20 border-emerald-500/40' : ''}
                  ${isCurrent ? `${step.bg} ${step.border} ring-2 ring-offset-1 ring-offset-background ${step.border.replace('border-', 'ring-')}` : ''}
                  ${isUpcoming ? 'bg-muted border-border opacity-40' : ''}
                `}
              >
                {isDone ? (
                  <CheckCircle2 className="size-3.5 text-emerald-500" />
                ) : (
                  <Icon
                    className={`size-3 ${isCurrent ? `${step.color} ${isCurrent ? 'animate-pulse' : ''}` : 'text-muted-foreground'}`}
                  />
                )}
              </div>
              {/* Connector line */}
              {idx < STEPS.length - 1 && (
                <div
                  className={`h-px flex-1 rounded-full transition-all duration-700 ${
                    isDone ? 'bg-emerald-500/50' : 'bg-border'
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Current step label */}
      <div
        className={`flex items-center gap-2 px-3 py-2 rounded-lg ${active.bg} border ${active.border}`}
      >
        <active.icon className={`size-3.5 ${active.color} shrink-0`} />
        <div className="flex-1 min-w-0">
          <p className={`text-xs font-semibold ${active.color}`}>{active.label}</p>
          <p className="text-[10px] text-muted-foreground truncate">
            {status ?? 'Initializing agent…'}
          </p>
        </div>
        {/* Animated dots */}
        <span className="flex gap-0.5 shrink-0">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className={`w-1 h-1 rounded-full ${active.color.replace('text-', 'bg-')} animate-bounce`}
              style={{ animationDelay: `${i * 150}ms` }}
            />
          ))}
        </span>
      </div>
    </div>
  );
}
