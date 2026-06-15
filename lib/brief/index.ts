import { briefConfig } from "@/lib/config";
import type { Brief } from "./types";
import type { BriefSnapshot } from "./snapshot";
import { composeDeterministicBrief } from "./compose";
import { generateBriefLLM } from "./llm";

/** Generate a brief. Uses the LLM when asked and configured, else the rules engine. */
export async function generateBrief(
  s: BriefSnapshot,
  opts: { useLLM?: boolean; model?: string } = {},
): Promise<Brief> {
  if (opts.useLLM && process.env.OPENROUTER_API_KEY) {
    try {
      return await generateBriefLLM(s, opts.model ?? briefConfig.defaultModel);
    } catch (err) {
      console.error("[brief] LLM generation failed, using deterministic fallback", err);
    }
  }
  return composeDeterministicBrief(s);
}

export { composeDeterministicBrief } from "./compose";
export { buildSnapshot } from "./snapshot";
export type { Brief } from "./types";
export type { BriefSnapshot } from "./snapshot";
