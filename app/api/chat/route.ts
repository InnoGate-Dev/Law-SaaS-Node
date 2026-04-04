// ============================================================
// app/api/chat/route.ts
// API route that ties it all together:
//   1. Gets logged-in user
//   2. Saves user message to DB
//   3. Loads history and calls your Python LangChain agent
//   4. Saves assistant reply to DB
// ============================================================

import { NextRequest, NextResponse } from "next/server";
import { getUser, getTeamForUser } from "@/lib/db/queries";
import {
  createConversation,
  getConversation,
  saveMessage,
  getNextSeq,
  getChatHistoryForAgent,
  updateConversationTitle,
} from "@/lib/db/chat-queries";

export async function POST(request: NextRequest) {
  const user = await getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const {
    message,
    conversationId: existingId,
    reasoning = false,
    model = null,
  } = await request.json();

  // Enforce that only Pro subscribers can request the reasoning-capable model.
  // We determine subscription by checking the user's team plan stored in the DB.
  if (reasoning) {
    const team = await getTeamForUser();
    const planName = team?.planName || null;
    const allowed =
      planName &&
      typeof planName === "string" &&
      planName.toLowerCase().includes("pro");
    if (!allowed) {
      return NextResponse.json(
        { error: "Reasoning requires a Pro subscription" },
        { status: 403 },
      );
    }
  }

  let conversationId = existingId;

  // Validate that the conversation actually exists in the DB if an ID was provided.
  // This prevents foreign key violations if the client sends a temp/deleted UUID.
  if (conversationId) {
    const exists = await getConversation(conversationId);
    if (!exists) {
      conversationId = null;
    }
  }

  if (!conversationId) {
    const conversation = await createConversation(user.id);
    conversationId = conversation.id;
    await updateConversationTitle(conversationId, message.slice(0, 60));
  }

  const history = await getChatHistoryForAgent(conversationId);
  const seq = await getNextSeq(conversationId);

  // Save the user message immediately
  await saveMessage({
    conversationId,
    role: "user",
    content: message,
    seq,
  });

  const agentUrl = process.env.AGENT_URL || "http://127.0.0.1:8000";

  // Prepare history and inject directives if client requested reasoning or model override
  const payloadBody = (() => {
    // Clone the history to avoid mutating the original; treat as any[] so we can
    // safely inject a system-level message without TypeScript complaining about
    // the narrower message union types.
    const agentHistory: any[] = history ? [...(history as any[])] : [];

    const directives: string[] = [];
    if (model) directives.push(`X-LLM: ${model}`);
    if (reasoning) directives.push("X-REASONING: true");

    if (directives.length > 0) {
      const directiveContent = directives.join("\n");
      // Use `as any` casts when inspecting/inserting the system message to
      // avoid type errors (history item types may be typed as 'user'|'assistant').
      if (
        agentHistory.length > 0 &&
        (agentHistory[0] as any).role === "system"
      ) {
        agentHistory[0] = {
          ...agentHistory[0],
          content:
            `${directiveContent}\n${(agentHistory[0] as any).content}`.trim(),
        } as any;
      } else {
        // Insert a system message; cast to any to keep the array homogeneous for TS.
        agentHistory.unshift({
          role: "system",
          content: directiveContent,
        } as any);
      }
    }

    return {
      message,
      session_id: conversationId,
      history: agentHistory,
    };
  })();

  // 1. Start agent session
  const startRes = await fetch(`${agentUrl}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payloadBody),
  });

  if (!startRes.ok) {
    return NextResponse.json({ error: "Agent error" }, { status: 500 });
  }

  const { session_id } = await startRes.json();

  // 2. Connect to the SSE stream
  const streamRes = await fetch(`${agentUrl}/api/chat/${session_id}/stream`);
  if (!streamRes.ok || !streamRes.body) {
    return NextResponse.json({ error: "Agent stream error" }, { status: 500 });
  }

  let assistantContent = "";
  const decoder = new TextDecoder();
  let lineBuffer = "";

  const transformStream = new TransformStream({
    transform(chunk, controller) {
      // Decode with stream: true to handle characters split across chunks
      const text = decoder.decode(chunk, { stream: true });
      const lines = (lineBuffer + text).split("\n");
      // The last element is either an empty string (if ended with \n) or a partial line
      lineBuffer = lines.pop() || "";

      for (const line of lines) {
        if (line.startsWith("data: ")) {
          const dataStr = line.slice(6).trim();
          if (dataStr && dataStr !== "[DONE]") {
            try {
              const parsed = JSON.parse(dataStr);
              if (parsed.type === "token" && parsed.content) {
                assistantContent += parsed.content;
              }
            } catch (e) {
              // ignore parse errors for partial JSON
            }
          }
        }
      }

      controller.enqueue(chunk);
    },
    async flush() {
      // Final decode to get any remaining characters
      const remaining = decoder.decode();
      if (remaining || lineBuffer) {
        const lines = (lineBuffer + remaining).split("\n");
        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const dataStr = line.slice(6).trim();
            if (dataStr && dataStr !== "[DONE]") {
              try {
                const parsed = JSON.parse(dataStr);
                if (parsed.type === "token" && parsed.content) {
                  assistantContent += parsed.content;
                }
              } catch (e) {}
            }
          }
        }
      }

      // Stream is done, save the final assistant message
      if (assistantContent) {
        await saveMessage({
          conversationId,
          role: "assistant",
          content: assistantContent,
          seq: seq + 1,
        });
      }
    },
  });

  request.signal.addEventListener("abort", () => {
    // Stop the python generation if the client disconnects
    fetch(`${agentUrl}/api/chat/${session_id}/stop`, { method: "POST" }).catch(
      console.error,
    );
  });

  const responseHeaders = new Headers(streamRes.headers);
  responseHeaders.set("x-conversation-id", conversationId);

  return new Response(streamRes.body.pipeThrough(transformStream), {
    headers: responseHeaders,
  });
}
