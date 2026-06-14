import type { Connector } from "@/lib/connectors/types";
import type { DateRange } from "@/lib/types";
import { generateForSource } from "@/lib/synth/generator";

export const metaAdsDemo: Connector = {
  source: "meta_ads",
  label: "Meta Ads",
  async fetchDailyMetrics(range: DateRange) {
    return generateForSource("meta_ads", range);
  },
};
