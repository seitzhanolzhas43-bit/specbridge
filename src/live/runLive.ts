import type { PartnerDocument } from "../analysis/analyze.ts";
import type { ExampleRun } from "../examples/run.ts";

// Live mode: the visitor's own key, sent from the browser straight to the Anthropic API.
// The SDK and the analysis code load only when a live run starts.
export async function runLive(apiKey: string, contractMarkdown: string, doc: PartnerDocument): Promise<ExampleRun> {
  const [{ default: Anthropic }, { analyze, MODEL }] = await Promise.all([import("@anthropic-ai/sdk"), import("../analysis/analyze.ts")]);
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true });
  const analysis = await analyze(client, contractMarkdown, doc);
  return {
    meta: { model: MODEL, recordedAt: new Date().toISOString(), recordedWith: "Live run in the browser with the visitor's own API key" },
    analysis,
  };
}

export async function readDocument(file: File): Promise<PartnerDocument> {
  if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) {
    return { kind: "pdf", name: file.name, base64: toBase64(await file.arrayBuffer()) };
  }
  return { kind: "text", name: file.name, text: await file.text() };
}

export async function fetchDocument(url: string, name: string, kind: "text" | "pdf"): Promise<PartnerDocument> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Could not load ${name}: HTTP ${response.status}`);
  return kind === "pdf"
    ? { kind: "pdf", name, base64: toBase64(await response.arrayBuffer()) }
    : { kind: "text", name, text: await response.text() };
}

function toBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}
