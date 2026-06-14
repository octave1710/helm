import type { ReactNode } from "react";
import clsx from "clsx";

type Tone = "neutral" | "accent" | "positive" | "negative" | "warn";

const TONES: Record<Tone, string> = {
  neutral: "bg-paper text-muted",
  accent: "bg-accent-soft text-accent",
  positive: "bg-positive/10 text-positive",
  negative: "bg-negative/10 text-negative",
  warn: "bg-warn/10 text-warn",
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
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-2xs font-medium",
        TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
