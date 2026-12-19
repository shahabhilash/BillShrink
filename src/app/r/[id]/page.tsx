import { notFound } from 'next/navigation';
import type { Metadata } from 'next';

import { SiteHeader } from '@/components/landing/site-header';
import { ReportView } from '@/components/report/report-view';
import { fetchPublicReport, getAppBaseUrl } from '@/lib/server/public-report';

interface ReportPageProps {
  params: {
    id: string;
  };
}

export const dynamic = 'force-dynamic';

function formatShortUsd(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}

export async function generateMetadata({ params }: ReportPageProps): Promise<Metadata> {
  const payload = await fetchPublicReport(params.id);
  const baseUrl = getAppBaseUrl();
  const pageUrl = `${baseUrl}/r/${encodeURIComponent(params.id)}`;
  const ogImageUrl = `${pageUrl}/opengraph-image`;

  if (!payload) {
    return {
      title: 'Report not found — BillShrink',
      description: 'This LLM cost optimization report could not be found.',
    };
  }

  const { totals } = payload.report;
  const title =
    totals.annualSavings > 0
      ? `Could save ${formatShortUsd(totals.annualSavings)}/yr on LLM costs — BillShrink`
      : `LLM Cost Audit #${payload.id} — BillShrink`;
  const description = `Current spend ${formatShortUsd(totals.monthlyCurrentCost)}/mo → optimised ${formatShortUsd(totals.monthlyFinalCost)}/mo (${formatShortUsd(totals.annualSavings)}/yr saved). Deterministic token math, zero guesswork.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'website',
      url: pageUrl,
      siteName: 'BillShrink',
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImageUrl],
    },
  };
}

export default async function ReportPage({ params }: ReportPageProps) {
  const payload = await fetchPublicReport(params.id);
  if (!payload) {
    notFound();
  }

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-background">
      <SiteHeader />
      <ReportView
        report={payload.report}
        reportId={payload.id}
        workloads={payload.workloads}
        backHref="/calculate"
      />
    </div>
  );
}
