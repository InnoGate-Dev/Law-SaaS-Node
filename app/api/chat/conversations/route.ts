import { NextRequest, NextResponse } from "next/server";
import { getUser } from "@/lib/db/queries";
import { getConversations, getMessages } from "@/lib/db/chat-queries";

export async function GET(request: NextRequest) {
  const user = await getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const conversationId = searchParams.get("conversationId");

  if (conversationId) {
    const messages = await getMessages(conversationId);
    return NextResponse.json({ messages });
  } else {
    const conversations = await getConversations(user.id);
    return NextResponse.json({ conversations });
  }
}
