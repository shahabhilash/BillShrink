'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { loadTempReport, type StoredReportPayload } from '@/lib/storage/workload-storage';

function formatUsd(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: amount < 10 ? 2 : 0,
  }).format(amount);
}

const VERDICT_COPY = {
  high: {
    label: 'High savings opportunity',
    className: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  },
  medium: {
    label: 'Moderate savings opportunity',
    className: 'bg-amber-100 text-amber-900 border-amber-300',
  },
  low: {
    label: 'Already lean / low opportunity',
    className: 'bg-slate-100 text-slate-800 border-slate-300',
  },
} as const;

export default function CalculateResultsPage() {
  const [payload, setPayload] = useState<StoredReportPayload | null>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    setPayload(loadTempReport());
    setChecked(true);
  }, []);

  if (!checked) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-16 text-center text-sm text-muted-foreground">
        Loading results...
      </main>
    );
  }

  if (!payload) {
    return (
      <main className="mx-auto flex max-w-xl flex-col items-center justify-center px-4 py-20 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">No report found yet</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Enter your workload lines to calculate deterministic LLM savings.
        </p>
        <Button asChild className="mt-6">
          <Link href="/calculate">Go to calculator</Link>
        </Button>
      </main>
    );
  }

  const { report, id } = payload;
  const verdictInfo = VERDICT_COPY[report.verdict];

  return (
    <main className="mx-auto w-full max-w-5xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <Button asChild variant="ghost" size="sm" className="-ml-3">
            <Link href="/calculate">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Edit workloads
            </Link>
          </Button>
          <h1 className="text-3xl font-bold tracking-tight">Preliminary Savings Report</h1>
          <p className="text-xs text-muted-foreground">Temporary report ID: {id}</p>
        </div>

        <span
          className={`inline-flex w-fit items-center rounded-full border px-3 py-1 text-xs font-semibold ${verdictInfo.className}`}
        >
          {verdictInfo.label}
        </span>
      </div>

      <section aria-label="Totals summary" className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Current monthly spend</CardDescription>
            <CardTitle className="text-2xl">
              {formatUsd(report.totals.monthlyCurrentCost)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Projected monthly spend</CardDescription>
            <CardTitle className="text-2xl">{formatUsd(report.totals.monthlyFinalCost)}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Estimated savings</CardDescription>
            <CardTitle className="text-2xl">{formatUsd(report.totals.monthlySavings)}/mo</CardTitle>
          </CardHeader>
          <CardContent className="pt-0 text-xs text-muted-foreground">
            {formatUsd(report.totals.annualSavings)} / year
          </CardContent>
        </Card>
      </section>

      <section aria-label="Workload line breakdown" className="space-y-4">
        <h2 className="text-xl font-semibold tracking-tight">Per-line breakdown</h2>
        {report.lines.map((line) => (
          <Card key={line.id}>
            <CardHeader>
              <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                <div>
                  <CardTitle className="text-lg">{line.label}</CardTitle>
                  <CardDescription>
                    {line.currentModelName} → {line.recommendedModelName}
                    {line.routedModelName ? ` (+ 60% routed to ${line.routedModelName})` : ''}
                  </CardDescription>
                </div>
                <div className="text-left sm:text-right">
                  <p className="text-sm font-semibold">
                    {formatUsd(line.currentCost)} → {formatUsd(line.finalCost)} / mo
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Saves {formatUsd(line.totalSavings)} / mo
                  </p>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <p className="text-muted-foreground">{line.reason}</p>

              <dl className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-5">
                <div className="rounded-md bg-muted p-2.5">
                  <dt className="text-muted-foreground">Downgrade</dt>
                  <dd className="font-semibold">{formatUsd(line.leverSavings.downgrade)}</dd>
                </div>
                <div className="rounded-md bg-muted p-2.5">
                  <dt className="text-muted-foreground">Routing</dt>
                  <dd className="font-semibold">{formatUsd(line.leverSavings.routing)}</dd>
                </div>
                <div className="rounded-md bg-muted p-2.5">
                  <dt className="text-muted-foreground">Caching</dt>
                  <dd className="font-semibold">{formatUsd(line.leverSavings.caching)}</dd>
                </div>
                <div className="rounded-md bg-muted p-2.5">
                  <dt className="text-muted-foreground">Batch</dt>
                  <dd className="font-semibold">{formatUsd(line.leverSavings.batch)}</dd>
                </div>
                <div className="rounded-md bg-muted p-2.5">
                  <dt className="text-muted-foreground">Meterline (20%)</dt>
                  <dd className="font-semibold">{formatUsd(line.leverSavings.meterline)}</dd>
                </div>
              </dl>

              {line.alternatives.length > 0 && (
                <div>
                  <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Top alternatives
                  </h3>
                  <ul className="space-y-1 text-xs text-muted-foreground">
                    {line.alternatives.map((alt) => (
                      <li key={alt.modelId}>
                        <span className="font-medium text-foreground">{alt.name}</span> —{' '}
                        {formatUsd(alt.monthlyListCost)}/mo ({alt.tradeoff})
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </section>
    </main>
  );
}
