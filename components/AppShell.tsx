'use client';

import type { ReactNode } from 'react';
import { Navigation } from './Navigation';

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-zinc-50">
      <Navigation />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        {children}
      </main>
      <footer className="border-t border-zinc-200 bg-white py-4 text-center text-xs text-zinc-400">
        Business Budget Tracker &mdash; Internal Tool
      </footer>
    </div>
  );
}