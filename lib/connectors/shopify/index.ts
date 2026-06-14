import { MODE } from "@/lib/config";
import type { Connector } from "@/lib/connectors/types";
import { shopifyDemo } from "./demo";
import { shopifyLive } from "./live";

export const shopify: Connector = MODE === "live" ? shopifyLive : shopifyDemo;
