import { z } from "zod/v4";
import { AnalysisSchema, validateAnalysis, type Analysis } from "../analysis/schema.ts";

// An Example run is one blind answer of the model to the app's prompt, saved as is.
// recordedWith says how it was produced, shown in the exported spec.
export const RunSchema = z.object({
  meta: z.object({
    model: z.string(),
    recordedAt: z.string(),
    recordedWith: z.string(),
  }),
  analysis: AnalysisSchema,
});

export type ExampleRun = { meta: z.infer<typeof RunSchema>["meta"]; analysis: Analysis };

export function parseRun(json: unknown): ExampleRun {
  const run = RunSchema.parse(json);
  return { meta: run.meta, analysis: validateAnalysis(run.analysis) };
}
