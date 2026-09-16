import Stripe from 'stripe';
import { redirect } from 'next/navigation';
import { Team } from '@/lib/db/schema';
// import {
//   getTeamByStripeCustomerId,
//   getTeamMembers,
//   getUser,
//   updateTeamSubscription,
//   updateUserSubscription
// } from '@/lib/db/queries';

// ============================================================================
// STRIPE / PAYMENT GATEWAY DISABLED
// Stripe payment gateway is currently not active.
// Active Stripe SDK initialization and API calls are safely stubbed/commented out.
// ============================================================================

export const stripe = process.env.STRIPE_SECRET_KEY
  ? new Stripe(process.env.STRIPE_SECRET_KEY, {
      apiVersion: '2025-08-27.basil'
    })
  : (null as unknown as Stripe);

export async function createCheckoutSession({
  team,
  priceId
}: {
  team: Team | null;
  priceId: string;
}) {
  console.log('[Stripe:Disabled] createCheckoutSession called - payment gateway inactive');
  redirect('/chat');

  /*
  const user = await getUser();

  if (!team || !user) {
    redirect(`/sign-up?redirect=checkout&priceId=${priceId}`);
  }

  const session = await stripe.checkout.sessions.create({
    payment_method_types: ['card'],
    line_items: [
      {
        price: priceId,
        quantity: 1
      }
    ],
    mode: 'subscription',
    success_url: `${process.env.BASE_URL}/api/stripe/checkout?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${process.env.BASE_URL}/pricing`,
    customer: team.stripeCustomerId || undefined,
    client_reference_id: user.id.toString(),
    allow_promotion_codes: true,
    subscription_data: {
      trial_period_days: 14
    }
  });

  redirect(session.url!);
  */
}

export async function createCustomerPortalSession(team: Team) {
  console.log('[Stripe:Disabled] createCustomerPortalSession called - payment gateway inactive');
  return { url: `${process.env.BASE_URL || ''}/dashboard` };

  /*
  if (!team.stripeCustomerId || !team.stripeProductId) {
    console.error('Missing Stripe customer or product ID for team:', team.id);
    redirect('/pricing');
  }

  let configuration: Stripe.BillingPortal.Configuration;
  const configurations = await stripe.billingPortal.configurations.list();

  if (configurations.data.length > 0) {
    configuration = configurations.data[0];
  } else {
    const product = await stripe.products.retrieve(team.stripeProductId);
    if (!product.active) {
      throw new Error("Team's product is not active in Stripe");
    }

    const prices = await stripe.prices.list({
      product: product.id,
      active: true
    });
    if (prices.data.length === 0) {
      throw new Error("No active prices found for the team's product");
    }

    configuration = await stripe.billingPortal.configurations.create({
      business_profile: {
        headline: 'Manage your subscription'
      },
      features: {
        subscription_update: {
          enabled: true,
          default_allowed_updates: ['price', 'quantity', 'promotion_code'],
          proration_behavior: 'create_prorations',
          products: [
            {
              product: product.id,
              prices: prices.data.map((price) => price.id)
            }
          ]
        },
        subscription_cancel: {
          enabled: true,
          mode: 'at_period_end',
          cancellation_reason: {
            enabled: true,
            options: [
              'too_expensive',
              'missing_features',
              'switched_service',
              'unused',
              'other'
            ]
          }
        },
        payment_method_update: {
          enabled: true
        }
      }
    });
  }

  return stripe.billingPortal.sessions.create({
    customer: team.stripeCustomerId,
    return_url: `${process.env.BASE_URL}/dashboard`,
    configuration: configuration.id
  });
  */
}

export async function handleSubscriptionChange(
  subscription: Stripe.Subscription
) {
  console.log('[Stripe:Disabled] handleSubscriptionChange called - payment gateway inactive');
  return;

  /*
  const customerId = subscription.customer as string;
  const subscriptionId = subscription.id;
  const status = subscription.status;

  const team = await getTeamByStripeCustomerId(customerId);

  if (!team) {
    console.error('Team not found for Stripe customer:', customerId);
    return;
  }

  if (status === 'active' || status === 'trialing') {
    const plan = subscription.items.data[0]?.plan;
    const productId = plan?.product as string;
    const product = await stripe.products.retrieve(productId);
    const planName = product.name;

    await updateTeamSubscription(team.id, {
      stripeSubscriptionId: subscriptionId,
      stripeProductId: productId,
      planName: planName,
      subscriptionStatus: status
    });

    // Map Stripe product name to database subscription type
    let subscriptionType: 'free' | 'pro-individual' | 'pro-team' = 'free';
    if (planName === 'Pro-individual' || planName === 'Pro Individual' || planName === 'Plus') {
      subscriptionType = 'pro-individual';
    } else if (planName === 'Pro-team' || planName === 'Pro Team') {
      subscriptionType = 'pro-team';
    } else if (planName === 'Basic' || planName === 'Base') {
      subscriptionType = 'free';
    }

    // Update all team members
    const members = await getTeamMembers(team.id);
    await Promise.all(
      members.map((member) =>
        updateUserSubscription(member.userId, subscriptionType)
      )
    );
  } else if (status === 'canceled' || status === 'unpaid') {
    await updateTeamSubscription(team.id, {
      stripeSubscriptionId: null,
      stripeProductId: null,
      planName: null,
      subscriptionStatus: status
    });

    // Reset all team members to free
    const members = await getTeamMembers(team.id);
    await Promise.all(
      members.map((member) => updateUserSubscription(member.userId, 'free'))
    );
  }
  */
}

export async function getStripePrices() {
  // Stripe disabled: return empty array
  return [] as {
    id: string;
    productId: string;
    unitAmount: number | null;
    currency: string;
    interval?: Stripe.Price.Recurring.Interval;
    trialPeriodDays?: number | null;
  }[];

  /*
  const prices = await stripe.prices.list({
    expand: ['data.product'],
    active: true,
    type: 'recurring'
  });

  return prices.data.map((price) => ({
    id: price.id,
    productId:
      typeof price.product === 'string' ? price.product : price.product.id,
    unitAmount: price.unit_amount,
    currency: price.currency,
    interval: price.recurring?.interval,
    trialPeriodDays: price.recurring?.trial_period_days
  }));
  */
}

export async function getStripeProducts() {
  // Stripe disabled: return empty array
  return [] as {
    id: string;
    name: string;
    description: string | null;
    defaultPriceId?: string;
  }[];

  /*
  const products = await stripe.products.list({
    active: true,
    expand: ['data.default_price']
  });

  return products.data.map((product) => ({
    id: product.id,
    name: product.name,
    description: product.description,
    defaultPriceId:
      typeof product.default_price === 'string'
        ? product.default_price
        : product.default_price?.id
  }));
  */
}
