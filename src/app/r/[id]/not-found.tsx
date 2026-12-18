import Link from 'next/link';

import { Button } from '@/components/ui/button';

export default function ReportNotFound() {
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-4 py-20 text-center">
      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">404</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">Report not found</h1>
      <p className="mt-3 text-sm text-muted-foreground">
        This report ID does not exist or may have expired. Run a fresh deterministic calculation to
        generate a new shareable link.
      </p>
      <Button asChild className="mt-6">
        <Link href="/calculate">Open calculator</Link>
      </Button>
    </main>
  );
}
