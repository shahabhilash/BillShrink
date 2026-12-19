'use client';

import { useState } from 'react';
import { Check, Copy, ExternalLink } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';

interface ShareBarProps {
  reportId: string;
  annualSavingsUsd: number;
}

function formatShortUsd(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function ShareBar({ reportId, annualSavingsUsd }: ShareBarProps) {
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  const sharePath = `/r/${reportId}`;
  const shareUrl =
    typeof window !== 'undefined' ? `${window.location.origin}${sharePath}` : sharePath;
  const tweetText =
    annualSavingsUsd > 0
      ? `Our BillShrink LLM cost audit found ${formatShortUsd(annualSavingsUsd)}/yr in potential savings (deterministic math, zero guesswork):`
      : 'Checked our LLM stack cost efficiency with BillShrink:';
  const twitterIntentUrl = `https://x.com/intent/tweet?text=${encodeURIComponent(tweetText)}&url=${encodeURIComponent(shareUrl)}`;

  async function handleCopy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      toast({
        title: 'Report link copied',
        description: 'Ready to paste into Slack, Notion, or email.',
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
