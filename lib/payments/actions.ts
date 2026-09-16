'use server';

import { redirect } from 'next/navigation';
// import { createCheckoutSession, createCustomerPortalSession } from './stripe';
import { withTeam } from '@/lib/auth/middleware';

// ============================================================================
// STRIPE / PAYMENT GATEWAY DISABLED
// The Stripe payment gateway is currently not active.
// Checkout and Customer Portal actions are commented out.
// ============================================================================

export const checkoutAction = withTeam(async (formData, team) => {
  /*
  const priceId = formData.get('priceId') as string;

  if (!priceId) {
    redirect('/chat');
  }

  await createCheckoutSession({ team: team, priceId });
  */
  redirect('/chat');
});

export const customerPortalAction = withTeam(async (_, team) => {
  /*
  const portalSession = await createCustomerPortalSession(team);
  redirect(portalSession.url);
  */
  redirect('/dashboard');
});

