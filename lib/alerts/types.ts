import type { Channel } from "@/lib/types";

export type Severity = "critical" | "warning" | "info";

export interface Alert {
  /** Stable id so the same incident is not duplicated across renders. */
  id: string;
  severity: Severity;
  /** Machine name of the rule that fired. */
  rule: string;
  title: string;
  message: string;
  metric: string;
  value: number;
  threshold: number;
  channel?: Channel;
  /** Date of the data point or evaluation, YYYY-MM-DD. */
  date: string;
}
