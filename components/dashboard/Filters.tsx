"use client";

import clsx from "clsx";
import {
  RANGE_PRESETS,
  useDashboard,
  type ChannelFilter,
} from "@/components/providers/DashboardProvider";
import { CHANNEL_LABELS } from "@/lib/types";

export function Filters() {
  const { rangePreset, setRangePreset, channel, setChannel, channelsAvailable } = useDashboard();
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="inline-flex rounded-md border p-0.5">
        {RANGE_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => setRangePreset(preset.id)}
            className={clsx(
              "rounded px-2.5 py-1 text-xs font-medium transition-colors",
              rangePreset === preset.id ? "bg-accent text-bg" : "text-muted hover:text-ink",
            )}
          >
            {preset.label}
          </button>
        ))}
      </div>

      <select
        value={channel}
        onChange={(e) => setChannel(e.target.value as ChannelFilter)}
        className="rounded-md border bg-surface px-2.5 py-1.5 text-xs text-ink focus:outline-none focus:ring-1 focus:ring-accent"
        aria-label="Channel filter"
      >
        <option value="all">All channels</option>
        {channelsAvailable.map((c) => (
          <option key={c} value={c}>
            {CHANNEL_LABELS[c]}
          </option>
        ))}
      </select>
    </div>
  );
}
