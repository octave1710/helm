/**
 * Alert engine. Runs every rule over the data and returns a single ordered feed,
 * criticals first, then most recent. Pure, so the dashboard renders it on the
 * server and the API route reuses it to notify Slack.
 */

import { todayUtcIso } from "@/lib/dates";
import type { NormalizedRecord } from "@/lib/types";
import type { Alert, Severity } from "./types";
import {
  blendedCpaRule,
  blendedRoasRule,
  channelRoasRule,
  spendAnomalyRule,
  trackingGapRule,
} from "./rules";

const SEVERITY_RANK: Record<Severity, number> = { critical: 0, warning: 1, info: 2 };

export function evaluateAlerts(
  records: NormalizedRecord[],
  asOf: string = todayUtcIso(),
): Alert[] {
  const alerts: Alert[] = [
    ...trackingGapRule(records, asOf),
    ...blendedRoasRule(records, asOf),
    ...blendedCpaRule(records, asOf),
    ...channelRoasRule(records, asOf),
    ...spendAnomalyRule(records, asOf),
  ];
  return alerts.sort(
    (x, y) => SEVERITY_RANK[x.severity] - SEVERITY_RANK[y.severity] || (x.date < y.date ? 1 : -1),
  );
}
