'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, ChevronDown, Sparkles, TrendingDown } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { CapabilityTier } from '@/data/models';
import {
  CACHE_WINDOW_MINUTES,
  METERLINE_COMMITTED_DISCOUNT,
  ROUTING_EASY_SHARE,
  type Report,
} from '@/lib/engine';

import { AlertSignupForm } from './alert-signup-form';
import { ShareBar } from './share-bar';

const LazySavingsBarChart = dynamic(
  () => import('./savings-bar-chart').then((mod) => mod.SavingsBarChart),
  {
    ssr: false,
    loading: () => (
      <div
        role="status"
        aria-label="Loading savings chart"
        className="flex h-72 w-full items-center justify-center rounded-md border border-dashed border-border bg-muted/40 text-sm text-muted-foreground"
      >
        Loading chart...
      </div>
    ),
  },
);

interface WorkloadVolumeSummary {
  readonly id: string;
  readonly requestsPerMonth: number;
  readonly avgInputTokens: number;
  readonly avgOutputTokens: number;
}

interface ReportViewProps {
  report: Report;
  reportId: string;
  workloads?: readonly WorkloadVolumeSummary[];
  backHref?: string;
}

function formatCount(value: number): string {
  return new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(
    value,
  );
}

function formatUsd(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: amount > 0 && amount < 10 ? 2 : 0,
  }).format(amount);
}

function formatPercent(savings: number, current: number): string {
  if (current <= 0) {
    return '0%';
  }
  return `${Math.round((savings / current) * 100)}%`;
}

const TIER_STYLES: Readonly<Record<CapabilityTier, string>> = {
  frontier: 'border-indigo-300 bg-indigo-50 text-indigo-900',
  strong: 'border-emerald-300 bg-emerald-50 text-emerald-900',
  basic: 'border-slate-300 bg-slate-100 text-slate-800',
};

