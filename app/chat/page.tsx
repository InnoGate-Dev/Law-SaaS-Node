'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import { v4 as uuidv4 } from 'uuid';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ChatSidebar, Conversation } from '@/components/chat/chat-sidebar';
import { MessageBubble, Message } from '@/components/chat/message-bubble';
import { ChatInput } from '@/components/chat/chat-input';
import { ThemeToggle } from '@/components/theme-toggle';
import { DisclaimerModal } from '@/components/disclaimer-modal';

// Removed API_URL since we will use Next.js /api/chat directly

type ConversationData = {
  meta: Conversation;
  messages: Message[];
};

export default function ChatPage() {
  const [conversations, setConversations] = useState<ConversationData[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isDisclaimerOpen, setIsDisclaimerOpen] = useState(false);

  const searchParams = useSearchParams();
  const signup = searchParams.get('signup');

  useEffect(() => {
    if (signup === 'true') {
      setIsDisclaimerOpen(true);
    }
  }, [signup]);

  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const activeConv = conversations.find((c) => c.meta.id === activeId) ?? null;

  // Load conversations on mount
  useEffect(() => {
    async function loadConversations() {
      try {
        const res = await fetch('/api/chat/conversations');
        if (res.ok) {
          const data = await res.json();
          const formatted = data.conversations.map((c: any) => ({
            meta: { id: c.id, title: c.title, createdAt: new Date(c.createdAt), preview: '' },
            messages: [] // lazily loaded below
          }));
          setConversations(formatted);
        }
      } catch (err) {
        console.error("Failed to load conversations:", err);
      }
    }
    loadConversations();
  }, []);

  // Lazy load messages for the active conversation
  useEffect(() => {
    async function loadMessages() {
      if (!activeId) return;
      const conv = conversations.find((c) => c.meta.id === activeId);
      if (conv && conv.messages.length === 0 && conv.meta.title !== 'New Conversation') {
        try {
          const res = await fetch(`/api/chat/conversations?conversationId=${activeId}`);
          if (res.ok) {
            const data = await res.json();
            const formatted = data.messages.map((m: any) => ({
              id: m.id || uuidv4(),
              role: m.role,
              content: m.content,
              timestamp: new Date(m.createdAt || Date.now())
            }));
            updateConversation(activeId, (c) => ({ ...c, messages: formatted }));
          }
        } catch (err) {}
      }
    }
    loadMessages();
  }, [activeId]);

  // Scroll to bottom when messages change
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConv?.messages]);

  function createNewConversation(): string {
    const id = uuidv4();
    const conv: ConversationData = {
      meta: {
        id,
        title: 'New Conversation',
        createdAt: new Date(),
        preview: '',
      },
      messages: [],
    };
    setConversations((prev) => [conv, ...prev]);
    setActiveId(id);
    return id;
  }

  async function deleteConversation(id: string) {
    setConversations((prev) => prev.filter((c) => c.meta.id !== id));
    if (activeId === id) setActiveId(null);

    try {
      await fetch(`/api/chat/conversations?conversationId=${id}`, {
        method: 'DELETE',
      });
    } catch (err) {
      console.error('Failed to delete conversation', err);
    }
  }

  function updateConversation(
    id: string,
    updater: (conv: ConversationData) => ConversationData
  ) {
    setConversations((prev) =>
      prev.map((c) => (c.meta.id === id ? updater(c) : c))
    );
  }

  const handleSend = useCallback(async () => {
    const query = input.trim();
    if (!query || isStreaming) return;

    let convId = activeId;
    let isNew = false;

    // Check if the current conversation is a fresh client-side one
    const currentConv = conversations.find((c) => c.meta.id === convId);
    const isTemp = currentConv?.meta.title === 'New Conversation' && currentConv.messages.length <= 2; // user + assistant placeholder

    if (!convId || isTemp) {
      if (!convId) {
        convId = createNewConversation();
      }
      isNew = true;
    }

    const userMsg: Message = {
      id: uuidv4(),
      role: 'user',
      content: query,
      timestamp: new Date(),
    };

    // Add user message
    updateConversation(convId, (c) => ({
      ...c,
      meta: {
        ...c.meta,
        title: c.meta.title === 'New Conversation' ? query.slice(0, 40) : c.meta.title,
        preview: query.slice(0, 60),
      },
      messages: [...c.messages, userMsg],
    }));

    setInput('');
    setIsStreaming(true);

    const assistantId = uuidv4();
    const assistantMsg: Message = {
      id: assistantId,
      role: 'assistant',
      content: '',
      timestamp: new Date(),
    };

    // Add empty assistant message (will stream into it)
    updateConversation(convId, (c) => ({
      ...c,
      messages: [...c.messages, assistantMsg],
    }));

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await fetch(`/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: query, conversationId: isNew ? undefined : convId }),
        signal: controller.signal,
      });

      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const serverConvId = response.headers.get('x-conversation-id');
      if (isNew && serverConvId && serverConvId !== convId) {
        // Server assigned a real DB UUID, update locally to track updates properly
        setConversations((prev) =>
          prev.map((c) => (c.meta.id === convId ? { ...c, meta: { ...c.meta, id: serverConvId } } : c))
        );
        setActiveId(serverConvId);
        convId = serverConvId; 
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (!reader) throw new Error('No response body');

      let buffer = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = (buffer + chunk).split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const dataStr = line.slice(6).trim();
            if (dataStr === '[DONE]') break;
            if (!dataStr) continue;
            try {
              const parsed = JSON.parse(dataStr);
              if (parsed.type === 'token' && parsed.content) {
                updateConversation(convId!, (c) => ({
                  ...c,
                  messages: c.messages.map((m) =>
                    m.id === assistantId
                      ? { ...m, content: m.content + parsed.content }
                      : m
                  ),
                }));
              } else if (parsed.type === 'error') {
                updateConversation(convId!, (c) => ({
                  ...c,
                  messages: c.messages.map((m) =>
                    m.id === assistantId
                      ? { ...m, content: m.content + '\n⚠️ ' + (parsed.message || 'Error occurred.') }
                      : m
                  ),
                }));
              } else if (parsed.type === 'done' || parsed.type === 'stopped') {
                break;
              }
            } catch {
              // Ignore invalid JSON tokens
            }
          }
        }
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.name !== 'AbortError') {
        updateConversation(convId!, (c) => ({
          ...c,
          messages: c.messages.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  content:
                    m.content ||
                    '⚠️ Unable to connect to the Nithi AI backend. Please ensure the API server is running.',
                }
              : m
          ),
        }));
      }
    } finally {
      setIsStreaming(false);
      abortRef.current = null;
    }
  }, [input, isStreaming, activeId]);

  function handleStop() {
    abortRef.current?.abort();
    setIsStreaming(false);
  }

  const welcomePrompts = [
    'What are the rights of a tenant under Sri Lankan law?',
    'Explain the process of filing a fundamental rights petition.',
    'What does the Prevention of Terrorism Act cover?',
    'How does divorce work under Kandyan law?',
  ];

  return (
    <div className="flex h-screen bg-background text-foreground overflow-hidden">
      {/* Sidebar */}
      <div
        className={`transition-all duration-300 ease-in-out ${
          sidebarOpen ? 'w-64' : 'w-0'
        } overflow-hidden shrink-0`}
      >
        <ChatSidebar
          conversations={conversations.map((c) => c.meta)}
          activeId={activeId}
          onSelect={(id) => setActiveId(id)}
          onNew={createNewConversation}
          onDelete={deleteConversation}
        />
      </div>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="flex items-center gap-3 px-4 py-3.5 border-b border-border bg-background/80 backdrop-blur-xl">
          <button
            onClick={() => setSidebarOpen((p) => !p)}
            title="Toggle sidebar"
            className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-all"
          >
            {sidebarOpen ? <ChevronLeft className="size-4" /> : <ChevronRight className="size-4" />}
          </button>
          <div className="flex items-center gap-2">
            <Image
              src="/ChatGPT_Image_Mar_29__2026__09_52_57_PM-removebg-preview.png"
              alt="Nithi AI Logo"
              width={28}
              height={28}
              className="object-contain"
            />
            <div>
              <h1 className="text-sm font-semibold text-foreground leading-none">
                {activeConv?.meta.title ?? 'Nithi AI'}
              </h1>
              {!activeConv && (
                <p className="text-[10px] text-muted-foreground mt-0.5">Sri Lanka Legal AI</p>
              )}
            </div>
          </div>
          <div className="ml-auto flex items-center gap-2">
            {isStreaming && (
              <div className="flex items-center gap-1.5 text-xs text-amber-500">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                Generating response…
              </div>
            )}
            <ThemeToggle />
          </div>
        </header>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-4 py-6">
          {!activeConv || activeConv.messages.length === 0 ? (
            /* Welcome screen */
            <div className="max-w-2xl mx-auto flex flex-col items-center justify-center h-full gap-8">
              <div className="text-center">
                <div className="size-16 rounded-2xl bg-amber-500/10 flex items-center justify-center mx-auto mb-5">
                  <Image
                    src="/ChatGPT_Image_Mar_29__2026__09_52_57_PM-removebg-preview.png"
                    alt="Nithi AI Logo"
                    width={56}
                    height={56}
                    className="object-contain"
                  />
                </div>
                <h2 className="text-2xl font-bold text-foreground mb-2">
                  Welcome to Nithi AI
                </h2>
                <p className="text-sm text-muted-foreground max-w-md leading-relaxed">
                  Your AI-powered assistant for Sri Lankan law. Ask me about statutes, case law, legal procedures, and more.
                </p>
              </div>

              <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-3">
                {welcomePrompts.map((prompt) => (
                  <button
                    key={prompt}
                    onClick={() => {
                      setInput(prompt);
                    }}
                    className="text-left p-3.5 rounded-xl bg-muted hover:bg-muted/70 border border-border hover:border-amber-500/30 text-xs text-muted-foreground hover:text-foreground transition-all leading-relaxed"
                  >
                    "{prompt}"
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="max-w-3xl mx-auto">
              {activeConv.messages.map((msg, i) => (
                <MessageBubble
                  key={msg.id}
                  message={msg}
                  isStreaming={
                    isStreaming &&
                    i === activeConv.messages.length - 1 &&
                    msg.role === 'assistant'
                  }
                />
              ))}
              <div ref={bottomRef} />
            </div>
          )}
        </div>

        {/* Input */}
        <ChatInput
          value={input}
          onChange={setInput}
          onSend={handleSend}
          onStop={handleStop}
          isStreaming={isStreaming}
        />
      </div>

      <DisclaimerModal 
        isOpen={isDisclaimerOpen} 
        onClose={() => setIsDisclaimerOpen(false)} 
      />
    </div>
  );
}
