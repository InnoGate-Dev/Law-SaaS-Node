import { NextResponse } from 'next/server';
import { getUser } from '@/lib/db/queries';
import { getUserWithTeam } from '@/lib/db/queries';
import { createAgentToken, type SubscriptionType } from '@/lib/auth/session';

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
  const user = await getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Check team membership
  const userWithTeam = await getUserWithTeam(user.id);
  const isTeamMember = !!userWithTeam?.teamId;

  const subscriptionType = (user.subscriptionType ?? 'free') as SubscriptionType;

  const token = await createAgentToken({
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
