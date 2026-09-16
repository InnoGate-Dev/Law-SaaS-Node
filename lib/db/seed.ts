// import { stripe } from '../payments/stripe';
import { db } from './drizzle';
import { users, teams, teamMembers } from './schema';
import { hashPassword } from '@/lib/auth/session';

/* STRIPE DISABLED: Stripe product creation during seed commented out
async function createStripeProducts() {
  console.log('Creating Stripe products and prices...');

  const basicProduct = await stripe.products.create({
    name: 'Basic',
    description: 'Basic subscription plan',
  });

  await stripe.prices.create({
    product: basicProduct.id,
    unit_amount: 0, // Free
    currency: 'usd',
    recurring: {
      interval: 'month',
    },
  });

  const plusProduct = await stripe.products.create({
    name: 'Pro-individual',
    description: 'Pro-individual subscription plan',
  });

  await stripe.prices.create({
    product: plusProduct.id,
    unit_amount: 300, // $3 in cents
    currency: 'usd',
    recurring: {
      interval: 'month',
      trial_period_days: 7,
    },
  });

  const teamProduct = await stripe.products.create({
    name: 'Pro-team',
    description: 'Pro-team subscription plan',
  });

  await stripe.prices.create({
    product: teamProduct.id,
    unit_amount: 1000, // $10 in cents
    currency: 'usd',
    recurring: {
      interval: 'month',
      trial_period_days: 7,
    },
  });

  console.log('Stripe products and prices created successfully.');
}
*/

async function seed() {
  const email = 'test@test.com';
  const password = 'admin123';
  const passwordHash = await hashPassword(password);

  const [user] = await db
    .insert(users)
    .values([
      {
        email: email,
        passwordHash: passwordHash,
        role: "owner",
      },
    ])
    .returning();

  console.log('Initial user created.');

  const [team] = await db
    .insert(teams)
    .values({
      name: 'Test Team',
    })
    .returning();

  await db.insert(teamMembers).values({
    teamId: team.id,
    userId: user.id,
    role: 'owner',
  });

  // STRIPE DISABLED:
  // await createStripeProducts();
}

seed()
  .catch((error) => {
    console.error('Seed process failed:', error);
    process.exit(1);
  })
  .finally(() => {
    console.log('Seed process finished. Exiting...');
    process.exit(0);
  });
