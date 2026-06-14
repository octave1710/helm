/**
 * Meta Ads live connector. Reads campaign insights from the Graph API and maps
 * them into the normalized model. Works with a single access token plus an ad
 * account id, no auth library required. Returns an empty array when credentials
 * are absent, so demo and partial-live setups never break.
 */

import type { Connector } from "@/lib/connectors/types";
import { type Channel, type DateRange, type NormalizedRecord, emptyRecord } from "@/lib/types";

const API_VERSION = "v21.0";
const BASE = `https://graph.facebook.com/${API_VERSION}`;

interface MetaAction {
  action_type: string;
  value: string;
}

interface MetaRow {
  date_start: string;
  campaign_name?: string;
  spend?: string;
  impressions?: string;
  clicks?: string;
  actions?: MetaAction[];
  action_values?: MetaAction[];
}

interface MetaResponse {
  data?: MetaRow[];
  paging?: { next?: string };
}

const PURCHASE_TYPES = ["purchase", "offsite_conversion.fb_pixel_purchase", "omni_purchase"];

function sumActions(actions: MetaAction[] | undefined, types: string[]): number {
  if (!actions) return 0;
  return actions
    .filter((a) => types.includes(a.action_type))
    .reduce((total, a) => total + Number(a.value ?? 0), 0);
}

function channelFor(name: string): Channel {
  return /video|reel|view/i.test(name) ? "video" : "social";
}

export const metaAdsLive: Connector = {
  source: "meta_ads",
  label: "Meta Ads",
  async fetchDailyMetrics(range: DateRange): Promise<NormalizedRecord[]> {
    const token = process.env.META_ACCESS_TOKEN;
    const account = process.env.META_AD_ACCOUNT_ID;
    if (!token || !account) return [];

    const params = new URLSearchParams({
      access_token: token,
      level: "campaign",
      time_increment: "1",
      time_range: JSON.stringify({ since: range.start, until: range.end }),
      fields: "campaign_name,spend,impressions,clicks,actions,action_values",
      limit: "500",
    });

    const records: NormalizedRecord[] = [];
    let url: string | undefined = `${BASE}/act_${account}/insights?${params.toString()}`;

    while (url) {
      const res = await fetch(url);
      if (!res.ok) {
        console.error(`[meta_ads] insights request failed with status ${res.status}`);
        break;
      }
      const json = (await res.json()) as MetaResponse;
      for (const row of json.data ?? []) {
        const name = row.campaign_name ?? "Meta Campaign";
        records.push({
          ...emptyRecord({
            date: row.date_start,
            source: "meta_ads",
            channel: channelFor(name),
            campaign: name,
          }),
          spend: Number(row.spend ?? 0),
          impressions: Number(row.impressions ?? 0),
          clicks: Number(row.clicks ?? 0),
          conversions: sumActions(row.actions, PURCHASE_TYPES),
          revenue: sumActions(row.action_values, PURCHASE_TYPES),
        });
      }
      url = json.paging?.next;
    }

    return records;
  },
};
