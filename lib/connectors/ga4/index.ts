import { MODE } from "@/lib/config";
import type { Connector } from "@/lib/connectors/types";
import { ga4Demo } from "./demo";
import { ga4Live } from "./live";

export const ga4: Connector = MODE === "live" ? ga4Live : ga4Demo;
