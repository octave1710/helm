/**
 * Aggregation layer. Loads every connector in parallel and flattens the result
 * into one normalized stream. One source failing never breaks the dashboard: its
 * error is logged and it contributes nothing.
 */

import { connectors } from "@/lib/connectors";
import { HISTORY_DAYS } from "@/lib/config";
import { isoAddDays, todayUtcIso } from "@/lib/dates";
import type { DateRange, NormalizedRecord } from "@/lib/types";

/** The full window the demo ships with, ending today. */
export function fullRange(): DateRange {
  const end = todayUtcIso();
  return { start: isoAddDays(end, -(HISTORY_DAYS - 1)), end };
}

export async function loadAllMetrics(range: DateRange): Promise<NormalizedRecord[]> {
  const results = await Promise.all(
    connectors.map(async (connector) => {
      try {
        return await connector.fetchDailyMetrics(range);
      } catch (err) {
        console.error(`[${connector.source}] fetch failed`, err);
        return [] as NormalizedRecord[];
      }
    }),
  );
  return results.flat();
}
