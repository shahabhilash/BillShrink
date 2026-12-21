'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, ChevronDown, TrendingDown } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { CapabilityTier } from '@/data/models';
import {
  CACHE_WINDOW_MINUTES,
  METERLINE_COMMITTED_DISCOUNT,
  ROUTING_EASY_SHARE,
  type Report,
  type ReportVerdict,
} from '@/lib/engine';

import { AnimatedUsd } from './animated-usd';
import { LeadCaptureCard } from './lead-capture-card';
import { LeanStackIllustration } from './lean-stack-illustration';
import { ShareBar } from './share-bar';

const LazyStickyShareBar = dynamic(
  () => import('./sticky-share-bar').then((mod) => mod.StickyShareBar),
  { ssr: false },
);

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
  shareUrl?: string;
  workloads?: readonly WorkloadVolumeSummary[];
  backHref?: string;
}

function formatUsd(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: amount > 0 && amount < 10 ? 2 : 0,
  }).format(amount);
}

function formatCount(value: number): string {
  return new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(
    value,
  );
}

function formatPercent(savings: number, current: number): string {
  if (current <= 0) {
    return '0%';
  }
  return `${Math.round((savings / current) * 100)}%`;
}

const VERDICT_BADGE: Readonly<
  Record<ReportVerdict, { label: string; variant: 'success' | 'warning' | 'secondary' }>
> = {
  high: { label: 'High savings', variant: 'success' },
  medium: { label: 'Moderate savings', variant: 'warning' },
  low: { label: 'Already efficient', variant: 'secondary' },
};

const TIER_VARIANT: Readonly<Record<CapabilityTier, 'default' | 'success' | 'secondary'>> = {
  frontier: 'default',
  strong: 'success',
  basic: 'secondary',
};

