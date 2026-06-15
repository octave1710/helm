/**
 * Brief snapshot. A compact, computed view of performance for a period. This is
 * what grounds the brief: both the deterministic composer and the LLM see only
 * these numbers, never raw rows, so the brief can never invent a figure and the
 * payload sent to the model stays tiny.
 */

import { config } from "@/lib/config";
import { daysBetweenInclusive } from "@/lib/dates";
import type { Channel, DateRange, NormalizedRecord, SourceId } from "@/lib/types";
import { channelBreakdown, campaignTable, computeKpis, storeSummary } from "@/lib/metrics/kpis";

export interface SnapshotKpi {
  roas: number;
  spend: number;
  revenue: number;
  cpa: number;
  cvr: number;
  roasDeltaPct: number | null;
  spendDeltaPct: number | null;
  revenueDeltaPct: number | null;
  cpaDeltaPct: number | null;
}

export interface SnapshotChannel {
  channel: Channel;
  spend: number;
  revenue: number;
  roas: number;
  spendShare: number;
  revenueShare: number;
}

export interface SnapshotCampaign {
  campaign: string;
  channel: Channel;
  source: SourceId;
  spend: number;
  revenue: number;
  roas: number;
  cpa: number;
}

export interface SnapshotAlert {
  severity: string;
  title: string;
  message: string;
}

export interface BriefSnapshot {
  period: { label: string; days: number; start: string; end: string };
  kpis: SnapshotKpi;
  channels: SnapshotChannel[];
  campaigns: SnapshotCampaign[];
  alerts: SnapshotAlert[];
  store: { revenue: number; orders: number; aov: number };
  targets: { roas: number; cpa: number };
}

export function buildSnapshot(
  records: NormalizedRecord[],
  range: DateRange,
  periodLabel: string,
  alerts: SnapshotAlert[],
): BriefSnapshot {
  const k = computeKpis(records, range);
  const store = storeSummary(records, range);

  return {
    period: {
      label: periodLabel,
      days: daysBetweenInclusive(range.start, range.end),
      start: range.start,
      end: range.end,
    },
    kpis: {
      roas: round(k.roas.value),
      spend: round(k.spend.value),
      revenue: round(k.revenue.value),
      cpa: round(k.cpa.value),
      cvr: round(k.cvr.value, 4),
      roasDeltaPct: k.roas.delta.changePct,
      spendDeltaPct: k.spend.delta.changePct,
      revenueDeltaPct: k.revenue.delta.changePct,
      cpaDeltaPct: k.cpa.delta.changePct,
    },
    channels: channelBreakdown(records, range).map((c) => ({
      channel: c.channel,
      spend: c.spend,
      revenue: c.revenue,
      roas: round(c.roas),
      spendShare: round(c.spendShare, 4),
      revenueShare: round(c.revenueShare, 4),
    })),
    campaigns: campaignTable(records, range)
      .slice(0, 8)
      .map((c) => ({
        campaign: c.campaign,
        channel: c.channel,
        source: c.source,
        spend: c.spend,
        revenue: c.revenue,
        roas: round(c.roas),
        cpa: round(c.cpa),
      })),
    alerts,
    store: { revenue: store.revenue, orders: store.orders, aov: round(store.aov) },
    targets: { roas: config.targets.roas, cpa: config.targets.cpa },
  };
}

function round(n: number, dp = 2): number {
  const f = 10 ** dp;
  return Math.round(n * f) / f;
}
