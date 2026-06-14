import type { Connector } from "@/lib/connectors/types";
import type { DateRange } from "@/lib/types";
import { generateForSource } from "@/lib/synth/generator";

export const hubspotDemo: Connector = {
  source: "hubspot",
  label: "HubSpot",
  async fetchDailyMetrics(range: DateRange) {
    return generateForSource("hubspot", range);
  },
};
