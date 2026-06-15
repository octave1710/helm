/**
 * Per-platform CSV -> NormalizedRecord mappers.
 *
 * Real platform exports are messy: headers vary ("Day" vs "Date", "Impr." vs
 * "Impressions"), numbers carry currency symbols / thousands separators / percent
 * signs, costs may be in micros, and dates come in several formats. Each mapper
 * here resolves a ColumnMapping from the known aliases (lib/import/types.ts),
 * reads cells through that mapping, parses values defensively, infers the Channel,
 * and emits records via emptyRecord() so only owned fields are set — exactly like
 * the live API connectors do.
 *
 * Mappers never throw on a bad row. They push a human-readable warning and skip,
 * so one malformed line can't sink an otherwise-good import.
 *
 * Duplicate (date, source, channel, campaign) rows are summed at the end, which
 * matches the "one record per day/source/channel/campaign" invariant in
 * lib/types.ts (a single export can legitimately split a campaign across rows,
 * e.g. by device or network).
 */

import { type Channel, type NormalizedRecord, type SourceId, emptyRecord } from "@/lib/types";
import {
  PLATFORM_HEADER_SPECS,
  normalizeHeader,
  type ColumnMapping,
  type CsvRow,
  type PlatformId,
  type PlatformHeaderSpec,
} from "@/lib/import/types";

/* ------------------------------------------------------------------ */
/* Value parsing                                                       */
/* ------------------------------------------------------------------ */

/**
 * Parse a numeric cell. Strips currency symbols, thousands separators, spaces and
 * a trailing percent sign; treats parentheses as negative (accounting style);
 * returns 0 for empty / unparseable input so totals stay additive.
 *
 * Handles both "1,234.56" (US) and "1.234,56" (EU) groupings by inspecting which
 * separator appears last and treating that as the decimal point.
 */
export function parseNumber(raw: string | undefined | null): number {
  if (raw == null) return 0;
  let s = String(raw).trim();
  if (s === "" || s === "-" || s === "--") return 0;

  // Accounting negatives: (1,234) -> -1234
  let negative = false;
  if (/^\(.*\)$/.test(s)) {
    negative = true;
    s = s.slice(1, -1);
  }

  const isPercent = s.includes("%");

  // Drop everything that isn't a digit, separator or sign.
  s = s.replace(/[^0-9.,-]/g, "");
  if (s === "" || s === "-") return 0;

  const lastComma = s.lastIndexOf(",");
  const lastDot = s.lastIndexOf(".");

  if (lastComma !== -1 && lastDot !== -1) {
    // Both present: the right-most one is the decimal separator.
    if (lastComma > lastDot) {
      // EU style "1.234,56": dots are grouping, comma is decimal.
      s = s.replace(/\./g, "").replace(",", ".");
    } else {
      // US style "1,234.56": commas are grouping.
      s = s.replace(/,/g, "");
    }
  } else if (lastComma !== -1) {
    // Only commas. Treat as decimal when it looks like one (e.g. "12,5" or
    // "1234,56"); otherwise as thousands grouping ("1,234").
    const after = s.length - lastComma - 1;
    const groupingLike = after === 3 && /^\d{1,3}(,\d{3})+$/.test(s.replace("-", ""));
    s = groupingLike ? s.replace(/,/g, "") : s.replace(",", ".");
  }
  // Only dots, or no separator: already JS-parseable.

  const n = Number(s);
  if (!Number.isFinite(n)) return 0;
  return (negative ? -n : n) * (isPercent ? 0.01 : 1);
}

/**
 * Heuristic for a cost that may be expressed in micros (Google Ads cost_micros).
 * Real spend in micros is a large integer with no fractional currency; if the
 * column header hints at micros, or the value is an integer >= 1,000,000 with no
 * decimal point in the source, divide by 1e6.
 */
export function parseCost(raw: string | undefined | null, header: string): number {
  const value = parseNumber(raw);
  const headerSaysMicros = /micros?/i.test(header);
  const looksLikeMicros =
    headerSaysMicros ||
    (Number.isInteger(value) &&
      value >= 1_000_000 &&
      raw != null &&
      !String(raw).includes(".") &&
      !String(raw).includes(","));
  return headerSaysMicros || looksLikeMicros ? value / 1_000_000 : value;
}

const MONTHS: Record<string, number> = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6,
  jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12,
};

