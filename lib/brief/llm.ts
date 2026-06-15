/**
 * LLM brief generator, provider agnostic through OpenRouter. One integration,
 * any model by string (Gemini Flash, DeepSeek, GPT, Claude). The model only sees
 * the computed snapshot, and is told to ground every claim in it.
 */

import { briefConfig } from "@/lib/config";
import type { Brief, Confidence, Watchout } from "./types";
import type { BriefSnapshot } from "./snapshot";

const ENDPOINT = "https://openrouter.ai/api/v1/chat/completions";

const SYSTEM = `You are a senior paid media director writing a weekly Performance Intelligence Brief for a marketing leader. You turn numbers into decisions.

Rules:
- Ground every claim strictly in the JSON metrics provided. Never invent or estimate a number that is not derivable from the data.
- Be decisive and specific. Name channels, dollars, and timelines.
- Writing style: no em dashes, no "X: Y" colon constructions in prose, plain and direct, short sentences. No filler, no flattery.
- Reallocations must move budget from a lower marginal ROAS channel to a higher one, with a realistic projected impact.
- Return ONLY valid minified JSON matching the requested schema. No markdown, no commentary.`;

function userPrompt(s: BriefSnapshot): string {
  const schema =
    '{"summary":["string","string","string"],"narrative":"string","reallocations":[{"from":"string","to":"string","amount":0,"rationale":"string","projectedImpact":"string","confidence":"High|Medium|Low"}],"audiences":["string"],"watchouts":[{"severity":"critical|warning","title":"string","detail":"string"}],"projectedImpact":"string","nextActions":["string"]}';
  return `Period: ${s.period.label}. Write the brief from this data:\n\n${JSON.stringify(s)}\n\nReturn JSON exactly in this schema:\n${schema}`;
}

interface OpenRouterResponse {
  choices?: { message?: { content?: string } }[];
}

function str(v: unknown): string {
  return typeof v === "string" ? v : "";
}
function strArr(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
}
function num(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}
function asRecord(v: unknown): Record<string, unknown> {
  return typeof v === "object" && v !== null ? (v as Record<string, unknown>) : {};
}
function confidence(v: unknown): Confidence {
  return v === "High" || v === "Low" ? v : "Medium";
}

function normalize(content: unknown, model: string, periodLabel: string): Brief {
  const p = asRecord(content);
  const reallocations = Array.isArray(p.reallocations)
    ? p.reallocations.map((raw) => {
        const r = asRecord(raw);
        return {
          from: str(r.from),
          to: str(r.to),
          amount: num(r.amount),
          rationale: str(r.rationale),
          projectedImpact: str(r.projectedImpact),
          confidence: confidence(r.confidence),
        };
      })
    : [];
  const watchouts: Watchout[] = Array.isArray(p.watchouts)
    ? p.watchouts.map((raw) => {
        const w = asRecord(raw);
        return {
          severity: w.severity === "critical" ? "critical" : "warning",
          title: str(w.title),
          detail: str(w.detail),
        };
      })
    : [];

  return {
    generatedBy: "llm",
    model,
    periodLabel,
    summary: strArr(p.summary).slice(0, 3),
    narrative: str(p.narrative),
    reallocations,
    audiences: strArr(p.audiences),
    watchouts,
    projectedImpact: str(p.projectedImpact),
    nextActions: strArr(p.nextActions),
  };
}

export async function generateBriefLLM(s: BriefSnapshot, model: string): Promise<Brief> {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) throw new Error("OPENROUTER_API_KEY is not set");

  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      "HTTP-Referer": "https://helm-demo.vercel.app",
      "X-Title": "Helm",
    },
    body: JSON.stringify({
      model,
      temperature: briefConfig.temperature,
      max_tokens: briefConfig.maxOutputTokens,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SYSTEM },
        { role: "user", content: userPrompt(s) },
      ],
    }),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`OpenRouter request failed with ${res.status} ${detail.slice(0, 200)}`);
  }

  const json = (await res.json()) as OpenRouterResponse;
  const content = json.choices?.[0]?.message?.content;
  if (!content) throw new Error("OpenRouter returned an empty completion");

  return normalize(JSON.parse(content) as unknown, model, s.period.label);
}
