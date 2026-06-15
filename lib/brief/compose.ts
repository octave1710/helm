/**
 * Deterministic brief composer. Rules-based, no LLM, so it is free, instant and
 * always available. It powers the public sample brief and is the fallback when a
 * live model is not configured. The LLM path produces the same Brief shape with
 * richer prose.
 */

import { CHANNEL_LABELS } from "@/lib/types";
import {
  formatCompactCurrency,
  formatCurrency,
  formatMultiple,
  formatNumber,
  formatSignedPercent,
} from "@/lib/format";
import type { Brief, Reallocation, Watchout } from "./types";
import type { BriefSnapshot } from "./snapshot";

export function composeDeterministicBrief(s: BriefSnapshot): Brief {
  const paid = s.channels.filter((c) => c.spend > 0);
  const byRoas = [...paid].sort((a, b) => a.roas - b.roas);
  const worst = byRoas[0];
  const best = byRoas[byRoas.length - 1];

  const reallocations: Reallocation[] = [];
  if (worst && best && worst.channel !== best.channel && worst.roas < s.targets.roas && best.roas > worst.roas) {
    const amount = Math.max(500, Math.round((worst.spend * 0.25) / 500) * 500);
    const impact = Math.round(amount * (best.roas - worst.roas));
    reallocations.push({
      from: CHANNEL_LABELS[worst.channel],
      to: CHANNEL_LABELS[best.channel],
      amount,
      rationale: `${CHANNEL_LABELS[worst.channel]} marginal ROAS is ${formatMultiple(worst.roas)} against ${CHANNEL_LABELS[best.channel]} at ${formatMultiple(best.roas)}. Shift budget to the more efficient channel.`,
      projectedImpact: `+${formatCompactCurrency(impact)} revenue over 30 days`,
      confidence: best.roas - worst.roas > 1.5 ? "High" : "Medium",
    });
  }

  const watchouts: Watchout[] = s.alerts.slice(0, 4).map((a) => ({
    severity: a.severity === "critical" ? "critical" : "warning",
    title: a.title,
    detail: a.message,
  }));

  const critical = watchouts.find((w) => w.severity === "critical");
  const roasTrend = s.kpis.roasDeltaPct === null ? "" : ` (${formatSignedPercent(s.kpis.roasDeltaPct)} versus the prior period)`;

  const summary = [
    `Blended ROAS ${formatMultiple(s.kpis.roas)}${roasTrend} on ${formatCompactCurrency(s.kpis.spend)} of paid spend.`,
    reallocations[0]
      ? `${reallocations[0].from} is underperforming. Move ${formatCompactCurrency(reallocations[0].amount)} to ${reallocations[0].to}.`
      : `Channel efficiency is balanced. No major reallocation is needed this period.`,
    critical
      ? `Critical. ${critical.title}.`
      : `${formatNumber(s.store.orders)} store orders at ${formatCurrency(s.store.aov)} average order value.`,
  ];

  const narrative = [
    `Over the ${s.period.label.toLowerCase()}, paid media drove ${formatCompactCurrency(s.kpis.revenue)} in attributed revenue on ${formatCompactCurrency(s.kpis.spend)} of spend, a blended ${formatMultiple(s.kpis.roas)} return.`,
    best ? `${CHANNEL_LABELS[best.channel]} is the strongest channel at ${formatMultiple(best.roas)}.` : "",
    worst && worst.roas < s.targets.roas
      ? `${CHANNEL_LABELS[worst.channel]} is dragging the blend at ${formatMultiple(worst.roas)}, under the ${formatMultiple(s.targets.roas)} target.`
      : "",
    `CPA sits at ${formatCurrency(s.kpis.cpa)} against a ${formatCurrency(s.targets.cpa)} ceiling.`,
    critical ? `One issue needs attention this week. ${critical.detail}` : "",
  ]
    .filter(Boolean)
    .join(" ");

  const audiences = s.campaigns
    .filter((c) => c.spend > 0 && c.roas < s.targets.roas * 0.7)
    .slice(0, 3)
    .map(
      (c) =>
        `Review ${c.campaign}. ROAS ${formatMultiple(c.roas)} on ${formatCompactCurrency(c.spend)} spend at ${formatCurrency(c.cpa)} CPA.`,
    );

  const nextActions = [
    ...reallocations.map((r) => `Move ${formatCompactCurrency(r.amount)} from ${r.from} to ${r.to} by Wednesday.`),
    ...watchouts.filter((w) => w.severity === "critical").map((w) => `Fix ${w.title.toLowerCase()} before it compounds.`),
    ...audiences.slice(0, 1).map((a) => a),
  ].slice(0, 5);

  if (nextActions.length === 0) {
    nextActions.push("Hold allocation. No move clears the confidence bar this period.");
  }

  return {
    generatedBy: "deterministic",
    model: "Helm rules engine",
    periodLabel: s.period.label,
    summary,
    narrative,
    reallocations,
    audiences,
    watchouts,
    projectedImpact: reallocations[0] ? reallocations[0].projectedImpact : "Maintain current allocation",
    nextActions,
  };
}
