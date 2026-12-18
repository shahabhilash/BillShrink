import type { Metadata } from 'next';

import { CalculateWorkspace } from '@/components/workload/calculate-workspace';

export const metadata: Metadata = {
  title: 'Calculate LLM Savings — BillShrink',
  description: 'Model your monthly LLM workloads and estimate deterministic savings.',
};

export default function CalculatePage() {
  return (
    <main id="main-content" className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-8 space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          BillShrink Calculator
        </p>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Estimate your LLM bill savings
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
          Add up to 10 workload lines manually or extract them from plain English. Calculations run
          deterministically using verified token pricing with no double-counting across downgrade,
          routing, caching, batch, and committed discounts. Your draft saves automatically in this
          browser.
        </p>
      </header>

      <CalculateWorkspace />
    </main>
  );
}
