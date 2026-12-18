'use client';

import Link from 'next/link';

import { Button } from '@/components/ui/button';

interface ErrorProps {
  reset: () => void;
}

export default function ReportError({ reset }: ErrorProps) {
  return (
    <main
      id="main-content"
      className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-4 py-20 text-center"
    >
      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Error</p>
      <h1 className="mt-2 text-2xl font-bold tracking-tight">Could not load this report</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        There was a problem loading the report data. Try again or run a new calculation.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button type="button" onClick={reset}>
          Try again
        </Button>
        <Button asChild variant="outline">
          <Link href="/calculate">Open calculator</Link>
        </Button>
      </div>
    </main>
  );
}
