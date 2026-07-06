import { NextRequest, NextResponse } from "next/server";
import { getUser } from "@/lib/db/queries";
import {
  createConversation,
  getConversation,
  getNextSeq,
  saveMessage,
  getChatHistoryForAgent,
  countUserMessages,
} from "@/lib/db/chat-queries";
import { logger } from "@/lib/logger";

// Free-plan: maximum human messages allowed per conversation
const FREE_MESSAGE_LIMIT = 10;

// Agent fetch timeout in milliseconds — prevents hanging connections
const AGENT_FETCH_TIMEOUT_MS = 90_000;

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

  // ── Free-plan message limit ────────────────────────────────────────────────
  if (!isPro) {
    try {
      const userMsgCount = await countUserMessages(conversationId!);
      if (userMsgCount >= FREE_MESSAGE_LIMIT) {
        logger.info("chat", "Free plan message limit reached", {
          userId: user.id,
          conversationId,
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
        conversationId,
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
    history = await getChatHistoryForAgent(conversationId!);
  } catch (err: unknown) {
    const errMsg = err instanceof Error ? err.message : String(err);
    logger.warn("chat", "Failed to load chat history — proceeding without it", {
      userId: user.id,
      conversationId,
      error: errMsg,
    });
    // Non-fatal: continue with empty history
  }

  // ── Save the user message ─────────────────────────────────────────────────
  try {
    const userSeq = await getNextSeq(conversationId!);
    await saveMessage({
      conversationId: conversationId!,
      role: "user",
      content: message,
      seq: userSeq,
    });
    logger.debug("chat", "User message saved", { userId: user.id, conversationId });
  } catch (err: unknown) {
    const errMsg = err instanceof Error ? err.message : String(err);
    logger.error("chat", "Failed to save user message", {
      userId: user.id,
      conversationId,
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
      conversationId,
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
          session_id: conversationId,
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
        conversationId,
        status: chatResponse.status,
        body: err.slice(0, 500),
      });
      return NextResponse.json(
        { error: `Agent Error: ${err}` },
        { status: chatResponse.status },
      );
    }

    // Open the SSE stream from the agent
    const streamUrl = `${agentUrl}/api/chat/${conversationId}/stream`;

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
        conversationId,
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
        conversationId,
        status: agentStreamResponse.status,
      });
      return NextResponse.json(
        { error: "Failed to connect to agent stream." },
        { status: 502 },
      );
    }

    // Set up proxying the stream
    const encoder = new TextEncoder();
    const decoder = new TextDecoder();
    const reader = agentStreamResponse.body.getReader();

    let fullAssistantContent = "";

    const stream = new ReadableStream({
      async start(controller) {
        // First, send the conversationId so the frontend knows which chat it belongs to
        controller.enqueue(
          encoder.encode(
            `data: ${JSON.stringify({ type: "metadata", conversationId })}\n\n`,
          ),
        );

        // Buffer for incomplete SSE lines — prevents partial JSON from being
        // forwarded to the client when a large payload is split across TCP chunks.
        let lineBuffer = "";

        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            // Append newly received bytes to the line buffer
            lineBuffer += decoder.decode(value, { stream: true });

            // Process all complete SSE messages (terminated by double newline)
            let boundary: number;
            while ((boundary = lineBuffer.indexOf("\n\n")) !== -1) {
              const completeEvent = lineBuffer.slice(0, boundary + 2); // include \n\n
              lineBuffer = lineBuffer.slice(boundary + 2);

              // Forward the complete event to the client
              controller.enqueue(encoder.encode(completeEvent));

              // Parse lines within the event for DB accumulation
              for (const line of completeEvent.split("\n")) {
                if (line.startsWith("data: ")) {
                  try {
                    const data = JSON.parse(line.substring(6));
                    if (data.type === "token" && data.content) {
                      fullAssistantContent += data.content;
                    }
                    if (data.type === "error") {
                      logger.warn("chat", "Agent stream reported an error", {
                        userId: user.id,
                        conversationId,
                        code: data.code,
                        content: data.content,
                      });
                    }
                  } catch {
                    // Ignore parsing errors — should not happen for complete events
                  }
                }
              }
            }
          }

          // Flush any remaining buffered bytes (edge case: stream ended without final \n\n)
          if (lineBuffer.trim()) {
            controller.enqueue(encoder.encode(lineBuffer));
          }
        } catch (err: unknown) {
          const errMsg = err instanceof Error ? err.message : String(err);
          logger.error("chat", "Stream reader error", {
            userId: user.id,
            conversationId,
            error: errMsg,
          });
          // Send an error event to the client before closing the stream
          try {
            controller.enqueue(
              encoder.encode(
                `data: ${JSON.stringify({
                  type: "error",
                  content:
                    "The connection to the AI agent was interrupted. Please try again.",
                  code: "STREAM_READ_ERROR",
                })}\n\n`,
              ),
            );
          } catch {
            // Controller may already be closed — ignore
          }
        } finally {
          clearTimeout(streamTimeout);
          // Save assistant message to DB
          if (fullAssistantContent) {
            try {
              const assistantSeq = await getNextSeq(conversationId!);
              await saveMessage({
                conversationId: conversationId!,
                role: "assistant",
                content: fullAssistantContent,
                seq: assistantSeq,
              });
              logger.info("chat", "Assistant message saved", {
                userId: user.id,
                conversationId,
                contentLength: fullAssistantContent.length,
              });
            } catch (err: unknown) {
              const errMsg = err instanceof Error ? err.message : String(err);
              logger.error("chat", "Failed to save assistant message", {
                userId: user.id,
                conversationId,
                error: errMsg,
              });
            }
          } else {
            logger.warn("chat", "Stream ended with no assistant content — message not saved", {
              userId: user.id,
              conversationId,
            });
          }
          controller.close();
        }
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
      conversationId,
      error: errMsg,
    });
    return NextResponse.json(
      { error: errMsg || "Internal server error" },
      { status: 500 },
    );
  }
}
