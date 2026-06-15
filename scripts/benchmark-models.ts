/*
 * Model benchmark for the brief. Generates one snapshot from demo data and runs
 * the same brief across providers via OpenRouter, printing latency and a preview.
 * Run: set OPENROUTER_API_KEY, then `npx tsx scripts/benchmark-models.ts`.
 */
import { generateDataset } from "@/lib/synth/generator";
import { buildSnapshot } from "@/lib/brief/snapshot";
import { evaluateAlerts } from "@/lib/alerts/engine";
import { generateBriefLLM } from "@/lib/brief/llm";
import { fullRange } from "@/lib/data/aggregate";
import { isoAddDays } from "@/lib/dates";

const MODELS = [
  "google/gemini-2.5-flash",
  "deepseek/deepseek-chat",
  "openai/gpt-5-mini",
  "anthropic/claude-sonnet-4-6",
];

async function main() {
  if (!process.env.OPENROUTER_API_KEY) {
    console.log("Set OPENROUTER_API_KEY in your environment to run the benchmark.");
    return;
  }

  const records = generateDataset();
  const range = fullRange();
  const r = { start: isoAddDays(range.end, -6), end: range.end };
  const alerts = evaluateAlerts(records, range.end).map((a) => ({
    severity: a.severity,
    title: a.title,
    message: a.message,
  }));
  const snapshot = buildSnapshot(records, r, "Last 7 days", alerts);

  for (const model of MODELS) {
    const t0 = Date.now();
    try {
      const brief = await generateBriefLLM(snapshot, model);
      const ms = Date.now() - t0;
      console.log(`\n=== ${model}  (${ms} ms) ===`);
      brief.summary.forEach((s) => console.log("  •", s));
      console.log(`  reallocations: ${brief.reallocations.length} | next actions: ${brief.nextActions.length}`);
    } catch (err) {
      console.log(`\n=== ${model}  FAILED ===`);
      console.log("  ", (err as Error).message);
    }
  }
}

void main();
