'use client';

import { Calendar, Copy, Download } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/components/ui/toast';
import type { Report } from '@/lib/engine';

const DEFAULT_BOOKING_URL =
  'mailto:hello@meterline.example?subject=Meterline%20committed%20capacity%20review';

interface LeadCaptureCardProps {
  reportId: string;
  shareUrl: string;
  report: Report;
}

function getBookingUrl(): string {
  const envUrl = process.env.NEXT_PUBLIC_BOOKING_URL?.trim();
  if (
    envUrl &&
    (envUrl.startsWith('https://') || envUrl.startsWith('http://') || envUrl.startsWith('mailto:'))
  ) {
    return envUrl;
  }
  return DEFAULT_BOOKING_URL;
}

export function LeadCaptureCard({ reportId, shareUrl, report }: LeadCaptureCardProps) {
  const { toast } = useToast();
  const showBookingCta = report.totals.monthlySavings > 1000;
  const bookingUrl = getBookingUrl();

  async function handleCopyLink(): Promise<void> {
    const resolvedUrl = shareUrl.startsWith('/')
      ? `${window.location.origin}${shareUrl}`
      : shareUrl;
    try {
      await navigator.clipboard.writeText(resolvedUrl);
      toast({
        title: 'Report link copied',
        description: 'Open it anytime — the link carries your workload with no database needed.',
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

  function handleDownloadJson(): void {
    const blob = new Blob([JSON.stringify({ id: reportId, report }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `billshrink-report-${reportId}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <Card id="book-call" className="scroll-mt-8 border-border">
      <CardHeader>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <CardTitle className="text-xl">Keep or share this report</CardTitle>
            <CardDescription>
              Nothing is saved on our servers and this tab&apos;s session clears when you close it.
              Copy the self-contained link or download a local JSON copy before leaving.
            </CardDescription>
          </div>

          {showBookingCta && (
            <Button
              asChild
              size="default"
              className="w-fit shrink-0 shadow-[0_0_24px_-4px_hsl(var(--primary)/0.55)] ring-1 ring-primary/40"
            >
              <a
                href={bookingUrl}
                target={bookingUrl.startsWith('http') ? '_blank' : undefined}
                rel={bookingUrl.startsWith('http') ? 'noopener noreferrer' : undefined}
              >
                <Calendar className="h-4 w-4" aria-hidden="true" />
                Book a call with Meterline
              </a>
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent className="flex flex-wrap items-center gap-3">
        <Button type="button" onClick={handleCopyLink}>
          <Copy className="h-4 w-4" aria-hidden="true" />
          Copy shareable link
        </Button>
        <Button type="button" variant="outline" onClick={handleDownloadJson}>
          <Download className="h-4 w-4" aria-hidden="true" />
          Download JSON
        </Button>
      </CardContent>
    </Card>
  );
}
