import { MODE } from "@/lib/config";
import type { Connector } from "@/lib/connectors/types";
import { hubspotDemo } from "./demo";
import { hubspotLive } from "./live";

export const hubspot: Connector = MODE === "live" ? hubspotLive : hubspotDemo;
