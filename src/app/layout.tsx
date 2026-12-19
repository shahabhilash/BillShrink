import type { Metadata } from 'next';
import { Inter, Space_Grotesk } from 'next/font/google';

import { ToastProvider } from '@/components/ui/toast';

import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  preload: true,
  adjustFontFallback: true,
  variable: '--font-inter',
});

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  display: 'swap',
  preload: false,
  adjustFontFallback: true,
  variable: '--font-space-grotesk',
});

const THEME_INIT_SCRIPT = `(function(){try{var k='billshrink:theme';var s=localStorage.getItem(k);var d=s==='dark'||(!s&&window.matchMedia('(prefers-color-scheme: dark)').matches);if(d){document.documentElement.classList.add('dark');}else{document.documentElement.classList.remove('dark');}}catch(e){}})();`;

const appUrl =
  process.env.NEXT_PUBLIC_APP_URL?.trim() && process.env.NEXT_PUBLIC_APP_URL.startsWith('http')
    ? process.env.NEXT_PUBLIC_APP_URL.trim()
    : 'http://localhost:3000';

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: 'BillShrink — Free LLM Cost Optimizer',
    template: '%s — BillShrink',
  },
  description:
    'Deterministic LLM cost analysis using verified provider pricing. Zero double-counting across downgrade, routing, caching, batch, and committed discounts.',
  openGraph: {
    title: 'BillShrink — Free LLM Cost Optimizer',
    description:
      'Model your real API workloads against verified provider pricing with zero double-counting.',
    type: 'website',
    siteName: 'BillShrink',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'BillShrink — Free LLM Cost Optimizer',
    description:
      'Model your real API workloads against verified provider pricing with zero double-counting.',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${spaceGrotesk.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen bg-background font-sans text-foreground antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
        >
          Skip to main content
        </a>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
