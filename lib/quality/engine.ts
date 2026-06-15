/**
 * Data Quality engine. A rules-based, deterministic scanner over normalized
 * marketing records. No model, no randomness, no clock, no IO: the same input
 * always yields the same report, on the server or in the browser.
 *
 * Each dimension starts at 100. Every finding deducts by severity
 * (must -15, should -8, nice -3), floored at 0. Grades are the usual bands.
 * The overall score is the mean of the five dimension scores.
 *
 * Marketing semantics that already live elsewhere (which sources are paid,
 * which channels carry media) are reused from config and types so the quality
 * engine agrees with the rest of Helm.
 */

import { PAID_SOURCES } from "@/lib/config";
import { eachDay, isoAddDays } from "@/lib/dates";
import { formatCurrency, formatNumber, formatPercent } from "@/lib/format";
import { groupBy } from "@/lib/metrics/engine";
import {
  CHANNEL_LABELS,
  PAID_CHANNELS,
  SOURCE_LABELS,
  type Channel,
  type NormalizedRecord,
  type SourceId,
} from "@/lib/types";
import {
  DIMENSION_LABELS,
  type DimensionScore,
  type Finding,
  type HealthGrade,
  type QualityDimension,
  type QualityReport,
  type Severity,
} from "./types";

// ---------------------------------------------------------------------------
// Scoring model
// ---------------------------------------------------------------------------

const SEVERITY_WEIGHT: Record<Severity, number> = { must: 15, should: 8, nice: 3 };

/** The numeric metric fields of a record. Used to detect empty rows, negatives, etc. */
const METRIC_FIELDS = [
  "spend",
  "impressions",
  "clicks",
  "conversions",
  "revenue",
  "sessions",
  "orders",
  "newCustomers",
  "returningCustomers",
  "leads",
  "mqls",
  "sqls",
  "pipelineValue",
  "wonRevenue",
] as const satisfies readonly (keyof NormalizedRecord)[];

const ALL_SOURCES: SourceId[] = ["google_ads", "meta_ads", "ga4", "shopify", "hubspot"];

const ALL_DIMENSIONS: QualityDimension[] = [
  "completeness",
  "consistency",
  "accuracy",
  "temporal",
  "coherence",
];

function gradeFor(score: number): HealthGrade {
  if (score >= 90) return "A";
  if (score >= 80) return "B";
  if (score >= 70) return "C";
  if (score >= 60) return "D";
  return "F";
}

/** Turn a dimension's findings into a 0-100 score by subtracting severity weights. */
function scoreFromFindings(findings: Finding[]): number {
  const deduction = findings.reduce((sum, f) => sum + SEVERITY_WEIGHT[f.severity], 0);
  return Math.max(0, 100 - deduction);
}

// ---------------------------------------------------------------------------
// Pure numeric helpers (no library dependency, deterministic)
// ---------------------------------------------------------------------------

/** Linear-interpolation percentile over an already-sorted ascending array. */
function percentileSorted(sorted: number[], p: number): number {
  const n = sorted.length;
  if (n === 0) return 0;
  if (n === 1) return sorted[0];
  const idx = (n - 1) * p;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  const frac = idx - lo;
  return sorted[lo] + (sorted[hi] - sorted[lo]) * frac;
}

function medianSorted(sorted: number[]): number {
  return percentileSorted(sorted, 0.5);
}

/** Count of values outside [Q1 - 1.5*IQR, Q3 + 1.5*IQR]. Needs >= 4 points. */
function iqrOutlierCount(values: number[]): number {
  if (values.length < 4) return 0;
  const sorted = [...values].sort((x, y) => x - y);
  const q1 = percentileSorted(sorted, 0.25);
  const q3 = percentileSorted(sorted, 0.75);
  const iqr = q3 - q1;
  if (iqr <= 0) return 0;
  const lower = q1 - 1.5 * iqr;
  const upper = q3 + 1.5 * iqr;
  let count = 0;
  for (const v of values) if (v < lower || v > upper) count += 1;
  return count;
}

