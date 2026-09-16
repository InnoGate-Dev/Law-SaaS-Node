'use server';

import { z } from 'zod';
import crypto from 'node:crypto';
import { and, eq, gt, sql } from 'drizzle-orm';
import { Resend } from 'resend';
import { db } from '@/lib/db/drizzle';
import {
  User,
  users,
  teams,
  teamMembers,
  activityLogs,
  type NewUser,
  type NewTeam,
  type NewTeamMember,
  type NewActivityLog,
  ActivityType,
  invitations,
  passwordResetTokens,
  type NewPasswordResetToken
} from '@/lib/db/schema';
import { comparePasswords, hashPassword, setSession, createAgentToken, type SubscriptionType } from '@/lib/auth/session';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
// import { createCheckoutSession } from '@/lib/payments/stripe';
import { getUser, getUserWithTeam, countTeamMembers, updateUserSubscription } from '@/lib/db/queries';
import {
  validatedAction,
  validatedActionWithUser
} from '@/lib/auth/middleware';

async function logActivity(
  teamId: number | null | undefined,
  userId: number,
  type: ActivityType,
  ipAddress?: string
) {
  if (teamId === null || teamId === undefined) {
    return;
  }
  const newActivity: NewActivityLog = {
    teamId,
    userId,
    action: type,
    ipAddress: ipAddress || ''
  };
  await db.insert(activityLogs).values(newActivity);
}

const signInSchema = z.object({
  email: z.string().email().min(3).max(255),
  password: z.string().min(8).max(100)
});

export const signIn = validatedAction(signInSchema, async (data, formData) => {
  const { email, password } = data;
  console.log(`[AUTH:signIn] ── Sign-in attempt for email="${email}"`);

  const userWithTeam = await db
    .select({
      user: users,
      team: teams
    })
    .from(users)
    .leftJoin(teamMembers, eq(users.id, teamMembers.userId))
    .leftJoin(teams, eq(teamMembers.teamId, teams.id))
    .where(eq(users.email, email))
    .limit(1);

  if (userWithTeam.length === 0) {
    console.warn(`[AUTH:signIn] ✗ No user found for email="${email}" — returning invalid-credentials error`);
    return {
      error: 'Invalid email or password. Please try again.',
      email,
      password
    };
  }

  const { user: foundUser, team: foundTeam } = userWithTeam[0];
  console.log(`[AUTH:signIn] ✓ User found: id=${foundUser.id}, role="${foundUser.role}", subscriptionType="${foundUser.subscriptionType ?? 'free'}", teamId=${foundTeam?.id ?? 'none'}`);

  const isPasswordValid = await comparePasswords(
    password,
    foundUser.passwordHash
  );

  if (!isPasswordValid) {
    console.warn(`[AUTH:signIn] ✗ Password mismatch for userId=${foundUser.id} (email="${email}")`);
    return {
      error: 'Invalid email or password. Please try again.',
      email,
      password
    };
  }
  console.log(`[AUTH:signIn] ✓ Password verified for userId=${foundUser.id}`);

  // Mint an Agent JWT carrying subscription + team context
  const isTeamMember = !!foundTeam;
  const subscriptionType = (foundUser.subscriptionType ?? 'free') as SubscriptionType;
  console.log(`[AUTH:signIn] Minting agent token — userId=${foundUser.id}, subscriptionType="${subscriptionType}", isTeamMember=${isTeamMember}`);
  const agentToken = await createAgentToken({
    userId: foundUser.id,
    subscriptionType,
    isTeamMember,
  });
  console.log(`[AUTH:signIn] ✓ Agent token minted (length=${agentToken.length})`);

  const expiresInOneDay = new Date(Date.now() + 24 * 60 * 60 * 1000);

  console.log(`[AUTH:signIn] Setting session and logging SIGN_IN activity for userId=${foundUser.id}, teamId=${foundTeam?.id ?? 'none'}`);
  await Promise.all([
    setSession(foundUser),
    logActivity(foundTeam?.id, foundUser.id, ActivityType.SIGN_IN)
  ]);
  console.log(`[AUTH:signIn] ✓ Session + activity logged`);

  // Set Agent JWT in a JS-readable cookie (non-httpOnly) so the chat page
  // can grab it and forward it to the Python agent
  (await cookies()).set('agent_token', agentToken, {
    expires: expiresInOneDay,
    httpOnly: false,   // intentionally readable from client JS
    secure: true,
    sameSite: 'lax',
  });
  console.log(`[AUTH:signIn] ✓ "agent_token" cookie set, expires=${expiresInOneDay.toISOString()}`);

  const redirectTo = formData.get('redirect') as string | null;
  console.log(`[AUTH:signIn] redirect param="${redirectTo ?? 'none'}", priceId="${formData.get('priceId') ?? 'none'}"`);
  /* STRIPE DISABLED: Redirect to checkout commented out
  if (redirectTo === 'checkout') {
    const priceId = formData.get('priceId') as string;
    console.log(`[AUTH:signIn] → Redirecting to Stripe checkout for priceId="${priceId}"`);
    return createCheckoutSession({ team: foundTeam, priceId });
  }
  */

  console.log(`[AUTH:signIn] ✓ Sign-in complete — redirecting to /chat`);
  redirect('/chat');
});

