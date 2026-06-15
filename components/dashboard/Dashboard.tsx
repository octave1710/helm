"use client";

import type { ReactNode } from "react";
import { FileText } from "lucide-react";
import { DashboardProvider } from "@/components/providers/DashboardProvider";
import type { NormalizedRecord, Mode } from "@/lib/types";
import type { Alert } from "@/lib/alerts/types";
import { Container } from "@/components/ui/Container";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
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
  title = "Performance overview",
  subtitle,
  briefHref = "/brief",
  badge,
}: {
  records: NormalizedRecord[];
  fullStart: string;
  fullEnd: string;
  alerts: Alert[];
  mode: Mode;
  title?: string;
  subtitle?: string;
  briefHref?: string;
  badge?: ReactNode;
}) {
  return (
    <DashboardProvider records={records} fullStart={fullStart} fullEnd={fullEnd}>
      <Container className="py-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-display text-xl font-semibold text-ink">{title}</h1>
              {badge ?? (
                <Badge tone={mode === "demo" ? "accent" : "positive"}>
                  {mode === "demo" ? "Demo data" : "Live"}
                </Badge>
              )}
            </div>
            <p className="mt-1 text-xs text-muted">
              {subtitle ??
                `Five sources, one normalized view. Blended figures use paid media. ${alerts.length} active alert${alerts.length === 1 ? "" : "s"}.`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Filters />
            <Button href={briefHref} variant="outline" className="px-3.5 py-1.5 text-xs">
              <FileText className="h-3.5 w-3.5" />
              Generate brief
            </Button>
          </div>
        </div>

        <div className="mt-5">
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
      </Container>
    </DashboardProvider>
  );
}
