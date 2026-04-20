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

// Free-plan: maximum human messages allowed per conversation
const FREE_MESSAGE_LIMIT = 10;

export async function POST(request: NextRequest) {
  const user = await getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Extract the Agent JWT forwarded from the chat page
  const authHeader = request.headers.get('Authorization') ?? '';

  // Determine endpoint based on the user's subscription type
  const subscriptionType = user.subscriptionType ?? 'free';
  const isPro = subscriptionType === 'pro-individual' || subscriptionType === 'pro-team';

  const { message, conversationId: existingId, reasoning } = await request.json();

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
    const planLabel = isPro ? 'Pro' : 'Free';
    return NextResponse.json(
      {
        error: `Message too long. Your ${planLabel} plan allows up to ${maxAllowedTokens} input tokens (~${maxAllowedTokens * CHARS_PER_TOKEN} characters). Estimated: ${estimatedTokens} tokens.`,
        code: 'INPUT_TOKEN_LIMIT_EXCEEDED',
        limit: maxAllowedTokens,
        estimated: estimatedTokens,
      },
      { status: 400 }
    );
  }

  let conversationId = existingId;
  if (!conversationId) {
    const title = message.trim().substring(0, 50) + (message.length > 50 ? "..." : "");
    const conversation = await createConversation(user.id, title);
    conversationId = conversation.id;
  }

  // ── Free-plan message limit ────────────────────────────────────────────────
  // Free users are capped at FREE_MESSAGE_LIMIT human messages per conversation.
  if (!isPro) {
    const userMsgCount = await countUserMessages(conversationId);
    if (userMsgCount >= FREE_MESSAGE_LIMIT) {
      return NextResponse.json(
        {
          error: `You have reached the ${FREE_MESSAGE_LIMIT}-message limit for free plan conversations. Upgrade to Pro for unlimited messages.`,
          code: 'MESSAGE_LIMIT_EXCEEDED',
          limit: FREE_MESSAGE_LIMIT,
          count: userMsgCount,
        },
        { status: 429 }
      );
    }
  }

  // Get current history for the agent
  const history = await getChatHistoryForAgent(conversationId);

  // Save the user message first
  const userSeq = await getNextSeq(conversationId);
  await saveMessage({
    conversationId,
    role: "user",
    content: message,
    seq: userSeq,
  });

  // Call the Python Agent
  const agentUrl = process.env.AGENT_URL || "http://127.0.0.1:8000";
  
  try {
    // ── Endpoint routing ─────────────────────────────────────────────────────
    // Reasoning is a pro-only feature. Only route to the reasoner endpoint when
    // the user is on a pro plan AND has explicitly enabled the reasoning toggle.
    const useReasoning = isPro && !!reasoning;
    const agentEndpoint = useReasoning ? '/api/reasonorchat' : '/api/stdchat';

    const chatResponse = await fetch(`${agentUrl}${agentEndpoint}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        // Relay the Agent JWT so Python can validate subscription
        ...(authHeader ? { "Authorization": authHeader } : {}),
      },
      body: JSON.stringify({
        message,
        session_id: conversationId,
        history,
        reasoning: useReasoning,
      }),
    });

    if (!chatResponse.ok) {
      const err = await chatResponse.text();
      return NextResponse.json({ error: `Agent Error: ${err}` }, { status: chatResponse.status });
    }

    // 2. Open the SSE stream from the agent
    const streamUrl = `${agentUrl}/api/chat/${conversationId}/stream`;
    const agentStreamResponse = await fetch(streamUrl);

    if (!agentStreamResponse.ok || !agentStreamResponse.body) {
      return NextResponse.json({ error: "Failed to connect to agent stream" }, { status: 502 });
    }

    // Set up proxying the stream
    const encoder = new TextEncoder();
    const decoder = new TextDecoder();
    const reader = agentStreamResponse.body.getReader();

    let fullAssistantContent = "";
    
    const stream = new ReadableStream({
      async start(controller) {
        // First, send the conversationId so the frontend knows which chat it belongs to
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: "metadata", conversationId })}\n\n`));

        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            const chunk = decoder.decode(value);
            controller.enqueue(encoder.encode(chunk));

            // Accumulate assistant content for DB saving
            // SSE format is "data: {...}\n\n"
            const lines = chunk.split("\n");
            for (const line of lines) {
              if (line.startsWith("data: ")) {
                try {
                  const data = JSON.parse(line.substring(6));
                  // We only care about 'token' type for persistence
                  if (data.type === "token" && data.content) {
                    fullAssistantContent += data.content;
                  }
                } catch (e) {
                  // Ignore parsing errors for partial chunks
                }
              }
            }
          }
        } catch (error) {
          console.error("Stream reader error:", error);
        } finally {
          // Save assistant message to DB
          if (fullAssistantContent) {
            const assistantSeq = await getNextSeq(conversationId);
            await saveMessage({
              conversationId,
              role: "assistant",
              content: fullAssistantContent,
              seq: assistantSeq,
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
        "Connection": "keep-alive",
      },
    });

  } catch (error: any) {
    console.error("Chat API Error:", error);
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 });
  }
}