export function ReportView({
  report,
  reportId,
  workloads = [],
  backHref = '/calculate',
}: ReportViewProps) {
  const { totals, lines, verdict } = report;
  const savingsPct = formatPercent(totals.monthlySavings, totals.monthlyCurrentCost);
  const volumeById = new Map(workloads.map((w) => [w.id, w]));

  return (
    <main className="mx-auto w-full max-w-6xl space-y-10 px-4 py-10 sm:px-6 lg:px-8">
      <header className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button asChild variant="ghost" size="sm" className="-ml-3">
            <Link href={backHref}>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Edit workloads
            </Link>
          </Button>
          <div className="flex flex-wrap items-center gap-3">
            <ShareBar reportId={reportId} annualSavingsUsd={totals.annualSavings} />
            <span className="rounded-full border border-border bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
              Report #{reportId}
            </span>
          </div>
        </div>

        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            LLM Cost Optimization Report
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
            Deterministic projection computed across your {lines.length}{' '}
            {lines.length === 1 ? 'workload line' : 'workload lines'} with strict sequential lever
            ordering and zero double-counting.
          </p>
        </div>
      </header>

      {/* Three headline cards */}
      <section
        aria-label="Headline savings summary"
        className="grid grid-cols-1 gap-4 md:grid-cols-3"
      >
        <Card className="border-border">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs font-semibold uppercase tracking-wide">
              Current monthly spend
            </CardDescription>
            <CardTitle className="text-4xl font-bold tracking-tight">
              {formatUsd(totals.monthlyCurrentCost)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {formatUsd(totals.annualCurrentCost)} annualized at list pricing
          </CardContent>
        </Card>

        <Card className="border-border">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs font-semibold uppercase tracking-wide">
              Optimised monthly spend
            </CardDescription>
            <CardTitle className="text-4xl font-bold tracking-tight">
              {formatUsd(totals.monthlyFinalCost)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {savingsPct} lower than current list spend
          </CardContent>
        </Card>

        <Card className="border-emerald-300 bg-emerald-50/70">
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-emerald-900">
              <TrendingDown className="h-3.5 w-3.5" aria-hidden="true" />
              Annual savings
            </CardDescription>
            <CardTitle className="text-4xl font-bold tracking-tight text-emerald-950">
              {formatUsd(totals.annualSavings)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs font-medium text-emerald-900">
            {formatUsd(totals.monthlySavings)} saved every month
          </CardContent>
        </Card>
      </section>

      {/* Verdict banner */}
      {verdict === 'high' && (
        <section
          aria-label="High savings recommendation"
          className="rounded-xl border border-slate-900 bg-slate-950 p-6 text-slate-50 shadow-sm sm:p-8"
        >
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-200">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                High savings opportunity
              </span>
              <h2 className="text-2xl font-bold tracking-tight">
                Capture more of this with committed capacity
              </h2>
              <p className="max-w-xl text-sm text-slate-300">
                With {formatUsd(totals.monthlySavings)}/mo in identified savings, locking in
                Meterline committed capacity helps preserve margins beyond standard list discounts.
              </p>
            </div>
            <Button
              asChild
              size="lg"
              className="shrink-0 bg-white text-slate-950 hover:bg-slate-100"
            >
              <a href="#book-call">
                Book a Meterline call
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </Button>
          </div>
        </section>
      )}

      {verdict === 'medium' && (
        <section
          aria-label="Moderate savings summary"
          className="rounded-xl border border-amber-300 bg-amber-50 p-6 text-amber-950"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <h2 className="text-lg font-semibold">Meaningful room to save</h2>
              <p className="text-sm text-amber-900">
                Start with the highest-impact lever below to recover{' '}
                {formatUsd(totals.monthlySavings)}/mo ({formatUsd(totals.annualSavings)}/yr).
              </p>
            </div>
            <Button
              asChild
              variant="outline"
              className="w-fit border-amber-400 bg-white text-amber-950 hover:bg-amber-100"
            >
              <a href="#book-call">Discuss committed capacity</a>
            </Button>
          </div>
        </section>
      )}

      {verdict === 'low' && (
        <section
          aria-label="Efficiency verdict and price drop alerts"
          className="space-y-4 rounded-xl border border-slate-300 bg-slate-50 p-6"
        >
          <div className="space-y-1">
            <h2 className="text-xl font-semibold tracking-tight text-slate-900">
              You&apos;re already efficient
            </h2>
            <p className="max-w-2xl text-sm text-slate-700">
              Your current stack leaves very little waste on the table. We won&apos;t invent
              unrealistic savings — leave your email and we&apos;ll alert you when newer models or
              price cuts beat your setup.
            </p>
          </div>
          <AlertSignupForm reportId={reportId} />
        </section>
      )}

      {/* Savings per lever chart */}
      <section aria-label="Savings by optimization lever">
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Monthly savings per lever</CardTitle>
            <CardDescription>
              Each lever applies strictly to the remaining cost left by the previous step.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <LazySavingsBarChart leverSavings={totals.leverSavings} />
          </CardContent>
        </Card>
      </section>

      {/* Per-line breakdown table */}
      <section aria-label="Per-line breakdown" className="space-y-4">
        <h2 className="text-2xl font-semibold tracking-tight">Per-line breakdown</h2>
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                    <th scope="col" className="px-5 py-3 font-medium">
                      Workload
                    </th>
                    <th scope="col" className="px-5 py-3 font-medium">
                      Current model / cost
                    </th>
                    <th scope="col" className="px-5 py-3 font-medium">
                      Recommended change
                    </th>
                    <th scope="col" className="px-5 py-3 text-right font-medium">
                      Savings / mo
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {lines.map((line) => {
                    const volume = volumeById.get(line.id);
                    return (
                      <tr key={line.id} className="align-top">
                        <th scope="row" className="px-5 py-4 font-semibold text-foreground">
                          <p>{line.label}</p>
                          {volume && (
                            <p className="mt-1 text-xs font-normal text-muted-foreground">
                              {formatCount(volume.requestsPerMonth)} req/mo ·{' '}
                              {formatCount(volume.avgInputTokens)} in /{' '}
                              {formatCount(volume.avgOutputTokens)} out
                            </p>
                          )}
                        </th>
                        <td className="px-5 py-4">
                          <p className="font-medium text-foreground">{line.currentModelName}</p>
                          <p className="text-xs text-muted-foreground">
                            {formatUsd(line.currentCost)} / mo
                          </p>
                        </td>
                        <td className="px-5 py-4">
                          <p className="font-medium text-foreground">
                            {line.recommendedModelName}
                            {line.routedModelName
                              ? ` + ${Math.round(ROUTING_EASY_SHARE * 100)}% routed to ${line.routedModelName}`
                              : ''}
                            <span className="ml-2 text-xs font-normal text-muted-foreground">
                              ({formatUsd(line.finalCost)}/mo)
                            </span>
                          </p>
                          <p className="mt-1 max-w-md text-xs text-muted-foreground">
                            {line.reason}
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 text-right font-semibold text-emerald-800">
                          {formatUsd(line.totalSavings)}
                          <p className="text-xs font-normal text-muted-foreground">
                            {formatPercent(line.totalSavings, line.currentCost)}
                          </p>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Top 3 alternatives per line */}
      <section aria-label="Top 3 model comparisons per line" className="space-y-4">
        <h2 className="text-2xl font-semibold tracking-tight">Top 3 alternatives per line</h2>
        <div className="space-y-4">
          {lines.map((line) => (
            <Card key={line.id}>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">{line.label}</CardTitle>
                <CardDescription>
                  Comparing eligible alternatives against {line.recommendedModelName} (list pricing
                  before caching, batch, and committed discounts).
                </CardDescription>
              </CardHeader>
              <CardContent>
                {line.alternatives.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No other eligible models meet this line&apos;s quality requirement.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                    {line.alternatives.map((alt) => (
                      <div
                        key={alt.modelId}
                        className="flex flex-col justify-between rounded-lg border border-border bg-muted/20 p-4"
                      >
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-sm font-semibold text-foreground">{alt.name}</p>
                              <p className="text-xs capitalize text-muted-foreground">
                                {alt.provider}
                              </p>
                            </div>
                            <span
                              className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium capitalize ${TIER_STYLES[alt.tier]}`}
                            >
                              {alt.tier}
                            </span>
                          </div>
                          <p className="text-lg font-bold text-foreground">
                            {formatUsd(alt.monthlyListCost)}
                            <span className="text-xs font-normal text-muted-foreground"> / mo</span>
                          </p>
                        </div>
                        <p className="mt-3 text-xs text-muted-foreground">{alt.tradeoff}</p>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Assumptions collapsible */}
      <section aria-label="Methodology and assumptions">
        <details className="group rounded-lg border border-border bg-card">
          <summary className="flex cursor-pointer list-none items-center justify-between px-6 py-4 text-sm font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
            Assumptions &amp; sequential lever order
            <ChevronDown
              className="h-4 w-4 text-muted-foreground transition-transform group-open:rotate-180"
              aria-hidden="true"
            />
          </summary>
          <div className="space-y-3 border-t border-border px-6 py-4 text-sm text-muted-foreground">
            <p>
              To guarantee savings are never double-counted, every lever is applied sequentially to
              the <strong className="text-foreground">remaining cost</strong> left by the prior
              step:
            </p>
            <ol className="list-decimal space-y-1.5 pl-5">
              <li>
                <strong className="text-foreground">Downgrade</strong>: moves traffic to the
                cheapest model in <code>src/data/models.ts</code> whose task tier satisfies the
                quality requirement (<code>frontier</code>, <code>strong+</code>, or{' '}
                <code>basic+</code>). If already cheapest eligible, savings are $0.
              </li>
              <li>
                <strong className="text-foreground">Routing (60% assumption)</strong>: when quality
                allows (<code>good enough</code> or <code>cheapest that works</code>),{' '}
                {Math.round(ROUTING_EASY_SHARE * 100)}% of requests are assumed easy and routed to
                the smallest eligible model while {Math.round((1 - ROUTING_EASY_SHARE) * 100)}%
                remain on the primary model. Disabled when quality is{' '}
                <code>must stay frontier</code>.
              </li>
              <li>
                <strong className="text-foreground">Caching</strong>: computed strictly on the final
                active model(s) — never the replaced model — using real cache read/write rates and
                assuming 1 cache write per {CACHE_WINDOW_MINUTES}-minute window per month (capped at
                actual monthly requests). Zero when a model lacks prompt caching.
              </li>
              <li>
                <strong className="text-foreground">Batch</strong>: applies each final model&apos;s
                verified batch discount strictly to the batchable share of the remaining post-cache
                cost.
              </li>
              <li>
                <strong className="text-foreground">Meterline committed discount (20%)</strong>:
                flat {Math.round(METERLINE_COMMITTED_DISCOUNT * 100)}% off the remaining list cost
                after all prior levers.
              </li>
            </ol>
          </div>
        </details>
      </section>

      {/* Call-booking anchor section */}
      <section
        id="book-call"
        aria-label="Committed capacity consultation"
        className="scroll-mt-8 rounded-xl border border-border bg-muted/40 p-6 sm:p-8"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <h2 className="text-xl font-semibold tracking-tight">
              Ready to lock in committed capacity?
            </h2>
            <p className="max-w-xl text-sm text-muted-foreground">
              Share this report ID (<code className="font-mono text-xs">{reportId}</code>) on your
              Meterline review call to validate workload routing, caching hit rates, and committed
              rate cards.
            </p>
          </div>
          <Button asChild variant="default" className="w-fit shrink-0">
            <Link href={backHref}>Re-run with different assumptions</Link>
          </Button>
        </div>
      </section>
    </main>
  );
}
