/** Period over period and year over year comparison. Pure date math. */

import { daysBetweenInclusive, isoAddDays } from "@/lib/dates";
import type { DateRange } from "@/lib/types";

export type Direction = "up" | "down" | "flat";

export interface Delta {
  current: number;
  previous: number;
  /** Fractional change, or null when the previous value was zero. */
  changePct: number | null;
  direction: Direction;
}

export function computeDelta(current: number, previous: number): Delta {
  if (previous === 0) {
    return { current, previous, changePct: null, direction: current > 0 ? "up" : "flat" };
  }
  const changePct = (current - previous) / previous;
  const direction: Direction = Math.abs(changePct) < 0.001 ? "flat" : changePct > 0 ? "up" : "down";
  return { current, previous, changePct, direction };
}

/** The equal length window immediately before the given range. */
export function previousRange(range: DateRange): DateRange {
  const length = daysBetweenInclusive(range.start, range.end);
  return {
    start: isoAddDays(range.start, -length),
    end: isoAddDays(range.start, -1),
  };
}

/** The same calendar window one year earlier. */
export function sameRangeLastYear(range: DateRange): DateRange {
  return {
    start: isoAddDays(range.start, -365),
    end: isoAddDays(range.end, -365),
  };
}
