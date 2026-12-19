'use client';

import * as React from 'react';
import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion';

interface AnimatedUsdProps {
  value: number;
  suffix?: string;
}

function formatUsd(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: amount > 0 && amount < 10 ? 2 : 0,
  }).format(amount);
}

/**
 * Counts up smoothly using requestAnimationFrame and always lands EXACTLY
 * on the true `value`. Renders statically under `prefers-reduced-motion`.
 */
export function AnimatedUsd({ value, suffix }: AnimatedUsdProps) {
  const shouldReduceMotion = usePrefersReducedMotion();
  const [displayValue, setDisplayValue] = React.useState(shouldReduceMotion ? value : 0);

  React.useEffect(() => {
    if (shouldReduceMotion || value === 0) {
      setDisplayValue(value);
      return;
    }

    let rafId = 0;
    const durationMs = 650;
    const start = performance.now();

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      if (t >= 1) {
        setDisplayValue(value);
        return;
      }
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayValue(value * eased);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [value, shouldReduceMotion]);

  return (
    <span className="tabular-nums">
      {formatUsd(displayValue)}
      {suffix}
    </span>
  );
}
