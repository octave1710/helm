/**
 * Metrics engine. Pure functions over normalized records. The engine never knows
 * which source produced a row, so the same code serves one channel or the whole
 * account. Marketing semantics, like which sources count as paid, live in the
 * composition layer (kpis.ts), not here.
 */

import { PAID_SOURCES } from "@/lib/config";
import type { Channel, DateRange, NormalizedRecord } from "@/lib/types";

export interface Totals {
  spend: number;
  impressions: number;
  clicks: number;
  conversions: number;
  revenue: number;
  sessions: number;
  orders: number;
  newCustomers: number;
  returningCustomers: number;
  leads: number;
  mqls: number;
  sqls: number;
  pipelineValue: number;
  wonRevenue: number;
}

export interface DerivedMetrics extends Totals {
  roas: number;
  cpa: number;
  ctr: number;
  cvr: number;
  aov: number;
}

function zero(): Totals {
  return {
    spend: 0,
    impressions: 0,
    clicks: 0,
    conversions: 0,
    revenue: 0,
    sessions: 0,
    orders: 0,
    newCustomers: 0,
    returningCustomers: 0,
    leads: 0,
    mqls: 0,
    sqls: 0,
    pipelineValue: 0,
    wonRevenue: 0,
  };
}

export function sumTotals(records: NormalizedRecord[]): Totals {
  const t = zero();
  for (const r of records) {
    t.spend += r.spend;
    t.impressions += r.impressions;
    t.clicks += r.clicks;
    t.conversions += r.conversions;
    t.revenue += r.revenue;
    t.sessions += r.sessions;
    t.orders += r.orders;
    t.newCustomers += r.newCustomers;
    t.returningCustomers += r.returningCustomers;
    t.leads += r.leads;
    t.mqls += r.mqls;
    t.sqls += r.sqls;
    t.pipelineValue += r.pipelineValue;
    t.wonRevenue += r.wonRevenue;
  }
  return t;
}

const safeDiv = (a: number, b: number) => (b ? a / b : 0);

export function derive(records: NormalizedRecord[]): DerivedMetrics {
  const t = sumTotals(records);
  return {
    ...t,
    roas: safeDiv(t.revenue, t.spend),
    cpa: safeDiv(t.spend, t.conversions),
    ctr: safeDiv(t.clicks, t.impressions),
    cvr: safeDiv(t.conversions, t.clicks),
    aov: safeDiv(t.revenue, t.conversions),
  };
}

export function inRange(r: NormalizedRecord, range: DateRange): boolean {
  return r.date >= range.start && r.date <= range.end;
}

/** Paid media records inside the range, optionally narrowed to channels. */
export function scopePaid(
  records: NormalizedRecord[],
  range: DateRange,
  channels?: Channel[],
): NormalizedRecord[] {
  return records.filter(
    (r) =>
      PAID_SOURCES.includes(r.source) &&
      inRange(r, range) &&
      (!channels || channels.length === 0 || channels.includes(r.channel)),
  );
}

export function groupBy<T, K>(items: T[], key: (item: T) => K): Map<K, T[]> {
  const map = new Map<K, T[]>();
  for (const item of items) {
    const k = key(item);
    const bucket = map.get(k);
    if (bucket) bucket.push(item);
    else map.set(k, [item]);
  }
  return map;
}
