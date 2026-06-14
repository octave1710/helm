import { MODE } from "@/lib/config";
import type { Connector } from "@/lib/connectors/types";
import { googleAdsDemo } from "./demo";
import { googleAdsLive } from "./live";

/** One connector, chosen by MODE. Callers never see which implementation runs. */
export const googleAds: Connector = MODE === "live" ? googleAdsLive : googleAdsDemo;