/**
 * Parse a date cell to YYYY-MM-DD, or null if it can't be understood.
 *
 * Accepts:
 *   - ISO            2024-03-09  / 2024-03-09T... / 2024/03/09
 *   - US slashed     03/09/2024  (MM/DD/YYYY)  <- preferred for ambiguous slashed
 *   - EU slashed     09/03/2024  (DD/MM/YYYY)  <- used only when first part > 12
 *   - compact        20240309
 *   - month name     Mar 9, 2024 / 9 Mar 2024
 *
 * Assumption (documented): slashed dates are ambiguous. We prefer ISO ordering
 * when present, otherwise US (MM/DD/YYYY) because that is how Google Ads, Meta and
 * GA4 emit dates in en-US accounts (the common case for these exports). A slashed
 * date is only read as DD/MM when its first component exceeds 12 (impossible as a
 * month). Callers surface this via a warning when they fall back.
 */
export function parseDate(raw: string | undefined | null): string | null {
  if (raw == null) return null;
  const s = String(raw).trim();
  if (s === "") return null;

  // ISO / ISO-ish with - or / separators, optional time component.
  const iso = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[T\s].*)?$/);
  if (iso) return pad(Number(iso[1]), Number(iso[2]), Number(iso[3]));

  // Compact YYYYMMDD.
  const compact = s.match(/^(\d{4})(\d{2})(\d{2})$/);
  if (compact) return pad(Number(compact[1]), Number(compact[2]), Number(compact[3]));

  // Slashed or dashed D/M/Y vs M/D/Y with a 4- or 2-digit year.
  const slashed = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})$/);
  if (slashed) {
    const a = Number(slashed[1]);
    const b = Number(slashed[2]);
    const year = normalizeYear(Number(slashed[3]));
    // First part can only be a day (not a month) when > 12 -> DD/MM/YYYY.
    if (a > 12 && b <= 12) return pad(year, b, a);
    // Otherwise assume US MM/DD/YYYY.
    if (a <= 12) return pad(year, a, b);
    return null;
  }

  // Month-name forms: "Mar 9, 2024" or "9 Mar 2024".
  const named = parseNamedMonth(s);
  if (named) return named;

  return null;
}

function parseNamedMonth(s: string): string | null {
  const lower = s.toLowerCase().replace(/,/g, "");
  // "mar 9 2024"
  let m = lower.match(/^([a-z]{3,})\s+(\d{1,2})\s+(\d{2,4})$/);
  if (m && MONTHS[m[1].slice(0, 3)]) {
    return pad(normalizeYear(Number(m[3])), MONTHS[m[1].slice(0, 3)], Number(m[2]));
  }
  // "9 mar 2024"
  m = lower.match(/^(\d{1,2})\s+([a-z]{3,})\s+(\d{2,4})$/);
  if (m && MONTHS[m[2].slice(0, 3)]) {
    return pad(normalizeYear(Number(m[3])), MONTHS[m[2].slice(0, 3)], Number(m[1]));
  }
  return null;
}

function normalizeYear(y: number): number {
  if (y >= 100) return y;
  // Two-digit year: 70-99 -> 1900s, else 2000s.
  return y >= 70 ? 1900 + y : 2000 + y;
}

function pad(year: number, month: number, day: number): string | null {
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const mm = String(month).padStart(2, "0");
  const dd = String(day).padStart(2, "0");
  return `${year}-${mm}-${dd}`;
}

/* ------------------------------------------------------------------ */
/* Header resolution                                                   */
/* ------------------------------------------------------------------ */

/**
 * Build the field -> raw-header mapping for a file from a platform's known
 * aliases. For each field, the first alias present in the file wins; the raw
 * header (original casing) is stored so the UI can show it.
 */
export function resolveMapping(
  headers: string[],
  spec: PlatformHeaderSpec,
  override?: ColumnMapping,
): ColumnMapping {
  // Map normalized header -> raw header to recover original casing.
  const rawByNorm = new Map<string, string>();
  for (const h of headers) {
    const n = normalizeHeader(h);
    if (!rawByNorm.has(n)) rawByNorm.set(n, h);
  }

  const mapping: ColumnMapping = {};
  const fields = spec.fields as Record<string, string[] | undefined>;
  for (const field of Object.keys(fields)) {
    const aliases = fields[field];
    if (!aliases) continue;
    for (const alias of aliases) {
      const raw = rawByNorm.get(alias);
      if (raw) {
        mapping[field] = raw;
        break;
      }
    }
  }

  // Caller overrides win and are validated against the real headers below.
  if (override) {
    for (const [field, rawHeader] of Object.entries(override)) {
      if (rawByNorm.has(normalizeHeader(rawHeader))) {
        mapping[field] = rawHeader;
      }
    }
  }

  return mapping;
}

