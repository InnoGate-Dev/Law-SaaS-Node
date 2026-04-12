import { checkoutAction, customerPortalAction } from "@/lib/payments/actions";
import { Check } from "lucide-react";
import { getStripePrices, getStripeProducts } from "@/lib/payments/stripe";
import { SubmitButton } from "./submit-button";
import { AnimatedGridPattern } from "@/components/ui/animated-grid-pattern";
import { getTeamForUser } from "@/lib/db/queries";

// Prices are fresh for one hour max
export const revalidate = 3600;

export default async function PricingPage() {
  const [prices, products, team] = await Promise.all([
    getStripePrices(),
    getStripeProducts(),
    getTeamForUser(),
  ]);

  console.log("Stripe products found:", products.map(p => p.name));
  console.log("Stripe prices found count:", prices.length);

  const basePlan = products.find(
    (product) => product.name === "Base" || product.name === "Basic",
  );
  const plusPlan = products.find(
    (product) =>
        product.name === "Pro-individual" || product.name === "Pro Individual",
  );
  const proPlan_team = products.find(
    (product) => product.name === "Pro-team" || product.name === "Pro Team",
  );

  const basePrice = prices.find((price) => price.productId === basePlan?.id);
  const plusPrice = prices.find((price) => price.productId === plusPlan?.id);
  const proTeamPrice = prices.find(
    (price) => price.productId === proPlan_team?.id,
  );

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
      <AnimatedGridPattern id="pricing-grid-pattern" />
      <div className="text-center max-w-3xl mx-auto mb-16">
        <h1 className="text-4xl font-bold text-foreground mb-4">
          Simple, Transparent Pricing for Legal Professionals
        </h1>
        <p className="text-lg text-muted-foreground">
          Choose the right plan to access Sri Lankan statutes, precedents, and
          AI-powered legal analysis.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <PricingCard
          name={basePlan?.name || "Basic"}
          price={0}
          interval={basePrice?.interval || "month"}
          trialDays={0}
          features={["Statutes Search", "Standard AI Model (limited)"]}
          priceId={undefined}
          isCurrentPlan={!!team && (team.planName === basePlan?.name || !team.planName)}
        />
        <PricingCard
          name={plusPlan?.name || "Pro-individual"}
          price={plusPrice?.unitAmount ?? 300}
          interval={plusPrice?.interval || "month"}
          trialDays={plusPrice?.trialPeriodDays ?? 7}
          features={[
            "Everything in Basic, plus:",
            "Advanced AI Model with reasoning",
            "Priority Email Support",
          ]}
          priceId={plusPrice?.id}
          isPopular={true}
          isCurrentPlan={!!team && !!plusPlan?.name && team.planName === plusPlan.name}
        />
        <PricingCard
          name={proPlan_team?.name || "Pro-team"}
          price={proTeamPrice?.unitAmount ?? 1000}
          interval={proTeamPrice?.interval || "month"}
          trialDays={proTeamPrice?.trialPeriodDays ?? 7}
          features={[
            "Everything in Pro-individual, plus:",
            "Up to 5 Team Members",
            "Team Management & Billing",
            "Admin Controls",
          ]}
          priceId={proTeamPrice?.id}
          isCurrentPlan={!!team && !!proPlan_team?.name && team.planName === proPlan_team.name}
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
  isCurrentPlan = false,
}: {
  name: string;
  price: number;
  interval: string;
  trialDays: number;
  features: string[];
  priceId?: string;
  isPopular?: boolean;
  isCustom?: boolean;
  isCurrentPlan?: boolean;
}) {
  return (
    <div
      className={`relative flex flex-col p-6 bg-card rounded-2xl shadow-sm border ${
        isPopular
          ? "border-amber-500 shadow-md scale-105 z-10"
          : "border-border mt-0 lg:mt-4"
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
          {trialDays > 0 && !isCurrentPlan
            ? `with ${trialDays} day free trial`
            : ""}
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
        {isCurrentPlan ? (
          <button
            disabled
            className="w-full inline-flex items-center justify-center whitespace-nowrap rounded-full text-sm font-medium transition-colors border border-border bg-muted text-muted-foreground h-10 px-4 py-2"
          >
            Current Plan
          </button>
        ) : (
          <form action={priceId ? checkoutAction : customerPortalAction}>
            <input type="hidden" name="priceId" value={priceId || ""} />
            <button
              type="submit"
              className={`w-full inline-flex items-center justify-center whitespace-nowrap rounded-full text-sm font-medium transition-colors border ${
                isPopular
                  ? "bg-amber-500 text-slate-900 hover:bg-amber-600 border-transparent"
                  : "border-border bg-background hover:bg-muted hover:text-foreground"
              } h-10 px-4 py-2`}
            >
              {priceId 
                ? (isPopular ? "Upgrade to Pro" : "Get Started") 
                : (name === "Basic" || name === "Base" ? "Manage Subscription" : "Contact Support")}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
