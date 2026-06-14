/**
 * Alert rules. Each rule is a pure function from records and an as-of date to a
 * list of alerts. Thresholds come from config, so tuning the system is editing
 * one file. The rules deliberately catch the incidents the synthetic generator
 * injects, and surface the chronic channel inefficiencies in the data.
 */

import { config } from "@/lib/config";
import { isoAddDays } from "@/lib/dates";
import { CHANNEL_LABELS, type DateRange, type NormalizedRecord } from "@/lib/types";
import { formatCurrency } from "@/lib/format";
import { derive, groupBy, scopePaid, sumTotals } from "@/lib/metrics/engine";
import { paidChannelsPresent } from "@/lib/metrics/kpis";
import type { Alert } from "./types";

const a = config.alerts;

function lastNDays(asOf: string, n: number): DateRange {
  return { start: isoAddDays(asOf, -(n - 1)), end: asOf };
}

export function trackingGapRule(records: NormalizedRecord[], asOf: string): Alert[] {
  const byDay = groupBy(scopePaid(records, lastNDays(asOf, a.incidentWindowDays)), (r) => r.date);
  const alerts: Alert[] = [];
  for (const [date, recs] of byDay) {
    const t = derive(recs);
    if (t.spend > 100 && t.conversions <= a.trackingGapConversions) {
      alerts.push({
        id: `gap-${date}`,
        severity: "critical",
        rule: "tracking_gap",
        title: "Conversion tracking gap",
        metric: "conversions",
        value: t.conversions,
        threshold: a.trackingGapConversions,
        date,
        message: `Paid channels spent ${formatCurrency(t.spend)} on ${date} with ${t.conversions} tracked conversions. This looks like a broken conversion tag, not a demand drop.`,
      });
    }
  }
  return alerts;
}

export function blendedRoasRule(records: NormalizedRecord[], asOf: string): Alert[] {
  const range = lastNDays(asOf, a.lookbackDays);
  const t = derive(scopePaid(records, range));
  if (t.spend <= 0 || t.roas >= a.roasBelow) return [];
  return [
    {
      id: `roas-blended-${range.end}`,
      severity: t.roas < a.roasBelow * 0.6 ? "critical" : "warning",
      rule: "roas_below_target",
      title: "Blended ROAS below target",
      metric: "roas",
      value: t.roas,
      threshold: a.roasBelow,
      date: range.end,
      message: `Blended paid ROAS over the last ${a.lookbackDays} days is ${t.roas.toFixed(2)}x, under the ${a.roasBelow.toFixed(1)}x floor.`,
    },
  ];
}

export function blendedCpaRule(records: NormalizedRecord[], asOf: string): Alert[] {
  const range = lastNDays(asOf, a.lookbackDays);
  const t = derive(scopePaid(records, range));
  if (t.conversions <= 0 || t.cpa <= a.cpaAbove) return [];
  return [
    {
      id: `cpa-blended-${range.end}`,
      severity: "warning",
      rule: "cpa_above_ceiling",
      title: "Blended CPA above ceiling",
      metric: "cpa",
      value: t.cpa,
      threshold: a.cpaAbove,
      date: range.end,
      message: `Blended paid CPA over the last ${a.lookbackDays} days is ${formatCurrency(t.cpa)}, above the ${formatCurrency(a.cpaAbove)} ceiling.`,
    },
  ];
}

export function channelRoasRule(records: NormalizedRecord[], asOf: string): Alert[] {
  const range = lastNDays(asOf, a.lookbackDays);
  const floor = config.targets.roas * a.channelRoasTargetFactor;
  const alerts: Alert[] = [];
  for (const channel of paidChannelsPresent(records, range)) {
    const t = derive(scopePaid(records, range, [channel]));
    if (t.spend > 200 && t.roas < floor) {
      alerts.push({
        id: `roas-${channel}-${range.end}`,
        severity: "warning",
        rule: "channel_roas_low",
        title: `${CHANNEL_LABELS[channel]} ROAS under target`,
        metric: "roas",
        value: t.roas,
        threshold: floor,
        channel,
        date: range.end,
        message: `${CHANNEL_LABELS[channel]} ROAS over the last ${a.lookbackDays} days is ${t.roas.toFixed(2)}x on ${formatCurrency(t.spend)} spend, under the ${floor.toFixed(1)}x channel floor.`,
      });
    }
  }
  return alerts;
}

export function spendAnomalyRule(records: NormalizedRecord[], asOf: string): Alert[] {
  const trailing = derive(scopePaid(records, lastNDays(asOf, a.trailingDays)));
  const avgDaily = trailing.spend / a.trailingDays;
  if (avgDaily <= 0) return [];
  const ceiling = avgDaily * (1 + a.spendSpikePct);
  const byDay = groupBy(scopePaid(records, lastNDays(asOf, a.incidentWindowDays)), (r) => r.date);
  const alerts: Alert[] = [];
  for (const [date, recs] of byDay) {
    const spend = sumTotals(recs).spend;
    if (spend > ceiling) {
      alerts.push({
        id: `spend-${date}`,
        severity: "warning",
        rule: "spend_spike",
        title: "Spend spike",
        metric: "spend",
        value: spend,
        threshold: ceiling,
        date,
        message: `Paid spend on ${date} was ${formatCurrency(spend)}, more than ${Math.round(a.spendSpikePct * 100)}% above the ${a.trailingDays}-day average of ${formatCurrency(avgDaily)}.`,
      });
    }
  }
  return alerts;
}
