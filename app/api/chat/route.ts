// ============================================================
// app/api/chat/route.ts
// API route that ties it all together:
//   1. Gets logged-in user
//   2. Saves user message to DB
//   3. Loads history and calls your Python LangChain agent
//   4. Saves assistant reply to DB
// ============================================================

import { NextRequest, NextResponse } from "next/server";
import { getUser } from "@/lib/db/queries";
import {
  createConversation,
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

  const { message, conversationId: existingId } = await request.json();

  let conversationId = existingId;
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
    seq 
  });

  const agentUrl = process.env.AGENT_URL || "http://127.0.0.1:8000";

  // 1. Start agent session
  const startRes = await fetch(`${agentUrl}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      message,
      session_id: conversationId,
      history,
    }),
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

  const transformStream = new TransformStream({
    transform(chunk, controller) {
      const text = new TextDecoder().decode(chunk);
      const lines = text.split('\n');
      
      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const dataStr = line.slice(6).trim();
          if (dataStr && dataStr !== '[DONE]') {
            try {
              const parsed = JSON.parse(dataStr);
              if (parsed.type === 'token' && parsed.content) {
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
      // Stream is done, save the final assistant message
      if (assistantContent) {
        await saveMessage({
          conversationId,
          role: "assistant",
          content: assistantContent,
          seq: seq + 1,
        });
      }
    }
  });

  request.signal.addEventListener("abort", () => {
    // Stop the python generation if the client disconnects
    fetch(`${agentUrl}/api/chat/${session_id}/stop`, { method: "POST" }).catch(console.error);
  });

  const responseHeaders = new Headers(streamRes.headers);
  responseHeaders.set("x-conversation-id", conversationId);

  return new Response(streamRes.body.pipeThrough(transformStream), {
    headers: responseHeaders,
  });
}
