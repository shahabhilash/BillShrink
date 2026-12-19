'use client';

import * as React from 'react';
import { X } from 'lucide-react';
import { AnimatePresence, LazyMotion, domAnimation, m, useReducedMotion } from 'motion/react';

import { resolveFadeUpVariants } from '@/lib/motion';
import { cn } from '@/lib/utils';

export type ToastVariant = 'default' | 'success' | 'warning' | 'destructive';

export interface ToastMessage {
  readonly id: string;
  readonly title: string;
  readonly description?: string;
  readonly variant?: ToastVariant;
  readonly durationMs?: number;
}

interface ToastContextValue {
  readonly toast: (input: Omit<ToastMessage, 'id'>) => void;
  readonly dismiss: (id: string) => void;
}

const ToastContext = React.createContext<ToastContextValue | null>(null);

const VARIANT_CLASSES: Readonly<Record<ToastVariant, string>> = {
  default: 'border-border bg-popover text-popover-foreground',
  success: 'border-success/30 bg-success-subtle text-success',
  warning: 'border-warning/40 bg-warning-subtle text-warning',
  destructive: 'border-destructive/40 bg-destructive text-destructive-foreground',
};

export function useToast(): ToastContextValue {
  const ctx = React.useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = React.useState<ToastMessage[]>([]);
  const shouldReduceMotion = useReducedMotion();
  const variants = resolveFadeUpVariants(shouldReduceMotion);

  const dismiss = React.useCallback((id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const toast = React.useCallback(
    ({ durationMs = 4000, ...rest }: Omit<ToastMessage, 'id'>) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      setItems((prev) => [...prev.slice(-3), { id, durationMs, ...rest }]);
      window.setTimeout(() => {
        dismiss(id);
      }, durationMs);
    },
    [dismiss],
  );

  return (
    <ToastContext.Provider value={{ toast, dismiss }}>
      {children}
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
                    onClick={() => dismiss(item.id)}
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
    </ToastContext.Provider>
  );
}
