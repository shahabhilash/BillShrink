import { notFound } from 'next/navigation';
import type { Metadata } from 'next';

import { ReportView } from '@/components/report/report-view';
import { reportSchema } from '@/lib/schemas';
import { getSupabaseAdmin } from '@/lib/server';

interface ReportPageProps {
  params: {
    id: string;
  };
}

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: ReportPageProps): Promise<Metadata> {
  return {
    title: `Report #${params.id} — BillShrink`,
    description: 'Deterministic LLM cost optimization report.',
  };
}

export default async function ReportPage({ params }: ReportPageProps) {
  const reportId = params.id.trim();
  if (!reportId || reportId.length > 64) {
    notFound();
  }

  let rawResult: unknown = null;
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('reports')
      .select('result')
      .eq('id', reportId)
      .maybeSingle();

    if (error || !data) {
      notFound();
    }
    rawResult = data.result;
  } catch {
    notFound();
  }

  const parsed = reportSchema.safeParse(rawResult);
  if (!parsed.success) {
    notFound();
  }

  return <ReportView report={parsed.data} reportId={reportId} />;
}
