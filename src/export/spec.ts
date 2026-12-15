import type { Analysis } from "../analysis/schema.ts";
import type { ContractItem } from "../analysis/contract.ts";
import type { ExampleRun } from "../examples/run.ts";

const STATUS = { covered: "Covered", ambiguous: "Ambiguous", missing: "Missing" } as const;
const cell = (s: string) => s.replace(/\|/g, "\\|").replace(/\n/g, " ");

export function integrationSpec(run: ExampleRun, contract: ContractItem[]): string {
  const a = run.analysis;
  const title = (code: string) => contract.find((c) => c.code === code)!.title;
  const lines = [
    `# Integration spec: ${a.partner.name}`,
    "",
    `${a.partner.summary}`,
    "",
    `Example run of SpecBridge: ${run.meta.model}, ${run.meta.recordedAt.slice(0, 10)} (${run.meta.recordedWith}). Concept demo built by Olzhas Seitzhan; fictional partner.`,
    "",
    "## Coverage against the platform contract",
    "",
    "| Code | Requirement | Status | Evidence |",
    "|---|---|---|---|",
    ...a.coverage.map((c) => `| ${c.code} | ${cell(title(c.code))} | ${STATUS[c.status]} | ${cell(c.evidence)} |`),
    "",
    "## Risks",
    "",
    "| # | Severity | Finding | Contract | Impact |",
    "|---|---|---|---|---|",
    ...a.findings.map((f) => `| ${f.id} | ${f.severity} | ${cell(f.title)} | ${f.contract.join(", ")} | ${cell(f.impact)} |`),
    "",
    "## Strengths",
    "",
    ...a.strengths.map((s) => `- ${s}`),
    "",
    "## Activation process",
    "",
    `BPMN file: ${fileStem(a)}.bpmn. Steps marked [added] are not covered by the partner document and must be agreed or built by the platform.`,
    "",
    ...a.process.nodes.map((n) => `- ${n.label}${n.added ? ` [added${n.findingId ? `, ${n.findingId}` : ""}]` : ""}`),
    "",
    "## Questions for the partner",
    "",
    ...questionLines(a),
    "",
  ];
  return lines.join("\n");
}

function questionLines(a: Analysis): string[] {
  return a.questions.map((q, i) => `${i + 1}. (${q.findingId}) ${q.question}`);
}

export function partnerQuestions(a: Analysis): string {
  return [`Questions for ${a.partner.name}`, "", ...questionLines(a), ""].join("\n");
}

export function fileStem(a: Analysis): string {
  return a.partner.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

export function download(filename: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
