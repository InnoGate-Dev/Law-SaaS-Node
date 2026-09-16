import type { Metadata } from 'next';
import NithiAIPrivacyPolicy from '../NithiAI_PrivacyPolicy';

export const metadata: Metadata = {
  title: 'Privacy Policy – Nithi AI',
  description:
    'Learn how Nithi AI collects, stores, and protects your personal data. Read our full privacy policy for the Sri Lankan legal AI platform.',
  alternates: {
    canonical: 'https://nithiai.lk/agreements/privacy-policy',
  },
  openGraph: {
    title: 'Privacy Policy – Nithi AI',
    description:
      'Learn how Nithi AI collects, stores, and protects your personal data on the Sri Lankan legal AI platform.',
    url: 'https://nithiai.lk/agreements/privacy-policy',
    type: 'website',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function PrivacyPolicyPage() {
  return <NithiAIPrivacyPolicy />;
}
