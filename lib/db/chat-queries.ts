// ============================================================
// ADD THIS to lib/db/queries.ts  (or create lib/db/chat-queries.ts)
// These are the functions you'll call from your API routes
// ============================================================

import { db } from "./drizzle"; // already exists in starter
import { conversations, messages } from "./schema";
import { eq, asc, desc, and, count, sql } from "drizzle-orm";

// ----------------------------------------------------------
// CONVERSATIONS
// ----------------------------------------------------------

/** Get all conversations for a user — for the sidebar list */
export async function getConversations(userId: number) {
  return db
    .select()
    .from(conversations)
    .where(eq(conversations.userId, userId))
    .orderBy(desc(conversations.updatedAt));
}

/** Create a new conversation for a user */
export async function createConversation(
  userId: number,
  title = "New conversation",
) {
  const [conversation] = await db
    .insert(conversations)
    .values({ userId, title })
    .returning();
  return conversation;
}

/** Get a single conversation by ID */
export async function getConversation(id: string) {
  const [conversation] = await db
    .select()
    .from(conversations)
    .where(eq(conversations.id, id))
    .limit(1);
  return conversation || null;
}

/** Update conversation title (auto-generate from first message) */
export async function updateConversationTitle(id: string, title: string) {
  await db.update(conversations).set({ title }).where(eq(conversations.id, id));
}

/** Delete a conversation (cascades to messages automatically) */
export async function deleteConversation(id: string, userId: number) {
  // userId check ensures a user can only delete their own conversations
  await db.delete(conversations).where(and(eq(conversations.id, id), eq(conversations.userId, userId)));
}

// ----------------------------------------------------------
// MESSAGES
// ----------------------------------------------------------

/** Get all messages in a conversation — ordered by seq */
export async function getMessages(conversationId: string) {
  return db
    .select()
    .from(messages)
    .where(eq(messages.conversationId, conversationId))
    .orderBy(asc(messages.seq));
}

/** Save a single message turn */
export async function saveMessage({
  conversationId,
  role,
  content,
  toolCalls,
  seq,
}: {
  conversationId: string;
  role: "user" | "assistant" | "tool";
  content: string;
  toolCalls?: string; // JSON string of agent tool steps
  seq: number;
}) {
  const [message] = await db
    .insert(messages)
    .values({ conversationId, role, content, toolCalls, seq })
    .returning();
  return message;
}

/** Save both user message + assistant reply in one go */
export async function saveMessagePair({
  conversationId,
  userContent,
  assistantContent,
  toolCalls,
  currentSeq,
}: {
  conversationId: string;
  userContent: string;
  assistantContent: string;
  toolCalls?: string;
  currentSeq: number;
}) {
  await db.insert(messages).values([
    {
      conversationId,
      role: "user",
      content: userContent,
      seq: currentSeq,
    },
    {
      conversationId,
      role: "assistant",
      content: assistantContent,
      toolCalls,
      seq: currentSeq + 1,
    },
  ]);
}

/** Get the next seq number for a conversation */
export async function getNextSeq(conversationId: string): Promise<number> {
  const result = await db
    .select({ seq: messages.seq })
    .from(messages)
    .where(eq(messages.conversationId, conversationId))
    .orderBy(desc(messages.seq))
    .limit(1);
  return result.length > 0 ? result[0].seq + 1 : 0;
}

/**
 * Count the number of *user* messages in a conversation.
 * Used to enforce the free-plan 10-messages-per-conversation cap.
 */
export async function countUserMessages(conversationId: string): Promise<number> {
  const [result] = await db
    .select({ total: count() })
    .from(messages)
    .where(
      and(
        eq(messages.conversationId, conversationId),
        eq(messages.role, 'user')
      )
    );
  return result?.total ?? 0;
}

// ----------------------------------------------------------
// LOAD HISTORY FOR LANGCHAIN
// Returns messages in LangChain format for memory injection
// ----------------------------------------------------------
export async function getChatHistoryForAgent(conversationId: string) {
  const msgs = await getMessages(conversationId);
  // Format that LangChain expects when passing prior history
  return msgs
    .filter((m) => m.role === "user" || m.role === "assistant")
    .map((m) => ({
      role: m.role as "user" | "assistant",
      content: m.content,
    }));
}
