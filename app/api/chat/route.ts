// ============================================================
// app/api/chat/route.ts
// API route that ties it all together:
//   1. Gets logged-in user
//   2. Saves user message to DB
//   3. Loads history and calls your Python LangChain agent
//   4. Saves assistant reply to DB
// ============================================================

import { NextRequest, NextResponse } from "next/server";
import { getUser } from "@/lib/db/queries"; // already in starter
import {
  createConversation,
  saveMessagePair,
  getNextSeq,
  getChatHistoryForAgent,
  updateConversationTitle,
} from "@/lib/db/chat-queries";

export async function POST(request: NextRequest) {
  // 1. Auth check — getUser() is from the starter
  const user = await getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { message, conversationId: existingId } = await request.json();

  // 2. Create new conversation or use existing
  let conversationId = existingId;
  if (!conversationId) {
    const conversation = await createConversation(user.id);
    conversationId = conversation.id;
    // Auto-title from first message (trim to 60 chars)
    await updateConversationTitle(conversationId, message.slice(0, 60));
  }

  // 3. Load history for LangChain
  const history = await getChatHistoryForAgent(conversationId);
  const seq = await getNextSeq(conversationId);

  // 4. Call your Python FastAPI agent
  const agentResponse = await fetch(process.env.AGENT_URL + "/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      user_id: user.id.toString(),
      message,
      history, // pass full prior context
    }),
  });

  if (!agentResponse.ok) {
    return NextResponse.json({ error: "Agent error" }, { status: 500 });
  }

  const { reply, tool_calls } = await agentResponse.json();

  // 5. Save both turns to DB
  await saveMessagePair({
    conversationId,
    userContent: message,
    assistantContent: reply,
    toolCalls: tool_calls ? JSON.stringify(tool_calls) : undefined,
    currentSeq: seq,
  });

  return NextResponse.json({ reply, conversationId });
}
