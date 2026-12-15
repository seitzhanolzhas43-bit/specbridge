import { useEffect, useState } from "react";
import type { PartnerDocument } from "../analysis/analyze.ts";
import { CONTRACT_MARKDOWN, PARTNERS, sourceUrl } from "../examples/index.ts";
import type { ExampleRun } from "../examples/run.ts";
import { fetchDocument, readDocument, runLive } from "../live/runLive.ts";

const KEY_STORAGE = "specbridge.anthropicApiKey";

type Status = { state: "idle" } | { state: "running"; started: number } | { state: "error"; message: string };

export function LivePanel({ onResult }: { onResult: (run: ExampleRun) => void }) {
  const [apiKey, setApiKey] = useState(() => localStorage.getItem(KEY_STORAGE) ?? "");
  const [doc, setDoc] = useState<PartnerDocument | null>(null);
  const [status, setStatus] = useState<Status>({ state: "idle" });
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    if (status.state !== "running") return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [status.state]);

  const saveKey = (value: string) => {
    setApiKey(value);
    if (value) localStorage.setItem(KEY_STORAGE, value);
    else localStorage.removeItem(KEY_STORAGE);
  };

  const load = async (task: Promise<PartnerDocument>) => {
    try {
      setDoc(await task);
      setStatus({ state: "idle" });
    } catch (e) {
      setStatus({ state: "error", message: e instanceof Error ? e.message : String(e) });
    }
  };

  const run = async () => {
    setStatus({ state: "running", started: Date.now() });
    try {
      onResult(await runLive(apiKey.trim(), CONTRACT_MARKDOWN, doc!));
      setStatus({ state: "idle" });
    } catch (e) {
      setStatus({ state: "error", message: e instanceof Error ? e.message : String(e) });
    }
  };

  const running = status.state === "running";

  return (
    <div className="space-y-4">
      <div>
        <label className="text-sm font-medium text-slate-800" htmlFor="api-key">Your Anthropic API key</label>
        <div className="mt-1 flex gap-2">
          <input
            id="api-key"
            type="password"
            autoComplete="off"
            value={apiKey}
            onChange={(e) => saveKey(e.target.value)}
            placeholder="sk-ant-..."
            className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
          />
          {apiKey && (
            <button onClick={() => saveKey("")} className="shrink-0 rounded-lg border border-slate-300 px-3 text-sm hover:bg-slate-50">
              Forget key
            </button>
          )}
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Stored only in this browser (localStorage) and sent only to api.anthropic.com. Each run uses your own Anthropic credits.
        </p>
      </div>

      <div>
        <div className="text-sm font-medium text-slate-800">Partner documentation</div>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <label className="cursor-pointer rounded-lg border border-slate-300 px-3 py-2 text-sm hover:bg-slate-50">
            Upload OpenAPI, text or PDF
            <input
              type="file"
              accept=".yaml,.yml,.json,.md,.txt,.pdf"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && load(readDocument(e.target.files[0]))}
            />
          </label>
          <span className="text-xs text-slate-500">or try a sample:</span>
          {PARTNERS.map((p) => (
            <button key={p.id} onClick={() => load(fetchDocument(sourceUrl(p), p.file, p.kind))} className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs hover:bg-slate-200">
              {p.name}
            </button>
          ))}
        </div>
        <textarea
          value={doc?.kind === "text" ? doc.text : ""}
          onChange={(e) => setDoc({ kind: "text", name: "pasted-documentation.txt", text: e.target.value })}
          disabled={doc?.kind === "pdf"}
          placeholder={doc?.kind === "pdf" ? `PDF loaded: ${doc.name}` : "...or paste the partner's API documentation here"}
          className="mt-2 h-40 w-full rounded-lg border border-slate-300 p-3 font-mono text-xs disabled:bg-slate-50"
        />
        {doc?.kind === "pdf" && (
          <button onClick={() => setDoc(null)} className="text-xs text-indigo-700 hover:underline">Remove PDF</button>
        )}
      </div>

      <div className="flex items-center gap-3">
        <button
          onClick={run}
          disabled={running || !apiKey.trim() || !doc || (doc.kind === "text" && !doc.text.trim())}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          {running ? "Analysing..." : "Analyse with Claude"}
        </button>
        {status.state === "running" && (
          <span className="text-sm text-slate-500">{Math.round((now - status.started) / 1000)} s · a full analysis usually takes 1 to 3 minutes</span>
        )}
      </div>
      {status.state === "error" && <div className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800">Live run failed: {status.message}</div>}
    </div>
  );
}
