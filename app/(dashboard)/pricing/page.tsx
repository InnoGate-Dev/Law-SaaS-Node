import { notFound } from 'next/navigation';

// ============================================================================
// STRIPE / PRICING DISABLED
// The Stripe payment gateway is currently not active.
// The Pricing page is commented out and renders a 404 (Not Found).
// Uncomment the code below when Stripe is reactivated.
// ============================================================================

export default function PricingPage() {
  notFound();
}

// import type { Metadata } from 'next';
// import { checkoutAction, customerPortalAction } from "@/lib/payments/actions";
// import { getStripePrices, getStripeProducts } from "@/lib/payments/stripe";
// import { getTeamForUser } from "@/lib/db/queries";
// import { AnimatedGridPattern } from "@/components/ui/animated-grid-pattern";
// 
// export const metadata: Metadata = {
//   title: 'Pricing – Nithi AI Plans for Sri Lankan Legal Research',
//   description:
//     'Choose the right Nithi AI plan. Start free or upgrade to Pro Individual or Pro Team for advanced AI reasoning, deeper legal analysis, and priority support.',
//   alternates: {
//     canonical: 'https://nithiai.lk/pricing',
//   },
//   openGraph: {
//     title: 'Nithi AI Pricing – Plans for Legal Professionals in Sri Lanka',
//     description:
//       'Affordable plans for citizens, lawyers, and law firms. Access Sri Lankan statutes, case law, and AI-powered legal analysis.',
//     url: 'https://nithiai.lk/pricing',
//     type: 'website',
//   },
//   twitter: {
//     card: 'summary_large_image',
//     title: 'Nithi AI Pricing – Sri Lankan Legal AI Plans',
//     description:
//       'Affordable plans for citizens, lawyers, and law firms. Access Sri Lankan statutes, case law, and AI-powered legal analysis.',
//   },
//   robots: {
//     index: false,
//     follow: false,
//   },
// };
// 
// type StripeProduct = Awaited<ReturnType<typeof getStripeProducts>>[number];
// type StripePrice = Awaited<ReturnType<typeof getStripePrices>>[number];
// 
// // Prices are fresh for one hour max
// export const revalidate = 3600;
// 
// async function OriginalPricingPage() {
//   const [prices, products, team] = await Promise.all([
//     getStripePrices(),
//     getStripeProducts(),
//     getTeamForUser(),
//   ]);
// 
//   const basePlan = products.find(
//     (product: StripeProduct) => product.name === "Base" || product.name === "Basic",
//   );
//   const plusPlan = products.find(
//     (product: StripeProduct) =>
//       product.name === "Pro-individual" || product.name === "Pro Individual" || product.name === "Plus",
//   );
//   const proPlan_team = products.find(
//     (product: StripeProduct) => product.name === "Pro-team" || product.name === "Pro Team",
//   );
// 
//   const basePrice = prices.find((price: StripePrice) => price.productId === basePlan?.id);
//   const plusPrice = prices.find((price: StripePrice) => price.productId === plusPlan?.id);
//   const proTeamPrice = prices.find(
//     (price: StripePrice) => price.productId === proPlan_team?.id,
//   );
// 
//   const hasActiveSubscription = team && (team.subscriptionStatus === 'active' || team.subscriptionStatus === 'trialing');
// 
//   return (
//     <main className="relative flex-1 flex flex-col justify-center overflow-hidden bg-white dark:bg-[#0D1117]">
//       {/* Background elements */}
//       <div className="absolute inset-0 pointer-events-none">
//         <AnimatedGridPattern id="pricing-grid-pattern" />
//         {/* Warm amber glow top-right */}
//         <div className="absolute -top-32 -right-32 w-[600px] h-[600px] rounded-full bg-amber-500/10 blur-[120px]" />
//         {/* Deep red/maroon glow bottom-left — Sri Lanka flag colors */}
//         <div className="absolute -bottom-32 -left-32 w-[500px] h-[500px] rounded-full bg-[#8B1A1A]/20 blur-[120px]" />
//         {/* Subtle center glow */}
//         <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[300px] rounded-full bg-amber-600/5 dark:bg-amber-600/5 blur-[100px]" />
//       </div>
// 
//       <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
//         {/* Header */}
//         <div className="text-center max-w-2xl mx-auto mb-12">
//           {/* Eyebrow badge */}
//           <div className="inline-flex items-center gap-2 bg-amber-500/10 border border-amber-500/30 rounded-full px-4 py-1.5 mb-6">
//             <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
//             <span className="text-amber-400 text-xs font-semibold tracking-widest uppercase">
//               Sri Lankan Legal Platform
//             </span>
//           </div>
// 
//           <h1
//             className="text-5xl font-black text-slate-900 dark:text-white mb-5 leading-tight tracking-tight"
//             style={{ fontFamily: "'Georgia', serif" }}
//           >
//             Clear Pricing.
//             <br />
//             <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-amber-200">
//               Powerful Access.
//             </span>
//           </h1>
// 
//           <p className="text-base text-slate-600 dark:text-slate-400 leading-relaxed">
//             Access Sri Lankan statutes, precedents, and AI-powered legal
//             analysis — built for advocates, attorneys, and legal teams.
//           </p>
//         </div>
// 
//         {/* Pricing Grid */}
//         <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-start">
//           {/* FREE PLAN */}
//           <PricingCard
//             name={basePlan?.name || "Basic"}
//             badge="Free Forever"
//             price={0}
//             currency="LKR"
//             interval="month"
//             trialDays={0}
//             description="For individuals exploring the platform."
//             features={[
//               { text: "Statutes Search", available: true },
//               { text: "Standard AI Model", available: true },
//               { text: `${300} input / ${650} output tokens`, available: true, note: "~500 words/response" },
//               { text: "Advanced AI with Reasoning", available: false },
//               { text: "Priority Support", available: false },
//               { text: "Team Management", available: false },
//             ]}
//             priceId={undefined}
//             isCurrentPlan={
//               !!team &&
//               (team.planName === basePlan?.name || !team.planName)
//             }
//             planName={basePlan?.name || "Basic"}
//             hasActiveSubscription={hasActiveSubscription ?? false}
//           />
// 
//           {/* PRO INDIVIDUAL */}
//           <PricingCard
//             name={plusPlan?.name || "Pro Individual"}
//             badge="Most Popular"
//             price={100000} // 1000 LKR in cents
//             currency="LKR"
//             interval={plusPrice?.interval || "month"}
//             trialDays={plusPrice?.trialPeriodDays ?? 7}
//             description="For legal professionals who need power."
//             features={[
//               { text: "Everything in Basic", available: true },
//               { text: "Advanced AI Model", available: true },
//               { text: `${1200} input / ${1800} output tokens`, available: true, note: "3× more capacity" },
//               { text: "AI Reasoning (depth 3)", available: true, note: "Deep legal analysis" },
//               { text: "Priority Email Support", available: true },
//               { text: "Team Management", available: false },
//             ]}
//             priceId={plusPrice?.id}
//             isPopular={true}
//             isCurrentPlan={
//               !!team && !!plusPlan?.name && team.planName === plusPlan.name
//             }
//             planName={plusPlan?.name || "Pro-individual"}
//             hasActiveSubscription={hasActiveSubscription ?? false}
//           />
// 
//           {/* PRO TEAM */}
//           <PricingCard
//             name={proPlan_team?.name || "Pro Team"}
//             badge="For Firms"
//             price={400000} // 4000 LKR in cents
//             currency="LKR"
//             interval={proTeamPrice?.interval || "month"}
//             trialDays={proTeamPrice?.trialPeriodDays ?? 7}
//             description="For law firms and legal departments."
//             features={[
//               { text: "Everything in Pro Individual", available: true },
//               { text: "Up to 5 Team Members", available: true },
//               { text: "Shared AI Reasoning Access", available: true },
//               { text: "Team Management & Billing", available: true },
//               { text: "Admin Controls & Roles", available: true },
//               { text: "Dedicated Support", available: true },
//             ]}
//             priceId={proTeamPrice?.id}
//             isCurrentPlan={
//               !!team &&
//               !!proPlan_team?.name &&
//               team.planName === proPlan_team.name
//             }
//             planName={proPlan_team?.name || "Pro-team"}
//             hasActiveSubscription={hasActiveSubscription ?? false}
//           />
//         </div>
// 
//         {/* Footer note */}
//         <div className="mt-10 text-center">
//           <p className="text-slate-500 dark:text-slate-500 text-sm">
//             All prices in Sri Lankan Rupees (LKR) · Billed monthly · Cancel
//             anytime
//           </p>
//           <p className="text-slate-700 dark:text-slate-600 text-xs mt-2">
//             Need a custom plan for a large firm?{" "}
//             <a
//               href="mailto:hello@example.lk"
//               className="text-amber-600 dark:text-amber-500 hover:text-amber-500 dark:hover:text-amber-400 underline underline-offset-2"
//             >
//               Contact us
//             </a>
//           </p>
//         </div>
//       </div>
//     </main>
//   );
// }
// 
// // ─── Feature Row ─────────────────────────────────────────────────────────────
// 
// function FeatureRow({
//   text,
//   available,
//   note,
// }: {
//   text: string;
//   available: boolean;
//   note?: string;
// }) {
//   return (
//     <li className="flex items-start gap-3">
//       <span
//         className={`mt-0.5 flex-shrink-0 w-4 h-4 rounded-full flex items-center justify-center ${
//           available ? "bg-amber-500/10 dark:bg-amber-500/20" : "bg-slate-100 dark:bg-slate-700/60"
//         }`}
//       >
//         {available ? (
//           <svg
//             className="w-2.5 h-2.5 text-amber-600 dark:text-amber-400"
//             fill="none"
//             viewBox="0 0 10 8"
//           >
//             <path
//               d="M1 4l2.5 2.5L9 1"
//               stroke="currentColor"
//               strokeWidth="1.5"
//               strokeLinecap="round"
//               strokeLinejoin="round"
//             />
//           </svg>
//         ) : (
//           <svg
//             className="w-2 h-2 text-slate-400 dark:text-slate-600"
//             fill="none"
//             viewBox="0 0 8 8"
//           >
//             <path
//               d="M2 2l4 4M6 2l-4 4"
//               stroke="currentColor"
//               strokeWidth="1.5"
//               strokeLinecap="round"
//             />
//           </svg>
//         )}
//       </span>
//       <div>
//         <span
//           className={`text-sm ${available ? "text-slate-700 dark:text-slate-200" : "text-slate-400 dark:text-slate-600"}`}
//         >
//           {text}
//         </span>
//         {note && available && (
//           <span className="block text-xs text-amber-600/70 dark:text-amber-500/70 mt-0.5">{note}</span>
//         )}
//       </div>
//     </li>
//   );
// }
// 
// // ─── Pricing Card ─────────────────────────────────────────────────────────────
// 
// function PricingCard({
//   name,
//   badge,
//   price,
//   currency,
//   interval,
//   trialDays,
//   description,
//   features,
//   priceId,
//   isPopular = false,
//   isCurrentPlan = false,
//   planName,
//   hasActiveSubscription = false,
// }: {
//   name: string;
//   badge: string;
//   price: number;
//   currency: string;
//   interval: string;
//   trialDays: number;
//   description: string;
//   features: { text: string; available: boolean; note?: string }[];
//   priceId?: string;
//   isPopular?: boolean;
//   isCurrentPlan?: boolean;
//   planName: string;
//   hasActiveSubscription?: boolean;
// }) {
//   const isFree = price === 0;
//   const displayPrice = isFree ? "0" : (price / 100).toLocaleString("en-LK");
// 
//   return (
//     <div
//       className={`relative flex flex-col rounded-2xl overflow-hidden transition-all duration-300 ${
//         isPopular
//           ? "bg-gradient-to-b from-amber-50 to-white dark:from-[#1a1500] dark:to-[#0D1117] border border-amber-500/30 dark:border-amber-500/50 shadow-xl shadow-amber-500/10 dark:shadow-[0_0_40px_-10px_rgba(245,158,11,0.3)] scale-[1.03] z-10"
//           : "bg-slate-50 dark:bg-[#111827]/80 border border-slate-200 dark:border-slate-800/80 hover:border-slate-300 dark:hover:border-slate-700/80"
//       }`}
//     >
//       {/* Top accent line */}
//       <div
//         className={`h-0.5 w-full ${
//           isPopular
//             ? "bg-gradient-to-r from-transparent via-amber-500 dark:via-amber-400 to-transparent"
//             : "bg-gradient-to-r from-transparent via-slate-300 dark:via-slate-700 to-transparent"
//         }`}
//       />
// 
//       <div className="p-6 flex flex-col flex-1">
//         {/* Badge */}
//         <div className="mb-4">
//           <span
//             className={`inline-block text-[10px] font-bold tracking-widest uppercase px-2.5 py-1 rounded-md ${
//               isPopular
//                 ? "bg-amber-600 text-white dark:bg-amber-500 dark:text-slate-900"
//                 : isFree
//                   ? "bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
//                   : "bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
//             }`}
//           >
//             {badge}
//           </span>
//         </div>
// 
//         {/* Name & description */}
//         <h2
//           className="text-lg font-bold text-slate-900 dark:text-white mb-1"
//           style={{ fontFamily: "'Georgia', serif" }}
//         >
//           {name}
//         </h2>
//         <p className="text-xs text-slate-600 dark:text-slate-500 mb-6 leading-relaxed">
//           {description}
//         </p>
// 
//         {/* Price */}
//         <div className="mb-1">
//           <div className="flex items-baseline gap-1">
//             <span className="text-xs text-slate-600 dark:text-slate-500 font-medium">LKR</span>
//             <span className="text-4xl font-black text-slate-900 dark:text-white tracking-tight">
//               {displayPrice}
//             </span>
//           </div>
//           <p className="text-xs text-slate-700 dark:text-slate-600 mt-1">
//             {isFree ? "Free forever" : `per ${interval}`}
//           </p>
//         </div>
// 
//         {/* Trial */}
//         {trialDays > 0 && !isCurrentPlan && (
//           <div className="mt-3 mb-5">
//             <span className="text-xs text-amber-700 dark:text-amber-400/80 bg-amber-500/10 dark:bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 rounded-full">
//               {trialDays}-day free trial included
//             </span>
//           </div>
//         )}
// 
//         {/* Divider */}
//         <div className="h-px bg-slate-200 dark:bg-slate-800 my-5" />
// 
//         {/* Features */}
//         <ul className="space-y-3 flex-1 mb-6">
//           {features.map((feature, index) => (
//             <FeatureRow key={index} {...feature} />
//           ))}
//         </ul>
// 
//         {/* CTA */}
//         <div className="mt-auto">
//           {isCurrentPlan ? (
//             <button
//               disabled
//               className="w-full py-2.5 rounded-xl text-sm font-semibold border border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500 bg-slate-100 dark:bg-slate-800/50 cursor-not-allowed"
//             >
//               Current Plan
//             </button>
//           ) : (
//             <form
//               action={
//                 hasActiveSubscription || isFree ? customerPortalAction : checkoutAction
//               }
//             >
//               <input type="hidden" name="priceId" value={priceId || ""} />
//               <button
//                 type="submit"
//                 className={`w-full py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 ${
//                   isPopular
//                     ? "bg-amber-600 hover:bg-amber-500 text-white dark:bg-amber-500 dark:text-slate-900 dark:hover:bg-amber-400 shadow-lg shadow-amber-500/20 hover:shadow-amber-500/30"
//                     : "bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:border-slate-700"
//                 }`}
//               >
//                 {hasActiveSubscription || isFree ? "Manage Subscription" : `Get ${name}`}
//               </button>
//             </form>
//           )}
//         </div>
//       </div>
//     </div>
//   );
// }