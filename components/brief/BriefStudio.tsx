"use client";

import { useState, type ChangeEvent } from "react";
import clsx from "clsx";
import { Printer, Sparkles } from "lucide-react";
import type { BriefSnapshot } from "@/lib/brief/snapshot";
import type { Brief } from "@/lib/brief/types";
import { composeDeterministicBrief } from "@/lib/brief/compose";
import { Button } from "@/components/ui/Button";
import { RequestAccessForm } from "@/components/site/RequestAccessForm";
import { BriefView } from "./BriefView";

const MODELS = [
  { id: "google/gemini-2.5-flash", label: "Gemini 2.5 Flash" },
  { id: "deepseek/deepseek-chat", label: "DeepSeek V3" },
  { id: "openai/gpt-5-mini", label: "GPT-5 mini" },
  { id: "anthropic/claude-sonnet-4-6", label: "Claude Sonnet 4.6" },
];

const KEY_STORE = "helm_key";

export function BriefStudio({ periods }: { periods: { label: string; snapshot: BriefSnapshot }[] }) {
  const [idx, setIdx] = useState(0);
  const [model, setModel] = useState(MODELS[0].id);
  const [brief, setBrief] = useState<Brief>(() => composeDeterministicBrief(periods[0].snapshot));
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [needKey, setNeedKey] = useState(false);

  const snapshot = periods[idx].snapshot;

  function selectPeriod(i: number) {
    setIdx(i);
    setBrief(composeDeterministicBrief(periods[i].snapshot));
    setNotice(null);
    setNeedKey(false);
  }

  function saveKey(e: ChangeEvent<HTMLInputElement>) {
    if (typeof window !== "undefined") window.localStorage.setItem(KEY_STORE, e.target.value.trim());
  }

  async function generateAI() {
    setLoading(true);
    setNotice(null);
    setNeedKey(false);
    try {
      const key = typeof window !== "undefined" ? window.localStorage.getItem(KEY_STORE) : null;
      const res = await fetch("/api/brief", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ snapshot, mode: "ai", model, key }),
      });
      const data = (await res.json()) as { brief?: Brief; error?: string; notice?: string };
      if (res.status === 401) {
        setNeedKey(true);
        setNotice(data.error ?? "Access key required.");
        return;
      }
      if (!res.ok) {
        setNotice(data.error ?? "Could not generate the AI brief.");
        if (data.brief) setBrief(data.brief);
        return;
      }
      if (data.notice) setNotice(data.notice);
      if (data.brief) setBrief(data.brief);
    } catch {
      setNotice("Network error while generating the brief.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-md border p-0.5">
          {periods.map((p, i) => (
            <button
              key={p.label}
              type="button"
              onClick={() => selectPeriod(i)}
              className={clsx(
                "rounded px-3 py-1 text-xs font-medium transition-colors",
                i === idx ? "bg-accent text-bg" : "text-muted hover:text-ink",
              )}
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={model}
            onChange={(e) => setModel(e.target.value)}
            className="rounded-md border bg-surface px-2.5 py-1.5 text-xs text-ink focus:outline-none focus:ring-1 focus:ring-accent"
            aria-label="Model"
          >
            {MODELS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
          <Button onClick={generateAI} disabled={loading} variant="primary" className="px-3.5 py-1.5 text-xs">
            <Sparkles className="h-3.5 w-3.5" />
            {loading ? "Generating..." : "Generate AI brief"}
          </Button>
          <Button onClick={() => window.print()} variant="outline" className="px-3 py-1.5 text-xs">
            <Printer className="h-3.5 w-3.5" />
            PDF
          </Button>
        </div>
      </div>

      {notice ? (
        <div className="no-print rounded-md border border-warn/30 bg-warn/10 px-3 py-2 text-xs text-warn">{notice}</div>
      ) : null}

      {needKey ? (
        <div className="no-print rounded-lg border bg-surface p-4">
          <p className="text-sm text-ink">
            Generating a brief with a live model needs an access key. Request one and I will send it over.
          </p>
          <div className="mt-3">
            <RequestAccessForm compact />
          </div>
          <p className="mt-3 text-2xs text-faint">
            Already have a key? Paste it here, then generate again.
          </p>
          <input
            type="text"
            onChange={saveKey}
            placeholder="Access key"
            className="mt-1.5 w-full max-w-xs rounded-md border bg-surface px-3 py-1.5 text-xs text-ink placeholder:text-faint focus:outline-none focus:ring-1 focus:ring-accent"
          />
        </div>
      ) : null}

      <div className="print-brief">
        <BriefView brief={brief} />
      </div>
    </div>
  );
}
