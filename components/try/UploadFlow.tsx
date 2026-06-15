"use client";

import { useMemo, useState, type DragEvent } from "react";
import clsx from "clsx";
import { Download, RotateCcw, ShieldCheck, Upload } from "lucide-react";
import type { NormalizedRecord } from "@/lib/types";
import { parseFile } from "@/lib/import";
import { sampleCsv, SAMPLE_FILENAMES } from "@/lib/import/sample";
import { PLATFORM_LABELS, type ImportResult, type PlatformId } from "@/lib/import/types";
import { runQualityScan } from "@/lib/quality/engine";
import { evaluateAlerts } from "@/lib/alerts/engine";
import { buildSnapshot } from "@/lib/brief/snapshot";
import { daysBetweenInclusive, isoAddDays } from "@/lib/dates";
import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { QualityPanel } from "@/components/quality/QualityPanel";
import { Dashboard } from "@/components/dashboard/Dashboard";
import { BriefStudio } from "@/components/brief/BriefStudio";

const PLATFORMS: PlatformId[] = ["google_ads", "meta_ads", "ga4", "shopify"];

function downloadText(filename: string, text: string) {
  const blob = new Blob([text], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function FileDrop({
  platform,
  result,
  busy,
  onFile,
}: {
  platform: PlatformId;
  result?: ImportResult;
  busy: boolean;
  onFile: (file: File) => void;
}) {
  const [drag, setDrag] = useState(false);
  const id = `file-${platform}`;

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDrag(false);
    const f = e.dataTransfer.files?.[0];
    if (f) onFile(f);
  }

  return (
    <Card className="p-4">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-ink">{PLATFORM_LABELS[platform]}</span>
        <button
          type="button"
          onClick={() => downloadText(SAMPLE_FILENAMES[platform], sampleCsv(platform))}
          className="inline-flex items-center gap-1 text-2xs text-muted transition-colors hover:text-accent"
        >
          <Download className="h-3 w-3" /> sample
        </button>
      </div>
      <label
        htmlFor={id}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={onDrop}
        className={clsx(
          "mt-3 flex cursor-pointer flex-col items-center justify-center rounded-md border border-dashed px-3 py-6 text-center transition-colors",
          drag ? "border-accent bg-accent/5" : "border-line-strong hover:border-faint",
        )}
      >
        <Upload className="h-5 w-5 text-muted" />
        <span className="mt-2 text-2xs text-muted">{busy ? "Parsing..." : "Drop CSV or click"}</span>
        <input
          id={id}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onFile(f);
            e.target.value = "";
          }}
        />
      </label>
      {result ? (
        <div className="mt-2 text-2xs">
          {result.records.length > 0 ? (
            <span className="text-positive">{result.records.length} rows parsed</span>
          ) : (
            <span className="text-negative">No rows mapped</span>
          )}
          {result.warnings.length > 0 ? (
            <ul className="mt-1 space-y-0.5 text-faint">
              {result.warnings.slice(0, 2).map((w, i) => (
                <li key={i}>{w}</li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </Card>
  );
}

export function UploadFlow() {
  const [results, setResults] = useState<Partial<Record<PlatformId, ImportResult>>>({});
  const [busy, setBusy] = useState<PlatformId | null>(null);

  const records = useMemo<NormalizedRecord[]>(
    () => Object.values(results).flatMap((r) => r?.records ?? []),
    [results],
  );
  const hasData = records.length > 0;

  const range = useMemo(() => {
    if (!hasData) return null;
    const dates = records.map((r) => r.date).sort();
    return { start: dates[0], end: dates[dates.length - 1] };
  }, [records, hasData]);

  const quality = useMemo(() => (hasData ? runQualityScan(records) : null), [records, hasData]);
  const alerts = useMemo(
    () => (hasData && range ? evaluateAlerts(records, range.end) : []),
    [records, range, hasData],
  );

  const periods = useMemo(() => {
    if (!hasData || !range) return [];
    const span = daysBetweenInclusive(range.start, range.end);
    const days = [7, 14, 30].filter((d) => d <= span);
    if (days.length === 0) days.push(span);
    const al = alerts.map((a) => ({ severity: a.severity, title: a.title, message: a.message }));
    return days.map((d) => ({
      label: `Last ${d} days`,
      snapshot: buildSnapshot(
        records,
        { start: isoAddDays(range.end, -(d - 1)), end: range.end },
        `Last ${d} days`,
        al,
      ),
    }));
  }, [records, range, alerts, hasData]);

  async function onFile(platform: PlatformId, file: File) {
    setBusy(platform);
    const res = await parseFile(file, { platform });
    setResults((prev) => ({ ...prev, [platform]: res }));
    setBusy(null);
  }

  return (
    <>
      <Container className="space-y-8 py-10">
        <header>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="font-display text-2xl font-semibold tracking-tight text-ink">Try Helm on your data</h1>
            {hasData ? (
              <Button onClick={() => setResults({})} variant="ghost" className="px-2 text-xs">
                <RotateCcw className="h-3.5 w-3.5" /> Reset
              </Button>
            ) : null}
          </div>
          <p className="mt-2 flex items-center gap-2 text-sm text-muted">
            <ShieldCheck className="h-4 w-4 text-accent" />
            Your files are parsed in your browser and never uploaded. Drop one platform or all four.
          </p>
        </header>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {PLATFORMS.map((p) => (
            <FileDrop key={p} platform={p} result={results[p]} busy={busy === p} onFile={(f) => onFile(p, f)} />
          ))}
        </div>

        {!hasData ? (
          <Card className="p-8 text-center">
            <p className="text-sm text-muted">
              No exports handy? Download a sample above to see the full flow, or open the{" "}
              <a href="/demo" className="text-accent hover:underline">
                live demo
              </a>{" "}
              on realistic data.
            </p>
          </Card>
        ) : null}

        {hasData && quality ? <QualityPanel report={quality} /> : null}
      </Container>

      {hasData && range ? (
        <Dashboard
          records={records}
          fullStart={range.start}
          fullEnd={range.end}
          alerts={alerts}
          mode="live"
          title="Your data on Helm"
          subtitle={`${records.length.toLocaleString()} normalized rows from ${range.start} to ${range.end}.`}
          briefHref="#brief"
          badge={<Badge tone="positive">Your data</Badge>}
        />
      ) : null}

      {hasData && periods.length > 0 ? (
        <Container className="py-6">
          <div id="brief" className="mb-5">
            <h2 className="font-display text-xl font-semibold tracking-tight text-ink">Your intelligence brief</h2>
            <p className="mt-1 text-sm text-muted">
              The rules engine writes this instantly. Generate the AI version with an access key.
            </p>
          </div>
          <BriefStudio periods={periods} />
        </Container>
      ) : null}
    </>
  );
}
