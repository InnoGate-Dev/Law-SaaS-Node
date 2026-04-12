import { compare, hash } from 'bcryptjs';
import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { NewUser } from '@/lib/db/schema';

// ── Session JWT (httpOnly cookie, server-only) ────────────────────────────────
const sessionKey = new TextEncoder().encode(process.env.AUTH_SECRET);

// ── Agent JWT (readable cookie + localStorage, forwarded to Python agent) ─────
const agentKey = new TextEncoder().encode(process.env.AGENT_JWT_SECRET);

const SALT_ROUNDS = 10;

export async function hashPassword(password: string) {
  return hash(password, SALT_ROUNDS);
}

export async function comparePasswords(
  plainTextPassword: string,
  hashedPassword: string
) {
  return compare(plainTextPassword, hashedPassword);
}

// ── Session token (server cookie, identifies user to Next.js) ────────────────

type SessionData = {
  user: { id: number };
  expires: string;
};

export async function signToken(payload: SessionData) {
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('1 day from now')
    .sign(sessionKey);
}

export async function verifyToken(input: string) {
  const { payload } = await jwtVerify(input, sessionKey, {
    algorithms: ['HS256'],
  });
  return payload as SessionData;
}

export async function getSession() {
  const session = (await cookies()).get('session')?.value;
  if (!session) return null;
  return await verifyToken(session);
}

export async function setSession(user: NewUser) {
  const expiresInOneDay = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const session: SessionData = {
    user: { id: user.id! },
    expires: expiresInOneDay.toISOString(),
  };
  const encryptedSession = await signToken(session);
  (await cookies()).set('session', encryptedSession, {
    expires: expiresInOneDay,
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
  });
}

// ── Agent JWT (forwarded to Python agent for plan enforcement) ────────────────

export type SubscriptionType = 'free' | 'pro-individual' | 'pro-team';

export type AgentTokenPayload = {
  userId: number;
  subscriptionType: SubscriptionType;
  isTeamMember: boolean;
};

/**
 * Mint a short-lived JWT that the frontend passes to the Python AI agent.
 * Signed with AGENT_JWT_SECRET (shared secret between Next.js and agent).
 */
export async function createAgentToken(payload: AgentTokenPayload): Promise<string> {
  return await new SignJWT({
    userId: payload.userId,
    subscriptionType: payload.subscriptionType,
    isTeamMember: payload.isTeamMember,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('1 day from now')
    .sign(agentKey);
}

/**
 * Verify an incoming agent JWT (used server-side when needed).
 */
export async function verifyAgentToken(token: string): Promise<AgentTokenPayload> {
  const { payload } = await jwtVerify(token, agentKey, {
    algorithms: ['HS256'],
  });
  return payload as unknown as AgentTokenPayload;
}
