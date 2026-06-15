/**
 * Single source of truth for runtime mode, business targets and alert thresholds.
 *
 * Change targets and thresholds here. Nothing else in the app hardcodes them.
 */

import type { Mode, SourceId } from "@/lib/types";

/** Global mode flag. The whole app branches on this and nothing else. */
export const MODE: Mode = process.env.MODE === "live" ? "live" : "demo";

/** Sources that carry paid media spend. Scopes blended media efficiency metrics. */
export const PAID_SOURCES: SourceId[] = ["google_ads", "meta_ads"];

/** Store revenue ground truth, used for the top-line revenue KPI. */
export const REVENUE_GROUND_TRUTH: SourceId = "shopify";

export const config = {
  currency: "USD",
  currencySymbol: "$",

  /** Performance targets, shown on KPI cards and used as alert references. */
  targets: {
    roas: 3.0,
    cpa: 45,
  },

  /** Alert thresholds. Tune the rules engine from here. */
  alerts: {
    /** Fire when blended paid ROAS falls under this. */
    roasBelow: 2.5,
    /** Fire when blended paid CPA rises above this. */
    cpaAbove: 55,
    /** Fire when a day's spend jumps more than this fraction over the trailing average. */
    spendSpikePct: 0.4,
    /** A paid channel spending money with conversions at or under this count looks like a tracking gap. */
    trackingGapConversions: 1,
    /** Window treated as current health when evaluating ROAS and CPA rules, in days. */
    lookbackDays: 7,
    /** Window scanned for day-level incidents like gaps and spend spikes, in days. */
    incidentWindowDays: 14,
    /** Baseline window for anomaly detection, in days. */
    trailingDays: 28,
    /** A channel ROAS under target times this factor fires a channel alert. */
    channelRoasTargetFactor: 0.7,
  },
} as const;

/** Fixed seed so the synthetic demo data is identical on every run. */
export const DEMO_SEED = 20240517;

/** Length of generated history, in days. Two years for a fuller spectrum. */
export const HISTORY_DAYS = 730;

/** Brief generation. Provider agnostic, routed through OpenRouter. */
export const briefConfig = {
  defaultModel: process.env.BRIEF_MODEL ?? "google/gemini-2.5-flash",
  premiumModel: "anthropic/claude-sonnet-4-6",
  temperature: 0.4,
  maxOutputTokens: 2000,
} as const;

/** Gating for the live AI brief, to protect API credits. */
export const gatingConfig = {
  dailyGlobalCap: Number(process.env.BRIEF_DAILY_CAP ?? 60),
  perKeyDailyCap: Number(process.env.BRIEF_PER_KEY_CAP ?? 8),
} as const;
