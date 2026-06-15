import type { ReactNode } from "react";
import clsx from "clsx";

type Tone = "neutral" | "accent" | "positive" | "negative" | "warn";

const TONES: Record<Tone, string> = {
  neutral: "border-line-strong bg-surface-2 text-muted",
  accent: "border-accent/30 bg-accent/10 text-accent",
  positive: "border-positive/30 bg-positive/10 text-positive",
  negative: "border-negative/30 bg-negative/10 text-negative",
  warn: "border-warn/30 bg-warn/10 text-warn",
};

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-2xs font-medium",
        TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
