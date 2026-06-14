/**
 * The connector contract. This is the most important boundary in the codebase.
 *
 * Every data source implements Connector twice, once for demo and once for live,
 * behind this single interface. A source folder exports one connector chosen by
 * MODE. The rest of the app depends only on this interface, never on a concrete
 * source, so swapping demo for live is invisible above this line.
 */

import type { DateRange, NormalizedRecord, SourceId } from "@/lib/types";

export interface Connector {
  /** Stable id of the data source. */
  source: SourceId;
  /** Human label for UI and logs. */
  label: string;
  /**
   * Return normalized daily records covering the inclusive date range.
   * Implementations must not throw on missing live credentials. They return an
   * empty array instead, so one unconfigured source never breaks the dashboard.
   */
  fetchDailyMetrics(range: DateRange): Promise<NormalizedRecord[]>;
}

export type ConnectorFactory = () => Connector;
