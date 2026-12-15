# SpecBridge: AI partner-integration analyst

Concept demo built by Olzhas Seitzhan. All partners are fictional; all data is synthetic.

A partner sends its API documentation (OpenAPI or a PDF guide). SpecBridge checks it against the platform's
subscription contract and returns, in one model call:

1. A coverage matrix for 20 contract requirements (operations, webhooks, non-functional): covered, ambiguous, missing, with evidence.
2. Integration risks with business impact and severity.
3. A BPMN "activate subscription" process, rendered with bpmn-js, where the AI-added branches (errors, timeouts, retries, compensating cancellation) are highlighted.
4. Questions to send back to the partner.
5. Exports: integration spec (.md), process (.bpmn), partner questions (.txt).

## Modes

- **Example mode** (default, no key): saved model answers for the three sample partners in `samples/`.
  Each run was produced blind: Claude Opus 5.5 got only the app's system prompt, the partner document and the output schema,
  never the answer key. `npm run check` then compares the runs with `samples/expected-findings.md`.
- **Live mode**: paste your own Anthropic API key (kept only in your browser's localStorage, sent only to api.anthropic.com),
  then upload or paste any partner's API documentation (OpenAPI, text or PDF). Same prompt and the same views as Example mode.

## Stack

Vite, React, TypeScript, Tailwind CSS, bpmn-js, Zod, Anthropic TypeScript SDK (`claude-opus-5-5`, structured outputs).

## Layout

| Path | What |
|---|---|
| `samples/` | Platform contract, three partner documents, `expected-findings.md` (answer key) |
| `src/analysis/` | Contract parser, output schema with validation, the prompt, the API call |
| `src/examples/` | Example runs (`*.json`) and the partner list |
| `src/live/runLive.ts` | Live mode: browser call with the visitor's key, file reading |
| `src/bpmn/toBpmnXml.ts` | Process graph to BPMN 2.0 XML with layout and colours |
| `scripts/check-examples.ts` | Compares Example runs with the answer key |

## Commands

```bash
npm install
npm run dev                                # http://localhost:5173
npm run check                              # compare Example runs with samples/expected-findings.md
npm run build                              # type-check and build to dist/
```

Node 22.18 or newer is required (the check script runs TypeScript directly).

## Deploy

GitHub Pages, built by `.github/workflows/pages.yml` on every push to `main`. The build uses relative asset paths (`base: "./"`), so `dist/` works on any static host.
