'use client';

import { Scale, Plus, MessageSquare, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { UserMenu } from '@/components/user-menu';
import { Suspense } from 'react';

export type Conversation = {
  id: string;
  title: string;
  createdAt: Date;
  preview: string;
};

interface ChatSidebarProps {
  conversations: Conversation[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
}

export function ChatSidebar({
  conversations,
  activeId,
  onSelect,
  onNew,
  onDelete,
}: ChatSidebarProps) {
  return (
    <aside className="w-64 shrink-0 bg-background border-r border-border flex flex-col h-full">
      {/* Logo */}
      <div className="px-4 py-5 flex items-center gap-2 border-b border-border">
        <div className="size-8 rounded-lg bg-amber-500/20 border border-amber-500/30 flex items-center justify-center">
          <Scale className="size-4 text-amber-500" />
        </div>
        <div>
          <p className="text-sm font-semibold text-foreground">Nithi AI</p>
          <p className="text-[10px] text-muted-foreground">Sri Lanka Legal AI</p>
        </div>
      </div>

      <div className="px-3 py-3">
        <Button
          onClick={onNew}
          className="w-full bg-amber-100 hover:bg-amber-100 text-slate-900 font-semibold text-sm gap-2 rounded-xl h-9 transition-all"
        >
         
          Request New Feature or suggestion for improvements
        </Button>
      </div>
      {/* New Chat */}
      <div className="px-3 py-3">
        <Button
          onClick={onNew}
          className="w-full bg-amber-500 hover:bg-amber-400 text-slate-900 font-semibold text-sm gap-2 rounded-xl h-9 transition-all"
        >
          <Plus className="size-4" />
          New Chat
        </Button>
      </div>

      {/* Conversations */}
      <div className="flex-1 overflow-y-auto px-2 pb-4 space-y-0.5">
        {conversations.length === 0 && (
          <p className="text-xs text-muted-foreground text-center mt-8 px-4">
            No conversations yet. Start a new chat!
          </p>
        )}
        {conversations.map((conv) => (
          <div
            key={conv.id}
            onClick={() => onSelect(conv.id)}
            className={`group relative flex items-start gap-2.5 p-2.5 rounded-xl cursor-pointer transition-all ${
              activeId === conv.id
                ? 'bg-muted border border-border'
                : 'hover:bg-muted/50 border border-transparent'
            }`}
          >
            <MessageSquare className="size-3.5 text-muted-foreground mt-0.5 shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-xs text-foreground font-medium truncate">{conv.title}</p>
              <p className="text-[10px] text-muted-foreground truncate mt-0.5">{conv.preview}</p>
              <p className="text-[10px] text-muted-foreground/60 mt-1">
                {conv.createdAt.toLocaleDateString([], { month: 'short', day: 'numeric' })}
              </p>
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDelete(conv.id);
              }}
              title="Delete conversation"
              className="opacity-0 group-hover:opacity-100 p-0.5 hover:text-red-500 text-muted-foreground transition-all"
            >
              <Trash2 className="size-3" />
            </button>
          </div>
        ))}
      </div>

      {/* Footer / User Profile */}
      <div className="px-3 py-3 border-t border-border mt-auto">
        <Suspense fallback={<div className="h-10 border border-border/50 rounded-xl bg-muted/20 animate-pulse" />}>
           <UserMenu showName />
        </Suspense>
      </div>
    </aside>
  );
}
