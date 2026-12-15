import { useState } from "react";
import { AnalysisView } from "./components/AnalysisView.tsx";
import { LivePanel } from "./components/LivePanel.tsx";
import { Section } from "./components/ui.tsx";
import { PARTNERS, RUNS, sourceText, sourceUrl } from "./examples/index.ts";
import type { Partner } from "./examples/partners.ts";
import type { ExampleRun } from "./examples/run.ts";

type Mode = "example" | "live";

export function App() {
  const [mode, setMode] = useState<Mode>("example");
  const [partnerId, setPartnerId] = useState<Partner["id"]>("zentrio");
  const [liveRun, setLiveRun] = useState<ExampleRun | null>(null);
  const run = mode === "example" ? RUNS[partnerId] : liveRun;
  const runKey = mode === "example" ? partnerId : liveRun?.meta.recordedAt;

  return (
    <div className="min-h-screen text-slate-800">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-5 py-3">
          <div className="flex items-baseline gap-3">
            <span className="text-lg font-bold text-indigo-700">SpecBridge</span>
            <span className="text-sm text-slate-500">AI partner-integration analyst</span>
          </div>
          <span className="text-xs text-slate-500">Concept demo built by Olzhas Seitzhan · fictional partners, synthetic data</span>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-5 px-5 py-6">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">A partner sends API docs. SpecBridge checks them against your subscription contract.</h1>
          <p className="mt-1 text-slate-600">Coverage matrix, risks, a BPMN process with the missing branches drawn in, and the questions to send back. Minutes instead of a week of manual review.</p>
        </div>

        <Section step={1} title="Partner documentation" delay={0} aside={run && <RunBadge run={run} live={mode === "live"} />}>
          <div className="mb-4 inline-flex rounded-lg bg-slate-100 p-1 text-sm">
            <ModeTab active={mode === "example"} onClick={() => setMode("example")}>Example runs</ModeTab>
            <ModeTab active={mode === "live"} onClick={() => setMode("live")}>Live mode (your API key)</ModeTab>
          </div>
          {mode === "example" ? (
            <ExamplePicker partnerId={partnerId} onChoose={setPartnerId} />
          ) : (
            <LivePanel onResult={setLiveRun} />
          )}
        </Section>

        {run && <AnalysisView key={runKey} run={run} />}
      </main>

      <footer className="py-6 text-center text-xs text-slate-400">Concept demo built by Olzhas Seitzhan. Zentrio TV, Lumora Learn and Kestrel Shield are fictional.</footer>
    </div>
  );
}

function ModeTab({ active, onClick, children }: { active: boolean; onClick: () => void; children: string }) {
  return (
    <button onClick={onClick} className={`rounded-md px-3 py-1.5 ${active ? "bg-white font-medium text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}>
      {children}
    </button>
  );
}

function ExamplePicker({ partnerId, onChoose }: { partnerId: Partner["id"]; onChoose: (id: Partner["id"]) => void }) {
  const [showSource, setShowSource] = useState(false);
  const partner = PARTNERS.find((p) => p.id === partnerId)!;
  const choose = (id: Partner["id"]) => {
    onChoose(id);
    setShowSource(false);
  };
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-3">
        {PARTNERS.map((p) => (
          <button
            key={p.id}
            onClick={() => choose(p.id)}
            className={`rounded-xl border p-3 text-left transition ${p.id === partnerId ? "border-indigo-500 bg-indigo-50 ring-1 ring-indigo-500" : "border-slate-200 hover:border-slate-300"}`}
          >
            <div className="font-medium text-slate-900">{p.name}</div>
            <div className="text-xs text-slate-500">{p.category} · {p.tagline}</div>
            <div className="mt-1 font-mono text-[11px] text-slate-400">{p.file}</div>
          </button>
        ))}
      </div>
      <SourceDocument partner={partner} open={showSource} onToggle={() => setShowSource(!showSource)} />
    </>
  );
}

function RunBadge({ run, live }: { run: ExampleRun; live: boolean }) {
  return (
    <span title={run.meta.recordedWith} className={`rounded-full px-2.5 py-1 text-xs font-medium ${live ? "bg-emerald-100 text-emerald-800" : "bg-indigo-100 text-indigo-800"}`}>
      {live ? "Live run" : "Example run"} · {run.meta.model} · {run.meta.recordedAt.slice(0, 10)}
    </span>
  );
}

function SourceDocument({ partner, open, onToggle }: { partner: Partner; open: boolean; onToggle: () => void }) {
  const text = sourceText(partner);
  return (
    <div className="mt-3">
      {text === null ? (
        <a href={sourceUrl(partner)} target="_blank" rel="noreferrer" className="text-sm text-indigo-700 hover:underline">
          Open the source PDF ({partner.file})
        </a>
      ) : (
        <>
          <button onClick={onToggle} className="text-sm text-indigo-700 hover:underline">
            {open ? "Hide" : "Show"} the source document ({partner.file})
          </button>
          {open && <pre className="mt-2 max-h-80 overflow-auto rounded-lg bg-slate-900 p-3 text-xs text-slate-100">{text}</pre>}
        </>
      )}
    </div>
  );
}
