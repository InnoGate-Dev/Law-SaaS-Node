'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { Scale, ChevronLeft, ChevronRight } from 'lucide-react';
import { ChatSidebar, Conversation } from '@/components/chat/chat-sidebar';
import { MessageBubble, Message } from '@/components/chat/message-bubble';
import { ChatInput } from '@/components/chat/chat-input';
import { ThemeToggle } from '@/components/theme-toggle';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000';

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

  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const activeConv = conversations.find((c) => c.meta.id === activeId) ?? null;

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

  function deleteConversation(id: string) {
    setConversations((prev) => prev.filter((c) => c.meta.id !== id));
    if (activeId === id) setActiveId(null);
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
    if (!convId) {
      convId = createNewConversation();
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
      const response = await fetch(`${API_URL}/qa`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query }),
        signal: controller.signal,
      });

      if (!response.ok) throw new Error(`HTTP ${response.status}`);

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
            const data = line.slice(6).trim();
            if (data === '[DONE]') break;
            try {
              const parsed = JSON.parse(data);
              const token: string =
                parsed.token ?? parsed.text ?? parsed.content ?? data;
              updateConversation(convId!, (c) => ({
                ...c,
                messages: c.messages.map((m) =>
                  m.id === assistantId
                    ? { ...m, content: m.content + token }
                    : m
                ),
              }));
            } catch {
              // raw text token
              updateConversation(convId!, (c) => ({
                ...c,
                messages: c.messages.map((m) =>
                  m.id === assistantId
                    ? { ...m, content: m.content + data }
                    : m
                ),
              }));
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
                    '⚠️ Unable to connect to the LexLK backend. Please ensure the API server is running.',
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
            <div className="size-7 rounded-lg bg-amber-500/20 border border-amber-500/30 flex items-center justify-center">
              <Scale className="size-3.5 text-amber-400" />
            </div>
            <div>
              <h1 className="text-sm font-semibold text-foreground leading-none">
                {activeConv?.meta.title ?? 'LexLK'}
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
                <div className="size-16 rounded-2xl bg-amber-500/15 border border-amber-500/25 flex items-center justify-center mx-auto mb-5">
                  <Scale className="size-8 text-amber-500" />
                </div>
                <h2 className="text-2xl font-bold text-foreground mb-2">
                  Welcome to LexLK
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
    </div>
  );
}
