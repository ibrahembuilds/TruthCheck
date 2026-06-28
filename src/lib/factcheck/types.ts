import { z } from "zod";

export const VerdictSchema = z.object({
  verdict: z.enum(["True", "False", "Misleading", "Partly True", "Unverified"]),
  confidence: z.number().min(0).max(100),
  claim: z.string(),
  summary: z.string(),
  reasoning: z.string(),
  truth: z.string().optional().default(""),
  supporting: z
    .array(
      z.object({
        quote: z.string(),
        url: z.string(),
        sourceIndex: z.number().int().optional(),
      }),
    )
    .default([]),
  contradicting: z
    .array(
      z.object({
        quote: z.string(),
        url: z.string(),
        sourceIndex: z.number().int().optional(),
      }),
    )
    .default([]),
  sources: z
    .array(
      z.object({
        title: z.string(),
        url: z.string(),
        domain: z.string().optional().default(""),
        date: z.string().optional().default(""),
        excerpt: z.string().optional().default(""),
        relevance: z.number().min(0).max(100).optional().default(0),
        stance: z.enum(["supports", "contradicts", "neutral"]).optional().default("neutral"),
      }),
    )
    .default([]),
});

export type VerdictResult = z.infer<typeof VerdictSchema>;

export type InputKind = "text" | "url" | "image" | "document";

export type PipelineStep = "idle" | "extracting" | "searching" | "analyzing" | "done" | "error";

export interface TavilyResult {
  title: string;
  url: string;
  content: string;
  published_date?: string;
  score?: number;
}
