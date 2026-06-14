import clsx from "clsx";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { formatShortDate } from "@/lib/dates";
import { CHANNEL_LABELS } from "@/lib/types";
import type { Alert } from "@/lib/alerts/types";

const DOT: Record<Alert["severity"], string> = {
  critical: "bg-negative",
  warning: "bg-warn",
  info: "bg-accent",
};

export function AlertFeed({ alerts }: { alerts: Alert[] }) {
  return (
    <Card className="flex h-full flex-col">
      <CardHeader title="Alerts" subtitle={`${alerts.length} active`} />
      <div className="flex-1 divide-y overflow-y-auto" style={{ maxHeight: 320 }}>
        {alerts.length === 0 ? (
          <div className="flex h-full items-center justify-center p-6 text-center text-2xs text-muted">
            No alerts. Every metric is within target.
          </div>
        ) : (
          alerts.map((a) => (
            <div key={a.id} className="flex gap-3 px-4 py-3">
              <span className={clsx("mt-1.5 h-2 w-2 shrink-0 rounded-full", DOT[a.severity])} />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-medium text-ink">{a.title}</span>
                  {a.channel ? <Badge tone="neutral">{CHANNEL_LABELS[a.channel]}</Badge> : null}
                  <span className="tabular text-2xs text-muted">{formatShortDate(a.date)}</span>
                </div>
                <p className="mt-0.5 text-2xs leading-relaxed text-muted">{a.message}</p>
              </div>
            </div>
          ))
        )}
      </div>
    </Card>
  );
}
