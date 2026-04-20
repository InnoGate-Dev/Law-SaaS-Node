import { getStripeProducts, getStripePrices } from './lib/payments/stripe';
import { stripe } from './lib/payments/stripe';

async function main() {
  const products = await getStripeProducts();
  console.log("Products:", JSON.stringify(products, null, 2));
  const prices = await getStripePrices();
  console.log("Prices:", JSON.stringify(prices, null, 2));
}

main().catch(console.error);