const signUpSchema = z
  .object({
    name: z.string().min(1, 'Name is required').max(100),
    email: z.string().email(),
    password: z.string().min(8),
    confirmPassword: z.string().min(8),
    agreedToTerms: z.boolean().or(z.string().transform((v) => v === 'on')).refine((v) => v === true, {
      message: 'You must agree to the terms and conditions',
    }),
    inviteId: z.string().optional()
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ['confirmPassword']
  });

export const signUp = validatedAction(signUpSchema, async (data, formData) => {
  const { name, email, password, inviteId } = data;
  console.log(`[AUTH:signUp] ── Sign-up attempt: name="${name}", email="${email}", inviteId=${inviteId ?? 'none'}`);

  const existingUser = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (existingUser.length > 0) {
    console.warn(`[AUTH:signUp] ✗ Email already registered: "${email}" (userId=${existingUser[0].id})`);
    return {
      error: 'Failed to create user. Please try again.',
      email,
      password,
      name
    };
  }
  console.log(`[AUTH:signUp] ✓ Email is available: "${email}"`);

  const passwordHash = await hashPassword(password);
  console.log(`[AUTH:signUp] ✓ Password hashed`);

  const newUser: NewUser = {
    name,
    email,
    passwordHash,
    role: 'user' // Default role, will be overridden if there's an invitation
  };

  console.log(`[AUTH:signUp] Inserting new user into DB...`);
  const [createdUser] = await db.insert(users).values(newUser).returning();

  if (!createdUser) {
    console.error(`[AUTH:signUp] ✗ DB insert returned no user for email="${email}"`);
    return {
      error: 'Failed to create user. Please try again.',
      email,
      password,
      name
    };
  }
  console.log(`[AUTH:signUp] ✓ User created: id=${createdUser.id}, role="${createdUser.role}"`);

  let teamId: number;
  let userRole: string;
  let createdTeam: typeof teams.$inferSelect | null = null;

  if (inviteId) {
    console.log(`[AUTH:signUp] Invite flow — looking up invitation id=${inviteId} for email="${email}"`);
    // Check if there's a valid invitation
    const [invitation] = await db
      .select()
      .from(invitations)
      .where(
        and(
          eq(invitations.id, parseInt(inviteId)),
          eq(invitations.email, email),
          eq(invitations.status, 'pending')
        )
      )
      .limit(1);

    if (invitation) {
      console.log(`[AUTH:signUp] ✓ Valid invitation found: id=${invitation.id}, teamId=${invitation.teamId}, role="${invitation.role}"`);
      teamId = invitation.teamId;
      userRole = invitation.role;

      await db
        .update(invitations)
        .set({ status: 'accepted' })
        .where(eq(invitations.id, invitation.id));
      console.log(`[AUTH:signUp] ✓ Invitation id=${invitation.id} marked as accepted`);

      await logActivity(teamId, createdUser.id, ActivityType.ACCEPT_INVITATION);

      // Upgrade the joining member to pro-team automatically
      console.log(`[AUTH:signUp] Upgrading userId=${createdUser.id} to pro-team subscription`);
      await updateUserSubscription(createdUser.id, 'pro-team');
      console.log(`[AUTH:signUp] ✓ Subscription upgraded to pro-team`);

      [createdTeam] = await db
        .select()
        .from(teams)
        .where(eq(teams.id, teamId))
        .limit(1);
      console.log(`[AUTH:signUp] ✓ Joined team: id=${createdTeam?.id}, name="${createdTeam?.name}"`);
    } else {
      console.warn(`[AUTH:signUp] ✗ No valid pending invitation found for inviteId=${inviteId}, email="${email}"`);
      return { error: 'Invalid or expired invitation.', email, password, name };
    }
  } else {
    // Create a new team if there's no invitation
    const newTeam: NewTeam = {
      name: `${email}'s Team`
    };
    console.log(`[AUTH:signUp] No invite — creating new team: "${newTeam.name}"`);

    [createdTeam] = await db.insert(teams).values(newTeam).returning();

    if (!createdTeam) {
      console.error(`[AUTH:signUp] ✗ Failed to create team for email="${email}"`);
      return {
        error: 'Failed to create team. Please try again.',
        email,
        password,
        name
      };
    }

    teamId = createdTeam.id;
    userRole = 'user';
    console.log(`[AUTH:signUp] ✓ Team created: id=${teamId}, name="${createdTeam.name}"`);

    await logActivity(teamId, createdUser.id, ActivityType.CREATE_TEAM);
    console.log(`[AUTH:signUp] ✓ CREATE_TEAM activity logged`);
  }

  const newTeamMember: NewTeamMember = {
    userId: createdUser.id,
    teamId: teamId,
    role: userRole
  };
  console.log(`[AUTH:signUp] Adding userId=${createdUser.id} to teamId=${teamId} as role="${userRole}"`);

  await Promise.all([
    db.insert(teamMembers).values(newTeamMember),
    logActivity(teamId, createdUser.id, ActivityType.SIGN_UP),
    setSession(createdUser)
  ]);
  console.log(`[AUTH:signUp] ✓ Team member inserted, SIGN_UP activity logged, session set`);

  const redirectTo = formData.get('redirect') as string | null;
  console.log(`[AUTH:signUp] redirect param="${redirectTo ?? 'none'}", priceId="${formData.get('priceId') ?? 'none'}"`);
  /* STRIPE DISABLED: Redirect to checkout commented out
  if (redirectTo === 'checkout') {
    const priceId = formData.get('priceId') as string;
    console.log(`[AUTH:signUp] → Redirecting to Stripe checkout for priceId="${priceId}"`);
    return createCheckoutSession({ team: createdTeam, priceId });
  }
  */

  console.log(`[AUTH:signUp] ✓ Sign-up complete — redirecting to /chat?signup=true`);
  redirect('/chat?signup=true');
});

