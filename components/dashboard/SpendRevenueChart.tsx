"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useDashboard } from "@/components/providers/DashboardProvider";
import { Card, CardHeader } from "@/components/ui/Card";
import { CHANNEL_LABELS } from "@/lib/types";
import { formatShortDate } from "@/lib/dates";
import { formatCompactCurrency, formatCurrency, formatMultiple } from "@/lib/format";
import type { SeriesPoint } from "@/lib/metrics/kpis";

interface TooltipProps {
  active?: boolean;
  payload?: { payload: SeriesPoint }[];
}

function ChartTooltip({ active, payload }: TooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const p = payload[0].payload;
  const roas = p.spend ? p.revenue / p.spend : 0;
  return (
    <div className="rounded-md border bg-surface px-3 py-2 text-xs shadow-card">
      <div className="font-medium text-ink">{formatShortDate(p.date)}</div>
      <div className="tabular mt-1 flex items-center gap-2 text-muted">
        <span className="inline-block h-2 w-2 rounded-full" style={{ background: "var(--accent)" }} />
        Spend {formatCurrency(p.spend)}
      </div>
      <div className="tabular flex items-center gap-2 text-muted">
        <span className="inline-block h-2 w-2 rounded-full" style={{ background: "var(--positive)" }} />
        Revenue {formatCurrency(p.revenue)}
      </div>
      <div className="tabular mt-1 text-ink">ROAS {formatMultiple(roas)}</div>
    </div>
  );
}

export function SpendRevenueChart() {
  const { series, channel } = useDashboard();
  const subtitle = channel === "all" ? "All paid channels" : CHANNEL_LABELS[channel];

  return (
    <Card className="flex h-full flex-col">
      <CardHeader
        title="Spend vs revenue"
        subtitle={subtitle}
        action={
          <div className="flex items-center gap-3 text-2xs text-muted">
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full" style={{ background: "var(--accent)" }} />
              Spend
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full" style={{ background: "var(--positive)" }} />
              Revenue
            </span>
          </div>
        }
      />
      <div className="h-[260px] w-full p-2">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={series} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="fillRevenue" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--positive)" stopOpacity={0.18} />
                <stop offset="100%" stopColor="var(--positive)" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="fillSpend" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.16} />
                <stop offset="100%" stopColor="var(--accent)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="2 4" stroke="var(--line)" vertical={false} />
            <XAxis
              dataKey="date"
              tickFormatter={formatShortDate}
              tick={{ fontSize: 11, fill: "var(--muted)" }}
              tickLine={false}
              axisLine={{ stroke: "var(--line)" }}
              minTickGap={48}
            />
            <YAxis
              tickFormatter={formatCompactCurrency}
              tick={{ fontSize: 11, fill: "var(--muted)" }}
              tickLine={false}
              axisLine={false}
              width={52}
            />
            <Tooltip content={<ChartTooltip />} />
            <Area
              type="monotone"
              dataKey="revenue"
              stroke="var(--positive)"
              fill="url(#fillRevenue)"
              strokeWidth={1.6}
            />
            <Area
              type="monotone"
              dataKey="spend"
              stroke="var(--accent)"
              fill="url(#fillSpend)"
              strokeWidth={1.6}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
