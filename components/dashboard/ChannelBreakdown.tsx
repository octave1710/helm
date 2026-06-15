"use client";

import { useDashboard } from "@/components/providers/DashboardProvider";
import { Card, CardHeader } from "@/components/ui/Card";
import { CHANNEL_LABELS } from "@/lib/types";
import { formatCompactCurrency, formatMultiple } from "@/lib/format";

function Bar({
  label,
  pct,
  value,
  color,
}: {
  label: string;
  pct: number;
  value: string;
  color: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-16 text-2xs text-muted">{label}</span>
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-2">
        <div
          className="h-full rounded-full"
          style={{ width: `${Math.max(2, pct * 100)}%`, background: color }}
        />
      </div>
      <span className="tabular w-14 text-right text-2xs text-muted">{value}</span>
    </div>
  );
}

export function ChannelBreakdown() {
  const { breakdown } = useDashboard();
  return (
    <Card>
      <CardHeader title="Channel efficiency" subtitle="Spend share against revenue share exposes the gaps" />
      <div className="divide-y">
        {breakdown.map((c) => (
          <div key={c.channel} className="px-4 py-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-ink">{CHANNEL_LABELS[c.channel]}</span>
              <span className="tabular text-2xs text-muted">{formatMultiple(c.roas)} ROAS</span>
            </div>
            <div className="mt-2 space-y-1.5">
              <Bar label="Spend" pct={c.spendShare} value={formatCompactCurrency(c.spend)} color="var(--spend)" />
              <Bar label="Revenue" pct={c.revenueShare} value={formatCompactCurrency(c.revenue)} color="var(--revenue)" />
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