/** Read a cell by field name through a mapping; "" when the field is unmapped. */
function cell(row: CsvRow, mapping: ColumnMapping, field: string): string {
  const header = mapping[field];
  if (!header) return "";
  const v = row[header];
  return v == null ? "" : v;
}

/* ------------------------------------------------------------------ */
/* Channel inference                                                   */
/* ------------------------------------------------------------------ */

function googleChannel(typeRaw: string): Channel {
  const t = typeRaw.toLowerCase();
  if (t.includes("shopping") || t.includes("performance max") || t.includes("pmax")) return "shopping";
  if (t.includes("display")) return "display";
  if (t.includes("video") || t.includes("youtube")) return "video";
  if (t.includes("search")) return "search";
  return "search";
}

function metaChannel(campaign: string): Channel {
  return /video|reel/i.test(campaign) ? "video" : "social";
}

function ga4Channel(groupRaw: string): Channel {
  const g = groupRaw.toLowerCase();
  if (g.includes("organic")) return "organic";
  if (g.includes("paid search") || g.includes("cross-network")) return "search";
  if (g.includes("paid social")) return "social";
  if (g.includes("organic social") || g === "social") return "social";
  if (g.includes("email")) return "email";
  if (g.includes("referral")) return "referral";
  if (g.includes("display")) return "display";
  if (g.includes("video")) return "video";
  if (g.includes("direct")) return "direct";
  return "direct";
}

/* ------------------------------------------------------------------ */
/* Per-platform mappers                                                */
/* ------------------------------------------------------------------ */

export interface MapOutput {
  records: NormalizedRecord[];
  warnings: string[];
  mapping: ColumnMapping;
}

type RowMapper = (row: CsvRow, mapping: ColumnMapping) => NormalizedRecord | null;

/** Shared driver: resolve mapping, walk rows through `mapper`, aggregate, warn. */
function runMapper(
  rows: CsvRow[],
  headers: string[],
  spec: PlatformHeaderSpec,
  override: ColumnMapping | undefined,
  mapper: RowMapper,
): MapOutput {
  const mapping = resolveMapping(headers, spec, override);
  const warnings: string[] = [];
  const records: NormalizedRecord[] = [];

  if (!mapping.date) {
    warnings.push("No date column could be identified; every row was skipped.");
    return { records, warnings, mapping };
  }

  let skipped = 0;
  for (const row of rows) {
    try {
      const rec = mapper(row, mapping);
      if (rec) records.push(rec);
      else skipped++;
    } catch {
      // Defensive: a mapper should not throw, but never let one row abort import.
      skipped++;
    }
  }

  if (skipped > 0) {
    warnings.push(
      `${skipped} of ${rows.length} row(s) were skipped (missing or unparseable date).`,
    );
  }

  return { records: aggregate(records), warnings, mapping };
}

function googleAdsRow(source: SourceId): RowMapper {
  return (row, mapping) => {
    const date = parseDate(cell(row, mapping, "date"));
    if (!date) return null;
    const campaign = cell(row, mapping, "campaign").trim() || "Google Ads Campaign";
    const channel = googleChannel(cell(row, mapping, "channelType"));
    const rec = emptyRecord({ date, source, channel, campaign });
    rec.spend = parseCost(cell(row, mapping, "spend"), mapping.spend ?? "");
    rec.impressions = parseNumber(cell(row, mapping, "impressions"));
    rec.clicks = parseNumber(cell(row, mapping, "clicks"));
    rec.conversions = parseNumber(cell(row, mapping, "conversions"));
    rec.revenue = parseNumber(cell(row, mapping, "revenue"));
    return rec;
  };
}

