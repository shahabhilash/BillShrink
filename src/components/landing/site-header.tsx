'use client';

import * as React from 'react';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';
import { AnimatePresence, LazyMotion, domAnimation, m, useReducedMotion } from 'motion/react';

import { Button } from '@/components/ui/button';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { MOTION_DURATION, MOTION_EASE } from '@/lib/motion';

const NAV_LINKS = [
  { href: '#demo', label: 'Demo' },
  { href: '#how-it-works', label: 'How it works' },
  { href: '#faq', label: 'FAQ' },
] as const;

export function SiteHeader() {
  const [open, setOpen] = React.useState(false);
  const triggerRef = React.useRef<HTMLButtonElement | null>(null);
  const drawerRef = React.useRef<HTMLDivElement | null>(null);
  const shouldReduceMotion = useReducedMotion();

  const closeMenu = React.useCallback(() => {
    setOpen(false);
    window.requestAnimationFrame(() => {
      triggerRef.current?.focus();
    });
  }, []);

  // Lock body scroll and trap focus inside the mobile drawer while open.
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
        closeMenu();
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
  }, [open, closeMenu]);

  const drawerTransition = shouldReduceMotion
    ? { duration: 0.01 }
    : { duration: MOTION_DURATION.normal, ease: MOTION_EASE };

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-border/80 bg-background/85 backdrop-blur-md">
        <nav
          aria-label="Primary navigation"
          className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8"
        >
          <Link
            href="/"
            className="flex min-h-[44px] items-center gap-2 font-display text-lg font-bold tracking-tight text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <span
              aria-hidden="true"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-primary text-sm font-black text-primary-foreground"
            >
              B
            </span>
            <span>BillShrink</span>
          </Link>

          <div className="hidden items-center gap-2 md:flex">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="inline-flex min-h-[44px] items-center rounded-md px-3 text-sm font-medium text-muted-foreground transition-colors duration-fast ease-brand hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                {link.label}
              </Link>
            ))}
            <ThemeToggle />
            <Button asChild size="sm" className="ml-1 min-h-[44px]">
              <Link href="/calculate">Open calculator</Link>
            </Button>
          </div>

          <div className="flex items-center gap-1 md:hidden">
            <ThemeToggle />
            <Button
              ref={triggerRef}
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Open menu"
              aria-expanded={open}
              aria-controls="mobile-nav-drawer"
              onClick={() => setOpen(true)}
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </Button>
          </div>
        </nav>
      </header>

      <LazyMotion features={domAnimation}>
        <AnimatePresence>
          {open && (
            <div className="fixed inset-0 z-50 md:hidden">
              <m.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={drawerTransition}
                onClick={closeMenu}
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
                    onClick={closeMenu}
                  >
                    <X className="h-5 w-5" aria-hidden="true" />
                  </Button>
                </div>

                <div className="mt-4 flex flex-col gap-1">
                  {NAV_LINKS.map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={() => setOpen(false)}
                      className="flex min-h-[44px] items-center rounded-md px-3 text-sm font-medium text-foreground transition-colors duration-fast ease-brand hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {link.label}
                    </Link>
                  ))}
                </div>

                <div className="mt-auto border-t border-border pt-4">
                  <Button asChild className="w-full">
                    <Link href="/calculate" onClick={() => setOpen(false)}>
                      Start free audit
                    </Link>
                  </Button>
                </div>
              </m.div>
            </div>
          )}
        </AnimatePresence>
      </LazyMotion>
    </>
  );
}

