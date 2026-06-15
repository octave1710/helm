/**
 * Access gating for the live AI brief, to protect API credits.
 *
 * Access keys come from the ACCESS_KEYS env var (comma separated). When none are
 * set, the live path is closed and the app serves the free deterministic brief.
 * Rate limiting is best effort in memory: on serverless it is per instance and
 * resets on cold start, which is fine as a credit backstop for a demo. Move to a
 * shared store (Upstash, Supabase) if this becomes a real product.
 */

import { gatingConfig } from "@/lib/config";

function accessKeys(): Set<string> {
  return new Set(
    (process.env.ACCESS_KEYS ?? "")
      .split(",")
      .map((k) => k.trim())
      .filter(Boolean),
  );
}

export function liveConfigured(): boolean {
  return Boolean(process.env.OPENROUTER_API_KEY) && accessKeys().size > 0;
}

export function isValidKey(key: string | null | undefined): boolean {
  const keys = accessKeys();
  if (keys.size === 0) return false;
  return Boolean(key) && keys.has(key as string);
}

interface RateState {
  day: string;
  total: number;
  perKey: Record<string, number>;
}

const store = globalThis as unknown as { __helmRate?: RateState };

function dayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function state(): RateState {
  if (!store.__helmRate || store.__helmRate.day !== dayKey()) {
    store.__helmRate = { day: dayKey(), total: 0, perKey: {} };
  }
  return store.__helmRate;
}

export function checkAndConsume(key: string): { ok: boolean; reason?: string } {
  const s = state();
  if (s.total >= gatingConfig.dailyGlobalCap) {
    return { ok: false, reason: "The daily brief limit for this demo has been reached. Try again tomorrow." };
  }
  const used = s.perKey[key] ?? 0;
  if (used >= gatingConfig.perKeyDailyCap) {
    return { ok: false, reason: "You have reached your daily brief limit." };
  }
  s.total += 1;
  s.perKey[key] = used + 1;
  return { ok: true };
}
