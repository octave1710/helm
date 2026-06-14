/** Display formatting helpers. Used by the UI and by alert messages. */

import { config } from "@/lib/config";

const currencyFmt = (max = 0) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: config.currency,
    maximumFractionDigits: max,
  });

export function formatCurrency(n: number, max = 0): string {
  return currencyFmt(max).format(n);
}

export function formatCompactCurrency(n: number): string {
  const abs = Math.abs(n);
  if (abs >= 1_000_000) return `${config.currencySymbol}${(n / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${config.currencySymbol}${(n / 1_000).toFixed(1)}k`;
  return currencyFmt(0).format(n);
}

export function formatNumber(n: number, max = 0): string {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: max }).format(n);
}

export function formatCompactNumber(n: number): string {
  return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(n);
}

export function formatPercent(fraction: number, digits = 1): string {
  return `${(fraction * 100).toFixed(digits)}%`;
}

export function formatMultiple(n: number, digits = 2): string {
  return `${n.toFixed(digits)}x`;
}

export function formatSignedPercent(fraction: number, digits = 1): string {
  const sign = fraction >= 0 ? "+" : "";
  return `${sign}${(fraction * 100).toFixed(digits)}%`;
}
