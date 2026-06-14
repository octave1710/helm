"use client";

import { useDashboard } from "@/components/providers/DashboardProvider";
import { Card, CardHeader } from "@/components/ui/Card";
import { DeltaBadge } from "@/components/ui/DeltaBadge";
import { formatCompactCurrency, formatCurrency, formatNumber, formatPercent } from "@/lib/format";

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between">
      <dt className="text-muted">{k}</dt>
      <dd className="tabular text-ink">{v}</dd>
    </div>
  );
}

function splitShare(newC: number, returning: number): string {
  const total = newC + returning || 1;
  return `${Math.round((newC / total) * 100)}% / ${Math.round((returning / total) * 100)}%`;
}

export function StoreCrmPanel() {
  const { store, funnel } = useDashboard();
  return (
    <Card>
      <CardHeader title="Commerce and pipeline" subtitle="Shopify store and HubSpot funnel" />
      <div className="grid gap-5 p-4 sm:grid-cols-2">
        <div>
          <div className="flex items-center justify-between">
            <span className="text-2xs uppercase tracking-wide text-muted">Store revenue</span>
            <DeltaBadge delta={store.revenueDelta} />
          </div>
          <div className="tabular mt-1 text-xl text-ink">{formatCompactCurrency(store.revenue)}</div>
          <dl className="mt-3 space-y-1 text-xs">
            <Row k="Orders" v={formatNumber(store.orders)} />
            <Row k="AOV" v={formatCurrency(store.aov)} />
            <Row k="New vs returning" v={splitShare(store.newCustomers, store.returningCustomers)} />
          </dl>
        </div>
        <div>
          <span className="text-2xs uppercase tracking-wide text-muted">Lead funnel</span>
          <dl className="mt-1 space-y-1 text-xs">
            <Row k="Leads" v={formatNumber(funnel.leads)} />
            <Row k="MQLs" v={`${formatNumber(funnel.mqls)} (${formatPercent(funnel.leadToMql, 0)})`} />
            <Row k="SQLs" v={`${formatNumber(funnel.sqls)} (${formatPercent(funnel.mqlToSql, 0)})`} />
            <Row k="Pipeline" v={formatCompactCurrency(funnel.pipelineValue)} />
            <Row k="Won revenue" v={formatCompactCurrency(funnel.wonRevenue)} />
          </dl>
        </div>
      </div>
    </Card>
  );
}
