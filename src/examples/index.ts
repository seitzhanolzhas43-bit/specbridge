import contractMarkdown from "../../samples/platform-contract.md?raw";
import { parseContract } from "../analysis/contract.ts";
import { PARTNERS, type Partner } from "./partners.ts";
import { parseRun, type ExampleRun } from "./run.ts";
import zentrio from "./zentrio.json";
import lumora from "./lumora.json";
import kestrel from "./kestrel.json";

export const CONTRACT_MARKDOWN = contractMarkdown;
export const CONTRACT = parseContract(contractMarkdown);

export const RUNS: Record<Partner["id"], ExampleRun> = {
  zentrio: parseRun(zentrio),
  lumora: parseRun(lumora),
  kestrel: parseRun(kestrel),
};

const textSources = import.meta.glob<string>("../../samples/*.yaml", { query: "?raw", import: "default", eager: true });
const fileUrls = import.meta.glob<string>("../../samples/*.{yaml,pdf}", { query: "?url", import: "default", eager: true });

export function sourceText(p: Partner): string | null {
  return p.kind === "text" ? textSources[`../../samples/${p.file}`] : null;
}

export function sourceUrl(p: Partner): string {
  const url = fileUrls[`../../samples/${p.file}`];
  if (!url) throw new Error(`Sample file ${p.file} not found`);
  return url;
}

export { PARTNERS };
