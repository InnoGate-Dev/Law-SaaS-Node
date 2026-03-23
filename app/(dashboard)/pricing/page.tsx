import { checkoutAction } from '@/lib/payments/actions';
import { Check } from 'lucide-react';
import { getStripePrices, getStripeProducts } from '@/lib/payments/stripe';
import { SubmitButton } from './submit-button';

// Prices are fresh for one hour max
export const revalidate = 3600;

export default async function PricingPage() {
  const [prices, products] = await Promise.all([
    getStripePrices(),
    getStripeProducts(),
  ]);

  const basePlan = products.find((product) => product.name === 'Base');
  const plusPlan = products.find((product) => product.name === 'Pro-individual');
  const proPlan_team = products.find((product) => product.name === 'Pro-team'); 
  const proPlan_enterprise = products.find((product) => product.name === 'Pro-enterprise');

  const basePrice = prices.find((price) => price.productId === basePlan?.id);
  const plusPrice = prices.find((price) => price.productId === plusPlan?.id);
  const proPlan_teamPrice = prices.find((price) => price.productId === proPlan_team?.id);
  const proPlan_enterprisePrice = prices.find((price) => price.productId === proPlan_enterprise?.id);

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
      <div className="text-center max-w-3xl mx-auto mb-16">
        <h1 className="text-4xl font-bold text-foreground mb-4">
          Simple, Transparent Pricing for Legal Professionals
        </h1>
        <p className="text-lg text-muted-foreground">
          Choose the right plan to access Sri Lankan statutes, precedents, and AI-powered legal analysis.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <PricingCard
          name={basePlan?.name || 'Base'}
          price={basePrice?.unitAmount || 800}
          interval={basePrice?.interval || 'month'}
          trialDays={basePrice?.trialPeriodDays || 7}
          features={[
            'Basic Statutes Search',
            'Standard AI Model',
            'Email Support',
          ]}
          priceId={basePrice?.id}
        />
        <PricingCard
          name={plusPlan?.name || 'Pro-individual'}
          price={plusPrice?.unitAmount || 1900}
          interval={plusPrice?.interval || 'month'}
          trialDays={plusPrice?.trialPeriodDays || 7}
          features={[
            'Everything in Base, plus:',
            'Case Law Analysis',
            'Advanced AI Model',
            'Priority Support',
          ]}
          priceId={plusPrice?.id}
          isPopular={true}
        />
        <PricingCard
          name={proPlan_team?.name || 'Pro-team'}
          price={proPlan_teamPrice?.unitAmount || 4900}
          interval={proPlan_teamPrice?.interval || 'month'}
          trialDays={proPlan_teamPrice?.trialPeriodDays || 7}
          features={[
            'Everything in Pro-individual, plus:',
            'Shared Workspaces',
            'Team Collaboration',
            'Admin Dashboard',
          ]}
          priceId={proPlan_teamPrice?.id}
        />
        <PricingCard
          name={proPlan_enterprise?.name || 'Pro-enterprise'}
          price={proPlan_enterprisePrice?.unitAmount || 19900}
          interval={proPlan_enterprisePrice?.interval || 'month'}
          trialDays={proPlan_enterprisePrice?.trialPeriodDays || 7}
          features={[
            'Custom Integrations',
            'Dedicated Account Manager',
            'Custom AI Fine-Tuning',
            'SLA',
          ]}
          priceId={proPlan_enterprisePrice?.id}
          isCustom={true}
        />
      </div>
    </main>
  );
}

function PricingCard({
  name,
  price,
  interval,
  trialDays,
  features,
  priceId,
  isPopular = false,
  isCustom = false,
}: {
  name: string;
  price: number;
  interval: string;
  trialDays: number;
  features: string[];
  priceId?: string;
  isPopular?: boolean;
  isCustom?: boolean;
}) {
  return (
    <div
      className={`relative flex flex-col p-6 bg-card rounded-2xl shadow-sm border ${
        isPopular ? 'border-amber-500 shadow-md scale-105 z-10' : 'border-border mt-0 lg:mt-4'
      } transition-transform`}
    >
      {isPopular && (
        <div className="absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
          <span className="bg-amber-500 text-slate-900 text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wide">
            Most Popular
          </span>
        </div>
      )}

      <div className="mb-6">
        <h2 className="text-xl font-bold text-foreground mb-2">{name}</h2>
        <p className="text-sm text-muted-foreground h-5">
          {trialDays > 0 ? `with ${trialDays} day free trial` : ''}
        </p>
      </div>

      <div className="mb-6">
        <p className="text-4xl font-extrabold text-foreground flex items-baseline">
          ${price / 100}
          <span className="text-sm font-medium text-muted-foreground ml-2">
            / {interval}
          </span>
        </p>
      </div>

      <ul className="space-y-4 mb-8 flex-1">
        {features.map((feature, index) => (
          <li key={index} className="flex items-start">
            <Check className="h-5 w-5 text-amber-500 mr-3 shrink-0" />
            <span className="text-sm text-foreground">{feature}</span>
          </li>
        ))}
      </ul>

      <div className="mt-auto">
        <form action={checkoutAction}>
          <input type="hidden" name="priceId" value={priceId} />
          {isPopular ? (
            <SubmitButton />
          ) : isCustom ? (
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center whitespace-nowrap rounded-full text-sm font-medium transition-colors border border-border bg-background hover:bg-muted hover:text-foreground h-10 px-4 py-2"
            >
              Contact Sales
            </button>
          ) : (
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center whitespace-nowrap rounded-full text-sm font-medium transition-colors border border-border bg-background hover:bg-muted hover:text-foreground h-10 px-4 py-2"
            >
              Get Started
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
