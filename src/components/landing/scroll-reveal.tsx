'use client';

import * as React from 'react';
import { LazyMotion, domAnimation, m, useReducedMotion } from 'motion/react';

import { resolveFadeUpVariants } from '@/lib/motion';

interface ScrollRevealProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Reveals below-the-fold sections once using IntersectionObserver + Motion
 * (transform and opacity only; disabled under prefers-reduced-motion).
 */
export function ScrollReveal({ children, className }: ScrollRevealProps) {
  const ref = React.useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = React.useState(false);
  const shouldReduceMotion = useReducedMotion();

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

  const variants = resolveFadeUpVariants(shouldReduceMotion);

  return (
    <LazyMotion features={domAnimation}>
      <m.div
        ref={ref}
        initial="hidden"
        animate={visible ? 'visible' : 'hidden'}
        variants={variants}
        className={className}
      >
        {children}
      </m.div>
    </LazyMotion>
  );
}

