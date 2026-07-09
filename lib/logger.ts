/**
 * lib/logger.ts
 * -------------
 * Lightweight structured server-side logger for Next.js API routes.
 *
 * Usage:
 *   import { logger } from '@/lib/logger';
 *   logger.info('Chat API', 'Created conversation', { conversationId });
 *   logger.error('Chat API', 'DB save failed', { error: err.message });
 *
 * To thread a request trace ID through all log lines for one request:
 *   logger.info('chat', 'Phase 1 started', { requestId, conversationId });
 */

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

interface LogEntry {
  timestamp: string;
  level: LogLevel;
  context: string;
  message: string;
  data?: Record<string, unknown>;
}

const LEVEL_PRIORITY: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

/** Minimum log level — set LOG_LEVEL env var to control verbosity. */
const MIN_LEVEL: LogLevel =
  (process.env.LOG_LEVEL?.toLowerCase() as LogLevel | undefined) ?? 'info';

function shouldLog(level: LogLevel): boolean {
  return LEVEL_PRIORITY[level] >= LEVEL_PRIORITY[MIN_LEVEL];
}

function formatEntry(entry: LogEntry): string {
  const base = `[law-agent] ${entry.timestamp} | ${entry.level.toUpperCase().padEnd(5)} | ${entry.context} | ${entry.message}`;
  if (entry.data && Object.keys(entry.data).length > 0) {
    return `${base} | ${JSON.stringify(entry.data)}`;
  }
  return base;
}

function log(
  level: LogLevel,
  context: string,
  message: string,
  data?: Record<string, unknown>,
): void {
  if (!shouldLog(level)) return;

  const entry: LogEntry = {
    timestamp: new Date().toISOString(),
    level,
    context,
    message,
    data,
  };

  const formatted = formatEntry(entry);

  switch (level) {
    case 'debug':
      console.debug(formatted);
      break;
    case 'info':
      console.info(formatted);
      break;
    case 'warn':
      console.warn(formatted);
      break;
    case 'error':
      console.error(formatted);
      break;
  }
}

export const logger = {
  debug: (context: string, message: string, data?: Record<string, unknown>) =>
    log('debug', context, message, data),
  info: (context: string, message: string, data?: Record<string, unknown>) =>
    log('info', context, message, data),
  warn: (context: string, message: string, data?: Record<string, unknown>) =>
    log('warn', context, message, data),
  error: (context: string, message: string, data?: Record<string, unknown>) =>
    log('error', context, message, data),
};
