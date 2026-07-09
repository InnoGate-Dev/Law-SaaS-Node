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
  // ── Auth ──────────────────────────────────────────────────────────────────
  let user;
  try {
    user = await getUser();
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    logger.error("chat", "Failed to fetch user during POST", { error: message });
    return NextResponse.json(
      { error: "Failed to retrieve user information." },
      { status: 500 },
    );
  }

  if (!user) {
    logger.warn("chat", "Unauthorized POST request to /api/chat");
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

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
    logger.warn("chat", "Invalid JSON in request body", { userId: user.id });
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const { message, conversationId: existingId, reasoning } = body;

  if (!message) {
    return NextResponse.json({ error: "Message is required" }, { status: 400 });
  }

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
        userId: user.id,
        conversationId,
      });
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      logger.error("chat", "Failed to create conversation", {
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
      if (userMsgCount >= FREE_MESSAGE_LIMIT) {
        logger.info("chat", "Free plan message limit reached", {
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
  } catch (err: unknown) {
    const errMsg = err instanceof Error ? err.message : String(err);
    logger.warn("chat", "Failed to load chat history — proceeding without it", {
      userId: user.id,
      conversationId: resolvedConversationId,
      error: errMsg,
    });
    // Non-fatal: continue with empty history
  }

  // ── Save the user message ─────────────────────────────────────────────────
  try {
    const userSeq = await getNextSeq(resolvedConversationId);
    await saveMessage({
      conversationId: resolvedConversationId,
      role: "user",
      content: message,
      seq: userSeq,
    });
    logger.debug("chat", "User message saved", {
      userId: user.id,
      conversationId: resolvedConversationId,
    });
  } catch (err: unknown) {
    const errMsg = err instanceof Error ? err.message : String(err);
    logger.error("chat", "Failed to save user message", {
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

    logger.info("chat", "Sending request to AI agent", {
      userId: user.id,
      conversationId: resolvedConversationId,
      endpoint: agentEndpoint,
      useReasoning,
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
        userId: user.id,
        conversationId: resolvedConversationId,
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
        userId: user.id,
        conversationId: resolvedConversationId,
        status: agentStreamResponse.status,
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
    const decoder = new TextDecoder();
    const reader = agentStreamResponse.body.getReader();
    const bufferedEvents: string[] = []; // complete SSE events (each ends with \n\n)
    let fullAssistantContent = "";
    let lineBuffer = "";
    let streamError: string | null = null;

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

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

              // Primary: capture the prose answer from the token event
              if (data.type === "token" && data.content) {
                fullAssistantContent += data.content;
              }

              // Fallback: if token was empty/missing, use full_answer from
              // structured_output (handles edge-case LLM responses)
              if (
                data.type === "structured_output" &&
                data.content?.full_answer &&
                !fullAssistantContent
              ) {
                fullAssistantContent = data.content.full_answer;
              }

              if (data.type === "error") {
                streamError = data.content ?? "Agent error";
                logger.warn("chat", "Agent stream reported an error", {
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
        bufferedEvents.push(lineBuffer);
      }
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      logger.error("chat", "Stream reader error", {
        userId: user.id,
        conversationId: resolvedConversationId,
        error: errMsg,
      });
      streamError = "The connection to the AI agent was interrupted. Please try again.";
    } finally {
      clearTimeout(streamTimeout);
    }

    // ── Phase 2: Save assistant message to DB (synchronous, guaranteed) ──────
    // This runs BEFORE we start streaming back to the client, ensuring the
    // runtime cannot kill the process before the write completes.
    if (fullAssistantContent) {
      try {
        const assistantSeq = await getNextSeq(resolvedConversationId);
        await saveMessage({
          conversationId: resolvedConversationId,
          role: "assistant",
          content: fullAssistantContent,
          seq: assistantSeq,
        });
        logger.info("chat", "Assistant message saved", {
          userId: user.id,
          conversationId: resolvedConversationId,
          contentLength: fullAssistantContent.length,
        });
      } catch (err: unknown) {
        const errMsg = err instanceof Error ? err.message : String(err);
        logger.error("chat", "Failed to save assistant message", {
          userId: user.id,
          conversationId: resolvedConversationId,
          error: errMsg,
        });
        // Non-fatal: we still want to deliver the response to the client
      }
    } else {
      // Distinguish between an agent-reported error and a genuinely empty response
      if (streamError) {
        logger.warn(
          "chat",
          "Stream ended with no assistant content due to agent error — message not saved",
          {
            userId: user.id,
            conversationId: resolvedConversationId,
            agentError: streamError,
          },
        );
      } else {
        logger.warn(
          "chat",
          "Stream ended with no assistant content (no error reported) — message not saved",
          {
            userId: user.id,
            conversationId: resolvedConversationId,
            bufferedEventCount: bufferedEvents.length,
          },
        );
      }
    }

    // ── Phase 3: Stream buffered events to the client ─────────────────────────
    const encoder = new TextEncoder();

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
    logger.error("chat", "Chat API unhandled error", {
      userId: user.id,
      conversationId: resolvedConversationId,
      error: errMsg,
    });
    return NextResponse.json(
      { error: errMsg || "Internal server error" },
      { status: 500 },
    );
  }
}
