/**
 * Normalized internal data model.
 *
 * Every connector maps its raw API output into NormalizedRecord, so the metrics
 * engine never needs to know which source produced a row. Adding a new source is
 * a contained task: implement the Connector interface and emit these records.
 *
 * One record is one day, for one source, channel and campaign.
 */

export type SourceId = "google_ads" | "meta_ads" | "ga4" | "shopify" | "hubspot";

export type Channel =
  | "search"
  | "shopping"
  | "social"
  | "video"
  | "display"
  | "email"
  | "organic"
  | "direct"
  | "referral";

export interface NormalizedRecord {
  /** ISO date, YYYY-MM-DD. */
  date: string;
  source: SourceId;
  channel: Channel;
  campaign: string;

  /** Media metrics. Ad platforms fill these. */
  spend: number;
  impressions: number;
  clicks: number;
  conversions: number;
  /** Source-attributed conversion value. */
  revenue: number;

  /** Analytics metrics. GA4 fills these. */
  sessions: number;

  /** Commerce metrics. Shopify fills these. */
  orders: number;
  newCustomers: number;
  returningCustomers: number;

  /** CRM funnel counts. HubSpot fills these. */
  leads: number;
  mqls: number;
  sqls: number;
  pipelineValue: number;
  wonRevenue: number;
}

export interface DateRange {
  /** Inclusive, YYYY-MM-DD. */
  start: string;
  /** Inclusive, YYYY-MM-DD. */
  end: string;
}

export type Mode = "demo" | "live";

/** Channels that carry paid media spend. Used to scope blended media metrics. */
export const PAID_CHANNELS: Channel[] = ["search", "shopping", "social", "video", "display"];

export const SOURCE_LABELS: Record<SourceId, string> = {
  google_ads: "Google Ads",
  meta_ads: "Meta Ads",
  ga4: "Google Analytics 4",
  shopify: "Shopify",
  hubspot: "HubSpot",
};

export const CHANNEL_LABELS: Record<Channel, string> = {
  search: "Search",
  shopping: "Shopping",
  social: "Social",
  video: "Video",
  display: "Display",
  email: "Email",
  organic: "Organic",
  direct: "Direct",
  referral: "Referral",
};

/** Factory for an empty record, so connectors only set the fields they own. */
export function emptyRecord(
  base: Pick<NormalizedRecord, "date" | "source" | "channel" | "campaign">,
): NormalizedRecord {
  return {
    ...base,
    spend: 0,
    impressions: 0,
    clicks: 0,
    conversions: 0,
    revenue: 0,
    sessions: 0,
    orders: 0,
    newCustomers: 0,
    returningCustomers: 0,
    leads: 0,
    mqls: 0,
    sqls: 0,
    pipelineValue: 0,
    wonRevenue: 0,
  };
}
