/**
 * Synthetic dataset generator.
 *
 * Builds about eighteen months of daily marketing data with real structure, not
 * uniform noise. Spend follows weekly and annual seasonality plus slow account
 * growth. Conversions saturate as spend rises, so marginal ROAS declines.
 * The funnel is correlated: spend buys clicks, clicks become sessions, sessions
 * convert, conversions carry revenue. A few injected anomalies give the alerts
 * engine real incidents to find.
 *
 * Attribution is modeled the way a marketer reads it. Paid platforms report their
 * own attributed conversion value. Shopify is the store revenue ground truth and
 * holds steady through a conversion tracking gap, which is exactly how a broken
 * tag shows up in real life: spend continues, tracked conversions vanish, store
 * revenue does not.
 */

import { DEMO_SEED, HISTORY_DAYS } from "@/lib/config";
import {
  type Channel,
  type NormalizedRecord,
  type SourceId,
  emptyRecord,
} from "@/lib/types";
import {
  annualMultiplier,
  cpcInflation,
  intentLift,
  saturationFactor,
  trendMultiplier,
  weeklyMultiplier,
} from "@/lib/synth/curves";
import { cpcAnomaly, cvrAnomaly, trackingGapActive } from "@/lib/synth/anomalies";
import { makeRng, noise, uniform, type Rng } from "@/lib/synth/rng";

interface CampaignConfig {
  source: SourceId;
  channel: Channel;
  name: string;
  /** Pre-seasonality daily spend in currency units. */
  baseSpend: number;
  cpc: number;
  ctr: number;
  cvr: number;
  aov: number;
  /** Spend level where diminishing returns set in. */
  sat: number;
}

const PAID_CAMPAIGNS: CampaignConfig[] = [
  // Google Ads. Search.
  { source: "google_ads", channel: "search", name: "Brand Search", baseSpend: 180, cpc: 0.9, ctr: 0.085, cvr: 0.135, aov: 95, sat: 600 },
  { source: "google_ads", channel: "search", name: "Nonbrand Search", baseSpend: 620, cpc: 2.1, ctr: 0.04, cvr: 0.052, aov: 88, sat: 1400 },
  { source: "google_ads", channel: "search", name: "Competitor Search", baseSpend: 240, cpc: 2.8, ctr: 0.03, cvr: 0.035, aov: 85, sat: 700 },
  // Google Ads. Shopping.
  { source: "google_ads", channel: "shopping", name: "Shopping Core Catalog", baseSpend: 520, cpc: 0.62, ctr: 0.012, cvr: 0.035, aov: 104, sat: 1200 },
  { source: "google_ads", channel: "shopping", name: "Shopping Seasonal", baseSpend: 240, cpc: 0.7, ctr: 0.011, cvr: 0.03, aov: 110, sat: 800 },
  // Google Ads. Display.
  { source: "google_ads", channel: "display", name: "Display Prospecting", baseSpend: 180, cpc: 0.5, ctr: 0.005, cvr: 0.007, aov: 78, sat: 700 },
  { source: "google_ads", channel: "display", name: "Display Remarketing", baseSpend: 120, cpc: 0.6, ctr: 0.009, cvr: 0.023, aov: 85, sat: 400 },
  // Meta Ads. Social.
  { source: "meta_ads", channel: "social", name: "Meta Prospecting", baseSpend: 540, cpc: 1.0, ctr: 0.012, cvr: 0.016, aov: 78, sat: 1300 },
  { source: "meta_ads", channel: "social", name: "Meta Retargeting", baseSpend: 240, cpc: 0.85, ctr: 0.018, cvr: 0.04, aov: 88, sat: 600 },
  { source: "meta_ads", channel: "social", name: "Meta Lookalike", baseSpend: 300, cpc: 0.95, ctr: 0.013, cvr: 0.021, aov: 80, sat: 800 },
  // Meta Ads. Video.
  { source: "meta_ads", channel: "video", name: "Meta Video Views", baseSpend: 180, cpc: 0.12, ctr: 0.004, cvr: 0.006, aov: 74, sat: 600 },
];

interface OwnedConfig {
  channel: Channel;
  name: string;
  baseSessions: number;
  cvr: number;
  aov: number;
}

/** Non-paid channels owned by GA4. Spend is zero, value is incremental. */
const OWNED_CHANNELS: OwnedConfig[] = [
  { channel: "organic", name: "Organic Search", baseSessions: 2200, cvr: 0.021, aov: 92 },
  { channel: "direct", name: "Direct", baseSessions: 1400, cvr: 0.028, aov: 96 },
  { channel: "email", name: "Email", baseSessions: 900, cvr: 0.038, aov: 98 },
  { channel: "referral", name: "Referral", baseSessions: 520, cvr: 0.018, aov: 84 },
];

export interface GeneratorOptions {
  seed?: number;
  historyDays?: number;
  /** Last day of the window. Defaults to today in UTC. */
  endDate?: Date;
}

function todayUtc(): Date {
  const n = new Date();
  return new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate()));
}

function addDays(d: Date, n: number): Date {
  return new Date(d.getTime() + n * 86_400_000);
}

function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

const round = (n: number) => Math.round(n);
const money = (n: number) => Math.round(n * 100) / 100;

const cache = new Map<string, NormalizedRecord[]>();

