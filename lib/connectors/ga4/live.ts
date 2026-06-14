/**
 * Google Analytics 4 live connector.
 *
 * GA4 reporting uses the Analytics Data API. Authentication needs a signed
 * service account JWT, which requires an auth library (google-auth-library or
 * @google-analytics/data). That dependency is intentionally not bundled, so this
 * is a documented integration point rather than untested code.
 *
 * To enable: add @google-analytics/data, build the runReport request below, and
 * map each row to a NormalizedRecord. The request shape is filled in so the work
 * left is wiring the client and the field mapping.
 */

import type { Connector } from "@/lib/connectors/types";
import type { DateRange, NormalizedRecord } from "@/lib/types";

export const ga4Live: Connector = {
  source: "ga4",
  label: "Google Analytics 4",
  async fetchDailyMetrics(range: DateRange): Promise<NormalizedRecord[]> {
    const propertyId = process.env.GA4_PROPERTY_ID;
    const clientEmail = process.env.GA4_CLIENT_EMAIL;
    const privateKey = process.env.GA4_PRIVATE_KEY;
    if (!propertyId || !clientEmail || !privateKey) return [];

    // Request the Analytics Data API would send, kept here as the integration spec:
    //
    //   POST https://analyticsdata.googleapis.com/v1beta/properties/{propertyId}:runReport
    //   {
    //     dateRanges: [{ startDate: range.start, endDate: range.end }],
    //     dimensions: [{ name: "date" }, { name: "sessionDefaultChannelGroup" }],
    //     metrics: [
    //       { name: "sessions" },
    //       { name: "conversions" },
    //       { name: "totalRevenue" },
    //     ],
    //   }
    //
    // Map sessionDefaultChannelGroup to the Channel enum, then emit one
    // NormalizedRecord per date and channel with source "ga4".
    console.warn(
      "[ga4] live mode needs the Analytics Data API client. Add @google-analytics/data and complete lib/connectors/ga4/live.ts.",
    );
    void range;
    return [];
  },
};
