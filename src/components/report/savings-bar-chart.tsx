'use client';

import * as React from 'react';
import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import type { LeverSavings } from '@/lib/engine';

interface SavingsBarChartProps {
  leverSavings: LeverSavings;
}

interface ChartDatum {
  readonly lever: string;
  readonly amount: number;
  readonly color: string;
  readonly description: string;
}

function formatUsd(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: value > 0 && value < 10 ? 2 : 0,
  }).format(value);
}

export function SavingsBarChart({ leverSavings }: SavingsBarChartProps) {
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = React.useState(false);
  const shouldReduceMotion = usePrefersReducedMotion();

  React.useEffect(() => {
    if (shouldReduceMotion) {
      setInView(true);
      return;
    }

    const element = containerRef.current;
    if (!element) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 },
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, [shouldReduceMotion]);

  const data: readonly ChartDatum[] = [
    {
      lever: 'Downgrade',
      amount: leverSavings.downgrade,
      color: 'hsl(var(--foreground))',
      description: 'Switch to cheapest eligible model for quality tier',
    },
    {
      lever: 'Routing',
      amount: leverSavings.routing,
      color: 'hsl(var(--primary))',
      description: 'Route 60% of easy requests to smallest model',
    },
    {
      lever: 'Caching',
      amount: leverSavings.caching,
      color: '#059669',
      description: 'Prefix caching on final active model(s)',
    },
    {
      lever: 'Batch',
      amount: leverSavings.batch,
      color: '#6366f1',
      description: 'Async Batch API discount on remaining cost',
    },
    {
      lever: 'Meterline',
      amount: leverSavings.meterline,
      color: '#d97706',
      description: 'Flat 20% committed discount on remaining list cost',
    },
  ];

  const total = data.reduce((sum, item) => sum + item.amount, 0);
  const ariaSummary = data.map((d) => `${d.lever}: ${formatUsd(d.amount)}`).join(', ');

  return (
    <figure className="space-y-4">
      <div
        ref={containerRef}
        role="img"
        aria-label={`Monthly savings per optimization lever. Total ${formatUsd(total)}. ${ariaSummary}`}
        className="h-72 w-full"
      >
        {inView && (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={[...data]} margin={{ top: 12, right: 12, left: 4, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
              <XAxis
                dataKey="lever"
                tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                axisLine={{ stroke: 'hsl(var(--border))' }}
                tickLine={false}
              />
              <YAxis
                tickFormatter={(v: number) => `$${v}`}
                tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                width={60}
              />
              <Tooltip
                formatter={(value: number) => [formatUsd(value), 'Monthly savings']}
                contentStyle={{
                  borderRadius: '8px',
                  border: '1px solid hsl(var(--border))',
                  backgroundColor: 'hsl(var(--popover))',
                  color: 'hsl(var(--popover-foreground))',
                  fontSize: '12px',
                }}
              />
              <Bar
                dataKey="amount"
                radius={[6, 6, 0, 0]}
                maxBarSize={68}
                isAnimationActive={!shouldReduceMotion}
                animationDuration={380}
              >
                {data.map((entry) => (
                  <Cell key={entry.lever} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      <figcaption className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          <caption className="sr-only">Monthly USD savings breakdown by optimization lever</caption>
          <thead>
            <tr className="border-b border-border text-muted-foreground">
              <th scope="col" className="py-2 pr-4 font-medium">
                Lever
              </th>
              <th scope="col" className="py-2 pr-4 font-medium">
                Description
              </th>
              <th scope="col" className="py-2 text-right font-medium">
                Monthly savings
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {data.map((row) => (
              <tr key={row.lever}>
                <th scope="row" className="whitespace-nowrap py-2 pr-4 font-medium text-foreground">
                  <span
                    className="mr-2 inline-block h-2.5 w-2.5 rounded-sm"
                    style={{ backgroundColor: row.color }}
                    aria-hidden="true"
                  />
                  {row.lever}
                </th>
                <td className="py-2 pr-4 text-muted-foreground">{row.description}</td>
                <td className="whitespace-nowrap py-2 text-right font-semibold tabular-nums text-foreground">
                  {formatUsd(row.amount)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </figcaption>
    </figure>
  );
}
