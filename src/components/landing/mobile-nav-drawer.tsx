'use client';

import * as React from 'react';
import Link from 'next/link';
import { X } from 'lucide-react';
import { AnimatePresence, LazyMotion, domAnimation, m } from 'motion/react';

import { Button } from '@/components/ui/button';
import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion';
import { MOTION_DURATION, MOTION_EASE } from '@/lib/motion';

interface MobileNavDrawerProps {
  open: boolean;
  links: ReadonlyArray<{ readonly href: string; readonly label: string }>;
  onClose: () => void;
  onNavigate: () => void;
}

export function MobileNavDrawer({ open, links, onClose, onNavigate }: MobileNavDrawerProps) {
  const drawerRef = React.useRef<HTMLDivElement | null>(null);
  const shouldReduceMotion = usePrefersReducedMotion();

  React.useEffect(() => {
    if (!open) {
      return;
    }

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const drawer = drawerRef.current;
    const focusables = drawer?.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
    );
    focusables?.[0]?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key !== 'Tab' || !drawer) {
        return;
      }

      const items = Array.from(
        drawer.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      );
      const first = items[0];
      const last = items[items.length - 1];
      if (!first || !last) {
        return;
      }

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  const drawerTransition = shouldReduceMotion
    ? { duration: 0.01 }
    : { duration: MOTION_DURATION.normal, ease: MOTION_EASE };

  return (
    <LazyMotion features={domAnimation}>
      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-50 md:hidden">
            <m.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={drawerTransition}
              onClick={onClose}
              aria-hidden="true"
              className="fixed inset-0 bg-background/70 backdrop-blur-sm"
            />
            <m.div
              ref={drawerRef}
              id="mobile-nav-drawer"
              role="dialog"
              aria-modal="true"
              aria-label="Mobile navigation"
              initial={shouldReduceMotion ? { opacity: 0 } : { x: '100%' }}
              animate={shouldReduceMotion ? { opacity: 1 } : { x: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { x: '100%' }}
              transition={drawerTransition}
              className="fixed inset-y-0 right-0 flex w-72 max-w-[85vw] flex-col border-l border-border bg-card p-5 shadow-lg"
            >
              <div className="flex items-center justify-between border-b border-border pb-3">
                <span className="font-display text-base font-bold text-foreground">Menu</span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Close menu"
                  onClick={onClose}
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </Button>
              </div>

              <div className="mt-4 flex flex-col gap-1">
                {links.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={onNavigate}
                    className="flex min-h-[44px] items-center rounded-md px-3 text-sm font-medium text-foreground transition-colors duration-fast ease-brand hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {link.label}
                  </Link>
                ))}
              </div>

              <div className="mt-auto border-t border-border pt-4">
                <Button asChild className="w-full">
                  <Link href="/calculate" onClick={onNavigate}>
                    Start free audit
                  </Link>
                </Button>
              </div>
            </m.div>
          </div>
        )}
      </AnimatePresence>
    </LazyMotion>
  );
}
