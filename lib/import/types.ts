/**
 * Types and per-platform header dictionaries for the CSV import layer.
 *
 * Helm can ingest real export CSVs from the marketing platforms it supports, so a
 * user can drop in a Google Ads / Meta / GA4 / Shopify export and see it on the
 * same dashboard the live connectors feed. This module holds the shared shapes
 * plus the known header aliases each platform ships, which drive both detection
 * (lib/import/detect.ts) and auto-mapping (lib/import/parsers.ts).
 *
 * Header matching everywhere is case-insensitive and whitespace-insensitive: the
 * canonical form is lowercased with runs of whitespace collapsed to one space and
 * outer whitespace trimmed (see normalizeHeader). Aliases below are written in
 * already-normalized form so they can be compared directly.
 */

import type { NormalizedRecord } from "@/lib/types";

/** Platforms whose exports we can parse. A subset of SourceId (no CRM import yet). */
export type PlatformId = "google_ads" | "meta_ads" | "ga4" | "shopify";

/**
 * Maps one of our normalized field names to the CSV header that holds it, e.g.
 * `{ spend: "Amount spent (USD)" }`. Headers are the raw (un-normalized) strings
 * exactly as they appear in the file, so the UI can show and edit them verbatim.
 */
export interface ColumnMapping {
  [field: string]: string;
}

/** Result of parsing one CSV file. */
export interface ImportResult {
  /** Detected (or caller-supplied) platform, or null if it could not be identified. */
  platform: PlatformId | null;
  /** Normalized rows, aggregated by (date, source, channel, campaign). */
  records: NormalizedRecord[];
  /** Number of data rows read from the file (before aggregation). */
  rowCount: number;
  /** Non-fatal problems: skipped rows, unparseable dates, unknown platform, etc. */
  warnings: string[];
  /** Raw headers found in the file, in file order (for the mapping UI). */
  detectedColumns: string[];
  /** The field -> header mapping actually used, so the UI can display and edit it. */
  usedMapping: ColumnMapping;
}

export const PLATFORM_LABELS: Record<PlatformId, string> = {
  google_ads: "Google Ads",
  meta_ads: "Meta Ads",
  ga4: "Google Analytics 4",
  shopify: "Shopify",
};

/**
 * Known header aliases per platform, in already-normalized form (lowercase,
 * single-spaced). The first alias that is present in a file wins when building the
 * auto-mapping, so order matters: list the most specific / most common first.
 *
 * `signature` headers are the ones whose presence strongly implies the platform;
 * detection scores a file against each platform's signature set.
 */
export interface PlatformHeaderSpec {
  /** Headers that, taken together, fingerprint this platform's export. */
  signature: string[];
  /** Candidate headers per normalized field, best match first. */
  fields: {
    date: string[];
    campaign: string[];
    /** Optional dimension columns used for channel inference. */
    channelType?: string[];
    spend?: string[];
    impressions?: string[];
    clicks?: string[];
    conversions?: string[];
    revenue?: string[];
    sessions?: string[];
    orders?: string[];
  };
}

export const GOOGLE_ADS_HEADERS: PlatformHeaderSpec = {
  // "Impr." and "Conv. value" are Google-Ads-specific and rarely collide with
  // other platforms, which makes them strong signature headers.
  signature: ["campaign", "impr.", "conv. value", "cost", "currency code"],
  fields: {
    date: ["day", "date"],
    campaign: ["campaign", "campaign name"],
    channelType: ["campaign type", "advertising channel type", "network", "network (with search partners)"],
    spend: ["cost"],
    impressions: ["impr.", "impressions"],
    clicks: ["clicks"],
    conversions: ["conversions", "conv."],
    revenue: ["conv. value", "conversion value", "conv. value (by conv. time)", "all conv. value"],
  },
};

export const META_ADS_HEADERS: PlatformHeaderSpec = {
  // "Amount spent (USD)" and the "...conversion value" columns are Meta hallmarks.
  signature: [
    "campaign name",
    "amount spent (usd)",
    "reporting starts",
    "link clicks",
    "purchases conversion value",
  ],
  fields: {
    date: ["day", "reporting starts", "date"],
    campaign: ["campaign name", "campaign"],
    spend: ["amount spent (usd)", "amount spent", "spend"],
    impressions: ["impressions"],
    clicks: ["link clicks", "clicks", "outbound clicks"],
    conversions: ["purchases", "results", "website purchases", "conversions"],
    revenue: [
      "purchases conversion value",
      "website purchases conversion value",
      "purchase conversion value",
      "conversion value",
    ],
  },
};

export const GA4_HEADERS: PlatformHeaderSpec = {
  // The default-channel-group dimension is the GA4 fingerprint.
  signature: [
    "session default channel group",
    "default channel group",
    "sessions",
    "total revenue",
  ],
  fields: {
    date: ["date", "day"],
    campaign: ["session campaign", "campaign", "session default channel group", "default channel group"],
    channelType: ["session default channel group", "default channel group", "first user default channel group"],
    clicks: [],
    conversions: ["conversions", "key events", "total conversions"],
    revenue: ["total revenue", "purchase revenue", "revenue"],
    sessions: ["sessions"],
  },
};

export const SHOPIFY_HEADERS: PlatformHeaderSpec = {
  // Shopify sales reports lead with sales totals and item counts, no campaign.
  signature: ["total sales", "net sales", "orders", "net items sold", "gross sales"],
  fields: {
    date: ["day", "date"],
    campaign: ["utm campaign", "marketing event", "campaign"],
    orders: ["orders"],
    revenue: ["total sales", "net sales", "gross sales"],
    conversions: ["orders"],
  },
};

export const PLATFORM_HEADER_SPECS: Record<PlatformId, PlatformHeaderSpec> = {
  google_ads: GOOGLE_ADS_HEADERS,
  meta_ads: META_ADS_HEADERS,
  ga4: GA4_HEADERS,
  shopify: SHOPIFY_HEADERS,
};

/** Canonical header form used for all comparisons: trimmed, lowercased, single-spaced. */
export function normalizeHeader(header: string): string {
  return header.trim().toLowerCase().replace(/\s+/g, " ");
}

/** A single parsed CSV row keyed by raw header. papaparse with header:true yields these. */
export type CsvRow = Record<string, string>;