/** Generate the full dataset, memoized by seed, length and end date. */
export function generateDataset(opts: GeneratorOptions = {}): NormalizedRecord[] {
  const seed = opts.seed ?? DEMO_SEED;
  const historyDays = opts.historyDays ?? HISTORY_DAYS;
  const endDate = opts.endDate ?? todayUtc();
  const key = `${seed}:${historyDays}:${isoDate(endDate)}`;

  const cached = cache.get(key);
  if (cached) return cached;

  const rng = makeRng(seed);
  const records: NormalizedRecord[] = [];
  const start = addDays(endDate, -(historyDays - 1));

  for (let i = 0; i < historyDays; i++) {
    const date = addDays(start, i);
    const iso = isoDate(date);
    const daysAgo = historyDays - 1 - i;
    const dow = date.getUTCDay();
    const annual = annualMultiplier(date);
    const trend = trendMultiplier(i, historyDays);
    const seasonalSpend = annual * trend;
    const cvrSeason = intentLift(annual);

    const gap = trackingGapActive(daysAgo);
    let trueRevenue = 0;
    const paidSessionsByChannel = new Map<Channel, number>();

    // Paid media.
    for (const c of PAID_CAMPAIGNS) {
      const wk = weeklyMultiplier(c.channel, dow);
      const spend = c.baseSpend * seasonalSpend * wk * noise(rng, 0.09);
      const cpc =
        c.cpc *
        cpcInflation(spend, c.sat) *
        cpcAnomaly(daysAgo, c.channel, c.name) *
        noise(rng, 0.05);
      const clicks = spend / cpc;
      const ctr = c.ctr * noise(rng, 0.06);
      const impressions = clicks / ctr;
      const cvr = c.cvr * saturationFactor(spend, c.sat) * cvrSeason * noise(rng, 0.07);
      const convTrue = clicks * cvr;
      const revTrue = convTrue * c.aov * noise(rng, 0.05);
      trueRevenue += revTrue;

      // Apply the ROAS drop to tracked value, and zero tracked conversions
      // during the tracking gap while true store demand continues.
      const cvrMult = cvrAnomaly(daysAgo, c.channel, c.name);
      const conversions = gap ? 0 : convTrue * cvrMult;
      const revenue = gap ? 0 : revTrue * cvrMult;

      records.push({
        ...emptyRecord({ date: iso, source: c.source, channel: c.channel, campaign: c.name }),
        spend: money(spend),
        impressions: round(impressions),
        clicks: round(clicks),
        conversions: round(conversions),
        revenue: money(revenue),
      });

      const sessions = clicks * uniform(rng, 0.84, 0.94);
      paidSessionsByChannel.set(c.channel, (paidSessionsByChannel.get(c.channel) ?? 0) + sessions);
    }

    // GA4 sessions for paid channels. Traffic only, revenue lives on the platforms.
    for (const [channel, sessions] of paidSessionsByChannel) {
      records.push({
        ...emptyRecord({ date: iso, source: "ga4", channel, campaign: "Paid Traffic" }),
        sessions: round(sessions),
      });
    }

    // GA4 owned channels. Incremental sessions, conversions and revenue.
    for (const o of OWNED_CHANNELS) {
      const wk = weeklyMultiplier(o.channel, dow);
      const sessions = o.baseSessions * seasonalSpend * wk * noise(rng, 0.08);
      const cvr = o.cvr * cvrSeason * noise(rng, 0.07);
      const conversions = sessions * cvr;
      const revenue = conversions * o.aov * noise(rng, 0.05);
      trueRevenue += revenue;
      records.push({
        ...emptyRecord({ date: iso, source: "ga4", channel: o.channel, campaign: o.name }),
        sessions: round(sessions),
        conversions: round(conversions),
        revenue: money(gap ? revenue : revenue),
      });
    }

    // Shopify. Store revenue ground truth, steady through the tracking gap.
    const storeRevenue = trueRevenue * uniform(rng, 0.97, 1.05);
    const storeAov = 92 * noise(rng, 0.04);
    const orders = Math.max(1, round(storeRevenue / storeAov));
    const newCustomers = round(orders * uniform(rng, 0.54, 0.64));
    records.push({
      ...emptyRecord({ date: iso, source: "shopify", channel: "direct", campaign: "Online Store" }),
      revenue: money(storeRevenue),
      orders,
      newCustomers,
      returningCustomers: Math.max(0, orders - newCustomers),
    });

    // HubSpot. Lead funnel.
    const leads = 38 * seasonalSpend * weeklyMultiplier("organic", dow) * noise(rng, 0.12);
    const mqls = leads * 0.45;
    const sqls = mqls * 0.5;
    const avgDeal = 4200;
    records.push({
      ...emptyRecord({ date: iso, source: "hubspot", channel: "direct", campaign: "Inbound Pipeline" }),
      leads: round(leads),
      mqls: round(mqls),
      sqls: round(sqls),
      pipelineValue: money(sqls * avgDeal),
      wonRevenue: money(sqls * 0.22 * avgDeal),
    });
  }

  cache.set(key, records);
  return records;
}

/** Convenience for connectors. Returns one source, optionally bounded by date. */
export function generateForSource(
  source: SourceId,
  range?: { start: string; end: string },
  opts?: GeneratorOptions,
): NormalizedRecord[] {
  const all = generateDataset(opts).filter((r) => r.source === source);
  if (!range) return all;
  return all.filter((r) => r.date >= range.start && r.date <= range.end);
}

/** Helper used by tests and the realism check. */
export function rngFrom(seed: number): Rng {
  return makeRng(seed);
}
