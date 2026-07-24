'use client';

import { Scale, Plus, MessageSquare, Trash2, Sparkles, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { UserMenu } from '@/components/user-menu';
import { Suspense, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import FeatureRequestModal from '@/app/(dashboard)/contact/suggestion';
import Image from 'next/image';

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
  /** Controls visibility on mobile (md+ always visible) */
  isOpen?: boolean;
  /** Called when the mobile sidebar should close */
  onClose?: () => void;
}

export function ChatSidebar({
  conversations,
  activeId,
  onSelect,
  onNew,
  onDelete,
  isOpen = false,
  onClose,
}: ChatSidebarProps) {
  const [open, setOpen] = useState(false);

  const handleSelect = (id: string) => {
    onSelect(id);
    onClose?.();
  };

  const handleNew = () => {
    onNew();
    onClose?.();
  };

  const sidebarContent = (
    <aside className="w-72 md:w-64 shrink-0 bg-white dark:bg-gray-950 border-r border-gray-100 dark:border-gray-800 flex flex-col h-full shadow-sm z-20">
      {/* Logo Section */}
      <div className="px-5 py-6 flex items-center gap-3 border-b border-gray-50 dark:border-gray-900">
        <div className="relative size-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center overflow-hidden shadow-inner uppercase tracking-widest text-[10px] font-bold">
           <Image 
            src="/ChatGPT_Image_Mar_29__2026__09_52_57_PM-removebg-preview.png" 
            alt="Nithi AI Logo"
            width={32}
            height={32}
            className="drop-shadow-sm"
          />
        </div>
        <div className="flex-1">
          <h2 className="text-sm font-bold text-gray-900 dark:text-white tracking-tight">Nithi AI</h2>
          <p className="text-[10px] font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wider">Legal Assistant</p>
        </div>
        {/* Close button — only visible on mobile */}
        <button
          onClick={onClose}
          aria-label="Close sidebar"
          className="md:hidden p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
        >
          <X className="size-4" />
        </button>
      </div>

      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Actions Section */}
        <div className="px-4 py-4 space-y-2">
          <Button
            onClick={() => setOpen(true)}
            variant="ghost"
            className="w-full justify-start text-xs font-semibold text-gray-600 dark:text-gray-400 hover:text-amber-600 dark:hover:text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-500/10 gap-2.5 rounded-xl h-10 transition-all border border-transparent hover:border-amber-200 dark:hover:border-amber-500/30 group"
          >
            <Sparkles className="size-4 text-amber-500 group-hover:animate-pulse" />
            Share Suggestions
          </Button>

          <Button
            onClick={handleNew}
            className="w-full bg-amber-500 hover:bg-amber-400 text-white font-bold text-xs gap-2.5 rounded-xl h-10 transition-all shadow-md shadow-amber-500/20 active:scale-[0.98]"
          >
            <Plus className="size-4" strokeWidth={3} />
            New Conversation
          </Button>
        </div>

        {/* Conversations List */}
        <div className="flex-1 overflow-y-auto px-2 pb-4 pt-2 custom-scrollbar">
          <div className="px-3 mb-2">
            <span className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest">Recent Chats</span>
          </div>

          <AnimatePresence mode="popLayout">
            {conversations.length === 0 ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex flex-col items-center justify-center mt-10 px-4 text-center"
              >
                <div className="size-12 rounded-full bg-gray-50 dark:bg-gray-900 flex items-center justify-center mb-3">
                  <MessageSquare className="size-5 text-gray-300 dark:text-gray-700" />
                </div>
                <p className="text-xs font-medium text-gray-400 dark:text-gray-500">
                  No conversations yet
                </p>
              </motion.div>
            ) : (
              <div className="space-y-1">
                {conversations.map((conv) => (
                  <motion.div
                    layout
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    key={conv.id}
                    onClick={() => handleSelect(conv.id)}
                    className={`group relative flex items-start gap-3 p-3 rounded-2xl cursor-pointer transition-all border ${
                      activeId === conv.id
                        ? 'bg-amber-50/50 dark:bg-amber-500/5 border-amber-100 dark:border-amber-500/20'
                        : 'hover:bg-gray-50 dark:hover:bg-gray-900 border-transparent'
                    }`}
                  >
                    {activeId === conv.id && (
                      <motion.div
                        layoutId="active-indicator"
                        className="absolute left-0 top-3 bottom-3 w-1 bg-amber-500 rounded-r-full"
                      />
                    )}
                    
                    <div className={`mt-0.5 rounded-lg p-1.5 transition-colors ${
                      activeId === conv.id ? 'bg-amber-100 dark:bg-amber-500/20 text-amber-600 dark:text-amber-500' : 'bg-gray-100 dark:bg-gray-800 text-gray-400 dark:text-gray-500 group-hover:bg-white dark:group-hover:bg-gray-800'
                    }`}>
                      <MessageSquare className="size-3.5" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className={`text-xs font-bold truncate ${
                          activeId === conv.id ? 'text-gray-900 dark:text-white' : 'text-gray-600 dark:text-gray-400'
                        }`}>
                          {conv.title}
                        </p>
                        <span className="text-[9px] font-medium text-gray-400 dark:text-gray-600 shrink-0 tabular-nums">
                          {conv.createdAt.toLocaleDateString([], { month: 'short', day: 'numeric' })}
                        </span>
                      </div>
                      <p className="text-[10px] text-gray-400 dark:text-gray-500 truncate mt-0.5 leading-relaxed">
                        {conv.preview || 'No preview available'}
                      </p>
                    </div>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDelete(conv.id);
                      }}
                      title="Delete conversation"
                      className="opacity-0 group-hover:opacity-100 p-1.5 hover:bg-red-50 dark:hover:bg-red-500/10 hover:text-red-500 text-gray-400 dark:text-gray-600 transition-all rounded-lg absolute right-1 top-1/2 -translate-y-1/2"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </motion.div>
                ))}
              </div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Footer / User Profile */}
      <div className="px-4 py-4 border-t border-gray-100 dark:border-gray-800 bg-gray-50/30 dark:bg-gray-900/10">
        <Suspense fallback={<div className="h-12 border border-border/50 rounded-2xl bg-muted/20 animate-pulse" />}>
           <UserMenu showName />
        </Suspense>
      </div>

      <FeatureRequestModal isOpen={open} onClose={() => setOpen(false)} />
    </aside>
  );

  return (
    <>
      {/* Desktop: always visible */}
      <div className="hidden md:flex h-full">
        {sidebarContent}
      </div>

      {/* Mobile: slide-in overlay */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              key="sidebar-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={onClose}
              className="md:hidden fixed inset-0 z-30 bg-black/40 backdrop-blur-sm"
              aria-hidden="true"
            />
            {/* Sidebar panel */}
            <motion.div
              key="sidebar-panel"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              className="md:hidden fixed inset-y-0 left-0 z-40 flex h-full"
            >
              {sidebarContent}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
