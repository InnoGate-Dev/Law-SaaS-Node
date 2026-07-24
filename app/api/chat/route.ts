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

    const onReqAbort = () => {
      logger.info("chat", "Client aborted request — cancelling agent stream", { requestId });
      streamController.abort();
      fetch(`${agentUrl}/api/chat/${resolvedConversationId}/stop`, { method: "POST" }).catch(() => {});
    };

    if (request.signal.aborted) {
      onReqAbort();
    } else {
      request.signal.addEventListener("abort", onReqAbort);
    }

    let agentStreamResponse: Response;
    try {
      agentStreamResponse = await fetch(streamUrl, {
        signal: streamController.signal,
      });
    } catch (err: unknown) {
      request.signal.removeEventListener("abort", onReqAbort);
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
      request.signal.removeEventListener("abort", onReqAbort);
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

    // ── Phase 1: Stream SSE events to client directly ────────────────────────
    logger.info("chat", "Phase 1 started — streaming SSE to client", {
      requestId,
      userId: user.id,
      conversationId: resolvedConversationId,
    });

    const decoder = new TextDecoder();
    const encoder = new TextEncoder();
    const reader = agentStreamResponse.body.getReader();
    let fullAssistantContent = "";

    const stream = new ReadableStream({
      async start(controller) {
        // Always send metadata first so the frontend knows the conversationId
        controller.enqueue(
          encoder.encode(
            `data: ${JSON.stringify({ type: "metadata", conversationId: resolvedConversationId })}\n\n`,
          ),
        );

        let lineBuffer = "";
        try {
          while (true) {
            if (request.signal.aborted || streamController.signal.aborted) {
              logger.info("chat", "Stream aborted by request or controller signal", { requestId });
              break;
            }

            const { done, value } = await reader.read();
            if (done) break;

            // Stream chunk immediately to the client
            controller.enqueue(value);

            // Decode chunk to build the full content for DB saving
            const textChunk = decoder.decode(value, { stream: true }).replace(/\r/g, "");
            lineBuffer += textChunk;
            let boundary: number;
            while ((boundary = lineBuffer.indexOf("\n\n")) !== -1) {
              const completeEvent = lineBuffer.slice(0, boundary + 2);
              lineBuffer = lineBuffer.slice(boundary + 2);

              for (const line of completeEvent.split("\n")) {
                if (!line.startsWith("data: ")) continue;
                try {
                  const data = JSON.parse(line.substring(6).trim());
                  if (data.type === "token" && data.content) {
                    fullAssistantContent += data.content;
                    logger.debug("chat", "Token received in proxy", { contentLen: data.content.length });
                  } else if (
                    data.type === "structured_output" &&
                    data.content?.full_answer &&
                    !fullAssistantContent
                  ) {
                    fullAssistantContent = data.content.full_answer;
                  }
                } catch {
                  // Ignore JSON parse errors for incomplete parts
                }
              }
            }
          }
        } catch (err: unknown) {
          const errMsg = err instanceof Error ? err.message : String(err);
          logger.error("chat", "Stream reader error", {
            requestId,
            userId: user.id,
            conversationId: resolvedConversationId,
            error: errMsg,
          });
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({
                type: "error",
                content: "The connection to the AI agent was interrupted. Please try again.",
                code: "STREAM_READ_ERROR",
              })}\n\n`,
            ),
          );
        } finally {
          request.signal.removeEventListener("abort", onReqAbort);
          clearTimeout(streamTimeout);
          try {
            reader.cancel();
          } catch {}
          controller.close();
          
          // Phase 2: Save assistant message to DB after stream finishes
          if (fullAssistantContent) {
            try {
              const assistantSeq = await getNextSeq(resolvedConversationId);
              await saveMessage({
                conversationId: resolvedConversationId,
                role: "assistant",
                content: fullAssistantContent,
                seq: assistantSeq,
              });
              logger.info("chat", "Phase 2 — assistant message saved successfully", {
                requestId,
                userId: user.id,
                conversationId: resolvedConversationId,
                seq: assistantSeq,
                contentLen: fullAssistantContent.length,
              });
            } catch (dbErr: unknown) {
              const dbErrMsg = dbErr instanceof Error ? dbErr.message : String(dbErr);
              logger.error("chat", "Phase 2 — FAILED to save assistant message", {
                requestId,
                userId: user.id,
                conversationId: resolvedConversationId,
                error: dbErrMsg,
              });
            }
          }
        }
      }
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
