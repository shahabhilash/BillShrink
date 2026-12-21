'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

import { SiteHeader } from '@/components/landing/site-header';
import { ReportView } from '@/components/report/report-view';
import { Button } from '@/components/ui/button';
import { calculate, type Report } from '@/lib/engine';
import { toEngineWorkloadLines, type WorkloadFormValues } from '@/lib/schemas';
import { buildStatelessReportUrl, decodeWorkloadsFromParam } from '@/lib/storage/share-url';
import { loadTempReport } from '@/lib/storage/workload-storage';

interface ResolvedResult {
  readonly id: string;
  readonly shareUrl: string;
  readonly workloads?: WorkloadFormValues;
  readonly report: Report;
}

export default function CalculateResultsPage() {
  const [resolved, setResolved] = useState<ResolvedResult | null>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const encoded = params.get('d');
    const decoded = decodeWorkloadsFromParam(encoded);

    if (decoded) {
      try {
        const report = calculate(toEngineWorkloadLines(decoded.lines));
        setResolved({
          id: 'shared',
          shareUrl: buildStatelessReportUrl(window.location.origin, decoded),
          workloads: decoded,
          report,
        });
        setChecked(true);
        return;
      } catch {
        // Fall through to session storage check if URL payload cannot calculate.
      }
    }

    const stored = loadTempReport();
    if (stored) {
      const shareUrl = stored.workloads
        ? buildStatelessReportUrl(window.location.origin, stored.workloads)
        : '/calculate/results';
      setResolved({
        id: stored.id,
        shareUrl,
        workloads: stored.workloads,
        report: stored.report,
      });
    }
    setChecked(true);
  }, []);

  if (!checked) {
    return (
      <div className="flex min-h-screen flex-col bg-background">
        <SiteHeader />
        <main className="mx-auto max-w-5xl px-4 py-16 text-center text-sm text-muted-foreground">
          Loading results...
        </main>
      </div>
    );
  }

  if (!resolved) {
    return (
      <div className="flex min-h-screen flex-col bg-background">
        <SiteHeader />
        <main className="mx-auto flex max-w-xl flex-col items-center justify-center px-4 py-20 text-center">
          <h1 className="font-display text-2xl font-semibold tracking-tight">
            No report in this session yet
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Nothing is stored in a database, so reports clear when you close the tab. Run a quick
            calculation to generate a new report.
          </p>
          <Button asChild className="mt-6">
            <Link href="/calculate">Go to calculator</Link>
          </Button>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-background">
      <SiteHeader />
      <ReportView
        report={resolved.report}
        reportId={resolved.id}
        shareUrl={resolved.shareUrl}
        workloads={resolved.workloads?.lines}
        backHref="/calculate"
      />
    </div>
  );
}
