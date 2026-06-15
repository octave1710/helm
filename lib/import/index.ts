/**
 * Public entry point for CSV import. Fully client-side: parses with papaparse in
 * the main thread (worker:false), detects the platform from the header row unless
 * the caller pins one, applies an optional mapping override, and returns a single
 * ImportResult the UI can render and edit.
 *
 * Nothing here throws on bad data. Parse errors from papaparse and unrecognized
 * platforms become warnings; individual bad rows are dropped by the mappers with a
 * counted warning. The worst case is an empty records array plus warnings, never
 * an exception that breaks the upload flow.
 */

import Papa from "papaparse";
import type { NormalizedRecord } from "@/lib/types";
import { detectPlatform } from "@/lib/import/detect";
import { mapRows } from "@/lib/import/parsers";
import {
  PLATFORM_LABELS,
  type ColumnMapping,
  type CsvRow,
  type ImportResult,
  type PlatformId,
} from "@/lib/import/types";

export interface ParseOptions {
  /** Force a platform instead of auto-detecting from headers. */
  platform?: PlatformId;
  /** Override the auto-resolved column mapping (field -> raw header). */
  mapping?: ColumnMapping;
}

/** Shared shape returned by papaparse with header:true. */
interface Parsed {
  rows: CsvRow[];
  headers: string[];
  warnings: string[];
}

/** Run papaparse over raw text and surface its non-fatal errors as warnings. */
function parseCsv(text: string): Parsed {
  const result = Papa.parse<CsvRow>(text, {
    header: true,
    skipEmptyLines: "greedy",
    worker: false,
    transformHeader: (h) => h.trim(),
  });

  const headers = result.meta.fields ?? [];
  const warnings: string[] = [];

  if (result.errors.length > 0) {
    // Summarize rather than spam one warning per error row.
    const sample = result.errors[0];
    warnings.push(
      `CSV parser reported ${result.errors.length} issue(s); first: ${sample.message}` +
        (typeof sample.row === "number" ? ` (row ${sample.row + 1}).` : "."),
    );
  }

  // Drop fully-empty objects that greedy skipping can still leave behind.
  const rows = (result.data ?? []).filter((r) =>
    Object.values(r).some((v) => v != null && String(v).trim() !== ""),
  );

  return { rows, headers, warnings };
}

/** Core: parse CSV text into normalized records. Useful directly in tests. */
export function parseCsvText(text: string, opts: ParseOptions = {}): ImportResult {
  const { rows, headers, warnings } = parseCsv(text);

  const platform: PlatformId | null = opts.platform ?? detectPlatform(headers);

  if (!platform) {
    return {
      platform: null,
      records: [],
      rowCount: rows.length,
      warnings: [
        ...warnings,
        "Could not identify the platform from the column headers. " +
          "Re-upload and pick a platform, or supply a mapping.",
      ],
      detectedColumns: headers,
      usedMapping: {},
    };
  }

  const { records, warnings: mapWarnings, mapping } = mapRows(
    platform,
    rows,
    headers,
    opts.mapping,
  );

  const allWarnings = [...warnings, ...mapWarnings];
  if (records.length === 0 && rows.length > 0 && mapWarnings.length === 0) {
    allWarnings.push(
      `Parsed ${rows.length} row(s) as ${PLATFORM_LABELS[platform]} but produced no records. ` +
        "Check the column mapping.",
    );
  }

  return {
    platform,
    records,
    rowCount: rows.length,
    warnings: allWarnings,
    detectedColumns: headers,
    usedMapping: mapping,
  };
}

/** Read a File (browser) and parse it. Reads text via the File API, no Node fs. */
export async function parseFile(file: File, opts: ParseOptions = {}): Promise<ImportResult> {
  let text: string;
  try {
    text = await file.text();
  } catch {
    return {
      platform: opts.platform ?? null,
      records: [],
      rowCount: 0,
      warnings: [`Could not read file "${file.name}".`],
      detectedColumns: [],
      usedMapping: {},
    };
  }
  return parseCsvText(text, opts);
}

export type { ImportResult, ColumnMapping, PlatformId } from "@/lib/import/types";
export type { NormalizedRecord };
