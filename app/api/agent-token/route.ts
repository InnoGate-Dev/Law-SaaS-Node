import { NextResponse } from 'next/server';
import { getUser } from '@/lib/db/queries';
import { getUserWithTeam } from '@/lib/db/queries';
import { createAgentToken, type SubscriptionType } from '@/lib/auth/session';
import { logger } from '@/lib/logger';

/**
 * GET /api/agent-token
 *
 * Returns a signed Agent JWT for the currently authenticated user.
 * The frontend stores this in localStorage and forwards it as
 * "Authorization: Bearer <token>" on every chat request to this proxy,
 * which in turn forwards it to the Python AI agent.
 *
 * Response JSON:
 * {
 *   token:            string   — signed HS256 JWT (1-day expiry)
 *   subscriptionType: string   — "free" | "pro-individual" | "pro-team"
 *   isTeamMember:     boolean  — true if the user belongs to a team
 * }
 */
export async function GET() {
  let user;
  try {
    user = await getUser();
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    logger.error('agent-token', 'Failed to fetch user from DB', { error: message });
    return NextResponse.json(
      { error: 'Failed to retrieve user information. Please try again.' },
      { status: 500 },
    );
  }

  if (!user) {
    logger.warn('agent-token', 'Unauthorized request — no authenticated user');
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let isTeamMember = false;
  try {
    const userWithTeam = await getUserWithTeam(user.id);
    isTeamMember = !!userWithTeam?.teamId;
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    // Non-fatal: default to no team membership and log warning
    logger.warn('agent-token', 'Could not fetch team membership — defaulting to no team', {
      userId: user.id,
      error: message,
    });
  }

  const subscriptionType = (user.subscriptionType ?? 'free') as SubscriptionType;

  let token: string;
  try {
    token = await createAgentToken({
      userId: user.id,
      subscriptionType,
      isTeamMember,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    logger.error('agent-token', 'Failed to create agent JWT', {
      userId: user.id,
      error: message,
    });
    return NextResponse.json(
      { error: 'Failed to create authentication token. Please try again.' },
      { status: 500 },
    );
  }

  logger.info('agent-token', 'Agent token issued', {
    userId: user.id,
    subscriptionType,
    isTeamMember,
  });

  return NextResponse.json({
    token,
    subscriptionType,
    isTeamMember,
  });
}
