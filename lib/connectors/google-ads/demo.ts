import type { Connector } from "@/lib/connectors/types";
import type { DateRange } from "@/lib/types";
import { generateForSource } from "@/lib/synth/generator";

export const googleAdsDemo: Connector = {
  source: "google_ads",
  label: "Google Ads",
  async fetchDailyMetrics(range: DateRange) {
    return generateForSource("google_ads", range);
  },
};
