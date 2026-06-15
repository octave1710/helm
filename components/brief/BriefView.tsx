import { ArrowRight, CircleCheck, FileText, TriangleAlert } from "lucide-react";
import clsx from "clsx";
import type { ReactNode } from "react";
import type { Brief } from "@/lib/brief/types";
import { formatCompactCurrency } from "@/lib/format";
import { Badge } from "@/components/ui/Badge";

export function BriefView({ brief, action }: { brief: Brief; action?: ReactNode }) {
  return (
    <article className="card-elev rounded-xl border bg-surface">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4">
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-accent" />
          <span className="font-display text-sm font-semibold text-ink">Performance Intelligence Brief</span>
          <Badge tone={brief.generatedBy === "llm" ? "accent" : "neutral"}>
            {brief.generatedBy === "llm" ? `AI · ${brief.model}` : "Rules engine"}
          </Badge>
        </div>
        {action}
      </header>

      <div className="space-y-6 px-5 py-5">
        <section>
          <span className="mono-label">{brief.periodLabel} · Headline</span>
          <ul className="mt-3 space-y-2">
            {brief.summary.map((s, i) => (
              <li key={i} className="flex gap-2.5 text-sm leading-relaxed text-ink">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                {s}
              </li>
            ))}
          </ul>
        </section>

        {brief.narrative ? (
          <section>
            <span className="mono-label">What happened</span>
            <p className="mt-2 text-sm leading-relaxed text-muted">{brief.narrative}</p>
          </section>
        ) : null}

        {brief.reallocations.length > 0 ? (
          <section>
            <span className="mono-label">Reallocation moves</span>
            <div className="mt-3 space-y-3">
              {brief.reallocations.map((r, i) => (
                <div key={i} className="rounded-lg border border-accent/20 bg-accent/5 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm font-medium text-ink">
                      {r.from} <ArrowRight className="h-4 w-4 text-accent" /> {r.to}
                    </div>
                    <Badge tone="accent">{r.confidence} confidence</Badge>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-muted">{r.rationale}</p>
                  <div className="mt-3 flex items-center justify-between border-t border-line pt-3 text-2xs">
                    <span className="tabular text-muted">Move {formatCompactCurrency(r.amount)}</span>
                    <span className="tabular font-semibold text-accent">{r.projectedImpact}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {brief.watchouts.length > 0 ? (
          <section>
            <span className="mono-label">Watch outs</span>
            <div className="mt-3 space-y-2.5">
              {brief.watchouts.map((w, i) => (
                <div key={i} className="flex gap-2.5">
                  <TriangleAlert
                    className={clsx("mt-0.5 h-4 w-4 shrink-0", w.severity === "critical" ? "text-negative" : "text-warn")}
                  />
                  <div>
                    <div className="text-xs font-medium text-ink">{w.title}</div>
                    <div className="text-2xs leading-relaxed text-muted">{w.detail}</div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {brief.audiences.length > 0 ? (
          <section>
            <span className="mono-label">Audience and campaign moves</span>
            <ul className="mt-2 space-y-1.5">
              {brief.audiences.map((a, i) => (
                <li key={i} className="text-xs leading-relaxed text-muted">
                  {a}
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <section className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border bg-bg-raised p-4">
            <span className="mono-label">Projected impact</span>
            <div className="tabular mt-1 text-lg font-semibold text-accent">{brief.projectedImpact}</div>
          </div>
          <div className="rounded-lg border bg-bg-raised p-4">
            <span className="mono-label">Do this week</span>
            <ul className="mt-1.5 space-y-1.5">
              {brief.nextActions.map((a, i) => (
                <li key={i} className="flex gap-2 text-xs text-ink">
                  <CircleCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
                  {a}
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </article>
  );
}
