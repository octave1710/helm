"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { isoAddDays } from "@/lib/dates";
import type { Channel, DateRange, NormalizedRecord } from "@/lib/types";
import {
  campaignTable,
  channelBreakdown,
  computeKpis,
  crmFunnel,
  paidChannelsPresent,
  spendRevenueSeries,
  storeSummary,
  type CampaignStat,
  type ChannelStat,
  type FunnelSummary,
  type KpiSet,
  type SeriesPoint,
  type StoreSummary,
} from "@/lib/metrics/kpis";

export type RangePreset = "30d" | "90d" | "6m" | "12m" | "all";
export type ChannelFilter = Channel | "all";

const PRESET_DAYS: Record<RangePreset, number | null> = {
  "30d": 30,
  "90d": 90,
  "6m": 182,
  "12m": 365,
  all: null,
};

export const RANGE_PRESETS: { id: RangePreset; label: string }[] = [
  { id: "30d", label: "30D" },
  { id: "90d", label: "90D" },
  { id: "6m", label: "6M" },
  { id: "12m", label: "12M" },
  { id: "all", label: "All" },
];

interface DashboardValue {
  rangePreset: RangePreset;
  setRangePreset: (p: RangePreset) => void;
  channel: ChannelFilter;
  setChannel: (c: ChannelFilter) => void;
  range: DateRange;
  channelsAvailable: Channel[];
  kpis: KpiSet;
  series: SeriesPoint[];
  breakdown: ChannelStat[];
  campaigns: CampaignStat[];
  store: StoreSummary;
  funnel: FunnelSummary;
}

const DashboardContext = createContext<DashboardValue | null>(null);

export function DashboardProvider({
  records,
  fullStart,
  fullEnd,
  children,
}: {
  records: NormalizedRecord[];
  fullStart: string;
  fullEnd: string;
  children: ReactNode;
}) {
  const [rangePreset, setRangePreset] = useState<RangePreset>("90d");
  const [channel, setChannel] = useState<ChannelFilter>("all");

  const range = useMemo<DateRange>(() => {
    const days = PRESET_DAYS[rangePreset];
    if (days === null) return { start: fullStart, end: fullEnd };
    const start = isoAddDays(fullEnd, -(days - 1));
    return { start: start < fullStart ? fullStart : start, end: fullEnd };
  }, [rangePreset, fullStart, fullEnd]);

  const channelsAvailable = useMemo(
    () => paidChannelsPresent(records, { start: fullStart, end: fullEnd }),
    [records, fullStart, fullEnd],
  );

  const value = useMemo<DashboardValue>(() => {
    const channels = channel === "all" ? undefined : [channel];
    return {
      rangePreset,
      setRangePreset,
      channel,
      setChannel,
      range,
      channelsAvailable,
      kpis: computeKpis(records, range, channels),
      series: spendRevenueSeries(records, range, channels),
      breakdown: channelBreakdown(records, range),
      campaigns: campaignTable(records, range, channels),
      store: storeSummary(records, range),
      funnel: crmFunnel(records, range),
    };
  }, [records, range, channel, channelsAvailable, rangePreset]);

  return <DashboardContext.Provider value={value}>{children}</DashboardContext.Provider>;
}

export function useDashboard(): DashboardValue {
  const ctx = useContext(DashboardContext);
  if (!ctx) throw new Error("useDashboard must be used inside DashboardProvider");
  return ctx;
}
