import type { Analysis } from "../analysis/schema.ts";
import type { ContractCode } from "../analysis/contract.ts";
import { CodeChip, SEVERITY_STYLE } from "./ui.tsx";

export function Findings({ analysis, highlight }: { analysis: Analysis; highlight: ContractCode | null }) {
  return (
    <ol className="space-y-2">
      {analysis.findings.map((f) => {
        const dim = highlight !== null && !f.contract.includes(highlight);
        return (
          <li key={f.id} className={`rounded-xl border border-slate-200 p-3 transition ${dim ? "opacity-35" : ""}`}>
            <div className="flex flex-wrap items-center gap-2">
              <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${SEVERITY_STYLE[f.severity]}`}>{f.severity}</span>
              <span className="font-mono text-xs text-slate-400">{f.id}</span>
              <span className="font-medium text-slate-900">{f.title}</span>
              <span className="ml-auto flex gap-1">{f.contract.map((c) => <CodeChip key={c} code={c} />)}</span>
            </div>
            <p className="mt-1.5 text-sm text-slate-600">{f.impact}</p>
          </li>
        );
      })}
    </ol>
  );
}
