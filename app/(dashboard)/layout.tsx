import Link from 'next/link';
import Image from 'next/image';
import { Suspense } from 'react';
import { Button } from '@/components/ui/button';
import { ThemeToggle } from '@/components/theme-toggle';

import { UserMenu } from '@/components/user-menu';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

function Header() {
  return (
    <header className="border-b border-border bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
        <Link href="/" className="flex items-center gap-2">
          <Image
            src="/ChatGPT_Image_Mar_29__2026__09_52_57_PM-removebg-preview.png"
            alt="Nithi AI Logo"
            width={32}
            height={32}
            className="object-contain"
          />
          <span className="text-base font-bold text-foreground">Nithi AI</span>
        </Link>
        <div className="flex items-center space-x-3">
          {/* Note: ThemeToggle is now inside the UserMenu for cleaner UI near auth items, but we can keep it here for guests */}
          <Suspense fallback={<div className="h-9" />}>
            <UserMenu />
          </Suspense>
        </div>
      </div>
    </header>
  );
}

import FeedbackPopup from './contact/feedback';

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <section className="flex flex-col min-h-screen bg-background">
      <Header />
      {children}
      <FeedbackPopup />
    </section>
  );
}
