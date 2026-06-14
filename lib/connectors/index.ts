/**
 * Connector registry. The dashboard depends on this list, never on a concrete
 * source. Adding a source is one import and one array entry.
 */

import type { Connector } from "@/lib/connectors/types";
import { googleAds } from "./google-ads";
import { metaAds } from "./meta-ads";
import { ga4 } from "./ga4";
import { shopify } from "./shopify";
import { hubspot } from "./hubspot";

export const connectors: Connector[] = [googleAds, metaAds, ga4, shopify, hubspot];
