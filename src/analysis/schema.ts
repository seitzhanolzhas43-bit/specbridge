import { z } from "zod/v4";
import { CONTRACT_CODES } from "./contract.ts";

const Code = z.enum(CONTRACT_CODES);

export const Severity = z.enum(["High", "Medium", "Low"]);
export type Severity = z.infer<typeof Severity>;

export const CoverageStatus = z.enum(["covered", "ambiguous", "missing"]);
export type CoverageStatus = z.infer<typeof CoverageStatus>;

export const NodeType = z.enum(["start", "task", "gateway", "eventGateway", "message", "timer", "end"]);
export type NodeType = z.infer<typeof NodeType>;

export const AnalysisSchema = z.object({
  partner: z.object({
    name: z.string(),
    summary: z.string().describe("One or two sentences: what the partner sells and how the API works."),
  }),
  coverage: z
    .array(
      z.object({
        code: Code,
        status: CoverageStatus,
        evidence: z.string().describe("Where in the document this is (or is not) found, quoting endpoint/section."),
      }),
    )
    .describe("Exactly one entry per contract code, in contract order."),
  findings: z.array(
    z.object({
      id: z.string().describe("Short id: partner initial + number, e.g. Z1."),
      title: z.string(),
      impact: z.string().describe("What goes wrong for the platform and the user, in business terms."),
      contract: z.array(Code),
      severity: Severity,
    }),
  ),
  strengths: z.array(z.string()),
  questions: z.array(
    z.object({
      findingId: z.string(),
      question: z.string(),
    }),
  ),
  process: z.object({
    name: z.string(),
    nodes: z.array(
      z.object({
        id: z.string(),
        type: NodeType,
        label: z.string(),
        added: z.boolean().describe("true if this step is missing from the partner document and the platform must add it."),
        findingId: z.string().nullable().describe("Finding this added step answers; null for documented steps."),
      }),
    ),
    flows: z.array(
      z.object({
        from: z.string(),
        to: z.string(),
        label: z.string().nullable(),
        added: z.boolean(),
      }),
    ),
  }),
});

export type Analysis = z.infer<typeof AnalysisSchema>;
export type Finding = Analysis["findings"][number];
export type ProcessNode = Analysis["process"]["nodes"][number];
export type ProcessFlow = Analysis["process"]["flows"][number];

// Rules the JSON schema cannot express. Throws on the first violation.
export function validateAnalysis(analysis: Analysis): Analysis {
  const codes = analysis.coverage.map((c) => c.code).join(",");
  if (codes !== CONTRACT_CODES.join(",")) throw new Error(`coverage codes out of order or incomplete: ${codes}`);

  const findingIds = new Set(analysis.findings.map((f) => f.id));
  if (findingIds.size !== analysis.findings.length) throw new Error("duplicate finding ids");

  for (const f of analysis.findings) {
    if (f.contract.length === 0) throw new Error(`finding ${f.id} has no contract codes`);
    if (f.severity !== "Low" && !analysis.questions.some((q) => q.findingId === f.id)) {
      throw new Error(`${f.severity} finding ${f.id} has no question for the partner`);
    }
  }
  for (const q of analysis.questions) {
    if (!findingIds.has(q.findingId)) throw new Error(`question refers to unknown finding ${q.findingId}`);
  }

  const { nodes, flows } = analysis.process;
  const nodeIds = new Set(nodes.map((n) => n.id));
  if (nodeIds.size !== nodes.length) throw new Error("duplicate process node ids");
  if (nodes.filter((n) => n.type === "start").length !== 1) throw new Error("process needs exactly one start node");
  for (const n of nodes) {
    if (n.findingId !== null && !findingIds.has(n.findingId)) throw new Error(`node ${n.id} refers to unknown finding ${n.findingId}`);
    const outgoing = flows.filter((f) => f.from === n.id).length;
    const incoming = flows.filter((f) => f.to === n.id).length;
    if (n.type === "end" && outgoing > 0) throw new Error(`end node ${n.id} has outgoing flows`);
    if (n.type !== "end" && outgoing === 0) throw new Error(`node ${n.id} has no outgoing flow`);
    if (n.type !== "start" && incoming === 0) throw new Error(`node ${n.id} is unreachable`);
  }
  for (const f of flows) {
    if (!nodeIds.has(f.from) || !nodeIds.has(f.to)) throw new Error(`flow ${f.from} -> ${f.to} refers to an unknown node`);
  }
  return analysis;
}

export function parseAnalysis(json: unknown): Analysis {
  return validateAnalysis(AnalysisSchema.parse(json));
}
