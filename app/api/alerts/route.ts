/**
 * Alerts endpoint. Evaluates the rules against current data and returns the feed.
 * In live mode it also posts the alerts to Slack, so this route doubles as the
 * trigger a scheduler can call on a cron.
 */

import { NextResponse } from "next/server";
import { MODE } from "@/lib/config";
import { evaluateAlerts } from "@/lib/alerts/engine";
import { postAlertsToSlack } from "@/lib/alerts/slack";
import { fullRange, loadAllMetrics } from "@/lib/data/aggregate";

export const dynamic = "force-dynamic";

export async function GET() {
  const records = await loadAllMetrics(fullRange());
  const alerts = evaluateAlerts(records);
  const notified = MODE === "live" ? await postAlertsToSlack(alerts) : false;
  return NextResponse.json({ mode: MODE, count: alerts.length, notified, alerts });
}
