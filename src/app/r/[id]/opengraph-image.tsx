import { ImageResponse } from 'next/og';

import { fetchPublicReport, getAppBaseUrl } from '@/lib/server/public-report';

export const runtime = 'nodejs';
export const alt = 'BillShrink LLM Cost Optimization Report';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

function formatShortUsd(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}

interface OgImageProps {
  params: {
    id: string;
  };
}

export default async function OpenGraphImage({ params }: OgImageProps) {
  const payload = await fetchPublicReport(params.id);
  const baseUrl = getAppBaseUrl();
  const displayUrl = `${baseUrl.replace(/^https?:\/\//, '')}/r/${params.id}`;

  const headline =
    payload && payload.report.totals.annualSavings > 0
      ? `Could save ${formatShortUsd(payload.report.totals.annualSavings)}/yr on LLM costs`
      : 'Deterministic LLM cost audit';

  const currentMo = payload ? formatShortUsd(payload.report.totals.monthlyCurrentCost) : '—';
  const finalMo = payload ? formatShortUsd(payload.report.totals.monthlyFinalCost) : '—';
  const savedMo = payload ? formatShortUsd(payload.report.totals.monthlySavings) : '—';

  return new ImageResponse(
    <div
      style={{
        height: '100%',
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        backgroundColor: '#020617',
        color: '#f8fafc',
        padding: '64px',
        fontFamily: 'system-ui, -apple-system, sans-serif',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          width: '100%',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '14px',
            fontSize: 34,
            fontWeight: 800,
            letterSpacing: '-0.03em',
          }}
        >
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 10,
              backgroundColor: '#10b981',
              color: '#022c22',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 26,
              fontWeight: 900,
            }}
          >
            B
          </div>
          <span>BillShrink</span>
        </div>

        <div
          style={{
            fontSize: 20,
            color: '#94a3b8',
            border: '1px solid #334155',
            borderRadius: 999,
            padding: '8px 18px',
          }}
        >
          Free LLM Cost Optimizer
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <div
          style={{
            fontSize: 64,
            fontWeight: 800,
            lineHeight: 1.08,
            letterSpacing: '-0.035em',
            maxWidth: '980px',
          }}
        >
          {headline}
        </div>

        <div style={{ display: 'flex', gap: '36px', marginTop: '8px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <span style={{ fontSize: 18, color: '#94a3b8', textTransform: 'uppercase' }}>
              Current / mo
            </span>
            <span style={{ fontSize: 40, fontWeight: 700, color: '#e2e8f0' }}>{currentMo}</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <span style={{ fontSize: 18, color: '#94a3b8', textTransform: 'uppercase' }}>
              Optimised / mo
            </span>
            <span style={{ fontSize: 40, fontWeight: 700, color: '#34d399' }}>{finalMo}</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <span style={{ fontSize: 18, color: '#94a3b8', textTransform: 'uppercase' }}>
              Saved / mo
            </span>
            <span style={{ fontSize: 40, fontWeight: 700, color: '#6ee7b7' }}>{savedMo}</span>
          </div>
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderTop: '1px solid #1e293b',
          paddingTop: '24px',
          fontSize: 22,
          color: '#94a3b8',
        }}
      >
        <span>{displayUrl}</span>
        <span>Deterministic token math · zero double-counting</span>
      </div>
    </div>,
    {
      ...size,
    },
  );
}
