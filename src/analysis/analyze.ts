import type Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { AnalysisSchema, validateAnalysis, type Analysis } from "./schema.ts";
import { buildSystemPrompt, USER_INSTRUCTION } from "./prompt.ts";

export const MODEL = "claude-opus-5-5";

export type PartnerDocument =
  | { kind: "text"; name: string; text: string }
  | { kind: "pdf"; name: string; base64: string };

function documentBlock(doc: PartnerDocument): Anthropic.ContentBlockParam {
  if (doc.kind === "pdf") {
    return { type: "document", title: doc.name, source: { type: "base64", media_type: "application/pdf", data: doc.base64 } };
  }
  return { type: "document", title: doc.name, source: { type: "text", media_type: "text/plain", data: doc.text } };
}

export async function analyze(client: Anthropic, contractMarkdown: string, doc: PartnerDocument): Promise<Analysis> {
  const stream = client.messages.stream({
    model: MODEL,
    max_tokens: 32000,
    thinking: { type: "adaptive" },
    output_config: { effort: "high", format: zodOutputFormat(AnalysisSchema) },
    system: buildSystemPrompt(contractMarkdown),
    messages: [{ role: "user", content: [documentBlock(doc), { type: "text", text: USER_INSTRUCTION }] }],
  });
  const message = await stream.finalMessage();
  if (message.stop_reason !== "end_turn") {
    throw new Error(`Model stopped with ${message.stop_reason}${message.stop_details ? `: ${message.stop_details.explanation}` : ""}`);
  }
  const text = message.content.find((b) => b.type === "text");
  if (!text) throw new Error("Model returned no text block");
  return validateAnalysis(AnalysisSchema.parse(JSON.parse(text.text)));
}
