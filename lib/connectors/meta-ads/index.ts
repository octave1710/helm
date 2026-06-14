import { MODE } from "@/lib/config";
import type { Connector } from "@/lib/connectors/types";
import { metaAdsDemo } from "./demo";
import { metaAdsLive } from "./live";

export const metaAds: Connector = MODE === "live" ? metaAdsLive : metaAdsDemo;