export async function signOut() {
  const user = (await getUser()) as User;
  const userWithTeam = await getUserWithTeam(user.id);
  await logActivity(userWithTeam?.teamId, user.id, ActivityType.SIGN_OUT);
  const cookieStore = await cookies();
  cookieStore.delete('session');
  cookieStore.delete('agent_token'); // Remove agent JWT on sign-out
}

const updatePasswordSchema = z.object({
  currentPassword: z.string().min(8).max(100),
  newPassword: z.string().min(8).max(100),
  confirmPassword: z.string().min(8).max(100)
});

export const updatePassword = validatedActionWithUser(
  updatePasswordSchema,
  async (data, _, user) => {
    const { currentPassword, newPassword, confirmPassword } = data;

    const isPasswordValid = await comparePasswords(
      currentPassword,
      user.passwordHash
    );

    if (!isPasswordValid) {
      return {
        currentPassword,
        newPassword,
        confirmPassword,
        error: 'Current password is incorrect.'
      };
    }

    if (currentPassword === newPassword) {
      return {
        currentPassword,
        newPassword,
        confirmPassword,
        error: 'New password must be different from the current password.'
      };
    }

    if (confirmPassword !== newPassword) {
      return {
        currentPassword,
        newPassword,
        confirmPassword,
        error: 'New password and confirmation password do not match.'
      };
    }

    const newPasswordHash = await hashPassword(newPassword);
    const userWithTeam = await getUserWithTeam(user.id);

    await Promise.all([
      db
        .update(users)
        .set({ passwordHash: newPasswordHash })
        .where(eq(users.id, user.id)),
      logActivity(userWithTeam?.teamId, user.id, ActivityType.UPDATE_PASSWORD)
    ]);

    return {
      success: 'Password updated successfully.'
    };
  }
);

