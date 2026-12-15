// Checks every Example run against samples/expected-findings.md (the answer key).
// Exit code 1 if any expected finding is missing, has another severity, or coverage disagrees.
import { readFileSync } from "node:fs";
import { PARTNERS, type Partner } from "../src/examples/partners.ts";
import { parseRun } from "../src/examples/run.ts";
import type { CoverageStatus, Finding } from "../src/analysis/schema.ts";

const root = new URL("../", import.meta.url);
const key = readFileSync(new URL("samples/expected-findings.md", root), "utf8");

interface Expected { id: string; text: string; contract: string[]; severity: string }

function expectedFindings(file: string): Expected[] {
  const section = key.split(/^## /m).find((s) => s.includes(`(${file})`));
  if (!section) throw new Error(`expected-findings.md has no section for ${file}`);
  return [...section.matchAll(/^\| ([A-Z]\d+) \| (.+?) \| ([A-Z0-9, -]+?) \| (High|Medium|Low)/gm)].map(([, id, text, contract, severity]) => ({
    id, text, contract: contract.split(",").map((c) => c.trim()), severity,
  }));
}

// From the "Coverage:" line of each section. Several statuses = any of them is acceptable.
const EXPECTED_COVERAGE: Record<Partner["id"], Record<string, CoverageStatus[]>> = {
  zentrio: {
    "OP-1": ["covered"], "OP-2": ["covered"], "OP-3": ["covered"], "OP-4": ["covered"], "OP-5": ["covered"], "OP-6": ["covered"],
    "EV-1": ["covered"], "EV-2": ["missing"], "EV-3": ["missing"],
  },
  lumora: {
    "OP-1": ["covered", "ambiguous"], "OP-2": ["covered"], "OP-3": ["covered", "ambiguous"], "OP-4": ["missing"], "OP-5": ["covered"], "OP-6": ["covered"],
    "EV-1": ["missing"], "EV-2": ["missing"], "EV-3": ["missing"], "EV-4": ["missing"],
  },
  kestrel: {
    "OP-1": ["covered"], "OP-2": ["covered"], "OP-3": ["covered", "ambiguous"], "OP-4": ["covered", "ambiguous"], "OP-5": ["missing"], "OP-6": ["missing"],
    "EV-1": ["missing"], "EV-2": ["missing"], "EV-3": ["missing"], "EV-4": ["missing"],
  },
};

// Pairs each expected finding with the unused actual finding whose contract codes overlap most
// (Jaccard). Severity only breaks ties, so a severity mismatch is reported, not hidden.
function match(expected: Expected, pool: Finding[]): Finding | undefined {
  const score = (f: Finding) => {
    const shared = f.contract.filter((c) => expected.contract.includes(c)).length;
    const union = new Set([...f.contract, ...expected.contract]).size;
    return shared === 0 ? -1 : shared / union + (f.severity === expected.severity ? 0.01 : 0);
  };
  const best = [...pool].sort((a, b) => score(b) - score(a))[0];
  return best && score(best) >= 0 ? best : undefined;
}

let failures = 0;
const fail = (line: string) => { failures++; console.log(`  FAIL ${line}`); };

for (const p of PARTNERS) {
  const run = parseRun(JSON.parse(readFileSync(new URL(`src/examples/${p.id}.json`, root), "utf8")));
  console.log(`\n${p.name} (${run.meta.model}, ${run.meta.recordedAt})`);

  for (const [code, allowed] of Object.entries(EXPECTED_COVERAGE[p.id])) {
    const actual = run.analysis.coverage.find((c) => c.code === code)!.status;
    if (!allowed.includes(actual)) fail(`coverage ${code}: ${actual}, expected ${allowed.join(" or ")}`);
  }

  const pool = [...run.analysis.findings];
  for (const e of expectedFindings(p.file)) {
    const f = match(e, pool);
    if (!f) { fail(`${e.id} not found [${e.contract.join(", ")}] ${e.text}`); continue; }
    pool.splice(pool.indexOf(f), 1);
    if (f.severity !== e.severity) fail(`${e.id} -> ${f.id} severity ${f.severity}, expected ${e.severity}: ${f.title}`);
    else console.log(`  ok   ${e.id} -> ${f.id} ${f.severity}: ${f.title}`);
  }
  for (const f of pool) console.log(`  extra ${f.id} ${f.severity} [${f.contract.join(", ")}]: ${f.title}`);
}

console.log(failures === 0 ? "\nAll example runs match the answer key." : `\n${failures} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
