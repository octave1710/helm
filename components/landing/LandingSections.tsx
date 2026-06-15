import {
  ArrowRight,
  BadgeCheck,
  Bell,
  FileText,
  History,
  Radar,
  ShieldCheck,
  Shuffle,
  TrendingDown,
  Upload,
} from "lucide-react";
import type { ReactNode } from "react";
import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";
import { Reveal, Stagger, StaggerItem } from "@/components/ui/Motion";
import { SOURCE_LABELS } from "@/lib/types";

function SectionHead({ eyebrow, title, sub }: { eyebrow: string; title: string; sub?: string }) {
  return (
    <Reveal className="mx-auto max-w-2xl text-center">
      <p className="mono-label">{eyebrow}</p>
      <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">{title}</h2>
      {sub ? <p className="mt-4 text-base leading-relaxed text-muted">{sub}</p> : null}
    </Reveal>
  );
}

export function SourceStrip() {
  return (
    <div className="border-b border-line/60 bg-bg-raised/40">
      <Container className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 py-6 sm:justify-between">
        <span className="mono-label">Reads native exports from</span>
        <div className="flex flex-wrap items-center gap-x-7 gap-y-2">
          {Object.values(SOURCE_LABELS).map((label) => (
            <span key={label} className="text-sm font-medium text-faint transition-colors hover:text-ink">
              {label}
            </span>
          ))}
        </div>
      </Container>
    </div>
  );
}

export function ProblemSection() {
  const stats = [
    { v: "39 hrs", l: "per month spent making decisions teams cannot fully defend" },
    { v: "36%", l: "average Google Ads waste measured across B2B SaaS accounts" },
    { v: "30 to 50%", l: "of iOS purchases now unattributable after ATT" },
  ];
  return (
    <section className="py-24">
      <Container>
        <SectionHead
          eyebrow="The problem"
          title="Six dashboards. Still flying blind."
          sub="Marketing performance lives in five tools and the story lives nowhere. Teams export, paste and reconcile for hours, then still cannot tell the CFO which channel is profitable this week."
        />
        <Stagger className="mt-14 grid gap-4 sm:grid-cols-3">
          {stats.map((s) => (
            <StaggerItem key={s.v}>
              <div className="ticked-corners h-full rounded-lg border bg-surface p-6">
                <div className="tabular font-display text-4xl font-semibold text-accent">{s.v}</div>
                <p className="mt-3 text-sm leading-relaxed text-muted">{s.l}</p>
              </div>
            </StaggerItem>
          ))}
        </Stagger>
      </Container>
    </section>
  );
}