export function ReportView({
  report,
  reportId,
  shareUrl = '/calculate/results',
  workloads = [],
  backHref = '/calculate',
}: ReportViewProps) {
  const { totals, lines, verdict } = report;
  const savingsPct = formatPercent(totals.monthlySavings, totals.monthlyCurrentCost);
  const volumeById = new Map(workloads.map((w) => [w.id, w]));
  const verdictMeta = VERDICT_BADGE[verdict];

  return (
    <>
      <main
        id="main-content"
        className="mx-auto w-full max-w-6xl space-y-8 overflow-x-clip px-4 pb-24 pt-8 sm:space-y-10 sm:px-6 lg:px-8 lg:pb-16 lg:pt-10"
      >
        <header className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button asChild variant="ghost" size="sm" className="-ml-3">
              <Link href={backHref}>
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Edit workloads
              </Link>
            </Button>
            <div className="flex flex-wrap items-center gap-2">
              <ShareBar shareUrl={shareUrl} annualSavingsUsd={totals.annualSavings} />
              <Badge variant={verdictMeta.variant}>{verdictMeta.label}</Badge>
              <Badge variant="outline" className="font-mono text-[11px]">
                #{reportId}
              </Badge>
            </div>
          </div>

          <div className="space-y-2">
            <h1 className="font-display text-h1 font-bold text-foreground">
              LLM Cost Optimization Report
            </h1>
            <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
              Deterministic projection across {lines.length}{' '}
              {lines.length === 1 ? 'workload line' : 'workload lines'} with strict sequential lever
              ordering. Nothing is stored in a database — closing this tab clears your session.
            </p>
          </div>
        </header>

        {/* Three headline cards with exact count-up numbers */}
        <section
          aria-label="Headline savings summary"
          className="grid grid-cols-1 gap-4 md:grid-cols-3"
        >
          <Card className="border-border">
            <CardHeader className="pb-2">
              <CardDescription className="text-xs font-semibold uppercase tracking-wide">
                Current monthly spend
              </CardDescription>
              <CardTitle className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
                <AnimatedUsd value={totals.monthlyCurrentCost} />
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
              <CardTitle className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
                <AnimatedUsd value={totals.monthlyFinalCost} />
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              {savingsPct} lower than current list spend
            </CardContent>
          </Card>

          <Card className="border-success/40 bg-success-subtle">
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-success">
                <TrendingDown className="h-3.5 w-3.5" aria-hidden="true" />
                Annual savings
              </CardDescription>
              <CardTitle className="font-display text-3xl font-bold tracking-tight text-success sm:text-4xl">
                <AnimatedUsd value={totals.annualSavings} />
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs font-medium text-success">
              {formatUsd(totals.monthlySavings)} saved every month
            </CardContent>
          </Card>
        </section>

        {/* Verdict banner */}
        {verdict === 'high' && (
          <section
            aria-label="High savings recommendation"
            className="rounded-xl border border-primary/40 bg-slate-950 p-6 text-slate-50 shadow-[0_0_32px_-8px_hsl(var(--primary)/0.45)] ring-1 ring-primary/30 sm:p-8"
          >
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-2">
                <Badge variant="success" className="uppercase tracking-wide">
                  High savings opportunity
                </Badge>
                <h2 className="font-display text-2xl font-bold tracking-tight">
                  Capture more of this with committed capacity
                </h2>
                <p className="max-w-xl text-sm text-slate-300">
                  With {formatUsd(totals.monthlySavings)}/mo in identified savings, locking in
                  Meterline committed capacity helps preserve margins beyond standard list
                  discounts.
                </p>
              </div>
              <Button
                asChild
                size="lg"
                className="shrink-0 bg-primary text-primary-foreground shadow-[0_0_24px_-4px_hsl(var(--primary)/0.65)] hover:bg-primary/90"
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
            className="rounded-xl border border-warning/40 bg-warning-subtle p-6 text-foreground"
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <h2 className="font-display text-lg font-semibold">Meaningful room to save</h2>
                <p className="text-sm text-muted-foreground">
                  Start with the highest-impact lever below to recover{' '}
                  <strong className="text-foreground">{formatUsd(totals.monthlySavings)}/mo</strong>{' '}
                  ({formatUsd(totals.annualSavings)}/yr).
                </p>
              </div>
              <Button asChild variant="outline" className="w-fit">
                <a href="#book-call">Discuss committed capacity</a>
              </Button>
            </div>
          </section>
        )}

        {verdict === 'low' && (
          <section
            aria-label="Efficiency verdict and price drop alerts"
            className="rounded-xl border border-border bg-muted/40 p-6"
          >
            <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
              <LeanStackIllustration />
              <div className="min-w-0 flex-1 space-y-4">
                <div className="space-y-1">
                  <h2 className="font-display text-xl font-semibold tracking-tight text-foreground">
                    You&apos;re already efficient
                  </h2>
                  <p className="max-w-2xl text-sm text-muted-foreground">
                    Your current stack leaves very little waste on the table. We won&apos;t invent
                    unrealistic savings — copy the link below to re-run this stack whenever provider
                    pricing changes.
                  </p>
                </div>
                <ShareBar shareUrl={shareUrl} annualSavingsUsd={totals.annualSavings} />
              </div>
            </div>
          </section>
        )}

        {/* Lever chart — draws bars in when scrolled into view */}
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

        {/* Per-line breakdown: expandable cards on mobile, table on desktop (no horizontal scroll) */}
        <section aria-label="Per-line breakdown" className="space-y-4">
          <h2 className="font-display text-h2 font-semibold text-foreground">Per-line breakdown</h2>

          {/* Mobile expandable cards */}
          <div className="space-y-3 md:hidden">
            {lines.map((line) => {
              const volume = volumeById.get(line.id);
              return (
                <details
                  key={line.id}
                  className="group overflow-hidden rounded-lg border border-border bg-card shadow-xs"
                >
                  <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">{line.label}</p>
                      <p className="text-xs text-muted-foreground">
                        {line.currentModelName} → {line.recommendedModelName}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="text-sm font-bold tabular-nums text-success">
                        -{formatUsd(line.totalSavings)}
                      </span>
                      <ChevronDown
                        className="h-4 w-4 text-muted-foreground transition-transform duration-normal ease-brand group-open:rotate-180"
                        aria-hidden="true"
                      />
                    </div>
                  </summary>
                  <div className="space-y-2 border-t border-border px-4 py-3 text-xs">
                    {volume && (
                      <p className="text-muted-foreground">
                        Volume: {formatCount(volume.requestsPerMonth)} req/mo ·{' '}
                        {formatCount(volume.avgInputTokens)} in /{' '}
                        {formatCount(volume.avgOutputTokens)} out
                      </p>
                    )}
                    <p className="text-foreground">
                      {formatUsd(line.currentCost)}/mo →{' '}
                      <strong>{formatUsd(line.finalCost)}/mo</strong> (
                      {formatPercent(line.totalSavings, line.currentCost)} saved)
                    </p>
                    {line.routedModelName && (
                      <p className="text-muted-foreground">
                        Routing: {Math.round(ROUTING_EASY_SHARE * 100)}% easy requests →{' '}
                        {line.routedModelName}
                      </p>
                    )}
                    <p className="leading-relaxed text-muted-foreground">{line.reason}</p>
                  </div>
                </details>
              );
            })}
          </div>

          {/* Desktop table */}
          <Card className="hidden md:block">
            <CardContent className="p-0">
              <table className="w-full table-fixed border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                    <th scope="col" className="w-[22%] px-5 py-3 font-medium">
                      Workload
                    </th>
                    <th scope="col" className="w-[22%] px-5 py-3 font-medium">
                      Current model / cost
                    </th>
                    <th scope="col" className="w-[40%] px-5 py-3 font-medium">
                      Recommended change
                    </th>
                    <th scope="col" className="w-[16%] px-5 py-3 text-right font-medium">
                      Savings / mo
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {lines.map((line) => {
                    const volume = volumeById.get(line.id);
                    return (
                      <tr key={line.id} className="align-top">
                        <th
                          scope="row"
                          className="break-words px-5 py-4 font-semibold text-foreground"
                        >
                          <p>{line.label}</p>
                          {volume && (
                            <p className="mt-1 text-xs font-normal text-muted-foreground">
                              {formatCount(volume.requestsPerMonth)} req/mo ·{' '}
                              {formatCount(volume.avgInputTokens)} in /{' '}
                              {formatCount(volume.avgOutputTokens)} out
                            </p>
                          )}
                        </th>
                        <td className="break-words px-5 py-4">
                          <p className="font-medium text-foreground">{line.currentModelName}</p>
                          <p className="text-xs tabular-nums text-muted-foreground">
                            {formatUsd(line.currentCost)} / mo
                          </p>
                        </td>
                        <td className="break-words px-5 py-4">
                          <p className="font-medium text-foreground">
                            {line.recommendedModelName}
                            {line.routedModelName
                              ? ` + ${Math.round(ROUTING_EASY_SHARE * 100)}% routed to ${line.routedModelName}`
                              : ''}
                            <span className="ml-2 text-xs font-normal tabular-nums text-muted-foreground">
                              ({formatUsd(line.finalCost)}/mo)
                            </span>
                          </p>
                          <p className="mt-1 text-xs text-muted-foreground">{line.reason}</p>
                        </td>
                        <td className="px-5 py-4 text-right font-semibold tabular-nums text-success">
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
            </CardContent>
          </Card>
        </section>

        {/* Top 3 alternatives: swipeable on mobile, side-by-side on desktop */}
        <section aria-label="Top 3 model comparisons per line" className="space-y-4">
          <h2 className="font-display text-h2 font-semibold text-foreground">
            Top 3 alternatives per line
          </h2>
          <div className="space-y-4">
            {lines.map((line) => (
              <Card key={line.id}>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">{line.label}</CardTitle>
                  <CardDescription>
                    Eligible alternatives vs. {line.recommendedModelName} (list pricing before
                    caching, batch, and committed discounts).
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {line.alternatives.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      No other eligible models meet this line&apos;s quality requirement.
                    </p>
                  ) : (
                    <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 md:grid md:grid-cols-3 md:overflow-visible md:pb-0">
                      {line.alternatives.map((alt) => (
                        <div
                          key={alt.modelId}
                          className="flex w-[82%] shrink-0 snap-start flex-col justify-between rounded-lg border border-border bg-muted/20 p-4 md:w-auto"
                        >
                          <div className="space-y-2">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-foreground">
                                  {alt.name}
                                </p>
                                <p className="text-xs capitalize text-muted-foreground">
                                  {alt.provider}
                                </p>
                              </div>
                              <Badge variant={TIER_VARIANT[alt.tier]} className="capitalize">
                                {alt.tier}
                              </Badge>
                            </div>
                            <p className="font-display text-lg font-bold tabular-nums text-foreground">
                              {formatUsd(alt.monthlyListCost)}
                              <span className="text-xs font-normal text-muted-foreground">
                                {' '}
                                / mo
                              </span>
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
            <summary className="flex min-h-[52px] cursor-pointer list-none items-center justify-between px-5 py-4 text-sm font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:px-6">
              Assumptions &amp; sequential lever order
              <ChevronDown
                className="h-4 w-4 text-muted-foreground transition-transform duration-normal ease-brand group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <div className="space-y-3 border-t border-border px-5 py-4 text-sm text-muted-foreground sm:px-6">
              <p>
                To guarantee savings are never double-counted, every lever is applied sequentially
                to the <strong className="text-foreground">remaining cost</strong> left by the prior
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
                  <strong className="text-foreground">Routing (60% assumption)</strong>: when
                  quality allows (<code>good enough</code> or <code>cheapest that works</code>),{' '}
                  {Math.round(ROUTING_EASY_SHARE * 100)}% of requests are assumed easy and routed to
                  the smallest eligible model while {Math.round((1 - ROUTING_EASY_SHARE) * 100)}%
                  remain on the primary model. Disabled when quality is{' '}
                  <code>must stay frontier</code>.
                </li>
                <li>
                  <strong className="text-foreground">Caching</strong>: computed strictly on the
                  final active model(s) — never the replaced model — using real cache read/write
                  rates and assuming 1 cache write per {CACHE_WINDOW_MINUTES}-minute window per
                  month (capped at actual monthly requests). Zero when a model lacks prompt caching.
                </li>
                <li>
                  <strong className="text-foreground">Batch</strong>: applies each final
                  model&apos;s verified batch discount strictly to the batchable share of the
                  remaining post-cache cost.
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

        {/* Zero-storage share/download card */}
        <LeadCaptureCard reportId={reportId} shareUrl={shareUrl} report={report} />
      </main>

      <LazyStickyShareBar shareUrl={shareUrl} annualSavingsUsd={totals.annualSavings} />
    </>
  );
}
