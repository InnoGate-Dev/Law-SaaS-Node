'use client';

import { useState, useEffect, useRef, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { ChatSidebar, Conversation } from '@/components/chat/chat-sidebar';
import { ChatInput } from '@/components/chat/chat-input';
import { MessageBubble } from '@/components/chat/message-bubble';
import { MessageSquare, Shield, Info, AlertTriangle, X } from 'lucide-react';
import Image from 'next/image';

type Message = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt?: string;
};

export default function ChatPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-screen items-center justify-center">
          <span className="size-8 rounded-full border-2 border-amber-500/30 border-t-amber-500 animate-spin" />
        </div>
      }
    >
      <ChatContent />
    </Suspense>
  );
}

// ── Error Toast ────────────────────────────────────────────────────────────────

interface ErrorToastProps {
  message: string;
  onDismiss: () => void;
}

function ErrorToast({ message, onDismiss }: ErrorToastProps) {
  // Auto-dismiss after 8 seconds
  useEffect(() => {
    const timer = setTimeout(onDismiss, 8000);
    return () => clearTimeout(timer);
  }, [onDismiss]);

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 flex items-start gap-3 px-4 py-3 rounded-2xl border border-red-500/30 bg-red-500/10 backdrop-blur-sm text-red-600 dark:text-red-400 text-sm max-w-md shadow-lg animate-in slide-in-from-bottom-4 fade-in duration-300"
    >
      <AlertTriangle className="size-4 shrink-0 mt-0.5" />
      <span className="flex-1 leading-snug">{message}</span>
      <button
        onClick={onDismiss}
        aria-label="Dismiss error"
        className="shrink-0 hover:text-red-500 transition-colors ml-1"
      >
        <X className="size-4" />
      </button>
    </div>
  );
}

// ── Main content ───────────────────────────────────────────────────────────────

/**
 * Normalize a token `content` value that may arrive from the backend as a
 * JSON-serialised list of content blocks instead of a plain string.
 *
 * In production the LLM (e.g. DeepSeek Reasoner) sometimes returns:
 *   [{"type": "text", "text": "The actual answer"}]
 * …which the backend serialises into the SSE token as-is, so the frontend
 * receives a string that looks like JSON.  We detect this and collapse it
 * back to readable text before appending to the chat bubble.
 */
function normalizeTokenContent(content: unknown): string {
  if (typeof content === 'string') {
    const trimmed = content.trim();
    // Looks like a JSON array — try to parse and flatten
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return parsed
            .map((block: unknown) => {
              if (typeof block === 'object' && block !== null) {
                const b = block as Record<string, unknown>;
                // Prefer "text", then "content", then fall back to stringify
                return typeof b.text === 'string'
                  ? b.text
                  : typeof b.content === 'string'
                  ? b.content
                  : JSON.stringify(block);
              }
              return String(block);
            })
            .join('');
        }
      } catch {
        // Not valid JSON — treat as a plain string
      }
    }
    return content;
  }
  // Fallback: unexpected type
  return String(content ?? '');
}

function ChatContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [agentToken, setAgentToken] = useState<string | null>(null);
  const [subscription, setSubscription] = useState<string>('free');
  const [reasoning, setReasoning] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  // Track how many human messages have been sent in the current conversation
  const [userMessageCount, setUserMessageCount] = useState(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const isPro = subscription === 'pro-individual' || subscription === 'pro-team';
  // Free plan: 10 messages per conversation
  const FREE_MESSAGE_LIMIT = 10;
  
  const messageLimit = isPro ? Infinity : FREE_MESSAGE_LIMIT;

  const showError = (msg: string) => setErrorMessage(msg);
  const dismissError = () => setErrorMessage(null);

  // Fetch agent JWT and persist subscription info to localStorage on mount
  useEffect(() => {
    async function initAgentToken() {
      try {
        const res = await fetch('/api/agent-token');
        if (res.ok) {
          const data = await res.json();
          setAgentToken(data.token);
          const subType = data.subscriptionType ?? 'free';
          setSubscription(subType);
          localStorage.setItem('agent_token', data.token);
          localStorage.setItem('subscription', subType);
          // user/team/is — true if user belongs to a team
          localStorage.setItem('user/team/is', data.isTeamMember ? 'true' : 'false');
        } else {
          const errData = await res.json().catch(() => ({}));
          console.error('Failed to fetch agent token:', res.status, errData);
          showError('Failed to initialize session. Some features may be unavailable.');
        }
      } catch (err) {
        console.error('Failed to fetch agent token:', err);
        showError('Network error initializing session. Please refresh the page.');
      }
    }
    initAgentToken();
  }, []);

  // Load conversations on mount
  useEffect(() => {
    fetchConversations();
  }, []);

  // Handle initial query from URL
  useEffect(() => {
    const query = searchParams.get('q');
    if (query && conversations.length >= 0 && !activeId && !isStreaming) {
      setInputValue(query);
      // Wait a bit for initial load to finish before auto-sending
      if (!isLoading) {
        handleSend(query);
        // Clear param to avoid re-triggering
        const newParams = new URLSearchParams(searchParams.toString());
        newParams.delete('q');
        router.replace(`/chat?${newParams.toString()}`);
      }
    }
  }, [searchParams, conversations.length, isLoading]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const fetchConversations = async () => {
    try {
      const res = await fetch('/api/chat/conversations');
      if (!res.ok) {
        console.error('Conversations fetch failed with status', res.status);
        showError('Failed to load conversations. Please refresh the page.');
        return;
      }
      const data = await res.json();
      if (data.conversations) {
        setConversations(
          data.conversations.map((c: any) => ({
            ...c,
            createdAt: new Date(c.createdAt),
            preview: c.title,
          })),
        );
      }
    } catch (error) {
      console.error('Failed to fetch conversations:', error);
      showError('Network error loading conversations. Please refresh the page.');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchMessages = async (id: string) => {
    try {
      const res = await fetch(`/api/chat/conversations?conversationId=${id}`);
      if (!res.ok) {
        console.error('Messages fetch failed with status', res.status);
        showError('Failed to load messages for this conversation.');
        return;
      }
      const data = await res.json();
      if (data.messages) {
        setMessages(data.messages);
        // Sync the user-message counter from persisted data
        const humanCount = (data.messages as { role: string }[]).filter(
          (m) => m.role === 'user',
        ).length;
        setUserMessageCount(humanCount);
      }
    } catch (error) {
      console.error('Failed to fetch messages:', error);
      showError('Network error loading messages. Please try again.');
    }
  };

  const handleSelectConversation = (id: string) => {
    setActiveId(id);
    fetchMessages(id);
  };

  const handleNewConversation = () => {
    setActiveId(null);
    setMessages([]);
    setInputValue('');
    setUserMessageCount(0);
  };

  const handleDeleteConversation = async (id: string) => {
    try {
      const res = await fetch(`/api/chat/conversations?conversationId=${id}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        showError(errData.error || 'Failed to delete conversation.');
        return;
      }
      if (activeId === id) {
        handleNewConversation();
      }
      fetchConversations();
    } catch (error) {
      console.error('Failed to delete conversation:', error);
      showError('Network error deleting conversation. Please try again.');
    }
  };

  const handleSend = async (textOverride?: string) => {
    const text = textOverride || inputValue;
    if (!text.trim() || isStreaming) return;
    
    const currentConversationId = activeId || crypto.randomUUID();

    if (!activeId) {
      setActiveId(currentConversationId);
    }

    setInputValue('');
    setIsStreaming(true);
    setStatus('Initializing...');
    dismissError();
    // Optimistically add user message
    const userMessage: Message = {
      id: currentConversationId,
      role: 'user',
      content: text,
    };
    setMessages((prev) => [...prev, userMessage]);
    // Increment count optimistically so the UI locks immediately
    setUserMessageCount((c) => c + 1);

    // Add placeholder assistant message
    const assistantMessageId = crypto.randomUUID();
    setMessages((prev) => [
      ...prev,
      { id: assistantMessageId, role: 'assistant', content: '' },
    ]);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          // Forward the Agent JWT to the Next.js proxy, which relays it to Python
          ...(agentToken ? { Authorization: `Bearer ${agentToken}` } : {}),
        },
        body: JSON.stringify({
          message: text,
          conversationId: activeId,
          reasoning,
        }),
      });

      if (!response.ok) {
        // Handle message-limit or other structured errors
        const errData = await response.json().catch(() => ({}));

        // Revert optimistic messages on any non-streaming failure
        setMessages((prev) =>
          prev
            .filter((m) => m.id !== userMessage.id)
            .filter((m) => m.id !== assistantMessageId),
        );
        setUserMessageCount((c) => Math.max(0, c - 1));

        if (errData.code === 'MESSAGE_LIMIT_EXCEEDED') {
          throw new Error(
            `You've reached the message limit for this conversation. Start a new conversation to continue.`,
          );
        }
        throw new Error(errData.error || `Request failed (${response.status})`);
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error('No response stream available.');

      const decoder = new TextDecoder();
      let assistantContent = '';
      let chunkIndex = 0;

      console.group('%c[AI Chat] SSE stream opened', 'color:#f59e0b;font-weight:bold');
      console.log('Response status:', response.status);
      console.log('Response headers:', Object.fromEntries(response.headers.entries()));

      // Buffer for incomplete SSE lines — a large JSON payload can arrive
      // split across multiple read() calls; we only parse complete events.
      let lineBuffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) {
          console.log('%c[AI Chat] Stream done. Total chunks:', 'color:#6b7280', chunkIndex);
          console.groupEnd();
          break;
        }

        // Normalise CRLF → LF so sse_starlette's \r\r\n endings become \n\n
        const rawChunk = decoder.decode(value, { stream: true });
        console.log(`%c[AI Chat] Raw chunk #${++chunkIndex}:`, 'color:#3b82f6', JSON.stringify(rawChunk));
        lineBuffer += rawChunk.replace(/\r/g, '');

        // Process all complete SSE messages (terminated by double newline)
        let boundary: number;
        while ((boundary = lineBuffer.indexOf('\n\n')) !== -1) {
          const completeEvent = lineBuffer.slice(0, boundary + 2);
          lineBuffer = lineBuffer.slice(boundary + 2);

          console.log('%c[AI Chat] Complete SSE event:', 'color:#8b5cf6', JSON.stringify(completeEvent));

          for (const line of completeEvent.split('\n')) {
            if (line.startsWith('data: ')) {
              let data: any;
              try {
                data = JSON.parse(line.substring(6).trim());
                console.log('%c[AI Chat] Parsed SSE data:', 'color:#10b981', data);
                console.log('  → type:', data.type);
                console.log('  → content (raw):', data.content);
                console.log('  → content type:', typeof data.content);
                if (Array.isArray(data.content)) {
                  console.warn('%c[AI Chat] ⚠ content is an Array!', 'color:#ef4444;font-weight:bold', data.content);
                }
              } catch {
                // Non-JSON line (retry:, :ping, etc.) — skip silently
                console.log('%c[AI Chat] Non-JSON SSE line (skipped):', 'color:#9ca3af', line);
                continue;
              }

              try {
                if (data.type === 'metadata' && data.conversationId) {
                  if (!activeId) {
                    setActiveId(data.conversationId);
                    fetchConversations();
                  }
                } else if (data.type === 'status') {
                  setStatus(data.content);
                } else if (data.type === 'token') {
                  setStatus(null);
                  // Normalize content: in production the backend may send a
                  // JSON-serialised list of content blocks instead of plain text.
                  const normalized = normalizeTokenContent(data.content);
                  console.log('%c[AI Chat] Token received:', 'color:#f59e0b',
                    '| raw:', JSON.stringify(data.content),
                    '| normalized:', JSON.stringify(normalized)
                  );
                  assistantContent += normalized;
                  setMessages((prev) =>
                    prev.map((msg) =>
                      msg.id === assistantMessageId
                        ? { ...msg, content: assistantContent }
                        : msg,
                    ),
                  );
                } else if (data.type === 'done') {
                  setIsStreaming(false);
                  setStatus(null);
                } else if (data.type === 'error') {
                  throw new Error(
                    data.content || 'The AI agent encountered an error.',
                  );
                }
              } catch (e) {
                // Re-throw only intentional (non-parse) errors
                throw e;
              }
            }
          }
        }
      }
    } catch (error: any) {
      console.error('Chat error:', error);
      const errorText = error.message || 'Something went wrong. Please try again.';

      // Show the error in the toast and replace the empty assistant bubble with
      // an error indicator so the conversation history remains coherent.
      showError(errorText);
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === assistantMessageId
            ? {
                ...msg,
                content: `⚠️ ${errorText}`,
              }
            : msg,
        ),
      );
    } finally {
      setIsStreaming(false);
      setStatus(null);
    }
  };

  return (
    <div className="flex h-screen bg-white dark:bg-gray-950 overflow-hidden">
      <ChatSidebar
        conversations={conversations}
        activeId={activeId}
        onSelect={handleSelectConversation}
        onNew={handleNewConversation}
        onDelete={handleDeleteConversation}
      />

      <main className="flex-1 flex flex-col relative overflow-hidden">
        {/* Header */}
        <header className="h-16 flex items-center justify-between px-6 border-b border-gray-100 dark:border-gray-800 bg-white/80 dark:bg-gray-950/80 backdrop-blur-md z-10">
          <div className="flex items-center gap-3">
             <div className="hidden sm:flex size-8 rounded-lg bg-amber-500/10 border border-amber-500/20 items-center justify-center">
                <MessageSquare className="size-4 text-amber-500" />
             </div>
             <div>
               <h1 className="text-sm font-bold text-gray-900 dark:text-white">
                 {activeId ? conversations.find(c => c.id === activeId)?.title : 'New Legal Consultation'}
               </h1>
               <p className="text-[10px] text-muted-foreground flex items-center gap-1">
                 <Shield className="size-3 text-amber-500" />
                 Verified Sri Lankan Statutes
               </p>
             </div>
          </div>

          <div className="flex items-center gap-2">
             <button
              title="Chat Information"
              aria-label="Chat Information"
              className="p-2 hover:bg-gray-100 dark:hover:bg-gray-900 rounded-lg text-gray-400 transition-colors"
            >
               <Info className="size-4" />
             </button>
          </div>
        </header>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-4 py-8 custom-scrollbar scroll-smooth">
          <div className="max-w-3xl mx-auto space-y-8">
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 text-center space-y-6">
                <Image
                  src="/ChatGPT_Image_Mar_29__2026__09_52_57_PM-removebg-preview.png"
                  alt="Nithi AI Logo"
                  width={100}
                  height={100}
                  className="object-contain"
                />
                <div className="space-y-2 animate-in fade-in slide-in-from-bottom-4 duration-700 delay-100">
                  <h2 className="text-2xl font-bold tracking-tight">How can I help you with Sri Lankan law today?</h2>
                  <p className="text-muted-foreground text-sm max-w-md mx-auto">
                    Ask questions about the Constitution, Civil Procedure, Penal Code, or any other statute.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-lg mt-8 text-left animate-in fade-in slide-in-from-bottom-8 duration-700 delay-200">
                  {[
                    "What are my fundamental rights under the Constitution?",
                    "Explain the process of eviction under the Rent Act.",
                    "What are the requirements for a valid civil contract?",
                    "Summarize Roman-Dutch law's impact on property law."
                  ].map((suggestion) => (
                    <button
                      key={suggestion}
                      onClick={() => handleSend(suggestion)}
                      className="p-4 rounded-2xl border border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/50 hover:border-amber-500/40 hover:bg-white dark:hover:bg-gray-900 transition-all text-xs font-medium text-gray-600 dark:text-gray-400 text-left hover:shadow-sm group"
                    >
                      {suggestion}
                      <span className="block mt-1 text-amber-500 opacity-0 group-hover:opacity-100 transition-opacity">Ask Nithi AI →</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg, idx) => {
                // Identify the last assistant message as the in-progress one
                const isLastAssistant =
                  msg.role === 'assistant' && idx === messages.length - 1;
                return (
                  <MessageBubble
                    key={msg.id}
                    message={{
                      ...msg,
                      timestamp: msg.createdAt ? new Date(msg.createdAt) : new Date(),
                    }}
                    isStreaming={isStreaming && isLastAssistant}
                    agentStatus={isStreaming && isLastAssistant ? status : null}
                  />
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Input Area */}
        <div className="relative">
          <div className="absolute inset-x-0 -top-12 h-12 bg-gradient-to-t from-white dark:from-gray-950 to-transparent pointer-events-none" />
          <ChatInput
            value={inputValue}
            onChange={setInputValue}
            onSend={() => handleSend()}
            onStop={() => setIsStreaming(false)}
            isStreaming={isStreaming}
            subscription={subscription}
            reasoning={reasoning}
            onReasoningChange={setReasoning}
            messageCount={userMessageCount}
            messageLimit={messageLimit}
          />
        </div>
      </main>

      {/* Error Toast */}
      {errorMessage && (
        <ErrorToast message={errorMessage} onDismiss={dismissError} />
      )}
    </div>
  );
}
