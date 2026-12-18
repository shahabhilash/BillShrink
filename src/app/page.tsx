import Link from 'next/link';
import { ArrowRight, ChevronDown, Sparkles } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { EXAMPLE_WORKLOAD_DESCRIPTION } from '@/data/demo';
import { PRICING_LAST_CHECKED } from '@/data/models';

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Describe or enter workloads',
    description:
      'Add up to 10 API lines manually or paste a plain-English summary. Review every inferred field before anything runs.',
  },
  {
    step: '02',
    title: 'Run deterministic cost math',
    description:
      'Every dollar is calculated in pure code from verified provider pricing—never by an LLM—using sequential levers with zero double-counting.',
  },
  {
    step: '03',
    title: 'Share a clean savings report',
    description:
      'Get a shareable link with lever breakdown, top 3 model alternatives, and an honest verdict—even when your stack is already lean.',
  },
] as const;

const MOCKED_QUOTES = [
  {
    quote:
      'Seeing prefix caching calculated strictly after model downgrade stopped us from over-estimating our savings by half.',
    author: 'Maya R.',
    role: 'VP Engineering, Northwind Cloud (fictional)',
  },
  {
    quote:
      'Took three minutes to model our support bot and batch summariser. We shared the report link straight into our budget review.',
    author: 'David K.',
    role: 'Staff ML Engineer, Contoso Labs (fictional)',
  },
  {
    quote:
      'The calculator actually told us one of our pipelines was already efficient instead of pushing random migrations.',
    author: 'Priya S.',
    role: 'CTO, ExampleOps (fictional)',
  },
] as const;

