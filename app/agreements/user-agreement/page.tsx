import type { Metadata } from 'next';
import NithiAIUserAgreement from '../NithiAI_UserAgreement';

export const metadata: Metadata = {
  title: 'User Agreement – Nithi AI',
  description:
    'Review the user agreement that governs your access to and use of the Nithi AI Sri Lankan legal AI platform. Your continued use constitutes acceptance.',
  alternates: {
    canonical: 'https://nithiai.lk/agreements/user-agreement',
  },
  openGraph: {
    title: 'User Agreement – Nithi AI',
    description:
      'Review the user agreement for access to and use of the Nithi AI Sri Lankan legal AI platform.',
    url: 'https://nithiai.lk/agreements/user-agreement',
    type: 'website',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function UserAgreementPage() {
  return <NithiAIUserAgreement />;
}
