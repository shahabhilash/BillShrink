'use client';

import * as React from 'react';
import { HelpCircle, X } from 'lucide-react';

import { Button } from '@/components/ui/button';

export function TokenHelpPopover() {
  const [open, setOpen] = React.useState(false);
  const containerRef = React.useRef<HTMLSpanElement | null>(null);
  const panelId = React.useId();

  React.useEffect(() => {
    if (!open) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('mousedown', handleClickOutside);
    };
  }, [open]);

  return (
    <span ref={containerRef} className="relative inline-flex items-center">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex min-h-[28px] items-center gap-1 rounded px-1.5 text-[11px] font-medium text-primary transition-colors duration-fast ease-brand hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
        <span>What&apos;s a token?</span>
      </button>

      {open && (
        <div
          id={panelId}
          role="dialog"
          aria-label="Token explanation"
          className="absolute left-0 top-full z-40 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-lg border border-border bg-popover p-4 text-left text-xs text-popover-foreground shadow-lg"
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="font-semibold text-foreground">What&apos;s a token?</p>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              aria-label="Close token explanation"
              onClick={() => setOpen(false)}
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </div>
          <p className="leading-relaxed text-muted-foreground">
            Models process text in chunks called <strong className="text-foreground">tokens</strong>
            . In English, <strong className="text-foreground">1 token ≈ 4 characters</strong> or
            about ¾ of a word.
          </p>
          <ul className="mt-2.5 space-y-1 border-t border-border pt-2.5 text-muted-foreground">
            <li>• Short chat prompt: ~150–400 tokens</li>
            <li>• 1 page of text (~500 words): ~650 tokens</li>
            <li>• Typical FAQ/RAG call: ~1,500–3,000 in / ~300 out</li>
          </ul>
        </div>
      )}
    </span>
  );
}