function metaAdsRow(source: SourceId): RowMapper {
  return (row, mapping) => {
    const date = parseDate(cell(row, mapping, "date"));
    if (!date) return null;
    const campaign = cell(row, mapping, "campaign").trim() || "Meta Campaign";
    const channel = metaChannel(campaign);
    const rec = emptyRecord({ date, source, channel, campaign });
    rec.spend = parseNumber(cell(row, mapping, "spend"));
    rec.impressions = parseNumber(cell(row, mapping, "impressions"));
    rec.clicks = parseNumber(cell(row, mapping, "clicks"));
    rec.conversions = parseNumber(cell(row, mapping, "conversions"));
    rec.revenue = parseNumber(cell(row, mapping, "revenue"));
    return rec;
  };
}

function ga4Row(source: SourceId): RowMapper {
  return (row, mapping) => {
    const date = parseDate(cell(row, mapping, "date"));
    if (!date) return null;
    const group = cell(row, mapping, "channelType");
    const channel = ga4Channel(group);
    // GA4 exports are organized by channel group, not campaign. Use the group
    // name as the campaign label so rows stay distinguishable; fall back cleanly.
    const campaign = cell(row, mapping, "campaign").trim() || group.trim() || "GA4 Traffic";
    const rec = emptyRecord({ date, source, channel, campaign });
    rec.sessions = parseNumber(cell(row, mapping, "sessions"));
    rec.conversions = parseNumber(cell(row, mapping, "conversions"));
    rec.revenue = parseNumber(cell(row, mapping, "revenue"));
    return rec;
  };
}

function shopifyRow(source: SourceId): RowMapper {
  return (row, mapping) => {
    const date = parseDate(cell(row, mapping, "date"));
    if (!date) return null;
    // Shopify sales reports usually have no campaign dimension. Match the live
    // connector's convention: campaign "Online Store", channel "direct".
    const campaign = cell(row, mapping, "campaign").trim() || "Online Store";
    const rec = emptyRecord({ date, source, channel: "direct", campaign });
    const orders = parseNumber(cell(row, mapping, "orders"));
    rec.orders = orders;
    rec.conversions = orders; // store orders are the commerce "conversion"
    rec.revenue = Math.round(parseNumber(cell(row, mapping, "revenue")) * 100) / 100;
    return rec;
  };
}

/** SourceId for each importable platform (PlatformId is a subset of SourceId). */
const SOURCE_FOR: Record<PlatformId, SourceId> = {
  google_ads: "google_ads",
  meta_ads: "meta_ads",
  ga4: "ga4",
  shopify: "shopify",
};

const ROW_MAPPERS: Record<PlatformId, (source: SourceId) => RowMapper> = {
  google_ads: googleAdsRow,
  meta_ads: metaAdsRow,
  ga4: ga4Row,
  shopify: shopifyRow,
};

/**
 * Map already-parsed CSV rows for a known platform into normalized records.
 * Public entry point used by lib/import/index.ts once the platform is known.
 */
export function mapRows(
  platform: PlatformId,
  rows: CsvRow[],
  headers: string[],
  override?: ColumnMapping,
): MapOutput {
  const spec = PLATFORM_HEADER_SPECS[platform];
  const mapper = ROW_MAPPERS[platform](SOURCE_FOR[platform]);
  return runMapper(rows, headers, spec, override, mapper);
}

/* ------------------------------------------------------------------ */
/* Aggregation                                                         */
/* ------------------------------------------------------------------ */

/** Sum records sharing (date, source, channel, campaign) into one row each. */
export function aggregate(records: NormalizedRecord[]): NormalizedRecord[] {
  const byKey = new Map<string, NormalizedRecord>();
  for (const r of records) {
    const key = `${r.date}|${r.source}|${r.channel}|${r.campaign}`;
    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, { ...r });
      continue;
    }
    existing.spend += r.spend;
    existing.impressions += r.impressions;
    existing.clicks += r.clicks;
    existing.conversions += r.conversions;
    existing.revenue += r.revenue;
    existing.sessions += r.sessions;
    existing.orders += r.orders;
    existing.newCustomers += r.newCustomers;
    existing.returningCustomers += r.returningCustomers;
    existing.leads += r.leads;
    existing.mqls += r.mqls;
    existing.sqls += r.sqls;
    existing.pipelineValue += r.pipelineValue;
    existing.wonRevenue += r.wonRevenue;
  }
  // Stable order: by date then campaign, so output is deterministic.
  return [...byKey.values()].sort(
    (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.campaign.localeCompare(b.campaign)),
  );
}
