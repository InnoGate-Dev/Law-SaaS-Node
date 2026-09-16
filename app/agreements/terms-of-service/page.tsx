import type { Metadata } from 'next';
import NithiAITermsOfService from '../NithiAI_TermsOfService';

export const metadata: Metadata = {
  title: 'Terms of Service – Nithi AI',
  description:
    'Read the full terms and conditions governing your use of the Nithi AI Sri Lankan legal assistant platform. Understand your rights and responsibilities.',
  alternates: {
    canonical: 'https://nithiai.lk/agreements/terms-of-service',
  },
  openGraph: {
    title: 'Terms of Service – Nithi AI',
    description:
      'Read the terms and conditions for using the Nithi AI Sri Lankan legal AI platform.',
    url: 'https://nithiai.lk/agreements/terms-of-service',
    type: 'website',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function TermsOfServicePage() {
  return <NithiAITermsOfService />;
}
