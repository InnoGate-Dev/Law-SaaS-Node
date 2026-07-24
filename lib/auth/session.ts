import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import bcrypt from 'bcryptjs';
import type { User } from '@/lib/db/schema';

// ── Types ────────────────────────────────────────────────────────────────────

export type SubscriptionType = 'free' | 'pro-individual' | 'pro-team';

export interface SessionPayload {
  user: {
    id: number;
  };
  expires: string;
}

export interface AgentTokenPayload {
  userId: number;
  subscriptionType: SubscriptionType;
  isTeamMember: boolean;
}

// ── Secrets ──────────────────────────────────────────────────────────────────

function getSessionSecret(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret) {
    throw new Error('AUTH_SECRET environment variable is not set');
  }
  return new TextEncoder().encode(secret);
}

function getAgentSecret(): Uint8Array {
  const secret = process.env.AGENT_JWT_SECRET ?? process.env.AUTH_SECRET;
  if (!secret) {
    throw new Error('AGENT_JWT_SECRET (or AUTH_SECRET) environment variable is not set');
  }
  return new TextEncoder().encode(secret);
}

// ── Session JWT (httpOnly cookie) ─────────────────────────────────────────────

/**
 * Sign a session JWT containing the user id and an expiry timestamp.
 * Used both when creating a new session and when refreshing it in middleware.
 */
export async function signToken(payload: SessionPayload): Promise<string> {
  return new SignJWT(payload as unknown as Record<string, unknown>)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('1d')
    .sign(getSessionSecret());
}

/**
 * Verify a session JWT and return its payload.
 * Throws if the token is invalid or expired.
 */
export async function verifyToken(token: string): Promise<SessionPayload> {
  const { payload } = await jwtVerify(token, getSessionSecret(), {
    algorithms: ['HS256'],
  });
  return payload as unknown as SessionPayload;
}

/**
 * Create a signed session JWT for `user`, set it as an httpOnly cookie,
 * and return the raw token string.
 */
export async function setSession(user: User): Promise<string> {
  const expiresInOneDay = new Date(Date.now() + 24 * 60 * 60 * 1000);

  const session: SessionPayload = {
    user: { id: user.id },
    expires: expiresInOneDay.toISOString(),
  };

  const encryptedSession = await signToken(session);

  (await cookies()).set('session', encryptedSession, {
    expires: expiresInOneDay,
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
  });

  return encryptedSession;
}

// ── Agent JWT (forwarded to the Python AI agent) ──────────────────────────────

/**
 * Mint a short-lived HS256 JWT that the frontend forwards to the Python AI
 * agent as `Authorization: Bearer <token>`.  Carries the user's subscription
 * tier so the agent can enforce rate-limits without a DB round-trip.
 */
export async function createAgentToken(payload: AgentTokenPayload): Promise<string> {
  return new SignJWT(payload as unknown as Record<string, unknown>)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('1d')
    .sign(getAgentSecret());
}

// ── Password utilities ────────────────────────────────────────────────────────

const SALT_ROUNDS = 10;

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

export async function comparePasswords(
  plaintext: string,
  hash: string | null
): Promise<boolean> {
  if (!hash) return false;
  return bcrypt.compare(plaintext, hash);
}
