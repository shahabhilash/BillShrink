'use client';

import { useState } from 'react';
import { Check, Copy, ExternalLink } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';

interface ShareBarProps {
  shareUrl: string;
  annualSavingsUsd: number;
}

function formatShortUsd(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function ShareBar({ shareUrl, annualSavingsUsd }: ShareBarProps) {
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  const resolvedUrl =
    typeof window !== 'undefined' && shareUrl.startsWith('/')
      ? `${window.location.origin}${shareUrl}`
      : shareUrl;
  const tweetText =
    annualSavingsUsd > 0
      ? `Our BillShrink LLM cost audit found ${formatShortUsd(annualSavingsUsd)}/yr in potential savings (deterministic math, zero DB storage):`
      : 'Checked our LLM stack cost efficiency with BillShrink:';
  const twitterIntentUrl = `https://x.com/intent/tweet?text=${encodeURIComponent(tweetText)}&url=${encodeURIComponent(resolvedUrl)}`;

  async function handleCopy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(resolvedUrl);
      setCopied(true);
      toast({
        title: 'Stateless report link copied',
        description: 'Your workload is encoded in the URL — nothing is stored on any server.',
        variant: 'success',
      });
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
      toast({
        title: 'Copy failed',
        description: 'Copy the link directly from your browser address bar.',
        variant: 'destructive',
      });
    }
  }

  return (
    <div aria-label="Share report" className="flex flex-wrap items-center gap-2">
      <Button type="button" variant="outline" size="sm" onClick={handleCopy}>
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5 text-success" aria-hidden="true" />
            Copied link
          </>
        ) : (
          <>
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            Copy link
          </>
        )}
      </Button>

      <Button asChild variant="outline" size="sm">
        <a href={twitterIntentUrl} target="_blank" rel="noopener noreferrer">
          Post to X
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </Button>
    </div>
  );
}
