/**
 * Data Quality types. The quality engine scores normalized marketing records on
 * five independent dimensions and classifies what it finds. Everything here is
 * plain data, so the same report renders on the server and hydrates on the client.
 *
 * This is Helm's differentiator: before we draw any conclusion from the numbers,
 * we tell you how clean the underlying data is.
 */

import type { SourceId } from "@/lib/types";

export type HealthGrade = "A" | "B" | "C" | "D" | "F";

/**
 * The five axes data is graded on.
 * - completeness: is the data all there (no empty rows, gaps, missing sources)?
 * - consistency: do the rows agree with themselves (no clicks > impressions, no dupes)?
 * - accuracy: are the values plausible (no negatives, no wild outliers)?
 * - temporal: does the time series behave (no impossible spikes, no long gaps)?
 * - coherence: do sources agree across the account (tracking gaps, double counting)?
 */
export type QualityDimension =
  | "completeness"
  | "consistency"
  | "accuracy"
  | "temporal"
  | "coherence";

/**
 * How much a finding hurts. Drives the score deduction:
 * must -15, should -8, nice -3.
 */
export type Severity = "must" | "should" | "nice";

export interface Finding {
  /** Stable, deterministic id so the same finding is never duplicated across renders. */
  id: string;
  dimension: QualityDimension;
  severity: Severity;
  /** Short headline, safe to show as a list item. */
  title: string;
  /** One human sentence with the concrete numbers behind the finding. */
  detail: string;
  /** How many rows, days, keys or points triggered this finding. Always real. */
  count: number;
}

export interface DimensionScore {
  dimension: QualityDimension;
  grade: HealthGrade;
  /** 0-100, after deductions, floored at 0. */
  score: number;
  findings: Finding[];
}

export interface QualityReport {
  overall: { grade: HealthGrade; score: number };
  dimensions: DimensionScore[];
  /** Every finding across every dimension, flattened, for a single feed. */
  findings: Finding[];
  rowCount: number;
  /** Span actually covered by the data, or null when there is nothing to scan. */
  dateRange: { start: string; end: string } | null;
  /** Distinct sources observed in the records. */
  sources: SourceId[];
}

export const DIMENSION_LABELS: Record<QualityDimension, string> = {
  completeness: "Completeness",
  consistency: "Consistency",
  accuracy: "Accuracy",
  temporal: "Temporal Integrity",
  coherence: "Cross-Source Coherence",
};
