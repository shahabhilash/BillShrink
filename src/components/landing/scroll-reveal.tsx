'use client';

import * as React from 'react';

import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion';
import { cn } from '@/lib/utils';

interface ScrollRevealProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Reveals below-the-fold sections once using IntersectionObserver + CSS
 * transform/opacity transition (zero Framer Motion JS on the landing page).
 */
export function ScrollReveal({ children, className }: ScrollRevealProps) {
  const ref = React.useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = React.useState(false);
  const shouldReduceMotion = usePrefersReducedMotion();

  React.useEffect(() => {
    if (shouldReduceMotion) {
      setVisible(true);
      return;
    }

    const element = ref.current;
    if (!element) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 },
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, [shouldReduceMotion]);

  return (
    <div
      ref={ref}
      className={cn(
        'transition-[opacity,transform] duration-normal ease-brand motion-reduce:transition-none',
        visible || shouldReduceMotion ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0',
        className,
      )}
    >
      {children}
    </div>
  );
}