export function HowItWorks() {
  const steps = [
    {
      icon: Upload,
      n: "01",
      t: "Connect or upload",
      d: "Drop your Google Ads, Meta, GA4 and Shopify exports, or explore the demo data. Your files are parsed in your browser and never leave it.",
    },
    {
      icon: ShieldCheck,
      n: "02",
      t: "Data quality check",
      d: "Helm scores your data A to F across completeness, consistency, accuracy and coherence before it draws a single conclusion.",
    },
    {
      icon: FileText,
      n: "03",
      t: "Intelligence brief",
      d: "A two page decision brief. What to change, why, the projected dollar impact, and a confidence score on every move.",
    },
  ];
  return (
    <section className="border-y border-line/60 bg-bg-raised/30 py-24">
      <Container>
        <SectionHead eyebrow="How it works" title="From raw exports to a decision in one pass." />
        <Stagger className="mt-14 grid gap-4 md:grid-cols-3">
          {steps.map((s) => (
            <StaggerItem key={s.n}>
              <div className="group h-full rounded-lg border bg-surface p-6 transition-colors hover:border-line-strong">
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-md border border-accent/30 bg-accent/10 text-accent">
                    <s.icon className="h-5 w-5" />
                  </div>
                  <span className="tabular text-sm text-faint">{s.n}</span>
                </div>
                <h3 className="mt-5 font-display text-lg font-semibold text-ink">{s.t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{s.d}</p>
              </div>
            </StaggerItem>
          ))}
        </Stagger>
      </Container>
    </section>
  );
}

function BriefMock() {
  return (
    <div className="ticked-corners card-elev rounded-xl border bg-surface p-6">
      <div className="flex items-center justify-between border-b border-line pb-3">
        <span className="mono-label">Performance intelligence brief</span>
        <span className="text-2xs text-faint">Last 7 days</span>
      </div>
      <p className="mt-4 text-sm font-medium text-ink">
        ROAS held at 3.0x. One tracking gap and one saturated channel are costing you.
      </p>
      <div className="mt-4 rounded-md border border-accent/20 bg-accent/5 p-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-ink">Reallocation 1</span>
          <span className="rounded-full border border-accent/30 bg-accent/10 px-2 py-0.5 text-2xs text-accent">
            High confidence
          </span>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-muted">
          Move $80k from Social prospecting to Search. Social marginal ROAS dropped to 1.7x against Search at
          3.5x. Saturation curve hit.
        </p>
        <div className="mt-3 flex items-center justify-between border-t border-line pt-3">
          <span className="text-2xs text-muted">Projected impact, 30 days</span>
          <span className="tabular text-sm font-semibold text-accent">+$340k pipeline</span>
        </div>
      </div>
      <ul className="mt-4 space-y-2.5">
        {[
          "Critical. Paid conversions zeroed Jun 5 to 6 while spend ran. Fix the tag.",
          "Kill Lookalike 1% US. Frequency 3.4, CTR down 28%.",
        ].map((t) => (
          <li key={t} className="flex gap-2.5 text-xs leading-relaxed text-muted">
            <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-negative" />
            {t}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function BriefPreview() {
  const points = [
    "A causal narrative that explains the why, not just the what.",
    "Cross-platform reallocation moves ranked by dollar impact.",
    "Audiences to kill and creatives to refresh before they crater.",
    "Loss prevention and a memory of every past decision.",
  ];
  return (
    <section className="py-24">
      <Container className="grid items-center gap-12 lg:grid-cols-2">
        <Reveal>
          <p className="mono-label">The output</p>
          <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            A decision, not a chart.
          </h2>
          <p className="mt-4 text-base leading-relaxed text-muted">
            Dashboards show you numbers. Helm reads them for you and writes the move. Grounded strictly in your
            computed metrics, so it never invents a figure.
          </p>
          <ul className="mt-7 space-y-3">
            {points.map((p) => (
              <li key={p} className="flex gap-3 text-sm text-ink">
                <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                {p}
              </li>
            ))}
          </ul>
          <div className="mt-8">
            <Button href="/demo" variant="outline">
              See a full brief <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </Reveal>
        <Reveal delay={0.1}>
          <BriefMock />
        </Reveal>
      </Container>
    </section>
  );
}

export function FeatureGrid() {
  const features = [
    { icon: Shuffle, t: "Cross-platform arbitrage", d: "Move budget to the channel with the best marginal ROAS, with dollar estimates per move." },
    { icon: Radar, t: "Audience radar", d: "Fatigued audiences to kill and fresh ones to test, before performance craters." },
    { icon: TrendingDown, t: "Waste detection", d: "Spend running against zero conversions, broken tags and budget leaks, all flagged." },
    { icon: History, t: "Decision memory", d: "Every past reallocation tracked against the impact it actually produced." },
    { icon: Bell, t: "Anomaly alerts", d: "Anything that moves past your threshold, surfaced the moment it happens." },
    { icon: ShieldCheck, t: "Data quality agent", d: "A health score on your data so the brief is defendable, not guesswork." },
  ];
  return (
    <section className="border-y border-line/60 bg-bg-raised/30 py-24">
      <Container>
        <SectionHead eyebrow="What you get" title="Everything a paid media director would check, automated." />
        <Stagger className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <StaggerItem key={f.t}>
              <div className="group h-full rounded-lg border bg-surface p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-accent/40">
                <f.icon className="h-5 w-5 text-accent" />
                <h3 className="mt-4 font-display text-base font-semibold text-ink">{f.t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{f.d}</p>
              </div>
            </StaggerItem>
          ))}
        </Stagger>
      </Container>
    </section>
  );
}

function DashboardMock() {
  const tiles = [
    { l: "Blended ROAS", v: "3.02x" },
    { l: "Paid spend", v: "$2.0M" },
    { l: "Revenue", v: "$6.2M" },
    { l: "CPA", v: "$30" },
  ];
  const bars = [62, 80, 44, 92, 58, 74, 38];
  return (
    <div className="card-elev overflow-hidden rounded-xl border bg-surface">
      <div className="flex items-center gap-1.5 border-b border-line px-4 py-3">
        <span className="h-2.5 w-2.5 rounded-full bg-line-strong" />
        <span className="h-2.5 w-2.5 rounded-full bg-line-strong" />
        <span className="h-2.5 w-2.5 rounded-full bg-line-strong" />
        <span className="mono-label ml-3">helm / demo</span>
      </div>
      <div className="p-5">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {tiles.map((t) => (
            <div key={t.l} className="rounded-md border bg-bg-raised p-3">
              <div className="text-2xs text-muted">{t.l}</div>
              <div className="tabular mt-1 text-lg font-semibold text-ink">{t.v}</div>
            </div>
          ))}
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-[1.6fr_1fr]">
          <div className="rounded-md border bg-bg-raised p-4">
            <div className="mono-label">Spend vs revenue</div>
            <svg viewBox="0 0 300 90" className="mt-3 h-24 w-full" preserveAspectRatio="none" aria-hidden>
              <polyline points="0,70 40,60 80,64 120,44 160,50 200,30 240,38 300,18" fill="none" stroke="var(--revenue)" strokeWidth="2" />
              <polyline points="0,78 40,74 80,76 120,70 160,72 200,66 240,70 300,64" fill="none" stroke="var(--spend)" strokeWidth="1.6" />
            </svg>
          </div>
          <div className="flex items-end justify-between gap-1.5 rounded-md border bg-bg-raised p-4">
            {bars.map((h, i) => (
              <div key={i} className="w-full rounded-sm bg-accent/70" style={{ height: `${h}%` }} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function DemoPreview() {
  return (
    <section className="py-24">
      <Container>
        <SectionHead
          eyebrow="The command center"
          title="A dashboard behind every brief."
          sub="When you want the detail, it is one click away. KPIs with deltas, channel efficiency, a sortable campaign table and a live alert feed."
        />
        <Reveal className="mt-12" delay={0.05}>
          <DashboardMock />
        </Reveal>
        <Reveal className="mt-8 text-center">
          <Button href="/demo" variant="primary">
            Open the live demo <ArrowRight className="h-4 w-4" />
          </Button>
        </Reveal>
      </Container>
    </section>
  );
}

export function CtaSection({ children }: { children?: ReactNode }) {
  return (
    <section className="relative overflow-hidden border-t border-line/60 py-28">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{ background: "radial-gradient(50% 60% at 50% 100%, rgba(163,230,53,0.12), transparent 70%)" }}
      />
      <Container className="relative text-center">
        <Reveal>
          <h2 className="mx-auto max-w-2xl font-display text-3xl font-semibold tracking-tight text-ink sm:text-5xl">
            See it run in five seconds.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-base text-muted">
            Open the demo on realistic data, or upload your own exports and read your first brief.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Button href="/demo" variant="primary">
              View live demo <ArrowRight className="h-4 w-4" />
            </Button>
            <Button href="/try" variant="outline">
              Try with your data
            </Button>
          </div>
          {children}
        </Reveal>
      </Container>
    </section>
  );
}
