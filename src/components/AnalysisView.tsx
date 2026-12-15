import { useMemo, useState } from "react";
import type { ContractCode } from "../analysis/contract.ts";
import { toBpmnXml } from "../bpmn/toBpmnXml.ts";
import { CONTRACT } from "../examples/index.ts";
import type { ExampleRun } from "../examples/run.ts";
import { download, fileStem, integrationSpec, partnerQuestions } from "../export/spec.ts";
import { CoverageMatrix } from "./CoverageMatrix.tsx";
import { Findings } from "./Findings.tsx";
import { ProcessDiagram } from "./ProcessDiagram.tsx";
import { Section } from "./ui.tsx";

export function AnalysisView({ run }: { run: ExampleRun }) {
  const [selectedCode, setSelectedCode] = useState<ContractCode | null>(null);
  const a = run.analysis;
  const xml = useMemo(() => toBpmnXml(a.process), [a]);
  const count = (s: string) => a.coverage.filter((c) => c.status === s).length;
  const high = a.findings.filter((f) => f.severity === "High").length;
  const addedSteps = a.process.nodes.filter((n) => n.added).length;
  const stem = fileStem(a);

  return (
    <div className="space-y-5">
      <div className="reveal grid grid-cols-2 gap-3 sm:grid-cols-5" style={{ animationDelay: "100ms" }}>
        <Stat label="Covered" value={count("covered")} tone="text-emerald-600" />
        <Stat label="Ambiguous" value={count("ambiguous")} tone="text-amber-500" />
        <Stat label="Missing" value={count("missing")} tone="text-rose-600" />
        <Stat label="High risks" value={high} tone="text-rose-600" />
        <Stat label="Steps AI added" value={addedSteps} tone="text-amber-600" />
      </div>

      <Section step={2} title="Contract coverage" delay={250} aside={<span className="text-xs text-slate-500">{a.partner.summary}</span>}>
        <CoverageMatrix analysis={a} contract={CONTRACT} selected={selectedCode} onSelect={setSelectedCode} />
      </Section>

      <Section step={3} title={`Risks (${a.findings.length})`} delay={450}>
        <Findings analysis={a} highlight={selectedCode} />
        <div className="mt-4 text-sm text-slate-600">
          <span className="font-medium text-slate-800">Already good: </span>
          {a.strengths.join(" · ")}
        </div>
      </Section>

      <Section
        step={4}
        title={a.process.name}
        delay={650}
        aside={
          <span className="flex items-center gap-2 text-xs text-slate-600">
            <span className="h-3 w-5 rounded-sm border-2 border-amber-600 bg-amber-100" /> Added by AI: not covered by the partner document
          </span>
        }
      >
        <ProcessDiagram xml={xml} />
      </Section>

      <Section step={5} title={`Questions for ${a.partner.name}`} delay={850}>
        <ol className="list-decimal space-y-2 pl-5 text-sm text-slate-700">
          {a.questions.map((q) => (
            <li key={q.findingId}>
              <span className="font-mono text-xs text-slate-400">{q.findingId}</span> {q.question}
            </li>
          ))}
        </ol>
      </Section>

      <Section step={6} title="Export" delay={1000}>
        <div className="flex flex-wrap gap-2">
          <ExportButton label="Integration spec (.md)" onClick={() => download(`${stem}-integration-spec.md`, integrationSpec(run, CONTRACT), "text/markdown")} />
          <ExportButton label="Process (.bpmn)" onClick={() => download(`${stem}-activation.bpmn`, xml, "application/xml")} />
          <ExportButton label="Partner questions (.txt)" onClick={() => download(`${stem}-questions.txt`, partnerQuestions(a), "text/plain")} />
        </div>
      </Section>
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
      <div className={`text-2xl font-semibold ${tone}`}>{value}</div>
      <div className="text-xs text-slate-500">{label}</div>
    </div>
  );
}

function ExportButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50">
      {label}
    </button>
  );
}
