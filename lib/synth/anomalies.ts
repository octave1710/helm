/**
 * Injected anomalies.
 *
 * Real accounts have incidents. These deliberate events give the alerts engine
 * something genuine to catch and make the demo feel lived in. Each event is
 * anchored to a number of days before the end of the window, so it always lands
 * in recent, visible history.
 */

import type { Channel } from "@/lib/types";

export type AnomalyKind = "cpc_spike" | "roas_drop" | "tracking_gap";

export interface Anomaly {
  kind: AnomalyKind;
  /** Inclusive start, counted in days before the last day (larger is older). */
  startDaysAgo: number;
  /** Inclusive end, counted in days before the last day. */
  endDaysAgo: number;
  /** Channel the event hits. Tracking gaps hit all paid channels. */
  channel?: Channel;
  /** Campaign substring the event hits, when narrower than a whole channel. */
  campaignMatch?: string;
  /** Multiplier applied to the affected metric. */
  magnitude: number;
  label: string;
}

export const ANOMALIES: Anomaly[] = [
  {
    kind: "cpc_spike",
    startDaysAgo: 30,
    endDaysAgo: 26,
    channel: "search",
    campaignMatch: "Nonbrand",
    magnitude: 1.9,
    label: "Nonbrand search CPC spike",
  },
  {
    kind: "roas_drop",
    startDaysAgo: 21,
    endDaysAgo: 15,
    channel: "social",
    campaignMatch: "Prospecting",
    magnitude: 0.45,
    label: "Meta prospecting ROAS drop",
  },
  {
    kind: "tracking_gap",
    startDaysAgo: 9,
    endDaysAgo: 8,
    magnitude: 0,
    label: "Conversion tracking gap across paid",
  },
];

function inWindow(daysAgo: number, a: Anomaly): boolean {
  return daysAgo <= a.startDaysAgo && daysAgo >= a.endDaysAgo;
}

function matches(a: Anomaly, channel: Channel, campaign: string): boolean {
  if (a.channel && a.channel !== channel) return false;
  if (a.campaignMatch && !campaign.includes(a.campaignMatch)) return false;
  return true;
}

/** CPC multiplier from any active spike for this row. */
export function cpcAnomaly(daysAgo: number, channel: Channel, campaign: string): number {
  let mult = 1;
  for (const a of ANOMALIES) {
    if (a.kind === "cpc_spike" && inWindow(daysAgo, a) && matches(a, channel, campaign)) {
      mult *= a.magnitude;
    }
  }
  return mult;
}

/** Conversion rate multiplier from any active ROAS drop for this row. */
export function cvrAnomaly(daysAgo: number, channel: Channel, campaign: string): number {
  let mult = 1;
  for (const a of ANOMALIES) {
    if (a.kind === "roas_drop" && inWindow(daysAgo, a) && matches(a, channel, campaign)) {
      mult *= a.magnitude;
    }
  }
  return mult;
}

/** True when a tracking gap is suppressing conversions on this day. */
export function trackingGapActive(daysAgo: number): boolean {
  return ANOMALIES.some((a) => a.kind === "tracking_gap" && inWindow(daysAgo, a));
}
