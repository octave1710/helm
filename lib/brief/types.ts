export type Confidence = "High" | "Medium" | "Low";

export interface Reallocation {
  from: string;
  to: string;
  amount: number;
  rationale: string;
  projectedImpact: string;
  confidence: Confidence;
}

export interface Watchout {
  severity: "critical" | "warning";
  title: string;
  detail: string;
}

/** The brief shape produced by both the deterministic composer and the LLM. */
export interface Brief {
  generatedBy: "deterministic" | "llm";
  model: string;
  periodLabel: string;
  /** Three headline bullets. */
  summary: string[];
  /** One or two paragraphs of causal narrative. */
  narrative: string;
  reallocations: Reallocation[];
  /** Audience and campaign moves. */
  audiences: string[];
  watchouts: Watchout[];
  projectedImpact: string;
  /** Concrete checklist for the week. */
  nextActions: string[];
}
