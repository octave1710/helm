"use client";

import { useState } from "react";
import clsx from "clsx";
import { useDashboard } from "@/components/providers/DashboardProvider";
import { Card, CardHeader } from "@/components/ui/Card";
import { config } from "@/lib/config";
import { CHANNEL_LABELS, SOURCE_LABELS } from "@/lib/types";
import {
  formatCompactCurrency,
  formatCurrency,
  formatMultiple,
  formatNumber,
} from "@/lib/format";

type SortKey = "campaign" | "spend" | "conversions" | "cpa" | "revenue" | "roas";

const COLUMNS: { key: SortKey; label: string; numeric: boolean }[] = [
  { key: "campaign", label: "Campaign", numeric: false },
  { key: "spend", label: "Spend", numeric: true },
  { key: "conversions", label: "Conv.", numeric: true },
  { key: "cpa", label: "CPA", numeric: true },
  { key: "revenue", label: "Revenue", numeric: true },
  { key: "roas", label: "ROAS", numeric: true },
];

function roasTone(roas: number): string {
  const target = config.targets.roas;
  if (roas >= target) return "text-positive";
  if (roas >= target * 0.7) return "text-warn";
  return "text-negative";
}

function cpaTone(cpa: number): string {
  const ceiling = config.targets.cpa;
  if (cpa <= ceiling) return "text-positive";
  if (cpa <= ceiling * 1.25) return "text-warn";
  return "text-negative";
}

export function CampaignTable() {
  const { campaigns } = useDashboard();
  const [sort, setSort] = useState<SortKey>("spend");
  const [dir, setDir] = useState<"asc" | "desc">("desc");

  const sorted = [...campaigns].sort((a, b) => {
    const m = dir === "asc" ? 1 : -1;
    if (sort === "campaign") return m * a.campaign.localeCompare(b.campaign);
    return m * ((a[sort] as number) - (b[sort] as number));
  });

  const onSort = (k: SortKey) => {
    if (k === sort) {
      setDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSort(k);
      setDir(k === "campaign" ? "asc" : "desc");
    }
  };

  return (
    <Card>
      <CardHeader title="Campaigns" subtitle="Sortable. ROAS and CPA flagged against targets." />
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-xs">
          <thead>
            <tr className="border-b text-2xs uppercase tracking-wide text-muted">
              {COLUMNS.map((col) => (
                <th
                  key={col.key}
                  className={clsx("px-4 py-2 font-medium", col.numeric ? "text-right" : "text-left")}
                >
                  <button
                    type="button"
                    onClick={() => onSort(col.key)}
                    className={clsx(
                      "inline-flex items-center gap-1 hover:text-ink",
                      col.numeric && "flex-row-reverse",
                    )}
                  >
                    {col.label}
                    {sort === col.key ? <span>{dir === "asc" ? "↑" : "↓"}</span> : null}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y">
            {sorted.map((c) => (
              <tr key={`${c.source}-${c.campaign}`} className="hover:bg-surface-2/60">
                <td className="px-4 py-2.5">
                  <div className="font-medium text-ink">{c.campaign}</div>
                  <div className="text-2xs text-muted">
                    {SOURCE_LABELS[c.source]} · {CHANNEL_LABELS[c.channel]}
                  </div>
                </td>
                <td className="tabular px-4 py-2.5 text-right text-ink">{formatCompactCurrency(c.spend)}</td>
                <td className="tabular px-4 py-2.5 text-right text-muted">{formatNumber(c.conversions)}</td>
                <td className={clsx("tabular px-4 py-2.5 text-right", cpaTone(c.cpa))}>{formatCurrency(c.cpa)}</td>
                <td className="tabular px-4 py-2.5 text-right text-ink">{formatCompactCurrency(c.revenue)}</td>
                <td className={clsx("tabular px-4 py-2.5 text-right font-medium", roasTone(c.roas))}>
                  {formatMultiple(c.roas)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
