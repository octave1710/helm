/**
 * Platform detection from a CSV's header row.
 *
 * Each platform declares a set of signature headers (lib/import/types.ts). We
 * normalize the file's headers, score how many of each platform's signature
 * headers are present, and pick the best match. A minimum threshold prevents a
 * single coincidental column (e.g. a stray "Clicks") from forcing a guess.
 *
 * Matching is case- and whitespace-insensitive via normalizeHeader.
 */

import {
  PLATFORM_HEADER_SPECS,
  normalizeHeader,
  type PlatformId,
} from "@/lib/import/types";

const PLATFORM_IDS: PlatformId[] = ["google_ads", "meta_ads", "ga4", "shopify"];

/** Require at least this many signature headers to claim a match. */
const MIN_SIGNATURE_HITS = 2;

interface Score {
  platform: PlatformId;
  hits: number;
}

/**
 * Identify the source platform from CSV headers, or null if no platform's
 * signature is clearly present. On a tie the platform with more total signature
 * headers matched wins; PLATFORM_IDS order breaks any remaining tie.
 */
export function detectPlatform(headers: string[]): PlatformId | null {
  const present = new Set(headers.map(normalizeHeader));

  const scores: Score[] = PLATFORM_IDS.map((platform) => {
    const sig = PLATFORM_HEADER_SPECS[platform].signature;
    const hits = sig.reduce((n, h) => (present.has(h) ? n + 1 : n), 0);
    return { platform, hits };
  });

  scores.sort((a, b) => b.hits - a.hits);
  const best = scores[0];

  if (!best || best.hits < MIN_SIGNATURE_HITS) return null;

  // Guard against an ambiguous tie between two platforms with equal, low scores.
  const runnerUp = scores[1];
  if (runnerUp && runnerUp.hits === best.hits && best.hits < MIN_SIGNATURE_HITS + 1) {
    // Equal weak evidence for two platforms — fall through to the disambiguators
    // below rather than guessing on header order alone.
    const disambiguated = disambiguate(present, [best.platform, runnerUp.platform]);
    if (disambiguated) return disambiguated;
  }

  return best.platform;
}

/**
 * Break a tie using a few highly distinctive headers that only ever appear in one
 * platform's exports. Returns one of the candidates, or null to let the caller
 * keep its current best guess.
 */
function disambiguate(present: Set<string>, candidates: PlatformId[]): PlatformId | null {
  const tells: Array<{ header: string; platform: PlatformId }> = [
    { header: "impr.", platform: "google_ads" },
    { header: "conv. value", platform: "google_ads" },
    { header: "amount spent (usd)", platform: "meta_ads" },
    { header: "purchases conversion value", platform: "meta_ads" },
    { header: "session default channel group", platform: "ga4" },
    { header: "default channel group", platform: "ga4" },
    { header: "net items sold", platform: "shopify" },
    { header: "total sales", platform: "shopify" },
  ];
  for (const tell of tells) {
    if (candidates.includes(tell.platform) && present.has(tell.header)) {
      return tell.platform;
    }
  }
  return null;
}
