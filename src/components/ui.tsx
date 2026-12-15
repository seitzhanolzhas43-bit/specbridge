import type { ReactNode } from "react";
import type { CoverageStatus, Severity } from "../analysis/schema.ts";

export const STATUS_STYLE: Record<CoverageStatus, { label: string; tile: string; dot: string }> = {
  covered: { label: "Covered", tile: "bg-emerald-50 border-emerald-300 text-emerald-900", dot: "bg-emerald-500" },
  ambiguous: { label: "Ambiguous", tile: "bg-amber-50 border-amber-300 text-amber-900", dot: "bg-amber-400" },
  missing: { label: "Missing", tile: "bg-rose-50 border-rose-300 text-rose-900", dot: "bg-rose-500" },
};

export const SEVERITY_STYLE: Record<Severity, string> = {
  High: "bg-rose-600 text-white",
  Medium: "bg-amber-400 text-amber-950",
  Low: "bg-slate-200 text-slate-700",
};

export function Section(props: { step: number; title: string; aside?: ReactNode; delay: number; children: ReactNode }) {
  return (
    <section className="reveal rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" style={{ animationDelay: `${props.delay}ms` }}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-600 text-xs text-white">{props.step}</span>
          {props.title}
        </h2>
        {props.aside}
      </div>
      {props.children}
    </section>
  );
}

export function CodeChip({ code }: { code: string }) {
  return <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-600">{code}</span>;
}