const FAQ_ITEMS = [
  {
    question: 'Is my data stored?',
    answer:
      'Yes, minimally. When you generate a shareable report, we store the report ID, workload models, volumes, and computed savings so /r/[id] links work. Optional lead or price-drop alert emails and company names are stored separately in private tables and are never shown on public report pages. In-progress calculator drafts stay only in your browser localStorage.',
  },
  {
    question: 'How accurate is this?',
    answer: `All token pricing is sourced from official provider pricing pages (last checked ${PRICING_LAST_CHECKED}) and documented in PRICING_SOURCES.md. Estimates use transparent, conservative assumptions: 60% easy-request routing when quality allows, 1 cache write per 5-minute window, and a flat 20% Meterline committed discount on the remaining list cost. Treat results as directional planning numbers and validate with your own traffic evals.`,
  },
  {
    question: 'Does BillShrink use an LLM for cost calculations?',
    answer:
      'Never. All pricing and savings math runs deterministically in pure TypeScript. An LLM (Gemini) is only used if you opt into parsing a plain-English description into form fields, and you must review and confirm every extracted field first. The manual calculator works fully with AI turned off.',
  },
  {
    question: 'Are savings ever double-counted across levers?',
    answer:
      'No. Every lever runs sequentially on the remaining cost left by the previous step: (1) Downgrade, (2) Routing, (3) Caching on the final model only, (4) Batch discount, and (5) Meterline committed discount. The sum of all lever savings always equals current cost minus final cost.',
  },
  {
    question: 'Is BillShrink really free?',
    answer:
      'Yes—no sign-up, credit card, or API key is required to run calculations and share reports. BillShrink is powered by Meterline (a fictional committed-capacity sponsor created for this demo).',
  },
] as const;

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-border bg-background">
        <nav
          aria-label="Primary navigation"
          className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8"
        >
          <Link
            href="/"
            className="flex items-center gap-2 text-lg font-bold tracking-tight text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <span
              aria-hidden="true"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-slate-900 text-sm font-black text-emerald-400"
            >
              B
            </span>
            <span>BillShrink</span>
          </Link>

          <div className="flex items-center gap-4">
            <Link
              href="#how-it-works"
              className="hidden text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:inline"
            >
              How it works
            </Link>
            <Link
              href="#faq"
              className="hidden text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:inline"
            >
              FAQ
            </Link>
            <Button asChild size="sm">
              <Link href="/calculate">Open calculator</Link>
            </Button>
          </div>
        </nav>
      </header>

      <main id="main-content" className="flex-1">
        {/* Hero */}
        <section
          aria-labelledby="hero-heading"
          className="mx-auto max-w-6xl px-4 pb-16 pt-16 text-center sm:px-6 sm:pt-24 lg:px-8"
        >
          <p className="mx-auto mb-4 inline-flex items-center rounded-full border border-border bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
            Free · Deterministic math · No signup required
          </p>
          <h1
            id="hero-heading"
            className="mx-auto max-w-3xl text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl"
          >
            Cut your LLM bill without guessing or hype.
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base text-muted-foreground sm:text-lg">
            Model your real API workloads against verified provider pricing, apply sequential cost
            levers with zero double-counting, and get a shareable report.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button asChild size="lg" className="w-full sm:w-auto">
              <Link href="/calculate">
                Start free audit
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="w-full sm:w-auto">
              <Link href="/calculate?demo=1">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                Try one-click demo
              </Link>
            </Button>
          </div>
        </section>

        {/* One-click demo workload */}
        <section
          aria-labelledby="demo-heading"
          className="mx-auto max-w-4xl px-4 pb-16 sm:px-6 lg:px-8"
        >
          <Card className="border-slate-300 bg-slate-50">
            <CardHeader className="pb-3">
              <CardTitle id="demo-heading" className="text-lg">
                Try this example workload
              </CardTitle>
              <CardDescription>
                One click loads this plain-English description straight into the calculator intake.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <blockquote className="rounded-md border border-border bg-background p-4 text-sm leading-relaxed text-foreground">
                &ldquo;{EXAMPLE_WORKLOAD_DESCRIPTION}&rdquo;
              </blockquote>
              <Button asChild size="sm">
                <Link href="/calculate?demo=1">
                  Load this demo in intake
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
            </CardContent>
          </Card>
        </section>

        {/* How it works */}
        <section
          id="how-it-works"
          aria-labelledby="how-heading"
          className="border-t border-border bg-muted/30 py-16"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <h2
              id="how-heading"
              className="text-center text-2xl font-bold tracking-tight sm:text-3xl"
            >
              How it works
            </h2>
            <ol className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
              {HOW_IT_WORKS_STEPS.map((item) => (
                <li key={item.step} className="rounded-lg border border-border bg-card p-6">
                  <span className="text-xs font-bold tracking-widest text-muted-foreground">
                    STEP {item.step}
                  </span>
                  <h3 className="mt-2 text-lg font-semibold text-foreground">{item.title}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">{item.description}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Mocked social proof */}
        <section
          aria-labelledby="social-proof-heading"
          className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8"
        >
          <div className="mb-8 flex flex-col items-center gap-2 text-center">
            <span className="inline-flex items-center rounded-full border border-amber-300 bg-amber-100 px-3 py-0.5 text-xs font-semibold uppercase tracking-wide text-amber-900">
              Mocked for demo
            </span>
            <h2 id="social-proof-heading" className="text-2xl font-bold tracking-tight sm:text-3xl">
              What teams would say
            </h2>
            <p className="text-sm text-muted-foreground">
              Placeholder testimonials included for layout demonstration only.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {MOCKED_QUOTES.map((item) => (
              <figure
                key={item.author}
                className="flex flex-col justify-between rounded-lg border border-border bg-card p-6"
              >
                <blockquote className="text-sm leading-relaxed text-foreground">
                  &ldquo;{item.quote}&rdquo;
                </blockquote>
                <figcaption className="mt-4 border-t border-border pt-3 text-xs">
                  <p className="font-semibold text-foreground">{item.author}</p>
                  <p className="text-muted-foreground">{item.role}</p>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" aria-labelledby="faq-heading" className="border-t border-border py-16">
          <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
            <h2
              id="faq-heading"
              className="mb-8 text-center text-2xl font-bold tracking-tight sm:text-3xl"
            >
              Frequently asked questions
            </h2>
            <div className="space-y-3">
              {FAQ_ITEMS.map((item) => (
                <details
                  key={item.question}
                  className="group rounded-lg border border-border bg-card"
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-sm font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
                    <span>{item.question}</span>
                    <ChevronDown
                      className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
                      aria-hidden="true"
                    />
                  </summary>
                  <p className="border-t border-border px-5 py-4 text-sm leading-relaxed text-muted-foreground">
                    {item.answer}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-muted/30">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="space-y-1">
            <p className="font-semibold text-foreground">
              BillShrink — Powered by Meterline (fictional)
            </p>
            <p>
              Privacy: public report links show models, volumes, and savings only—never email
              addresses or company names.
            </p>
          </div>
          <p className="shrink-0">
            Pricing last checked:{' '}
            <time dateTime={PRICING_LAST_CHECKED} className="font-medium text-foreground">
              {PRICING_LAST_CHECKED}
            </time>
          </p>
        </div>
      </footer>
    </div>
  );
}