const deleteAccountSchema = z.object({
  password: z.string().min(8).max(100)
});

export const deleteAccount = validatedActionWithUser(
  deleteAccountSchema,
  async (data, _, user) => {
    const { password } = data;

    const isPasswordValid = await comparePasswords(password, user.passwordHash);
    if (!isPasswordValid) {
      return {
        password,
        error: 'Incorrect password. Account deletion failed.'
      };
    }

    const userWithTeam = await getUserWithTeam(user.id);

    await logActivity(
      userWithTeam?.teamId,
      user.id,
      ActivityType.DELETE_ACCOUNT
    );

    // Soft delete
    await db
      .update(users)
      .set({
        deletedAt: sql`CURRENT_TIMESTAMP`,
        email: sql`CONCAT(email, '-', id, '-deleted')` // Ensure email uniqueness
      })
      .where(eq(users.id, user.id));

    if (userWithTeam?.teamId) {
      await db
        .delete(teamMembers)
        .where(
          and(
            eq(teamMembers.userId, user.id),
            eq(teamMembers.teamId, userWithTeam.teamId)
          )
        );
    }

    (await cookies()).delete('session');
    redirect('/sign-in');
  }
);

const updateAccountSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  email: z.string().email('Invalid email address')
});

export const updateAccount = validatedActionWithUser(
  updateAccountSchema,
  async (data, _, user) => {
    const { name, email } = data;
    const userWithTeam = await getUserWithTeam(user.id);

    await Promise.all([
      db.update(users).set({ name, email }).where(eq(users.id, user.id)),
      logActivity(userWithTeam?.teamId, user.id, ActivityType.UPDATE_ACCOUNT)
    ]);

    return { name, success: 'Account updated successfully.' };
  }
);

const removeTeamMemberSchema = z.object({
  memberId: z.number()
});

export const removeTeamMember = validatedActionWithUser(
  removeTeamMemberSchema,
  async (data, _, user) => {
    const { memberId } = data;
    const userWithTeam = await getUserWithTeam(user.id);

    if (!userWithTeam?.teamId) {
      return { error: 'User is not part of a team' };
    }

    // Find the team member record to get the userId before deletion
    const [memberRecord] = await db
      .select()
      .from(teamMembers)
      .where(
        and(
          eq(teamMembers.id, memberId),
          eq(teamMembers.teamId, userWithTeam.teamId)
        )
      )
      .limit(1);

    if (!memberRecord) {
      return { error: 'Team member not found' };
    }

    // Prevent removing yourself if you are the only owner
    if (memberRecord.userId === user.id) {
      return { error: 'You cannot remove yourself from the team.' };
    }

    await db
      .delete(teamMembers)
      .where(
        and(
          eq(teamMembers.id, memberId),
          eq(teamMembers.teamId, userWithTeam.teamId)
        )
      );

    // Downgrade removed member back to free plan
    await updateUserSubscription(memberRecord.userId, 'free');

    await logActivity(
      userWithTeam.teamId,
      user.id,
      ActivityType.REMOVE_TEAM_MEMBER
    );

    return { success: 'Team member removed successfully' };
  }
);

const inviteTeamMemberSchema = z.object({
  email: z.string().email('Invalid email address'),
  role: z.enum(['member', 'owner'])
});

