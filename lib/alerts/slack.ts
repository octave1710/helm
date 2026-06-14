/**
 * Slack delivery. In live mode the alerts engine output is posted to an incoming
 * webhook. No webhook configured means this is a no-op, so demo mode and
 * live-without-Slack both work.
 */

import type { Alert } from "./types";

const EMOJI: Record<Alert["severity"], string> = {
  critical: "🔴",
  warning: "🟠",
  info: "🔵",
};

function format(alerts: Alert[]): string {
  const lines = alerts.map((a) => `${EMOJI[a.severity]} *${a.title}* — ${a.message}`);
  return [`Helm flagged ${alerts.length} alert${alerts.length === 1 ? "" : "s"}.`, ...lines].join("\n");
}

export async function postAlertsToSlack(alerts: Alert[]): Promise<boolean> {
  const url = process.env.SLACK_WEBHOOK_URL;
  if (!url || alerts.length === 0) return false;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: format(alerts) }),
    });
    if (!res.ok) {
      console.error(`[slack] webhook failed with status ${res.status}`);
      return false;
    }
    return true;
  } catch (err) {
    console.error("[slack] webhook error", err);
    return false;
  }
}
