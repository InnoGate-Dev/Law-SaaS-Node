import { NextRequest, NextResponse } from "next/server";
import { getUser } from "@/lib/db/queries";
import {
  createConversation,
  getNextSeq,
  saveMessage,
  getChatHistoryForAgent,
  countUserMessages,
} from "@/lib/db/chat-queries";
import { logger } from "@/lib/logger";

// ── Vercel / Next.js route config ─────────────────────────────────────────────
// maxDuration: allow up to 300 seconds (5 min) for the AI agent to respond.
// Without this, Vercel kills the route at 60 s (Hobby) or 15 s (Edge runtime).
// Requires Vercel Pro plan for values > 60 s. Set to 60 if on Hobby plan.
export const maxDuration = 300;

// Free-plan: maximum human messages allowed per conversation
const FREE_MESSAGE_LIMIT = 10;

// Agent fetch timeout — must be less than maxDuration (leave ~30 s headroom)
const AGENT_FETCH_TIMEOUT_MS = 270_000;

export async function POST(request: NextRequest) {
  // Unique trace ID for every chat request — include in all log lines so you
  // can correlate user message → agent call → DB save → stream replay.
  const requestId = Math.random().toString(36).slice(2, 10).toUpperCase();
  const requestStart = Date.now();

  logger.info("chat", "POST /api/chat received", { requestId });

  // ── Auth ──────────────────────────────────────────────────────────────────
  let user;
  try {
    user = await getUser();
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    logger.error("chat", "Failed to fetch user during POST", { requestId, error: message });
    return NextResponse.json(
      { error: "Failed to retrieve user information." },
      { status: 500 },
    );
  }

  if (!user) {
    logger.warn("chat", "Unauthorized POST request to /api/chat", { requestId });
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  logger.debug("chat", "User authenticated", { requestId, userId: user.id });

  // Extract the Agent JWT forwarded from the chat page
  const authHeader = request.headers.get("Authorization") ?? "";

  // Determine endpoint based on the user's subscription type
  const subscriptionType = user.subscriptionType ?? "free";
  const isPro =
    subscriptionType === "pro-individual" || subscriptionType === "pro-team";

  // ── Parse body ────────────────────────────────────────────────────────────
  let body: { message?: string; conversationId?: string; reasoning?: boolean };
  try {
    body = await request.json();
  } catch (err: unknown) {
    logger.warn("chat", "Invalid JSON in request body", { requestId, userId: user.id });
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const { message, conversationId: existingId, reasoning } = body;

  if (!message) {
    return NextResponse.json({ error: "Message is required" }, { status: 400 });
  }

  logger.debug("chat", "Request body parsed", {
    requestId,
    userId: user.id,
    conversationId: existingId ?? "(new)",
    messageLen: message.length,
    reasoning: reasoning ?? false,
  });

  // ── Token limit enforcement ───────────────────────────────────────────────
  // Rough heuristic: ~4 characters per token (matches frontend estimate)
  const CHARS_PER_TOKEN = 4;
  const MAX_FREE_TOKENS = 300;
  const MAX_PRO_TOKENS = 1200;
  const maxAllowedTokens = isPro ? MAX_PRO_TOKENS : MAX_FREE_TOKENS;
  const estimatedTokens = Math.ceil((message as string).length / CHARS_PER_TOKEN);

  if (estimatedTokens > maxAllowedTokens) {
    const planLabel = isPro ? "Pro" : "Free";
    logger.warn("chat", "Input token limit exceeded", {
      requestId,
      userId: user.id,
      estimatedTokens,
      maxAllowedTokens,
      plan: planLabel,
    });
    return NextResponse.json(
      {
        error: `Message too long. Your ${planLabel} plan allows up to ${maxAllowedTokens} input tokens (~${maxAllowedTokens * CHARS_PER_TOKEN} characters). Estimated: ${estimatedTokens} tokens.`,
        code: "INPUT_TOKEN_LIMIT_EXCEEDED",
        limit: maxAllowedTokens,
        estimated: estimatedTokens,
      },
      { status: 400 },
    );
  }

  // ── Conversation management ───────────────────────────────────────────────
  let conversationId = existingId;
  if (!conversationId) {
    const title =
      message.trim().substring(0, 50) + (message.length > 50 ? "..." : "");
    try {
      const conversation = await createConversation(user.id, title);
      conversationId = conversation.id;
      logger.info("chat", "Created new conversation", {
        requestId,
        userId: user.id,
        conversationId,
        title,
      });
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      logger.error("chat", "Failed to create conversation", {
        requestId,
        userId: user.id,
        error: errMsg,
      });
      return NextResponse.json(
        { error: "Failed to create conversation. Please try again." },
        { status: 500 },
      );
    }
  }

  // Snapshot the conversationId — used in async closures below
  const resolvedConversationId = conversationId!;

  // ── Free-plan message limit ────────────────────────────────────────────────
  if (!isPro) {
    try {
      const userMsgCount = await countUserMessages(resolvedConversationId);
      logger.debug("chat", "Free plan message count checked", {
        requestId,
        userId: user.id,
        conversationId: resolvedConversationId,
        count: userMsgCount,
        limit: FREE_MESSAGE_LIMIT,
      });
      if (userMsgCount >= FREE_MESSAGE_LIMIT) {
        logger.info("chat", "Free plan message limit reached", {
          requestId,
          userId: user.id,
          conversationId: resolvedConversationId,
          count: userMsgCount,
        });
        return NextResponse.json(
          {
            error: `You have reached the ${FREE_MESSAGE_LIMIT}-message limit for free plan conversations. Upgrade to Pro for unlimited messages.`,
            code: "MESSAGE_LIMIT_EXCEEDED",
            limit: FREE_MESSAGE_LIMIT,
            count: userMsgCount,
          },
          { status: 429 },
        );
      }
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      logger.error("chat", "Failed to count user messages", {
        requestId,
        userId: user.id,
        conversationId: resolvedConversationId,
        error: errMsg,
      });
      return NextResponse.json(
        { error: "Failed to verify message limit. Please try again." },
        { status: 500 },
      );
    }
  }

  // ── Load history ──────────────────────────────────────────────────────────
  let history: { role: "user" | "assistant"; content: string }[] = [];
  try {
    history = await getChatHistoryForAgent(resolvedConversationId);
    logger.debug("chat", "Chat history loaded", {
      requestId,
      userId: user.id,
      conversationId: resolvedConversationId,
      historyCount: history.length,
    });
  } catch (err: unknown) {
    const errMsg = err instanceof Error ? err.message : String(err);
    logger.warn("chat", "Failed to load chat history — proceeding without it", {
      requestId,
      userId: user.id,
      conversationId: resolvedConversationId,
      error: errMsg,
    });
    // Non-fatal: continue with empty history
  }

  // ── Save the user message ─────────────────────────────────────────────────
  let userSeq: number;
  try {
    userSeq = await getNextSeq(resolvedConversationId);
    logger.debug("chat", "Saving user message", {
      requestId,
      userId: user.id,
      conversationId: resolvedConversationId,
      seq: userSeq,
      messageLen: message.length,
    });
    const savedUserMsg = await saveMessage({
      conversationId: resolvedConversationId,
      role: "user",
      content: message,
      seq: userSeq,
    });
    logger.info("chat", "User message saved", {
      requestId,
      userId: user.id,
      conversationId: resolvedConversationId,
      messageId: savedUserMsg?.id,
      seq: userSeq,
    });
  } catch (err: unknown) {
    const errMsg = err instanceof Error ? err.message : String(err);
    logger.error("chat", "Failed to save user message", {
      requestId,
      userId: user.id,
      conversationId: resolvedConversationId,
      error: errMsg,
    });
    return NextResponse.json(
      { error: "Failed to save your message. Please try again." },
      { status: 500 },
    );
  }

  // ── Call the Python Agent ─────────────────────────────────────────────────
  const agentUrl = process.env.AGENT_URL || "http://127.0.0.1:8000";

  try {
    // Reasoning is a pro-only feature. Only route to the reasoner endpoint when
    // the user is on a pro plan AND has explicitly enabled the reasoning toggle.
    const useReasoning = isPro && !!reasoning;
    const agentEndpoint = useReasoning ? "/api/reasonorchat" : "/api/stdchat";

    logger.info("chat", "Sending setup request to AI agent", {
      requestId,
      userId: user.id,
      conversationId: resolvedConversationId,
      agentUrl,
      endpoint: agentEndpoint,
      useReasoning,
      historyCount: history.length,
    });

    // AbortController timeout — prevents the connection from hanging indefinitely
    const setupController = new AbortController();
    const setupTimeout = setTimeout(
      () => setupController.abort(),
      AGENT_FETCH_TIMEOUT_MS,
    );

    let chatResponse: Response;
    try {
      chatResponse = await fetch(`${agentUrl}${agentEndpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          // Relay the Agent JWT so Python can validate subscription
          ...(authHeader ? { Authorization: authHeader } : {}),
        },
        body: JSON.stringify({
          message,
          session_id: resolvedConversationId,
          history,
          reasoning: useReasoning,
        }),
        signal: setupController.signal,
      });
    } finally {
      clearTimeout(setupTimeout);
    }

    if (!chatResponse.ok) {
      const err = await chatResponse.text();
      logger.error("chat", "Agent setup request failed", {
        requestId,
        userId: user.id,
        conversationId: resolvedConversationId,
        status: chatResponse.status,
        body: err.slice(0, 500),
      });
      return NextResponse.json(
        { error: `Agent Error: ${err}` },
        { status: chatResponse.status },
      );
    }

    logger.info("chat", "Agent setup succeeded — opening SSE stream", {
      requestId,
      userId: user.id,
      conversationId: resolvedConversationId,
    });

    // Open the SSE stream from the agent
    const streamUrl = `${agentUrl}/api/chat/${resolvedConversationId}/stream`;

    const streamController = new AbortController();
    const streamTimeout = setTimeout(
      () => streamController.abort(),
      AGENT_FETCH_TIMEOUT_MS,
    );

    let agentStreamResponse: Response;
    try {
      agentStreamResponse = await fetch(streamUrl, {
        signal: streamController.signal,
      });
    } catch (err: unknown) {
      clearTimeout(streamTimeout);
      const errMsg = err instanceof Error ? err.message : String(err);
      logger.error("chat", "Failed to connect to agent stream", {
        requestId,
        userId: user.id,
        conversationId: resolvedConversationId,
        streamUrl,
        error: errMsg,
      });
      return NextResponse.json(
        { error: "Failed to connect to AI agent stream. Please try again." },
        { status: 502 },
      );
    }

    if (!agentStreamResponse.ok || !agentStreamResponse.body) {
      clearTimeout(streamTimeout);
      logger.error("chat", "Agent stream response not OK", {
        requestId,
        userId: user.id,
        conversationId: resolvedConversationId,
        status: agentStreamResponse.status,
        hasBody: !!agentStreamResponse.body,
      });
      return NextResponse.json(
        { error: "Failed to connect to agent stream." },
        { status: 502 },
      );
    }

    // ── Phase 1: Fully consume the agent SSE stream ──────────────────────────
    // We buffer ALL complete SSE events in memory before saving to DB or
    // sending to the client. This guarantees the DB write cannot be abandoned
    // by the runtime (which can happen if you `await` inside ReadableStream.start).
    logger.info("chat", "Phase 1 started — consuming SSE stream", {
      requestId,
      userId: user.id,
      conversationId: resolvedConversationId,
    });

    const decoder = new TextDecoder();
    const reader = agentStreamResponse.body.getReader();
    const bufferedEvents: string[] = []; // complete SSE events (each ends with \n\n)
    let fullAssistantContent = "";
    let lineBuffer = "";
    let streamError: string | null = null;

    // Per-event type counters for the Phase 1 summary log
    const eventCounts: Record<string, number> = {};
    let doneEventReceived = false;

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) {
          logger.debug("chat", "Phase 1 reader done (stream EOF)", {
            requestId,
            conversationId: resolvedConversationId,
            doneEventReceived,
            bufferedEventCount: bufferedEvents.length,
            contentLenSoFar: fullAssistantContent.length,
          });
          break;
        }

        lineBuffer += decoder.decode(value, { stream: true });

        // Only process complete SSE messages (terminated by \n\n)
        let boundary: number;
        while ((boundary = lineBuffer.indexOf("\n\n")) !== -1) {
          const completeEvent = lineBuffer.slice(0, boundary + 2);
          lineBuffer = lineBuffer.slice(boundary + 2);
          bufferedEvents.push(completeEvent);

          // Parse event lines to extract assistant content
          for (const line of completeEvent.split("\n")) {
            if (!line.startsWith("data: ")) continue;
            try {
              const data = JSON.parse(line.substring(6));
              const evType: string = data.type ?? "unknown";

              // Track counts per event type
              eventCounts[evType] = (eventCounts[evType] ?? 0) + 1;

              if (evType === "done") {
                doneEventReceived = true;
                logger.debug("chat", "Phase 1 — 'done' event received from agent", {
                  requestId,
                  conversationId: resolvedConversationId,
                  contentLenSoFar: fullAssistantContent.length,
                });
              }

              // Primary: capture the prose answer from the token event
              if (data.type === "token" && data.content) {
                const prevLen = fullAssistantContent.length;
                fullAssistantContent += data.content;
                logger.debug("chat", "Phase 1 — token event accumulated", {
                  requestId,
                  conversationId: resolvedConversationId,
                  tokenLen: data.content.length,
                  totalContentLen: fullAssistantContent.length,
                  prevLen,
                });
              }

              // Fallback: if token was empty/missing, use full_answer from
              // structured_output (handles edge-case LLM responses)
              if (
                data.type === "structured_output" &&
                data.content?.full_answer &&
                !fullAssistantContent
              ) {
                fullAssistantContent = data.content.full_answer;
                logger.info("chat", "Phase 1 — used structured_output fallback for content", {
                  requestId,
                  conversationId: resolvedConversationId,
                  contentLen: fullAssistantContent.length,
                });
              }

              if (data.type === "error") {
                streamError = data.content ?? "Agent error";
                logger.warn("chat", "Agent stream reported an error event", {
                  requestId,
                  userId: user.id,
                  conversationId: resolvedConversationId,
                  code: data.code,
                  content: data.content,
                });
              }
            } catch {
              // Ignore parse errors — should never happen for complete events
            }
          }
        }
      }

      // Flush any remaining bytes (edge case: stream ended without final \n\n)
      if (lineBuffer.trim()) {
        logger.warn("chat", "Phase 1 — flushing leftover lineBuffer (no trailing \\n\\n)", {
          requestId,
          conversationId: resolvedConversationId,
          leftoverLen: lineBuffer.length,
          leftoverPreview: lineBuffer.slice(0, 200),
        });
        bufferedEvents.push(lineBuffer);
      }
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      logger.error("chat", "Phase 1 stream reader error", {
        requestId,
        userId: user.id,
        conversationId: resolvedConversationId,
        error: errMsg,
        bufferedEventCount: bufferedEvents.length,
        contentLenAtError: fullAssistantContent.length,
      });
      streamError = "The connection to the AI agent was interrupted. Please try again.";
    } finally {
      clearTimeout(streamTimeout);
    }

    // Phase 1 summary — most important diagnostic log for the "not saved" bug
    logger.info("chat", "Phase 1 complete — SSE stream fully consumed", {
      requestId,
      userId: user.id,
      conversationId: resolvedConversationId,
      bufferedEventCount: bufferedEvents.length,
      eventCounts,
      doneEventReceived,
      fullAssistantContentLen: fullAssistantContent.length,
      hasStreamError: !!streamError,
      streamError: streamError ?? undefined,
    });

    // ── Phase 2: Save assistant message to DB (synchronous, guaranteed) ──────
    // This runs BEFORE we start streaming back to the client, ensuring the
    // runtime cannot kill the process before the write completes.
    if (fullAssistantContent) {
      try {
        const assistantSeq = await getNextSeq(resolvedConversationId);
        logger.info("chat", "Phase 2 — saving assistant message", {
          requestId,
          userId: user.id,
          conversationId: resolvedConversationId,
          seq: assistantSeq,
          contentLen: fullAssistantContent.length,
          contentPreview: fullAssistantContent.slice(0, 100),
        });
        const savedAssistantMsg = await saveMessage({
          conversationId: resolvedConversationId,
          role: "assistant",
          content: fullAssistantContent,
          seq: assistantSeq,
        });
        logger.info("chat", "Phase 2 — assistant message saved successfully", {
          requestId,
          userId: user.id,
          conversationId: resolvedConversationId,
          messageId: savedAssistantMsg?.id,
          seq: assistantSeq,
          contentLen: fullAssistantContent.length,
        });
      } catch (err: unknown) {
        const errMsg = err instanceof Error ? err.message : String(err);
        logger.error("chat", "Phase 2 — FAILED to save assistant message", {
          requestId,
          userId: user.id,
          conversationId: resolvedConversationId,
          error: errMsg,
          contentLen: fullAssistantContent.length,
        });
        // Non-fatal: we still want to deliver the response to the client
      }
    } else {
      // Distinguish between an agent-reported error and a genuinely empty response
      if (streamError) {
        logger.warn(
          "chat",
          "Phase 2 — skipped DB save: stream ended with agent error and no content",
          {
            requestId,
            userId: user.id,
            conversationId: resolvedConversationId,
            agentError: streamError,
            bufferedEventCount: bufferedEvents.length,
            eventCounts,
          },
        );
      } else {
        // This is the most suspicious case: no error reported but also no content
        // Log everything we know to diagnose it
        logger.warn(
          "chat",
          "Phase 2 — skipped DB save: stream ended with NO content and NO error",
          {
            requestId,
            userId: user.id,
            conversationId: resolvedConversationId,
            bufferedEventCount: bufferedEvents.length,
            eventCounts,
            doneEventReceived,
            // Include first 500 chars of all buffered events for inspection
            bufferedEventsPreview: bufferedEvents
              .join("")
              .slice(0, 500),
          },
        );
      }
    }

    // ── Phase 3: Stream buffered events to the client ─────────────────────────
    const encoder = new TextEncoder();
    const totalElapsedMs = Date.now() - requestStart;

    logger.info("chat", "Phase 3 — replaying buffered events to client", {
      requestId,
      userId: user.id,
      conversationId: resolvedConversationId,
      bufferedEventCount: bufferedEvents.length,
      totalElapsedMs,
    });

    const stream = new ReadableStream({
      start(controller) {
        // Always send metadata first so the frontend knows the conversationId
        controller.enqueue(
          encoder.encode(
            `data: ${JSON.stringify({ type: "metadata", conversationId: resolvedConversationId })}\n\n`,
          ),
        );

        // Replay all buffered events
        for (const event of bufferedEvents) {
          controller.enqueue(encoder.encode(event));
        }

        // If there was a stream-level error and no error event was buffered,
        // inject one now so the client can show it
        if (streamError && !bufferedEvents.some((e) => e.includes('"type":"error"'))) {
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({
                type: "error",
                content: streamError,
                code: "STREAM_READ_ERROR",
              })}\n\n`,
            ),
          );
        }

        controller.close();
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : String(error);
    const totalElapsedMs = Date.now() - requestStart;
    logger.error("chat", "Chat API unhandled error", {
      requestId,
      userId: user.id,
      conversationId: resolvedConversationId,
      error: errMsg,
      totalElapsedMs,
    });
    return NextResponse.json(
      { error: errMsg || "Internal server error" },
      { status: 500 },
    );
  }
}
