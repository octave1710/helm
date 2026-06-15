import type { ReactNode } from "react";
import clsx from "clsx";

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={clsx("rounded-lg border bg-surface card-elev", className)}>{children}</div>;
}

export function CardHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b px-4 py-3">
      <div>
        <h3 className="font-display text-sm font-semibold text-ink">{title}</h3>
        {subtitle ? <p className="mt-0.5 text-2xs text-muted">{subtitle}</p> : null}
      </div>
      {action}
    </div>
  );
}
