/**
 * Brief endpoint. The client posts a computed snapshot (never raw rows). The
 * deterministic brief is always free. The AI brief is gated by access key, rate
 * limited, and falls back to the deterministic brief when live mode is off.
 */

import { NextResponse } from "next/server";
import { briefConfig } from "@/lib/config";
import { composeDeterministicBrief, generateBrief, type BriefSnapshot } from "@/lib/brief";
import { checkAndConsume, isValidKey, liveConfigured } from "@/lib/gating";

export const dynamic = "force-dynamic";

interface Body {
  snapshot?: BriefSnapshot;
  model?: string;
  key?: string;
  mode?: "deterministic" | "ai";
}

export async function POST(req: Request) {
  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const snapshot = body.snapshot;
  if (!snapshot || !snapshot.kpis || !snapshot.period) {
    return NextResponse.json({ error: "Missing or invalid snapshot" }, { status: 400 });
  }

  if (body.mode !== "ai") {
    return NextResponse.json({ brief: composeDeterministicBrief(snapshot), gated: false });
  }

  if (!liveConfigured()) {
    return NextResponse.json({
      brief: composeDeterministicBrief(snapshot),
      gated: true,
      notice: "Live AI briefs are not enabled on this deployment. Showing the rules based brief.",
    });
  }

  const key = body.key ?? req.headers.get("x-helm-key");
  if (!isValidKey(key)) {
    return NextResponse.json(
      { error: "An access key is required to generate AI briefs. Request access to get one.", gated: true },
      { status: 401 },
    );
  }

  const gate = checkAndConsume(key as string);
  if (!gate.ok) {
    return NextResponse.json({ error: gate.reason, gated: true }, { status: 429 });
  }

  const brief = await generateBrief(snapshot, { useLLM: true, model: body.model ?? briefConfig.defaultModel });
  return NextResponse.json({ brief, gated: false });
}
