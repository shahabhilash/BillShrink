'use client';

import * as React from 'react';
import { TrendingDown } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion';

const LEVER_BARS = [
  { label: 'Downgrade', value: '$1,420', widthPct: 86, colorClass: 'bg-foreground/85' },
  { label: 'Routing (60%)', value: '$640', widthPct: 48, colorClass: 'bg-primary' },
  { label: 'Prefix caching', value: '$510', widthPct: 40, colorClass: 'bg-success' },
  { label: 'Batch API', value: '$320', widthPct: 26, colorClass: 'bg-warning' },
] as const;

const TARGET_ANNUAL_SAVINGS = 41_880;
const TARGET_MONTHLY_CURRENT = 4_820;
const TARGET_MONTHLY_FINAL = 1_330;

function formatUsd(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(Math.round(value));
}

export function MockSavingsCard() {
  const shouldReduceMotion = usePrefersReducedMotion();
  const [progress, setProgress] = React.useState(shouldReduceMotion ? 1 : 0);

  React.useEffect(() => {
    if (shouldReduceMotion) {
      setProgress(1);
      return;
    }

    let rafId = 0;
    const durationMs = 1200;
    const start = performance.now();

    const tick = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / durationMs);
      // Ease-out cubic matching app curve feel.
      const eased = 1 - Math.pow(1 - t, 3);
      setProgress(eased);
      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [shouldReduceMotion]);

  const animatedAnnual = TARGET_ANNUAL_SAVINGS * progress;
  const animatedFinal =
    TARGET_MONTHLY_CURRENT - (TARGET_MONTHLY_CURRENT - TARGET_MONTHLY_FINAL) * progress;

  return (
    <div
      aria-label="Example projection savings card showing $41,880 estimated annual savings"
      className="mx-auto w-full max-w-md rounded-xl border border-border bg-card p-5 text-left shadow-lg sm:p-6"
    >
      <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Example projection
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">Support chat + nightly batch</p>
        </div>
        <Badge variant="success" className="gap-1">
          <TrendingDown className="h-3 w-3" aria-hidden="true" />
          72% lower
        </Badge>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-lg border border-border bg-muted/40 p-3">
          <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Current / mo
          </p>
          <p className="mt-1 font-display text-xl font-bold tabular-nums text-foreground">
            {formatUsd(TARGET_MONTHLY_CURRENT)}
          </p>
        </div>
        <div className="rounded-lg border border-success/30 bg-success-subtle p-3">
          <p className="text-[11px] font-medium uppercase tracking-wide text-success">
            Optimised / mo
          </p>
          <p className="mt-1 font-display text-xl font-bold tabular-nums text-success">
            {formatUsd(animatedFinal)}
          </p>
        </div>
      </div>

      <div className="mt-4 rounded-lg bg-muted/50 px-3.5 py-2.5">
        <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
          Estimated annual savings
        </p>
        <p className="font-display text-3xl font-bold tabular-nums tracking-tight text-foreground">
          {formatUsd(animatedAnnual)}
          <span className="ml-1 text-sm font-normal text-muted-foreground">/yr</span>
        </p>
      </div>

      <ul className="mt-4 space-y-2.5" aria-label="Sample lever savings breakdown">
        {LEVER_BARS.map((bar) => (
          <li key={bar.label} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">{bar.label}</span>
              <span className="font-semibold tabular-nums text-foreground">{bar.value}</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
              <div
                className={`h-full origin-left rounded-full transition-transform duration-slow ease-brand ${bar.colorClass}`}
                style={{
                  transform: `scaleX(${(bar.widthPct / 100) * (shouldReduceMotion ? 1 : progress)})`,
                }}
              />
            </div>
          </li>
        ))}
      </ul>

      <p className="mt-4 text-[11px] text-muted-foreground">
        Illustrative demo figures only. Run your own numbers for exact verified math.
      </p>
    </div>
  );
}