export const inviteTeamMember = validatedActionWithUser(
  inviteTeamMemberSchema,
  async (data, _, user) => {
    const { email, role } = data;
    const userWithTeam = await getUserWithTeam(user.id);

    if (!userWithTeam?.teamId) {
      return { error: 'User is not part of a team' };
    }

    // ── Subscription gate: only Pro Team subscribers can invite members ────
    const currentUser = await db
      .select({ subscriptionType: users.subscriptionType })
      .from(users)
      .where(eq(users.id, user.id))
      .limit(1);

    if (!currentUser[0] || currentUser[0].subscriptionType !== 'pro-team') {
      return {
        error:
          'Only Pro Team subscribers can invite team members. Please upgrade your plan.'
      };
    }

    // ── Team member cap: max 5 members (including the owner) ──────────────
    const memberCount = await countTeamMembers(userWithTeam.teamId);
    if (memberCount >= 5) {
      return {
        error:
          'Your team has reached the maximum of 5 members. Remove a member before adding another.'
      };
    }

    const existingMember = await db
      .select()
      .from(users)
      .leftJoin(teamMembers, eq(users.id, teamMembers.userId))
      .where(
        and(eq(users.email, email), eq(teamMembers.teamId, userWithTeam.teamId))
      )
      .limit(1);

    if (existingMember.length > 0) {
      return { error: 'User is already a member of this team' };
    }

    // Check if there's an existing invitation
    const existingInvitation = await db
      .select()
      .from(invitations)
      .where(
        and(
          eq(invitations.email, email),
          eq(invitations.teamId, userWithTeam.teamId),
          eq(invitations.status, 'pending')
        )
      )
      .limit(1);

    if (existingInvitation.length > 0) {
      return { error: 'An invitation has already been sent to this email' };
    }

    // Create a new invitation
    await db.insert(invitations).values({
      teamId: userWithTeam.teamId,
      email,
      role,
      invitedBy: user.id,
      status: 'pending'
    });

    await logActivity(
      userWithTeam.teamId,
      user.id,
      ActivityType.INVITE_TEAM_MEMBER
    );

    // TODO: Send invitation email and include ?inviteId={id} to sign-up URL
    // await sendInvitationEmail(email, userWithTeam.team.name, role)

    return { success: 'Invitation sent successfully' };
  }
);

const forgotPasswordSchema = z.object({
  email: z.string().email('Invalid email address')
});

export const forgotPassword = validatedAction(
  forgotPasswordSchema,
  async (data) => {
    const { email } = data;

    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (!user) {
      // Return success even if user not found to prevent email enumeration
      return { success: 'If an account exists with that email, a reset link has been sent.' };
    }

    const token = Buffer.from(crypto.webcrypto.getRandomValues(new Uint8Array(32))).toString('hex');
    const expiresAt = new Date(Date.now() + 3600000); // 1 hour from now

    await db.insert(passwordResetTokens).values({
      userId: user.id,
      token,
      expiresAt
    });

    // In a real app, send an email here. For now, log the link.
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || process.env.BASE_URL || 'http://localhost:3000';
    const resetLink = `${baseUrl}/reset-password?token=${token}`;
    console.log(`Password reset link for ${email}: ${resetLink}`);

    return { success: 'If an account exists with that email, a reset link has been sent.' };
  }
);

const resetPasswordSchema = z
  .object({
    token: z.string(),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string().min(8)
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ['confirmPassword']
  });

export const resetPassword = validatedAction(
  resetPasswordSchema,
  async (data) => {
    const { token, password } = data;

    const [resetToken] = await db
      .select()
      .from(passwordResetTokens)
      .where(eq(passwordResetTokens.token, token))
      .limit(1);

    if (!resetToken || resetToken.expiresAt < new Date()) {
      return { error: 'Invalid or expired reset token.' };
    }

    const passwordHash = await hashPassword(password);

    await db.transaction(async (tx) => {
      await tx
        .update(users)
        .set({ passwordHash })
        .where(eq(users.id, resetToken.userId));

      await tx
        .delete(passwordResetTokens)
        .where(eq(passwordResetTokens.id, resetToken.id));
    });

    return { success: 'Password reset successfully. You can now sign in.' };
  }
);

const resend = new Resend(process.env.RESEND_API_KEY);