/** Count of values whose population z-score exceeds 3 in magnitude. Needs >= 4 points. */
function zScoreOutlierCount(values: number[]): number {
  const n = values.length;
  if (n < 4) return 0;
  const mean = values.reduce((s, v) => s + v, 0) / n;
  const variance = values.reduce((s, v) => s + (v - mean) * (v - mean), 0) / n;
  const std = Math.sqrt(variance);
  if (std <= 0) return 0;
  let count = 0;
  for (const v of values) if (Math.abs((v - mean) / std) > 3) count += 1;
  return count;
}

/** Distinct dates present in the records, sorted ascending. */
function sortedDistinctDates(records: NormalizedRecord[]): string[] {
  const set = new Set<string>();
  for (const r of records) set.add(r.date);
  return [...set].sort();
}

/** Sum one numeric field of a record list. */
function sumField(records: NormalizedRecord[], field: (typeof METRIC_FIELDS)[number]): number {
  let total = 0;
  for (const r of records) total += r[field];
  return total;
}

/** Daily totals of one field, ordered by date ascending. */
function dailySeries(
  records: NormalizedRecord[],
  field: (typeof METRIC_FIELDS)[number],
): { date: string; value: number }[] {
  const byDay = groupBy(records, (r) => r.date);
  return [...byDay.entries()]
    .map(([date, recs]) => ({ date, value: sumField(recs, field) }))
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

// ---------------------------------------------------------------------------
// Completeness
// ---------------------------------------------------------------------------

function checkCompleteness(records: NormalizedRecord[]): Finding[] {
  const findings: Finding[] = [];
  const total = records.length;

  // Empty rows: zero across every metric field.
  const emptyRows = records.filter((r) => METRIC_FIELDS.every((f) => r[f] === 0)).length;
  if (emptyRows > 0) {
    findings.push({
      id: "completeness.empty_rows",
      dimension: "completeness",
      severity: emptyRows / total > 0.1 ? "must" : "should",
      title: "Empty rows carry no metrics",
      detail: `${formatNumber(emptyRows)} of ${formatNumber(total)} rows (${formatPercent(
        emptyRows / total,
      )}) are zero across every metric field, so they add nothing but noise.`,
      count: emptyRows,
    });
  }

  // Missing campaign names.
  const missingCampaign = records.filter((r) => r.campaign.trim() === "").length;
  if (missingCampaign > 0) {
    findings.push({
      id: "completeness.missing_campaign",
      dimension: "completeness",
      severity: "should",
      title: "Rows missing a campaign name",
      detail: `${formatNumber(
        missingCampaign,
      )} rows have a blank campaign, which breaks campaign-level grouping and attribution.`,
      count: missingCampaign,
    });
  }

  // Date coverage gaps inside [min, max].
  const dates = sortedDistinctDates(records);
  if (dates.length >= 2) {
    const present = new Set(dates);
    const span = eachDay(dates[0], dates[dates.length - 1]);
    const missingDays = span.filter((d) => !present.has(d)).length;
    if (missingDays > 0) {
      findings.push({
        id: "completeness.date_gaps",
        dimension: "completeness",
        severity: missingDays / span.length > 0.1 ? "must" : "should",
        title: "Days with no data inside the reporting window",
        detail: `${formatNumber(missingDays)} of ${formatNumber(
          span.length,
        )} days between ${dates[0]} and ${dates[dates.length - 1]} have no rows at all.`,
        count: missingDays,
      });
    }
  }

  // Sources present vs the five expected.
  const present = new Set(records.map((r) => r.source));
  const missingSources = ALL_SOURCES.filter((s) => !present.has(s));
  if (missingSources.length > 0) {
    findings.push({
      id: "completeness.missing_sources",
      dimension: "completeness",
      // Missing more than one expected source is a real coverage hole.
      severity: missingSources.length > 1 ? "should" : "nice",
      title: "Expected sources are absent",
      detail: `${missingSources.length} of ${ALL_SOURCES.length} expected sources are missing: ${missingSources
        .map((s) => SOURCE_LABELS[s])
        .join(", ")}.`,
      count: missingSources.length,
    });
  }

  return findings;
}

// ---------------------------------------------------------------------------
// Consistency
// ---------------------------------------------------------------------------

function checkConsistency(records: NormalizedRecord[]): Finding[] {
  const findings: Finding[] = [];

  const clicksOverImpressions = records.filter((r) => r.clicks > r.impressions).length;
  if (clicksOverImpressions > 0) {
    findings.push({
      id: "consistency.clicks_gt_impressions",
      dimension: "consistency",
      severity: "must",
      title: "Clicks exceed impressions",
      detail: `${formatNumber(
        clicksOverImpressions,
      )} rows report more clicks than impressions, which is physically impossible.`,
      count: clicksOverImpressions,
    });
  }

  const convOverClicks = records.filter((r) => r.conversions > r.clicks).length;
  if (convOverClicks > 0) {
    findings.push({
      id: "consistency.conversions_gt_clicks",
      dimension: "consistency",
      severity: "should",
      title: "Conversions exceed clicks",
      detail: `${formatNumber(
        convOverClicks,
      )} rows report more conversions than clicks; expected for view-through, but worth confirming the attribution window.`,
      count: convOverClicks,
    });
  }

  // Orders should not outrun sessions on the same row (a session precedes an order).
  const ordersOverSessions = records.filter((r) => r.sessions > 0 && r.orders > r.sessions).length;
  if (ordersOverSessions > 0) {
    findings.push({
      id: "consistency.orders_gt_sessions",
      dimension: "consistency",
      severity: "should",
      title: "Orders exceed sessions",
      detail: `${formatNumber(
        ordersOverSessions,
      )} rows have more orders than sessions, which points to mismatched session and commerce joins.`,
      count: ordersOverSessions,
    });
  }

  // Duplicate (date, source, channel, campaign) keys: the grain should be unique.
  const byKey = groupBy(
    records,
    (r) => `${r.date}|${r.source}|${r.channel}|${r.campaign}`,
  );
  let duplicateRows = 0;
  for (const bucket of byKey.values()) if (bucket.length > 1) duplicateRows += bucket.length - 1;
  if (duplicateRows > 0) {
    findings.push({
      id: "consistency.duplicate_keys",
      dimension: "consistency",
      severity: "must",
      title: "Duplicate day/source/channel/campaign rows",
      detail: `${formatNumber(
        duplicateRows,
      )} rows are duplicates on (date, source, channel, campaign); these inflate every total they touch.`,
      count: duplicateRows,
    });
  }

  return findings;
}

// ---------------------------------------------------------------------------
// Accuracy
// ---------------------------------------------------------------------------

function checkAccuracy(records: NormalizedRecord[]): Finding[] {
  const findings: Finding[] = [];

  // Negative values in any metric field.
  let negativeRows = 0;
  for (const r of records) {
    if (METRIC_FIELDS.some((f) => r[f] < 0)) negativeRows += 1;
  }
  if (negativeRows > 0) {
    findings.push({
      id: "accuracy.negative_values",
      dimension: "accuracy",
      severity: "must",
      title: "Negative metric values",
      detail: `${formatNumber(
        negativeRows,
      )} rows contain a negative metric. Spend, clicks, revenue and the rest can never be below zero.`,
      count: negativeRows,
    });
  }

  // Daily spend outliers, by two independent methods.
  const spendDaily = dailySeries(records, "spend").map((d) => d.value);
  const spendIqr = iqrOutlierCount(spendDaily);
  if (spendIqr > 0) {
    findings.push({
      id: "accuracy.spend_outliers_iqr",
      dimension: "accuracy",
      severity: "should",
      title: "Daily spend outliers (IQR)",
      detail: `${formatNumber(
        spendIqr,
      )} days have spend beyond 1.5x the interquartile range, far from the typical daily level.`,
      count: spendIqr,
    });
  }
  const spendZ = zScoreOutlierCount(spendDaily);
  if (spendZ > 0) {
    findings.push({
      id: "accuracy.spend_outliers_zscore",
      dimension: "accuracy",
      severity: "nice",
      title: "Daily spend outliers (z-score)",
      detail: `${formatNumber(spendZ)} days have a daily spend more than 3 standard deviations from the mean.`,
      count: spendZ,
    });
  }

  // Daily revenue outliers, by two independent methods.
  const revenueDaily = dailySeries(records, "revenue").map((d) => d.value);
  const revenueIqr = iqrOutlierCount(revenueDaily);
  if (revenueIqr > 0) {
    findings.push({
      id: "accuracy.revenue_outliers_iqr",
      dimension: "accuracy",
      severity: "should",
      title: "Daily revenue outliers (IQR)",
      detail: `${formatNumber(
        revenueIqr,
      )} days have revenue beyond 1.5x the interquartile range, far from the typical daily level.`,
      count: revenueIqr,
    });
  }
  const revenueZ = zScoreOutlierCount(revenueDaily);
  if (revenueZ > 0) {
    findings.push({
      id: "accuracy.revenue_outliers_zscore",
      dimension: "accuracy",
      severity: "nice",
      title: "Daily revenue outliers (z-score)",
      detail: `${formatNumber(revenueZ)} days have a daily revenue more than 3 standard deviations from the mean.`,
      count: revenueZ,
    });
  }

  // Absurd CPC (cost per click) when there are clicks to divide by.
  let absurdCpc = 0;
  for (const r of records) {
    if (r.clicks > 0) {
      const cpc = r.spend / r.clicks;
      if (cpc > 50 || cpc < 0.01) absurdCpc += 1;
    }
  }
  if (absurdCpc > 0) {
    findings.push({
      id: "accuracy.cpc_absurd",
      dimension: "accuracy",
      severity: "should",
      title: "Implausible cost per click",
      detail: `${formatNumber(
        absurdCpc,
      )} rows have a CPC above ${formatCurrency(50)} or below ${formatCurrency(
        0.01,
        2,
      )}, which usually means spend and clicks come from different scopes.`,
      count: absurdCpc,
    });
  }

  return findings;
}

// ---------------------------------------------------------------------------
// Temporal
// ---------------------------------------------------------------------------

/** Bucket daily values into fixed 7-day weeks anchored on the first date. */
function weeklyTotals(
  series: { date: string; value: number }[],
): { weekStart: string; value: number }[] {
  if (series.length === 0) return [];
  const start = series[0].date;
  const buckets = new Map<number, number>();
  for (const point of series) {
    // Days since the anchor, via the same UTC stepping the rest of the app uses.
    let days = 0;
    let cursor = start;
    while (cursor < point.date) {
      cursor = isoAddDays(cursor, 1);
      days += 1;
    }
    const week = Math.floor(days / 7);
    buckets.set(week, (buckets.get(week) ?? 0) + point.value);
  }
  return [...buckets.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([week, value]) => ({ weekStart: isoAddDays(start, week * 7), value }));
}

/** Count week-over-week transitions whose magnitude of change exceeds the threshold. */
function wowSpikeCount(weekly: { value: number }[], threshold: number): number {
  let count = 0;
  for (let i = 1; i < weekly.length; i += 1) {
    const prev = weekly[i - 1].value;
    const cur = weekly[i].value;
    if (prev <= 0) continue;
    if (Math.abs(cur - prev) / prev > threshold) count += 1;
  }
  return count;
}

function checkTemporal(records: NormalizedRecord[]): Finding[] {
  const findings: Finding[] = [];

  const spendSeries = dailySeries(records, "spend");
  const revenueSeries = dailySeries(records, "revenue");

  // Week-over-week spikes in spend.
  const spendWow = wowSpikeCount(weeklyTotals(spendSeries), 0.3);
  if (spendWow > 0) {
    findings.push({
      id: "temporal.wow_spend",
      dimension: "temporal",
      severity: "should",
      title: "Week-over-week spend swings",
      detail: `${formatNumber(
        spendWow,
      )} weeks change spend by more than ${formatPercent(0.3, 0)} versus the prior week, a sign of unstable pacing or backfilled data.`,
      count: spendWow,
    });
  }

  // Week-over-week spikes in revenue.
  const revenueWow = wowSpikeCount(weeklyTotals(revenueSeries), 0.3);
  if (revenueWow > 0) {
    findings.push({
      id: "temporal.wow_revenue",
      dimension: "temporal",
      severity: "nice",
      title: "Week-over-week revenue swings",
      detail: `${formatNumber(
        revenueWow,
      )} weeks change revenue by more than ${formatPercent(0.3, 0)} versus the prior week.`,
      count: revenueWow,
    });
  }

  // Single-day spend spikes over 3x the trailing 7-day median.
  let daySpikes = 0;
  for (let i = 0; i < spendSeries.length; i += 1) {
    const window = spendSeries.slice(Math.max(0, i - 7), i).map((d) => d.value);
    if (window.length < 3) continue;
    const med = medianSorted([...window].sort((a, b) => a - b));
    if (med > 0 && spendSeries[i].value > med * 3) daySpikes += 1;
  }
  if (daySpikes > 0) {
    findings.push({
      id: "temporal.day_spend_spike",
      dimension: "temporal",
      severity: "should",
      title: "Single-day spend spikes",
      detail: `${formatNumber(
        daySpikes,
      )} days have spend over 3x the trailing 7-day median, which reads as an incident or a data dump rather than organic growth.`,
      count: daySpikes,
    });
  }

  // Longest unbroken gap in the date sequence.
  const dates = sortedDistinctDates(records);
  if (dates.length >= 2) {
    const present = new Set(dates);
    const span = eachDay(dates[0], dates[dates.length - 1]);
    let longest = 0;
    let run = 0;
    for (const day of span) {
      if (present.has(day)) {
        run = 0;
      } else {
        run += 1;
        if (run > longest) longest = run;
      }
    }
    if (longest > 0) {
      findings.push({
        id: "temporal.longest_gap",
        dimension: "temporal",
        severity: longest >= 3 ? "should" : "nice",
        title: "Consecutive missing days",
        detail: `The longest unbroken gap is ${formatNumber(
          longest,
        )} day${longest === 1 ? "" : "s"} with no data, which leaves a hole in every trend line.`,
        count: longest,
      });
    }
  }

  return findings;
}

// ---------------------------------------------------------------------------
// Coherence (cross-source)
// ---------------------------------------------------------------------------

function checkCoherence(records: NormalizedRecord[]): Finding[] {
  const findings: Finding[] = [];

  // Paid spend present but zero conversions on a day: a tracking-gap signal.
  const paid = records.filter((r) => PAID_SOURCES.includes(r.source));
  const paidByDay = groupBy(paid, (r) => r.date);
  let trackingGapDays = 0;
  for (const recs of paidByDay.values()) {
    const spend = sumField(recs, "spend");
    const conversions = sumField(recs, "conversions");
    if (spend > 0 && conversions === 0) trackingGapDays += 1;
  }
  if (trackingGapDays > 0) {
    findings.push({
      id: "coherence.tracking_gap_days",
      dimension: "coherence",
      severity: "must",
      title: "Paid spend with zero conversions",
      detail: `${formatNumber(
        trackingGapDays,
      )} days show paid spend but no tracked conversions, the classic signature of a broken conversion tag.`,
      count: trackingGapDays,
    });
  }

  // Revenue reported by multiple sources: double-count risk when blending.
  const revenueSources: SourceId[] = ALL_SOURCES.filter(
    (s) => sumField(records.filter((r) => r.source === s), "revenue") > 0,
  );
  if (revenueSources.length > 1) {
    findings.push({
      id: "coherence.multi_source_revenue",
      dimension: "coherence",
      severity: "should",
      title: "Revenue reported by several sources",
      detail: `${revenueSources.length} sources report revenue (${revenueSources
        .map((s) => SOURCE_LABELS[s])
        .join(", ")}); summing them blindly double-counts the same orders.`,
      count: revenueSources.length,
    });
  }

  // Channel-set sanity: media spend booked on channels that should not carry it.
  const paidChannelSet = new Set<Channel>(PAID_CHANNELS);
  let spendOnNonPaidChannels = 0;
  const offenders = new Set<Channel>();
  for (const r of records) {
    if (r.spend > 0 && !paidChannelSet.has(r.channel)) {
      spendOnNonPaidChannels += 1;
      offenders.add(r.channel);
    }
  }
  if (spendOnNonPaidChannels > 0) {
    findings.push({
      id: "coherence.spend_on_non_paid_channels",
      dimension: "coherence",
      severity: "should",
      title: "Spend on non-media channels",
      detail: `${formatNumber(
        spendOnNonPaidChannels,
      )} rows book spend on channels that should not carry media (${[...offenders]
        .map((c) => CHANNEL_LABELS[c])
        .join(", ")}), which muddies blended efficiency.`,
      count: spendOnNonPaidChannels,
    });
  }

  return findings;
}

// ---------------------------------------------------------------------------
// Orchestration
// ---------------------------------------------------------------------------

const CHECKS: Record<QualityDimension, (records: NormalizedRecord[]) => Finding[]> = {
  completeness: checkCompleteness,
  consistency: checkConsistency,
  accuracy: checkAccuracy,
  temporal: checkTemporal,
  coherence: checkCoherence,
};

function emptyReport(): QualityReport {
  const noData: Finding = {
    id: "completeness.no_data",
    dimension: "completeness",
    severity: "must",
    title: "No data to scan",
    detail: "There are no records in this range, so data quality cannot be assessed.",
    count: 0,
  };
  return {
    overall: { grade: "F", score: 0 },
    // All dimensions sit at 0/F when there is nothing to grade.
    dimensions: ALL_DIMENSIONS.map((d) => ({ dimension: d, grade: "F", score: 0, findings: [] })),
    findings: [noData],
    rowCount: 0,
    dateRange: null,
    sources: [],
  };
}

/**
 * Scan normalized records and return a per-dimension health report with
 * classified findings. Deterministic and side-effect free.
 */
export function runQualityScan(records: NormalizedRecord[]): QualityReport {
  if (records.length === 0) return emptyReport();

  const dimensions: DimensionScore[] = ALL_DIMENSIONS.map((dimension) => {
    const findings = CHECKS[dimension](records);
    const score = scoreFromFindings(findings);
    return { dimension, grade: gradeFor(score), score, findings };
  });

  const allFindings = dimensions.flatMap((d) => d.findings);

  // Overall is the mean of the five dimension scores, rounded to a whole number.
  const overallScore = Math.round(
    dimensions.reduce((sum, d) => sum + d.score, 0) / dimensions.length,
  );

  const dates = sortedDistinctDates(records);
  const dateRange =
    dates.length > 0 ? { start: dates[0], end: dates[dates.length - 1] } : null;

  const sources = ALL_SOURCES.filter((s) => records.some((r) => r.source === s));

  return {
    overall: { grade: gradeFor(overallScore), score: overallScore },
    dimensions,
    findings: allFindings,
    rowCount: records.length,
    dateRange,
    sources,
  };
}

// Re-export labels so consumers can import everything from the engine if they prefer.
export { DIMENSION_LABELS };
