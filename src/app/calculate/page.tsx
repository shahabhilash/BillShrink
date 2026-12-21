import type { Metadata } from 'next';

import { SiteHeader } from '@/components/landing/site-header';
import { CalculateWorkspace } from '@/components/workload/calculate-workspace';

export const metadata: Metadata = {
  title: 'Calculate LLM Savings',
  description: 'Model your monthly LLM workloads and estimate deterministic savings.',
};

export default function CalculatePage() {
  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-background">
      <SiteHeader />

      <main
        id="main-content"
        className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-8 sm:px-6 lg:px-8 lg:pb-16 lg:pt-10"
      >
        <header className="mb-8 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            BillShrink Calculator
          </p>
          <h1 className="font-display text-h1 font-bold text-foreground">
            Estimate your LLM bill savings
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
            Describe your stack in plain English, import a usage CSV, or fill in up to 10 workload
            lines manually. Everything runs in your browser tab with no database — data clears when
            you close the tab.
          </p>
        </header>

        <CalculateWorkspace />
      </main>
    </div>
  );
}