// ── Action: Request reset (sends email via Resend) ───────────────
export async function requestPasswordReset(formData: FormData) {
  const email = formData.get('email') as string;

  const user = await db.query.users.findFirst({
    where: eq(users.email, email),
  });

  // Always return success to prevent email enumeration
  if (!user) return { success: true };

  // Generate a secure token
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 1000 * 60 * 60); // 1 hour

  // Delete any existing tokens for this user
  await db.delete(passwordResetTokens)
    .where(eq(passwordResetTokens.userId, user.id));

  await db.insert(passwordResetTokens).values({
    userId: user.id,
    token,
    expiresAt,
  });

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || process.env.BASE_URL || 'http://localhost:3000';
  const resetUrl = `${baseUrl}/reset-password?token=${token}`;

  const userName = user.name ?? 'there';

  const emailHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Reset your Nithi AI password</title>
</head>
<body style="margin:0;padding:0;background-color:#0f0f11;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Oxygen,Ubuntu,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#0f0f11;padding:40px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#18181b;border-radius:16px;overflow:hidden;border:1px solid #27272a;">

          <!-- Header / Brand bar -->
          <tr>
            <td style="background:linear-gradient(135deg,#f59e0b 0%,#d97706 100%);padding:32px 40px;text-align:center;">
              <p style="margin:0;font-size:28px;font-weight:800;color:#0f0f11;letter-spacing:-0.5px;">Nithi AI</p>
              <p style="margin:6px 0 0;font-size:13px;font-weight:500;color:#1c1917;opacity:0.75;letter-spacing:0.5px;text-transform:uppercase;">Your intelligent legal assistant</p>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:40px 40px 32px;">
              <p style="margin:0 0 8px;font-size:22px;font-weight:700;color:#fafafa;">Hi ${userName},</p>
              <p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#a1a1aa;">
                We received a request to reset the password for your Nithi AI account. Click the button below to choose a new password. This link is valid for <strong style="color:#f59e0b;">1 hour</strong>.
              </p>

              <!-- CTA Button -->
              <table role="presentation" cellspacing="0" cellpadding="0" style="margin:0 auto 32px;">
                <tr>
                  <td style="border-radius:9999px;background:linear-gradient(135deg,#f59e0b 0%,#d97706 100%);">
                    <a href="${resetUrl}"
                       target="_blank"
                       style="display:inline-block;padding:14px 36px;font-size:15px;font-weight:700;color:#0f0f11;text-decoration:none;border-radius:9999px;letter-spacing:0.2px;">
                      Reset my password
                    </a>
                  </td>
                </tr>
              </table>

              <!-- Divider -->
              <hr style="border:none;border-top:1px solid #27272a;margin:0 0 24px;" />

              <!-- Plain-link fallback -->
              <p style="margin:0 0 8px;font-size:13px;color:#71717a;">If the button doesn't work, copy and paste this link into your browser:</p>
              <p style="margin:0 0 24px;font-size:12px;word-break:break-all;">
                <a href="${resetUrl}" style="color:#f59e0b;text-decoration:underline;">${resetUrl}</a>
              </p>

              <!-- Security notice -->
              <table role="presentation" cellspacing="0" cellpadding="0" style="width:100%;background-color:#27272a;border-radius:10px;margin-bottom:0;">
                <tr>
                  <td style="padding:16px 20px;">
                    <p style="margin:0 0 4px;font-size:13px;font-weight:600;color:#fafafa;">🔒 Didn't request this?</p>
                    <p style="margin:0;font-size:13px;line-height:1.5;color:#a1a1aa;">
                      If you didn't ask to reset your password, you can safely ignore this email. Your password will not change and your account remains secure.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:24px 40px;border-top:1px solid #27272a;text-align:center;">
              <p style="margin:0 0 8px;font-size:12px;color:#52525b;">
                This email was sent by <strong style="color:#71717a;">Nithi AI</strong> · noreply@nithiai.lk
              </p>
              <p style="margin:0;font-size:11px;color:#3f3f46;">
                © ${new Date().getFullYear()} Nithi AI. All rights reserved.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  await resend.emails.send({
    from: 'Nithi AI <noreply@nithiai.lk>',
    to: email,
    subject: 'Reset your Nithi AI password',
    html: emailHtml,
  });

  return { success: true };
}