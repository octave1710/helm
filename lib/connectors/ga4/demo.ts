import type { Connector } from "@/lib/connectors/types";
import type { DateRange } from "@/lib/types";
import { generateForSource } from "@/lib/synth/generator";

export const ga4Demo: Connector = {
  source: "ga4",
  label: "Google Analytics 4",
  async fetchDailyMetrics(range: DateRange) {
    return generateForSource("ga4", range);
  },
};
