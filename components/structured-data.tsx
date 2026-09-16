/**
 * Structured data component for Nithi AI.
 * Injects JSON-LD schema markup into the document <head> via a <script> tag.
 * Must be used in Server Components only.
 */

const BASE_URL = 'https://nithiai.lk';

const websiteSchema = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: 'Nithi AI',
  url: BASE_URL,
  description:
    'AI-powered legal assistant trained on Sri Lankan statutes, case law, and legal procedures.',
  inLanguage: 'en',
  potentialAction: {
    '@type': 'SearchAction',
    target: {
      '@type': 'EntryPoint',
      urlTemplate: `${BASE_URL}/chat?q={search_term_string}`,
    },
    'query-input': 'required name=search_term_string',
  },
};

const organizationSchema = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'Nithi AI',
  url: BASE_URL,
  logo: {
    '@type': 'ImageObject',
    url: `${BASE_URL}/ChatGPT_Image_Mar_29__2026__09_52_57_PM-removebg-preview.png`,
    width: 800,
    height: 800,
  },
  description:
    'Nithi AI is Sri Lanka's AI-powered legal assistant — providing instant, cited answers on Sri Lankan statutes, case law, and legal procedures.',
  contactPoint: {
    '@type': 'ContactPoint',
    contactType: 'customer support',
    availableLanguage: ['English'],
  },
};

const softwareApplicationSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Nithi AI – Sri Lanka Legal AI',
  applicationCategory: 'LegalService',
  operatingSystem: 'Web',
  url: BASE_URL,
  description:
    'Nithi AI is an AI legal assistant trained on Sri Lankan statutes and case law. Ask any question about Sri Lankan law and receive accurate, cited answers instantly.',
  offers: [
    {
      '@type': 'Offer',
      name: 'Basic',
      price: '0',
      priceCurrency: 'LKR',
      description: 'Free tier for individuals exploring the platform.',
    },
    {
      '@type': 'Offer',
      name: 'Pro Individual',
      price: '1000',
      priceCurrency: 'LKR',
      billingIncrement: 'P1M',
      description: 'Advanced AI with reasoning for legal professionals.',
    },
    {
      '@type': 'Offer',
      name: 'Pro Team',
      price: '4000',
      priceCurrency: 'LKR',
      billingIncrement: 'P1M',
      description: 'Team plan for law firms and legal departments.',
    },
  ],
  inLanguage: 'en',
  publisher: {
    '@type': 'Organization',
    name: 'Nithi AI',
    url: BASE_URL,
  },
};

export function StructuredData() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(softwareApplicationSchema),
        }}
      />
    </>
  );
}
