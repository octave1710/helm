/**
 * Marketing seasonality and response curves.
 *
 * These functions encode how real ad accounts behave over time and how they
 * respond to spend. They are pure and deterministic so the generator can layer
 * them on top of seeded noise.
 */

import type { Channel } from "@/lib/types";

/** Weekly multipliers indexed by day of week, Sunday first. */
const WEEKLY_PROFILES: Record<string, number[]> = {
  // Intent channels skew to weekdays and dip on the weekend.
  intent: [0.9, 1.06, 1.08, 1.07, 1.04, 1.0, 0.85],
  // Social and video pick up evenings and weekends.
  social: [1.1, 0.95, 0.94, 0.96, 1.0, 1.07, 1.14],
  // Display is steady.
  display: [0.98, 1.01, 1.02, 1.01, 1.0, 1.0, 0.98],
  // Owned and earned channels track weekday browsing loosely.
  owned: [0.94, 1.04, 1.05, 1.04, 1.03, 1.0, 0.9],
};

function profileFor(channel: Channel): number[] {
  switch (channel) {
    case "search":
    case "shopping":
      return WEEKLY_PROFILES.intent;
    case "social":
    case "video":
      return WEEKLY_PROFILES.social;
    case "display":
      return WEEKLY_PROFILES.display;
    default:
      return WEEKLY_PROFILES.owned;
  }
}

export function weeklyMultiplier(channel: Channel, dayOfWeek: number): number {
  return profileFor(channel)[dayOfWeek] ?? 1;
}

/**
 * Annual multipliers by month, smoothed across month boundaries. Models a summer
 * lull in July and August and a strong fourth quarter that peaks in December.
 */
const MONTHLY = [0.92, 0.9, 0.97, 1.0, 1.03, 0.98, 0.88, 0.86, 1.0, 1.09, 1.28, 1.36];

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
}

export function annualMultiplier(date: Date): number {
  const month = date.getUTCMonth();
  const year = date.getUTCFullYear();
  const frac = (date.getUTCDate() - 1) / daysInMonth(year, month);
  const current = MONTHLY[month];
  const next = MONTHLY[(month + 1) % 12];
  return current + (next - current) * frac;
}

/** Slow account growth over the generated window. */
export function trendMultiplier(dayIndex: number, totalDays: number): number {
  if (totalDays <= 1) return 1;
  return 1 + 0.22 * (dayIndex / (totalDays - 1));
}

/**
 * Diminishing returns. As daily spend rises past a channel saturation point, the
 * conversion rate is scaled down, so marginal ROAS declines rather than holding
 * linear. Returns a factor between about 0.7 and 1.
 */
export function saturationFactor(spend: number, saturationSpend: number): number {
  return 1 - 0.3 * (spend / (spend + saturationSpend));
}

/** As spend rises, auctions get more expensive. Returns a CPC multiplier above 1. */
export function cpcInflation(spend: number, saturationSpend: number): number {
  return 1 + 0.18 * (spend / (spend + saturationSpend));
}

/** Mild conversion lift in high season, derived from the annual multiplier. */
export function intentLift(annual: number): number {
  return 0.92 + 0.08 * annual;
}
