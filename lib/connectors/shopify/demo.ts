import type { Connector } from "@/lib/connectors/types";
import type { DateRange } from "@/lib/types";
import { generateForSource } from "@/lib/synth/generator";

export const shopifyDemo: Connector = {
  source: "shopify",
  label: "Shopify",
  async fetchDailyMetrics(range: DateRange) {
    return generateForSource("shopify", range);
  },
};
