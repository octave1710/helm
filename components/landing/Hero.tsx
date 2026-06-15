"use client";

import { ArrowRight, Sparkles } from "lucide-react";
import type { Variants } from "framer-motion";
import { motion, CountUp } from "@/components/ui/Motion";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Backdrop } from "@/components/ui/Backdrop";
import { formatMultiple } from "@/lib/format";

const EASE = [0.22, 1, 0.36, 1] as const;

const up: Variants = {
  hidden: { opacity: 0, y: 20 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, delay: 0.1 + i * 0.08, ease: EASE },
  }),
};

function MiniArea() {
  const points = "0,40 18,32 36,35 54,23 72,27 90,15 108,19 126,9 144,17 162,7 180,12";
  return (
    <svg viewBox="0 0 180 46" className="mt-4 h-12 w-full" preserveAspectRatio="none" aria-hidden>
      <polyline points={points} fill="none" stroke="var(--revenue)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function HeroViz() {
  const lines = [
    "Move $80k from Social prospecting to Search. Marginal ROAS 1.7x against 3.5x.",
    "Tracking gap on paid Jun 5 to 6. Conversions zeroed while spend kept running.",
    "Kill Lookalike 1% US. Frequency 3.4, CTR down 28% over the week.",
  ];
  return (
    <motion.div
      initial={{ opacity: 0, y: 24, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.8, delay: 0.35, ease: EASE }}
      className="relative"
    >
      <div className="ticked-corners card-elev rounded-xl border bg-surface/80 p-5 backdrop-blur">
        <div className="flex items-center justify-between">
          <span className="mono-label">Monday brief</span>
          <span className="flex items-center gap-1.5 text-2xs text-accent">
            <Sparkles className="h-3 w-3" /> AI generated
          </span>
        </div>
        <div className="mt-4 flex items-end gap-3">
          <CountUp value={3.02} format={formatMultiple} className="tabular text-4xl font-semibold text-ink" />
          <span className="mb-1 text-xs text-positive">blended ROAS, +6.2% WoW</span>
        </div>
        <MiniArea />
        <ul className="mt-4 space-y-2.5">
          {lines.map((t) => (
            <li key={t} className="flex gap-2.5 text-xs leading-relaxed text-muted">
              <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
              {t}
            </li>
          ))}
        </ul>
        <div className="mt-4 flex items-center justify-between rounded-md border border-accent/20 bg-accent/5 px-3 py-2">
          <span className="text-2xs text-muted">Projected impact, 30 days</span>
          <span className="tabular text-sm font-semibold text-accent">+$340k pipeline</span>
        </div>
      </div>
    </motion.div>
  );
}

export function Hero() {
  return (
    <section className="relative overflow-hidden border-b border-line/60">
      <Backdrop glow="top" />
      <Container className="relative grid items-center gap-12 py-20 lg:grid-cols-[1.05fr_0.95fr] lg:py-28">
        <motion.div initial="hidden" animate="show">
          <motion.p custom={0} variants={up} className="mono-label flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-accent animate-pulse-dot" /> Performance intelligence
          </motion.p>
          <motion.h1
            custom={1}
            variants={up}
            className="mt-5 max-w-2xl font-display text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl"
          >
            The marketing brief that tells you <span className="text-accent text-glow">what to change</span>.
          </motion.h1>
          <motion.p custom={2} variants={up} className="mt-6 max-w-xl text-base leading-relaxed text-muted">
            Helm unifies your ad, analytics and commerce data, checks it for quality, then writes a decision
            brief. What to move, why, and the projected impact. Not another dashboard to log into.
          </motion.p>
          <motion.div custom={3} variants={up} className="mt-8 flex flex-wrap items-center gap-3">
            <Button href="/demo" variant="primary">
              View live demo <ArrowRight className="h-4 w-4" />
            </Button>
            <Button href="/try" variant="outline">
              Try with your data
            </Button>
          </motion.div>
          <motion.p custom={4} variants={up} className="mt-4 text-2xs text-faint">
            Runs on realistic demo data. No signup to explore.
          </motion.p>
        </motion.div>
        <HeroViz />
      </Container>
    </section>
  );
}
