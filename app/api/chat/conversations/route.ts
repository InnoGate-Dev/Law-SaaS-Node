import { NextRequest, NextResponse } from "next/server";
import { getUser } from "@/lib/db/queries";
import { getConversations, getMessages, deleteConversation } from "@/lib/db/chat-queries";
import { logger } from "@/lib/logger";

export async function GET(request: NextRequest) {
  let user;
  try {
    user = await getUser();
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    logger.error("conversations", "Failed to fetch user", { error: message });
    return NextResponse.json(
      { error: "Failed to retrieve user information." },
      { status: 500 },
    );
  }

  if (!user) {
    logger.warn("conversations", "Unauthorized GET request");
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const conversationId = searchParams.get("conversationId");

  if (conversationId) {
    try {
      const messages = await getMessages(conversationId);
      logger.info("conversations", "Fetched messages", {
        userId: user.id,
        conversationId,
        count: messages.length,
      });
      return NextResponse.json({ messages });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      logger.error("conversations", "Failed to fetch messages", {
        userId: user.id,
        conversationId,
        error: message,
      });
      return NextResponse.json(
        { error: "Failed to retrieve messages. Please try again." },
        { status: 500 },
      );
    }
  } else {
    try {
      const conversations = await getConversations(user.id);
      logger.info("conversations", "Fetched conversation list", {
        userId: user.id,
        count: conversations.length,
      });
      return NextResponse.json({ conversations });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      logger.error("conversations", "Failed to fetch conversations", {
        userId: user.id,
        error: message,
      });
      return NextResponse.json(
        { error: "Failed to retrieve conversations. Please try again." },
        { status: 500 },
      );
    }
  }
}

export async function DELETE(request: NextRequest) {
  let user;
  try {
    user = await getUser();
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    logger.error("conversations", "Failed to fetch user for DELETE", { error: message });
    return NextResponse.json(
      { error: "Failed to retrieve user information." },
      { status: 500 },
    );
  }

  if (!user) {
    logger.warn("conversations", "Unauthorized DELETE request");
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const conversationId = searchParams.get("conversationId");

  if (!conversationId) {
    return NextResponse.json({ error: "Missing conversationId" }, { status: 400 });
  }

  try {
    await deleteConversation(conversationId, user.id);
    logger.info("conversations", "Conversation deleted", {
      userId: user.id,
      conversationId,
    });
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    logger.error("conversations", "Failed to delete conversation", {
      userId: user.id,
      conversationId,
      error: message,
    });
    return NextResponse.json(
      { error: "Failed to delete conversation. Please try again." },
      { status: 500 },
    );
  }
}
