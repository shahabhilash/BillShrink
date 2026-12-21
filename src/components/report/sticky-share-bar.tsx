'use client';

import * as React from 'react';
import { Bookmark, Link2 } from 'lucide-react';
import { AnimatePresence, LazyMotion, domAnimation, m } from 'motion/react';

import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion';
import { MOTION_DURATION, MOTION_EASE } from '@/lib/motion';

interface StickyShareBarProps {
  shareUrl: string;
  annualSavingsUsd: number;
}

function formatShortUsd(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function StickyShareBar({ shareUrl, annualSavingsUsd }: StickyShareBarProps) {
  const [visible, setVisible] = React.useState(false);
  const shouldReduceMotion = usePrefersReducedMotion();
  const { toast } = useToast();

  React.useEffect(() => {
    const handleScroll = () => {
      setVisible(window.scrollY > 280);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  async function handleCopy(): Promise<void> {
    const resolvedUrl = shareUrl.startsWith('/')
      ? `${window.location.origin}${shareUrl}`
      : shareUrl;
    try {
      await navigator.clipboard.writeText(resolvedUrl);
      toast({
        title: 'Stateless report link copied',
        description: 'Everything lives in the URL — nothing is stored in a database.',
        variant: 'success',
      });
    } catch {
      toast({
        title: 'Could not copy link',
        description: 'Copy the URL directly from your browser address bar.',
        variant: 'destructive',
      });
    }
  }

  return (
    <LazyMotion features={domAnimation}>
      <AnimatePresence>
        {visible && (
          <m.div
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 16 }}
            animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 16 }}
            transition={
              shouldReduceMotion
                ? { duration: 0.01 }
                : { duration: MOTION_DURATION.fast, ease: MOTION_EASE }
            }
            role="region"
            aria-label="Save or share report"
            className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 px-4 py-3 shadow-lg backdrop-blur-md"
          >
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
              <div className="min-w-0 truncate text-xs sm:text-sm">
                <span className="font-semibold text-foreground">
                  {annualSavingsUsd > 0
                    ? `${formatShortUsd(annualSavingsUsd)}/yr potential savings`
                    : 'Zero-storage report'}
                </span>
                <span className="ml-2 hidden text-muted-foreground sm:inline">
                  Clears when you close this tab
                </span>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <Button asChild variant="outline" size="sm">
                  <a href="#book-call">
                    <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden xs:inline">Save report</span>
                  </a>
                </Button>
                <Button type="button" size="sm" onClick={handleCopy}>
                  <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Share
                </Button>
              </div>
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </LazyMotion>
  );
}
