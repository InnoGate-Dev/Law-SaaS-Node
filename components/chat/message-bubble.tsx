'use client';

import { Scale } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

export type Message = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
};

interface MessageBubbleProps {
  message: Message;
  isStreaming?: boolean;
}

export function MessageBubble({ message, isStreaming }: MessageBubbleProps) {
  const isUser = message.role === 'user';

  // Function to clean up markdown block wrappers if present (e.g. ```markdown)
  const cleanContent = (content: string) => {
    return content.replace(/^```markdown\n/, '').replace(/\n```$/, '');
  };

  const content = isUser ? message.content : cleanContent(message.content);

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
        <div className="size-8 shrink-0 mt-1 rounded-full bg-amber-500/20 border border-amber-500/30 flex items-center justify-center" title="Nithi AI Assistant">
          <Scale className="size-4 text-amber-500" />
        </div>
      )}

      {/* Bubble */}
      <div className={`max-w-[75%] ${isUser ? 'items-end' : 'items-start'} flex flex-col gap-1`}>
        <span className="text-xs text-muted-foreground px-1">
          {isUser ? 'You' : 'Nithi AI'}
        </span>
        <div
          className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
            isUser
              ? 'bg-indigo-600 text-white rounded-tr-sm'
              : 'bg-muted border border-border text-foreground rounded-tl-sm'
          }`}
        >
          <div className="prose prose-sm dark:prose-invert max-w-none prose-p:leading-relaxed prose-pre:bg-gray-800 prose-pre:text-gray-100">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {content}
            </ReactMarkdown>
          </div>
          {isStreaming && !isUser && (
            <span className="inline-flex gap-1 ml-1 mt-2">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-bounce [animation-delay:0ms]" />
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-bounce [animation-delay:150ms]" />
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-bounce [animation-delay:300ms]" />
            </span>
          )}
        </div>
        <span className="text-xs text-muted-foreground/60 px-1">
          {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </span>
      </div>
    </div>
  );
}
