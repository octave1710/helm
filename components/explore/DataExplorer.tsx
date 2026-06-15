"use client";

import { useMemo, useState } from "react";
import { Download } from "lucide-react";
import clsx from "clsx";
import { CHANNEL_LABELS, SOURCE_LABELS, type Channel, type NormalizedRecord, type SourceId } from "@/lib/types";
import { formatCompactCurrency, formatNumber } from "@/lib/format";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

export interface ExplorerSummary {
  totalRows: number;
  start: string;
  end: string;
  bySource: { source: SourceId; count: number }[];
  byChannel: { channel: Channel; count: number }[];
}

const PAGE = 40;
const COLUMNS = ["spend", "impressions", "clicks", "conversions", "revenue"] as const;

function toCsv(rows: NormalizedRecord[]): string {
  const header = ["date", "source", "channel", "campaign", ...COLUMNS].join(",");
  const body = rows.map((r) =>
    [r.date, r.source, r.channel, `"${r.campaign.replace(/"/g, '""')}"`, ...COLUMNS.map((c) => r[c])].join(","),
  );
  return [header, ...body].join("\n");
}

export function DataExplorer({
  records,
  summary,
}: {
  records: NormalizedRecord[];
  summary: ExplorerSummary;
}) {
  const [source, setSource] = useState<SourceId | "all">("all");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return records.filter(
      (r) => (source === "all" || r.source === source) && (q === "" || r.campaign.toLowerCase().includes(q)),
    );
  }, [records, source, query]);

  const pageRows = filtered.slice(page * PAGE, page * PAGE + PAGE);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));

  function download() {
    const blob = new Blob([toCsv(filtered)], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "helm-normalized-sample.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-4">
          <div className="mono-label">Total rows</div>
          <div className="tabular mt-1 text-2xl font-semibold text-ink">{formatNumber(summary.totalRows)}</div>
        </Card>
        <Card className="p-4">
          <div className="mono-label">Date span</div>
          <div className="tabular mt-1 text-sm text-ink">
            {summary.start} to {summary.end}
          </div>
          <div className="mt-1 text-2xs text-muted">Two years of daily records</div>
        </Card>
        <Card className="p-4">
          <div className="mono-label">Sources</div>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {summary.bySource.map((s) => (
              <span key={s.source} className="rounded border border-line-strong bg-surface-2 px-1.5 py-0.5 text-2xs text-muted">
                {SOURCE_LABELS[s.source]} {formatNumber(s.count)}
              </span>
            ))}
          </div>
        </Card>
        <Card className="p-4">
          <div className="mono-label">Channels</div>
          <div className="tabular mt-1 text-2xl font-semibold text-ink">{summary.byChannel.length}</div>
        </Card>
      </div>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={source}
              onChange={(e) => {
                setSource(e.target.value as SourceId | "all");
                setPage(0);
              }}
              className="rounded-md border bg-surface px-2.5 py-1.5 text-xs text-ink focus:outline-none focus:ring-1 focus:ring-accent"
            >
              <option value="all">All sources</option>
              {summary.bySource.map((s) => (
                <option key={s.source} value={s.source}>
                  {SOURCE_LABELS[s.source]}
                </option>
              ))}
            </select>
            <input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(0);
              }}
              placeholder="Search campaign"
              className="rounded-md border bg-surface px-2.5 py-1.5 text-xs text-ink placeholder:text-faint focus:outline-none focus:ring-1 focus:ring-accent"
            />
          </div>
          <Button onClick={download} variant="outline" className="px-3 py-1.5 text-xs">
            <Download className="h-3.5 w-3.5" /> Export CSV
          </Button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-xs">
            <thead>
              <tr className="border-b text-2xs uppercase tracking-wide text-muted">
                <th className="px-4 py-2 text-left font-medium">Date</th>
                <th className="px-4 py-2 text-left font-medium">Source</th>
                <th className="px-4 py-2 text-left font-medium">Channel</th>
                <th className="px-4 py-2 text-left font-medium">Campaign</th>
                <th className="px-4 py-2 text-right font-medium">Spend</th>
                <th className="px-4 py-2 text-right font-medium">Clicks</th>
                <th className="px-4 py-2 text-right font-medium">Conv.</th>
                <th className="px-4 py-2 text-right font-medium">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {pageRows.map((r, i) => (
                <tr key={`${r.date}-${r.source}-${r.campaign}-${i}`} className="hover:bg-surface-2/60">
                  <td className="tabular px-4 py-2 text-muted">{r.date}</td>
                  <td className="px-4 py-2 text-muted">{SOURCE_LABELS[r.source]}</td>
                  <td className="px-4 py-2 text-muted">{CHANNEL_LABELS[r.channel]}</td>
                  <td className="px-4 py-2 text-ink">{r.campaign}</td>
                  <td className="tabular px-4 py-2 text-right text-ink">{formatCompactCurrency(r.spend)}</td>
                  <td className="tabular px-4 py-2 text-right text-muted">{formatNumber(r.clicks)}</td>
                  <td className="tabular px-4 py-2 text-right text-muted">{formatNumber(r.conversions)}</td>
                  <td className="tabular px-4 py-2 text-right text-ink">{formatCompactCurrency(r.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t px-4 py-3 text-2xs text-muted">
          <span>
            Showing {filtered.length === 0 ? 0 : page * PAGE + 1} to {Math.min((page + 1) * PAGE, filtered.length)} of{" "}
            {formatNumber(filtered.length)} (recent window of {formatNumber(summary.totalRows)} total)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              className={clsx("rounded px-2 py-1", page === 0 ? "text-faint" : "text-muted hover:text-ink")}
            >
              Prev
            </button>
            <span className="tabular">
              {page + 1} / {pages}
            </span>
            <button
              type="button"
              disabled={page >= pages - 1}
              onClick={() => setPage((p) => Math.min(pages - 1, p + 1))}
              className={clsx("rounded px-2 py-1", page >= pages - 1 ? "text-faint" : "text-muted hover:text-ink")}
            >
              Next
            </button>
          </div>
        </div>
      </Card>
    </div>
  );
}
