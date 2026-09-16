import './globals.css';
import type { Metadata, Viewport } from 'next';
import { Manrope } from 'next/font/google';
import { getUser, getTeamForUser } from '@/lib/db/queries';
import { SWRConfig } from 'swr';
import { ThemeProvider } from '@/components/theme-provider';
import { StructuredData } from '@/components/structured-data';

export const metadata: Metadata = {
  // metadataBase is required so Next.js can resolve relative image URLs
  // to absolute HTTPS URLs for OG/Twitter cards in production.
  metadataBase: new URL('https://nithiai.lk'),
  title: {
    default: 'Nithi AI – Sri Lanka Legal AI',
    template: '%s | Nithi AI',
  },
  description: 'Your AI-powered assistant for Sri Lankan law. Get answers on statutes, case law, and legal procedures instantly.',
  keywords: [
    'Sri Lanka Law',
    'Legal AI',
    'Sri Lankan Statutes',
    'Case Law Sri Lanka',
    'Nithi AI',
    'Legal Assistant',
    'AI Lawyer Sri Lanka',
  ],
  authors: [{ name: 'Nithi AI Team' }],
  alternates: {
    canonical: 'https://nithiai.lk',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  openGraph: {
    type: 'website',
    locale: 'en_LK',
    url: 'https://nithiai.lk',
    title: 'Nithi AI – Sri Lanka Legal AI',
    description: 'Your AI-powered assistant for Sri Lankan law. Get answers on statutes, case law, and legal procedures instantly.',
    siteName: 'Nithi AI',
    images: [
      {
        url: '/ChatGPT_Image_Mar_29__2026__09_52_57_PM-removebg-preview.png',
        width: 800,
        height: 800,
        alt: 'Nithi AI – Sri Lanka Legal AI Logo',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Nithi AI – Sri Lanka Legal AI',
    description: 'Your AI-powered assistant for Sri Lankan law. Get answers on statutes, case law, and legal procedures instantly.',
    images: ['/ChatGPT_Image_Mar_29__2026__09_52_57_PM-removebg-preview.png'],
  },
  icons: {
    icon: '/ChatGPT_Image_Mar_29__2026__09_52_57_PM-removebg-preview.png',
    apple: '/ChatGPT_Image_Mar_29__2026__09_52_57_PM-removebg-preview.png',
  },
};

export const viewport: Viewport = {
  maximumScale: 1,
  width: 'device-width',
  initialScale: 1,
};

const manrope = Manrope({ subsets: ['latin'] });

export default async function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  const userPromise = getUser();
  const teamPromise = getTeamForUser();
  const [user, team] = await Promise.all([userPromise, teamPromise]);

  return (
    <html
      lang="en"
      className={manrope.className}
      suppressHydrationWarning
    >
      <head>
        <StructuredData />
      </head>
      <body className="min-h-[100dvh] bg-background text-foreground">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <SWRConfig
            value={{
              fallback: {
                '/api/user': user,
                '/api/team': team
              }
            }}
          >
            {children}
          </SWRConfig>
        </ThemeProvider>
      </body>
    </html>
  );
}
