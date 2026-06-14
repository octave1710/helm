"use client";

import { Card } from "@/components/ui/Card";
import { DeltaBadge, type GoodWhen } from "@/components/ui/DeltaBadge";
import { Sparkline } from "./Sparkline";
import type { KpiMetric } from "@/lib/metrics/kpis";

export function KpiCard({
  label,
  metric,
  format,
  goodWhen = "up",
  reference,
  sparkStroke,
}: {
  label: string;
  metric: KpiMetric;
  format: (n: number) => string;
  goodWhen?: GoodWhen;
  reference?: string;
  sparkStroke?: string;
}) {
  return (
    <Card className="flex flex-col gap-3 p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-2xs uppercase tracking-wide text-muted">{label}</span>
        <DeltaBadge delta={metric.delta} goodWhen={goodWhen} />
      </div>

      <span className="tabular text-[1.6rem] leading-none text-ink">{format(metric.value)}</span>

      <div className="mt-auto flex items-end justify-between gap-2">
        <Sparkline data={metric.spark} stroke={sparkStroke} className="h-7 w-24" />
        <span className="text-2xs text-muted">{reference}</span>
      </div>
    </Card>
  );
}
