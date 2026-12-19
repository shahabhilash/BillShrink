'use client';

import * as React from 'react';
import { X } from 'lucide-react';
import { AnimatePresence, LazyMotion, domAnimation, m } from 'motion/react';

import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion';
import { resolveFadeUpVariants } from '@/lib/motion';
import { cn } from '@/lib/utils';

import type { ToastMessage, ToastVariant } from './toast';

const VARIANT_CLASSES: Readonly<Record<ToastVariant, string>> = {
  default: 'border-border bg-popover text-popover-foreground',
  success: 'border-success/30 bg-success-subtle text-success',
  warning: 'border-warning/40 bg-warning-subtle text-warning',
  destructive: 'border-destructive/40 bg-destructive text-destructive-foreground',
};

interface ToastViewportProps {
  items: readonly ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastViewport({ items, onDismiss }: ToastViewportProps) {
  const shouldReduceMotion = usePrefersReducedMotion();
  const variants = resolveFadeUpVariants(shouldReduceMotion);

  return (
    <LazyMotion features={domAnimation}>
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2"
      >
        <AnimatePresence>
          {items.map((item) => {
            const variant = item.variant ?? 'default';
            return (
              <m.div
                key={item.id}
                role={variant === 'destructive' ? 'alert' : 'status'}
                initial="hidden"
                animate="visible"
                exit="exit"
                variants={variants}
                className={cn(
                  'pointer-events-auto flex items-start justify-between gap-3 rounded-lg border p-4 shadow-md',
                  VARIANT_CLASSES[variant],
                )}
              >
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold">{item.title}</p>
                  {item.description && <p className="text-xs opacity-90">{item.description}</p>}
                </div>
                <button
                  type="button"
                  onClick={() => onDismiss(item.id)}
                  aria-label="Dismiss notification"
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md opacity-70 transition-opacity duration-fast ease-brand hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </m.div>
            );
          })}
        </AnimatePresence>
      </div>
    </LazyMotion>
  );
}
