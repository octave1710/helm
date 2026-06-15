"use client";

import { useDashboard } from "@/components/providers/DashboardProvider";
import { config } from "@/lib/config";
import {
  formatCompactCurrency,
  formatCurrency,
  formatMultiple,
  formatPercent,
} from "@/lib/format";
import { KpiCard } from "./KpiCard";

export function KpiRow() {
  const { kpis } = useDashboard();
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
      <KpiCard
        label="Blended ROAS"
        metric={kpis.roas}
        format={(n) => formatMultiple(n)}
        goodWhen="up"
        reference={`Target ${config.targets.roas.toFixed(1)}x`}
        sparkStroke="var(--accent)"
      />
      <KpiCard
        label="Paid spend"
        metric={kpis.spend}
        format={formatCompactCurrency}
        goodWhen="neutral"
        reference="Google and Meta"
        sparkStroke="var(--spend)"
      />
      <KpiCard
        label="Attributed revenue"
        metric={kpis.revenue}
        format={formatCompactCurrency}
        goodWhen="up"
        reference="Platform attributed"
        sparkStroke="var(--revenue)"
      />
      <KpiCard
        label="CPA"
        metric={kpis.cpa}
        format={(n) => formatCurrency(n)}
        goodWhen="down"
        reference={`Ceiling ${formatCurrency(config.targets.cpa)}`}
        sparkStroke="var(--ink)"
      />
      <KpiCard
        label="CVR"
        metric={kpis.cvr}
        format={(n) => formatPercent(n)}
        goodWhen="up"
        reference="Click to conversion"
        sparkStroke="var(--accent)"
      />
    </div>
  );
}
