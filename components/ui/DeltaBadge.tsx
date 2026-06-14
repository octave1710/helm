import clsx from "clsx";
import type { Delta } from "@/lib/metrics/deltas";
import { formatSignedPercent } from "@/lib/format";

export type GoodWhen = "up" | "down" | "neutral";

export function DeltaBadge({
  delta,
  goodWhen = "up",
  className,
}: {
  delta: Delta;
  goodWhen?: GoodWhen;
  className?: string;
}) {
  if (delta.changePct === null) {
    return <span className={clsx("tabular text-2xs text-muted", className)}>new</span>;
  }

  const evaluative = goodWhen !== "neutral";
  const flat = delta.direction === "flat";
  const positive =
    evaluative &&
    ((delta.direction === "up" && goodWhen === "up") ||
      (delta.direction === "down" && goodWhen === "down"));

  const color = flat || !evaluative ? "text-muted" : positive ? "text-positive" : "text-negative";
  const arrow = flat ? "→" : delta.direction === "up" ? "↑" : "↓";

  return (
    <span className={clsx("tabular inline-flex items-center gap-0.5 text-2xs font-medium", color, className)}>
      {arrow}
      {formatSignedPercent(delta.changePct)}
    </span>
  );
}
