import type { Analysis } from "../analysis/schema.ts";
import type { ContractCode, ContractGroup, ContractItem } from "../analysis/contract.ts";
import { STATUS_STYLE } from "./ui.tsx";

const GROUPS: ContractGroup[] = ["Operations", "Events", "Non-functional"];

export function CoverageMatrix(props: {
  analysis: Analysis;
  contract: ContractItem[];
  selected: ContractCode | null;
  onSelect: (code: ContractCode | null) => void;
}) {
  const { analysis, contract, selected, onSelect } = props;
  const status = (code: ContractCode) => analysis.coverage.find((c) => c.code === code)!;
  const chosen = selected ? status(selected) : null;
  const chosenItem = selected ? contract.find((c) => c.code === selected)! : null;

  return (
    <div className="space-y-4">
      {GROUPS.map((group) => (
        <div key={group}>
          <div className="mb-1.5 text-xs font-medium uppercase tracking-wide text-slate-500">{group}</div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
            {contract.filter((c) => c.group === group).map((item) => {
              const s = STATUS_STYLE[status(item.code).status];
              const isSelected = selected === item.code;
              return (
                <button
                  key={item.code}
                  onClick={() => onSelect(isSelected ? null : item.code)}
                  className={`rounded-lg border px-2.5 py-2 text-left transition ${s.tile} ${isSelected ? "ring-2 ring-indigo-500" : "hover:brightness-95"}`}
                >
                  <div className="flex items-center gap-1.5 font-mono text-[11px] opacity-70">
                    <span className={`h-2 w-2 rounded-full ${s.dot}`} />
                    {item.code}
                  </div>
                  <div className="truncate text-sm font-medium">{item.title.split(":")[0]}</div>
                </button>
              );
            })}
          </div>
        </div>
      ))}
      <div className="min-h-14 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">
        {chosen && chosenItem ? (
          <>
            <span className="font-medium">{chosenItem.code} {STATUS_STYLE[chosen.status].label}.</span>{" "}
            <span className="text-slate-500">{chosenItem.title}</span>
            <div className="mt-1">{chosen.evidence}</div>
          </>
        ) : (
          <span className="text-slate-500">Click a requirement to see the evidence the AI found in the partner document.</span>
        )}
      </div>
    </div>
  );
}
