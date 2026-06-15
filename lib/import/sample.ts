/**
 * Deterministic sample exports, one per platform, in that platform's native
 * header format. A user with no data of their own can download one of these,
 * re-upload it, and watch the full import + dashboard flow work end to end.
 *
 * The content is hand-built and fixed (no randomness) so the same upload always
 * yields the same dashboard, which also makes these usable as test fixtures. Each
 * sample spans ~20 data rows across a few days and campaigns, and intentionally
 * exercises the messy bits the parsers must handle: thousands separators, a
 * currency symbol, a blank cell, and (for Shopify) a missing campaign column.
 */

import type { PlatformId } from "@/lib/import/types";

export const SAMPLE_FILENAMES: Record<PlatformId, string> = {
  google_ads: "google-ads-sample.csv",
  meta_ads: "meta-ads-sample.csv",
  ga4: "ga4-sample.csv",
  shopify: "shopify-sample.csv",
};

/** Join rows into a CSV body with a trailing newline. */
function toCsv(rows: string[][]): string {
  return rows.map((r) => r.map(csvCell).join(",")).join("\n") + "\n";
}

/** Quote a cell only when it contains a comma, quote or newline (RFC 4180). */
function csvCell(value: string): string {
  if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

/* ------------------------------------------------------------------ */
/* Google Ads — "Day", "Campaign", "Campaign type", "Impr.", "Cost",  */
/* "Conv. value". Cost is currency-formatted; one row uses a $ symbol. */
/* ------------------------------------------------------------------ */

function googleAdsSample(): string {
  const header = [
    "Day",
    "Campaign",
    "Campaign type",
    "Impr.",
    "Clicks",
    "Cost",
    "Conversions",
    "Conv. value",
  ];
  const rows: string[][] = [
    ["2024-03-01", "Brand - Search", "Search", "12,430", "642", "318.45", "21.00", "2,940.00"],
    ["2024-03-01", "Generic - Search", "Search", "28,910", "1,204", "1,512.80", "38.00", "4,180.50"],
    ["2024-03-01", "Shopping - All Products", "Shopping", "41,220", "988", "892.10", "44.00", "6,610.25"],
    ["2024-03-01", "Display - Remarketing", "Display", "96,540", "412", "210.00", "9.00", "1,120.00"],
    ["2024-03-02", "Brand - Search", "Search", "11,980", "610", "302.10", "19.00", "2,705.00"],
    ["2024-03-02", "Generic - Search", "Search", "30,140", "1,288", "1,604.55", "41.00", "4,512.75"],
    ["2024-03-02", "Shopping - All Products", "Shopping", "43,870", "1,032", "934.60", "47.00", "7,002.40"],
    ["2024-03-02", "Display - Remarketing", "Display", "98,210", "398", "205.30", "8.00", "980.00"],
    ["2024-03-03", "Brand - Search", "Search", "12,210", "631", "311.20", "20.00", "2,810.00"],
    ["2024-03-03", "Generic - Search", "Search", "29,540", "1,251", "1,560.00", "40.00", "4,395.00"],
    ["2024-03-03", "Shopping - All Products", "Shopping", "42,560", "1,005", "910.75", "45.00", "6,780.90"],
    ["2024-03-03", "Display - Remarketing", "Display", "95,330", "405", "208.45", "", "1,050.00"],
    ["2024-03-04", "Brand - Search", "Search", "13,040", "668", "330.90", "22.00", "3,090.00"],
    ["2024-03-04", "Generic - Search", "Search", "31,220", "1,322", "1,655.20", "43.00", "4,720.00"],
    ["2024-03-04", "Shopping - All Products", "Shopping", "44,910", "1,061", "958.30", "49.00", "7,310.15"],
    ["2024-03-04", "Video - YouTube Prospecting", "Video", "152,400", "880", "640.00", "12.00", "1,440.00"],
    ["2024-03-05", "Brand - Search", "Search", "12,760", "655", "324.10", "21.00", "2,955.00"],
    ["2024-03-05", "Generic - Search", "Search", "30,880", "1,309", "1,640.00", "42.00", "4,610.00"],
    ["2024-03-05", "Shopping - All Products", "Shopping", "$1,005.45", "1,044", "945.60", "48.00", "7,180.00"],
    ["2024-03-05", "Video - YouTube Prospecting", "Video", "149,800", "861", "628.50", "11.00", "1,320.00"],
  ];
  return toCsv([header, ...rows]);
}

/* ------------------------------------------------------------------ */
/* Meta Ads — "Day", "Campaign name", "Amount spent (USD)",           */
/* "Impressions", "Link clicks", "Purchases",                         */
/* "Purchases conversion value".                                      */
/* ------------------------------------------------------------------ */

function metaAdsSample(): string {
  const header = [
    "Day",
    "Campaign name",
    "Amount spent (USD)",
    "Impressions",
    "Link clicks",
    "Purchases",
    "Purchases conversion value",
  ];
  const rows: string[][] = [
    ["2024-03-01", "Prospecting - Broad", "642.30", "210,400", "3,210", "58", "5,220.00"],
    ["2024-03-01", "Retargeting - 30d", "318.75", "84,120", "2,140", "71", "7,810.50"],
    ["2024-03-01", "Reels - Video Views", "204.10", "318,900", "1,890", "22", "1,980.00"],
    ["2024-03-02", "Prospecting - Broad", "658.90", "215,300", "3,288", "61", "5,490.00"],
    ["2024-03-02", "Retargeting - 30d", "325.40", "86,540", "2,205", "74", "8,140.00"],
    ["2024-03-02", "Reels - Video Views", "210.60", "326,100", "1,940", "24", "2,160.00"],
    ["2024-03-03", "Prospecting - Broad", "649.20", "212,800", "3,251", "60", "5,400.00"],
    ["2024-03-03", "Retargeting - 30d", "321.10", "85,200", "2,178", "72", "7,920.00"],
    ["2024-03-03", "Reels - Video Views", "207.85", "322,400", "1,915", "23", "2,070.00"],
    ["2024-03-04", "Prospecting - Broad", "671.50", "219,600", "3,360", "63", "5,670.00"],
    ["2024-03-04", "Retargeting - 30d", "330.25", "88,100", "2,250", "76", "8,360.00"],
    ["2024-03-04", "Reels - Video Views", "213.40", "330,800", "1,968", "25", "2,250.00"],
    ["2024-03-05", "Prospecting - Broad", "664.80", "217,200", "3,322", "62", "5,580.00"],
    ["2024-03-05", "Retargeting - 30d", "327.60", "87,400", "2,231", "75", "8,250.00"],
    ["2024-03-05", "Reels - Video Views", "211.20", "328,500", "1,952", "24", "2,160.00"],
    ["2024-03-06", "Prospecting - Broad", "655.90", "214,500", "3,290", "61", "5,490.00"],
    ["2024-03-06", "Retargeting - 30d", "323.40", "86,000", "2,190", "73", "8,030.00"],
    ["2024-03-06", "Reels - Video Views", "208.70", "324,900", "1,928", "23", "2,070.00"],
    ["2024-03-07", "Prospecting - Broad", "668.10", "218,300", "3,341", "62", "5,580.00"],
    ["2024-03-07", "Retargeting - 30d", "329.00", "87,800", "2,240", "75", "8,250.00"],
  ];
  return toCsv([header, ...rows]);
}

/* ------------------------------------------------------------------ */
/* GA4 — "Date", "Session default channel group", "Sessions",         */
/* "Conversions", "Total revenue". Date is YYYYMMDD (GA4 export style).*/
/* ------------------------------------------------------------------ */

function ga4Sample(): string {
  const header = [
    "Date",
    "Session default channel group",
    "Sessions",
    "Conversions",
    "Total revenue",
  ];
  const rows: string[][] = [
    ["20240301", "Organic Search", "4,210", "92", "8,420.00"],
    ["20240301", "Paid Search", "2,180", "131", "12,640.00"],
    ["20240301", "Paid Social", "3,090", "151", "14,910.50"],
    ["20240301", "Direct", "1,840", "44", "4,180.00"],
    ["20240301", "Email", "920", "38", "3,610.00"],
    ["20240301", "Referral", "610", "12", "1,180.00"],
    ["20240302", "Organic Search", "4,360", "95", "8,710.00"],
    ["20240302", "Paid Search", "2,240", "135", "13,010.00"],
    ["20240302", "Paid Social", "3,180", "156", "15,340.00"],
    ["20240302", "Direct", "1,910", "46", "4,330.00"],
    ["20240302", "Email", "950", "40", "3,780.00"],
    ["20240302", "Referral", "640", "13", "1,250.00"],
    ["20240303", "Organic Search", "4,290", "93", "8,560.00"],
    ["20240303", "Paid Search", "2,205", "133", "12,820.00"],
    ["20240303", "Paid Social", "3,135", "153", "15,090.00"],
    ["20240303", "Direct", "1,875", "45", "4,250.00"],
    ["20240303", "Email", "935", "39", "3,690.00"],
    ["20240303", "Referral", "625", "12", "1,210.00"],
    ["20240304", "Organic Search", "4,480", "98", "8,940.00"],
    ["20240304", "Paid Search", "2,310", "139", "13,380.00"],
  ];
  return toCsv([header, ...rows]);
}

/* ------------------------------------------------------------------ */
/* Shopify — "Day", "Orders", "Total sales", "Net items sold".        */
/* No campaign column on purpose: importer assigns "Online Store" /    */
/* "direct". Total sales carries a currency symbol on some rows.       */
/* ------------------------------------------------------------------ */

function shopifySample(): string {
  const header = ["Day", "Orders", "Gross sales", "Net items sold", "Total sales"];
  const rows: string[][] = [
    ["2024-03-01", "182", "21,940.00", "311", "20,410.55"],
    ["2024-03-02", "194", "23,180.00", "338", "21,640.00"],
    ["2024-03-03", "188", "22,510.00", "324", "20,980.40"],
    ["2024-03-04", "205", "24,620.00", "356", "22,910.00"],
    ["2024-03-05", "199", "23,880.00", "347", "22,210.75"],
    ["2024-03-06", "191", "22,940.00", "330", "21,360.00"],
    ["2024-03-07", "208", "25,010.00", "362", "23,280.00"],
    ["2024-03-08", "215", "$25,840.00", "374", "24,060.00"],
    ["2024-03-09", "197", "23,640.00", "342", "22,010.20"],
    ["2024-03-10", "203", "24,380.00", "353", "22,690.00"],
    ["2024-03-11", "189", "22,680.00", "327", "21,120.00"],
    ["2024-03-12", "211", "25,330.00", "367", "23,580.00"],
    ["2024-03-13", "196", "23,520.00", "340", "21,900.00"],
    ["2024-03-14", "218", "26,160.00", "379", "24,360.00"],
    ["2024-03-15", "224", "26,880.00", "390", "25,030.00"],
    ["2024-03-16", "207", "24,840.00", "360", "23,130.00"],
    ["2024-03-17", "199", "23,880.00", "346", "22,240.00"],
    ["2024-03-18", "213", "25,560.00", "371", "23,800.00"],
    ["2024-03-19", "220", "26,400.00", "383", "24,580.00"],
    ["2024-03-20", "209", "25,080.00", "364", "23,350.00"],
  ];
  return toCsv([header, ...rows]);
}

const SAMPLES: Record<PlatformId, () => string> = {
  google_ads: googleAdsSample,
  meta_ads: metaAdsSample,
  ga4: ga4Sample,
  shopify: shopifySample,
};

/** Return a realistic ~20-row sample export in the platform's native CSV format. */
export function sampleCsv(platform: PlatformId): string {
  return SAMPLES[platform]();
}
