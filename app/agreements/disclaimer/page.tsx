import type { Metadata } from 'next';
import NithiAIDisclaimer from '../NithiAI_Disclaimer';

export const metadata: Metadata = {
  title: 'Legal Disclaimer – Nithi AI',
  description:
    'Nithi AI provides legal information, not legal advice. Read the full disclaimer for the Nithi AI Sri Lankan legal AI platform before using the service.',
  alternates: {
    canonical: 'https://nithiai.lk/agreements/disclaimer',
  },
  openGraph: {
    title: 'Legal Disclaimer – Nithi AI',
    description:
      'Nithi AI provides legal information, not legal advice. Read the full disclaimer before using the Sri Lankan legal AI platform.',
    url: 'https://nithiai.lk/agreements/disclaimer',
    type: 'website',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function DisclaimerPage() {
  return <NithiAIDisclaimer />;
}
