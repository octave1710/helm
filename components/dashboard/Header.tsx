import clsx from "clsx";
import { Badge } from "@/components/ui/Badge";
import { formatShortDate } from "@/lib/dates";
import type { Mode } from "@/lib/types";

export function Header({
  mode,
  alertCount,
  rangeStart,
  rangeEnd,
}: {
  mode: Mode;
  alertCount: number;
  rangeStart: string;
  rangeEnd: string;
}) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
      <div className="flex items-center gap-3">
        <div className="flex h-8 w-8 items-center justify-center rounded-md bg-ink font-semibold text-paper">
          H
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="text-base font-semibold tracking-tight text-ink">Helm</span>
            <Badge tone={mode === "demo" ? "accent" : "positive"}>
              {mode === "demo" ? "Demo data" : "Live"}
            </Badge>
          </div>
          <p className="text-2xs text-muted">Marketing performance command center</p>
        </div>
      </div>
      <div className="flex items-center gap-4 text-2xs text-muted">
        <span className="tabular hidden sm:inline">
          {formatShortDate(rangeStart)} to {formatShortDate(rangeEnd)}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className={clsx("h-2 w-2 rounded-full", alertCount ? "bg-negative" : "bg-positive")} />
          {alertCount} alert{alertCount === 1 ? "" : "s"}
        </span>
      </div>
    </header>
  );
}
