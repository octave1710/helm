"use client";

import { DashboardProvider } from "@/components/providers/DashboardProvider";
import type { NormalizedRecord, Mode } from "@/lib/types";
import type { Alert } from "@/lib/alerts/types";
import { Header } from "./Header";
import { Filters } from "./Filters";
import { KpiRow } from "./KpiRow";
import { SpendRevenueChart } from "./SpendRevenueChart";
import { AlertFeed } from "./AlertFeed";
import { ChannelBreakdown } from "./ChannelBreakdown";
import { StoreCrmPanel } from "./StoreCrmPanel";
import { CampaignTable } from "./CampaignTable";

export function Dashboard({
  records,
  fullStart,
  fullEnd,
  alerts,
  mode,
}: {
  records: NormalizedRecord[];
  fullStart: string;
  fullEnd: string;
  alerts: Alert[];
  mode: Mode;
}) {
  return (
    <DashboardProvider records={records} fullStart={fullStart} fullEnd={fullEnd}>
      <div className="mx-auto max-w-shell px-4 py-6 md:px-6 lg:px-8">
        <Header mode={mode} alertCount={alerts.length} rangeStart={fullStart} rangeEnd={fullEnd} />

        <div className="mt-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-ink">Performance overview</h2>
            <p className="mt-0.5 text-xs text-muted">
              Five sources, one normalized view. Blended figures use paid media.
            </p>
          </div>
          <Filters />
        </div>

        <div className="mt-4">
          <KpiRow />
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <SpendRevenueChart />
          </div>
          <div className="lg:col-span-1">
            <AlertFeed alerts={alerts} />
          </div>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <ChannelBreakdown />
          <StoreCrmPanel />
        </div>

        <div className="mt-4">
          <CampaignTable />
        </div>

        <footer className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t pt-4 text-2xs text-muted">
          <span>Helm. Built by Octave Alliot-Herbin.</span>
          <span>
            {mode === "demo"
              ? "Synthetic demo data. Swap credentials for live mode."
              : "Running on live data."}
          </span>
        </footer>
      </div>
    </DashboardProvider>
  );
}
