/**
 * KPI composition. This is where marketing meaning is applied on top of the pure
 * engine: blended figures use paid sources, store revenue uses the commerce
 * ground truth, and the CRM funnel uses the CRM source. The dashboard reads from
 * here. Everything is pure, so it runs on the server or in the browser on filter
 * changes with no refetch.
 */

import { REVENUE_GROUND_TRUTH } from "@/lib/config";
import { eachDay } from "@/lib/dates";
import { PAID_CHANNELS, type Channel, type DateRange, type NormalizedRecord, type SourceId } from "@/lib/types";
import { computeDelta, previousRange, sameRangeLastYear, type Delta } from "./deltas";
import { derive, groupBy, inRange, scopePaid, sumTotals } from "./engine";

const round2 = (n: number) => Math.round(n * 100) / 100;

export interface KpiMetric {
  value: number;
  delta: Delta;
  yoy: Delta;
  /** Daily values across the range, for the card sparkline. */
  spark: number[];
}

export interface KpiSet {
  roas: KpiMetric;
  spend: KpiMetric;
  revenue: KpiMetric;
  cpa: KpiMetric;
  cvr: KpiMetric;
}

export function computeKpis(
  records: NormalizedRecord[],
  range: DateRange,
  channels?: Channel[],
): KpiSet {
  const current = scopePaid(records, range, channels);
  const previous = scopePaid(records, previousRange(range), channels);
  const lastYear = scopePaid(records, sameRangeLastYear(range), channels);

  const c = derive(current);
  const p = derive(previous);
  const y = derive(lastYear);

  const byDay = groupBy(current, (r) => r.date);
  const daily = eachDay(range.start, range.end).map((d) => derive(byDay.get(d) ?? []));

  const metric = (select: (m: typeof c) => number): KpiMetric => ({
    value: select(c),
    delta: computeDelta(select(c), select(p)),
    yoy: computeDelta(select(c), select(y)),
    spark: daily.map(select),
  });

  return {
    roas: metric((m) => m.roas),
    spend: metric((m) => m.spend),
    revenue: metric((m) => m.revenue),
    cpa: metric((m) => m.cpa),
    cvr: metric((m) => m.cvr),
  };
}

export interface SeriesPoint {
  date: string;
  spend: number;
  revenue: number;
}

export function spendRevenueSeries(
  records: NormalizedRecord[],
  range: DateRange,
  channels?: Channel[],
): SeriesPoint[] {
  const byDay = groupBy(scopePaid(records, range, channels), (r) => r.date);
  return eachDay(range.start, range.end).map((date) => {
    const t = sumTotals(byDay.get(date) ?? []);
    return { date, spend: round2(t.spend), revenue: round2(t.revenue) };
  });
}

export interface ChannelStat {
  channel: Channel;
  spend: number;
  revenue: number;
  conversions: number;
  roas: number;
  spendShare: number;
  revenueShare: number;
}

/** Always spans all paid channels in the range so shares are comparable. */
export function channelBreakdown(records: NormalizedRecord[], range: DateRange): ChannelStat[] {
  const paid = scopePaid(records, range);
  const totals = sumTotals(paid);
  const byChannel = groupBy(paid, (r) => r.channel);
  const stats: ChannelStat[] = [...byChannel.entries()].map(([channel, recs]) => {
    const t = sumTotals(recs);
    return {
      channel,
      spend: round2(t.spend),
      revenue: round2(t.revenue),
      conversions: t.conversions,
      roas: t.spend ? t.revenue / t.spend : 0,
      spendShare: totals.spend ? t.spend / totals.spend : 0,
      revenueShare: totals.revenue ? t.revenue / totals.revenue : 0,
    };
  });
  return stats.sort((a, b) => b.spend - a.spend);
}

export interface CampaignStat {
  source: SourceId;
  campaign: string;
  channel: Channel;
  spend: number;
  revenue: number;
  conversions: number;
  clicks: number;
  roas: number;
  cpa: number;
  ctr: number;
  cvr: number;
}

export function campaignTable(
  records: NormalizedRecord[],
  range: DateRange,
  channels?: Channel[],
): CampaignStat[] {
  const paid = scopePaid(records, range, channels);
  const byCampaign = groupBy(paid, (r) => `${r.source}|||${r.campaign}`);
  const rows: CampaignStat[] = [...byCampaign.entries()].map(([key, recs]) => {
    const d = derive(recs);
    const [source, campaign] = key.split("|||");
    return {
      source: source as SourceId,
      campaign,
      channel: recs[0].channel,
      spend: round2(d.spend),
      revenue: round2(d.revenue),
      conversions: d.conversions,
      clicks: d.clicks,
      roas: d.roas,
      cpa: d.cpa,
      ctr: d.ctr,
      cvr: d.cvr,
    };
  });
  return rows.sort((a, b) => b.spend - a.spend);
}

export interface StoreSummary {
  revenue: number;
  orders: number;
  aov: number;
  newCustomers: number;
  returningCustomers: number;
  revenueDelta: Delta;
}

export function storeSummary(records: NormalizedRecord[], range: DateRange): StoreSummary {
  const current = records.filter((r) => r.source === REVENUE_GROUND_TRUTH && inRange(r, range));
  const previous = records.filter(
    (r) => r.source === REVENUE_GROUND_TRUTH && inRange(r, previousRange(range)),
  );
  const t = sumTotals(current);
  const pt = sumTotals(previous);
  return {
    revenue: round2(t.revenue),
    orders: t.orders,
    aov: t.orders ? t.revenue / t.orders : 0,
    newCustomers: t.newCustomers,
    returningCustomers: t.returningCustomers,
    revenueDelta: computeDelta(t.revenue, pt.revenue),
  };
}

export interface FunnelSummary {
  leads: number;
  mqls: number;
  sqls: number;
  pipelineValue: number;
  wonRevenue: number;
  leadToMql: number;
  mqlToSql: number;
}

export function crmFunnel(records: NormalizedRecord[], range: DateRange): FunnelSummary {
  const t = sumTotals(records.filter((r) => r.source === "hubspot" && inRange(r, range)));
  return {
    leads: t.leads,
    mqls: t.mqls,
    sqls: t.sqls,
    pipelineValue: round2(t.pipelineValue),
    wonRevenue: round2(t.wonRevenue),
    leadToMql: t.leads ? t.mqls / t.leads : 0,
    mqlToSql: t.mqls ? t.sqls / t.mqls : 0,
  };
}

/** Paid channels present in the range, in canonical order, for the channel filter. */
export function paidChannelsPresent(records: NormalizedRecord[], range: DateRange): Channel[] {
  const present = new Set<Channel>();
  for (const r of scopePaid(records, range)) present.add(r.channel);
  return PAID_CHANNELS.filter((c) => present.has(c));
}
