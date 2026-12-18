import 'server-only';

export interface ReportEmailContent {
  readonly subject: string;
  readonly html: string;
  readonly text: string;
}

function escapeHtml(raw: string): string {
  return raw
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function buildReportEmail(reportUrl: string, company?: string): ReportEmailContent {
  const safeUrl = escapeHtml(reportUrl);
  const greeting = company?.trim() ? `Hi ${company.trim()} team,` : 'Hi there,';
  const safeGreeting = escapeHtml(greeting);

  const subject = 'Your BillShrink LLM Cost Optimization Report';

  const text = [
    greeting,
    '',
    'Here is the link to your deterministic BillShrink LLM cost optimization report:',
    reportUrl,
    '',
    'Every saving in this report is calculated sequentially with zero double-counting.',
    'You can bookmark or share this link — it never displays your email address or company name.',
    '',
    '— BillShrink',
  ].join('\n');

  const html = `<!doctype html>
<html lang="en">
  <body style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;line-height:1.6;color:#0f172a;background:#f8fafc;margin:0;padding:24px;">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:10px;padding:28px;">
      <p style="font-size:14px;font-weight:700;letter-spacing:-0.01em;margin:0 0 16px;color:#0f172a;">BillShrink</p>
      <p style="margin:0 0 12px;font-size:15px;">${safeGreeting}</p>
      <p style="margin:0 0 20px;font-size:15px;color:#334155;">
        Here is the link to your deterministic LLM cost optimization report:
      </p>
      <p style="margin:0 0 24px;">
        <a href="${safeUrl}" style="display:inline-block;background:#0f172a;color:#ffffff;text-decoration:none;padding:10px 18px;border-radius:6px;font-size:14px;font-weight:600;">
          View your report
        </a>
      </p>
      <p style="margin:0 0 12px;font-size:13px;color:#475569;word-break:break-all;">
        Direct link: <a href="${safeUrl}" style="color:#0f172a;">${safeUrl}</a>
      </p>
      <p style="margin:20px 0 0;font-size:12px;color:#64748b;border-top:1px solid #e2e8f0;padding-top:14px;">
        Public report links show only models, volumes, and savings — never your email address or company name.
      </p>
    </div>
  </body>
</html>`;

  return { subject, html, text };
}
