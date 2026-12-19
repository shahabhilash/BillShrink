'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

import { SiteHeader } from '@/components/landing/site-header';
import { ReportView } from '@/components/report/report-view';
import { Button } from '@/components/ui/button';
import { loadTempReport, type StoredReportPayload } from '@/lib/storage/workload-storage';

export default function CalculateResultsPage() {
  const [payload, setPayload] = useState<StoredReportPayload | null>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    setPayload(loadTempReport());
    setChecked(true);
  }, []);

  if (!checked) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-16 text-center text-sm text-muted-foreground">
        Loading results...
      </main>
    );
  }

  if (!payload) {
    return (
      <main className="mx-auto flex max-w-xl flex-col items-center justify-center px-4 py-20 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">No report found yet</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Enter your workload lines to calculate deterministic LLM savings.
        </p>
        <Button asChild className="mt-6">
          <Link href="/calculate">Go to calculator</Link>
        </Button>
      </main>
    );
  }

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-background">
      <SiteHeader />
      <ReportView report={payload.report} reportId={payload.id} backHref="/calculate" />
    </div>
  );
}
