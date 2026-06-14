/**
 * Google Ads live connector.
 *
 * The Google Ads API needs a developer token plus an OAuth refresh token flow,
 * which requires an auth library (google-ads-api or google-auth-library). That
 * dependency is intentionally not bundled, so this is a documented integration
 * point rather than untested code.
 *
 * To enable: add google-ads-api, run the GAQL query below, and map each row to a
 * NormalizedRecord. The query is filled in so the work left is wiring the client
 * and the field mapping.
 */

import type { Connector } from "@/lib/connectors/types";
import type { DateRange, NormalizedRecord } from "@/lib/types";

export const googleAdsLive: Connector = {
  source: "google_ads",
  label: "Google Ads",
  async fetchDailyMetrics(range: DateRange): Promise<NormalizedRecord[]> {
    const devToken = process.env.GOOGLE_ADS_DEVELOPER_TOKEN;
    const customerId = process.env.GOOGLE_ADS_CUSTOMER_ID;
    const refreshToken = process.env.GOOGLE_ADS_REFRESH_TOKEN;
    if (!devToken || !customerId || !refreshToken) return [];

    // GAQL the connector would run, kept here as the integration spec. Map
    // advertising_channel_type to the Channel enum, then emit one
    // NormalizedRecord per segments.date and campaign with source "google_ads":
    //
    //   SELECT
    //     segments.date,
    //     campaign.name,
    //     campaign.advertising_channel_type,
    //     metrics.cost_micros,
    //     metrics.impressions,
    //     metrics.clicks,
    //     metrics.conversions,
    //     metrics.conversions_value
    //   FROM campaign
    //   WHERE segments.date BETWEEN '{range.start}' AND '{range.end}'
    //
    // cost_micros divided by 1e6 gives spend in account currency.
    console.warn(
      "[google_ads] live mode needs the Google Ads API client. Add google-ads-api and complete lib/connectors/google-ads/live.ts.",
    );
    void range;
    return [];
  },
};
