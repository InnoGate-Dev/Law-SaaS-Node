'use client';

import Link from 'next/link';
import { use, useState, Suspense } from 'react';
import { Button } from '@/components/ui/button';
import { Scale, Home, LogOut } from 'lucide-react';
import { ThemeToggle } from '@/components/theme-toggle';

import { UserMenu } from '@/components/user-menu';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

function Header() {
  return (
    <header className="border-b border-border bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
        <Link href="/" className="flex items-center gap-2">
          <div className="size-7 rounded-lg bg-amber-500/20 border border-amber-500/30 flex items-center justify-center">
            <Scale className="size-3.5 text-amber-500" />
          </div>
          <span className="text-base font-bold text-foreground">LexLK</span>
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

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <section className="flex flex-col min-h-screen bg-background">
      <Header />
      {children}
    </section>
  );
}
