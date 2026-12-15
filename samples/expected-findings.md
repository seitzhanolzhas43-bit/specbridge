# Expected findings (answer key)

What a good analysis of each fictional partner must find against platform-contract.md.
Used to check that the AI output is correct before recording the demo.

## Zentrio TV (zentrio-tv.openapi.yaml): almost complete, two traps

Coverage: OP-1..OP-6 all present. EV-1 present. EV-2, EV-3 missing.

| # | Finding | Contract | Severity |
|---|---|---|---|
| Z1 | No idempotency key on POST /subscriptions; a retry after a timeout can create a second subscription and double billing | NF-1 | High |
| Z2 | No webhook when the user cancels inside the Zentrio app; the platform keeps billing a cancelled user | EV-2 | High |
| Z3 | POST can return PENDING, but there is no failure event; a PENDING that never activates stays unresolved | EV-3 | Medium |
| Z4 | Error codes have no retryable flag and there is no list of codes | NF-4 | Medium |
| Z5 | No documented response time or max time in PENDING | NF-5 | Low |
| Z6 | Status transitions are not documented (e.g. can SUSPENDED be cancelled?) | NF-3 | Low |

Good: OAuth 2.0, sandbox, signed webhooks with retries, versioned path, activatedAt timestamp for billing.

## Lumora Learn (lumora-learn.openapi.yaml): async without events

Coverage: OP-1 (async), OP-2, OP-3 (end of period only), OP-5, OP-6 present. OP-4 missing. No webhooks at all.

| # | Finding | Contract | Severity |
|---|---|---|---|
| L1 | All writes are async but there are no webhooks; the platform must poll /requests/{id} and cannot know when to start billing | EV-1, EV-3, NF-8 | High |
| L2 | No event when the user ends the enrollment on Lumora's side | EV-2 | High |
| L3 | No maximum processing time for async requests; polling interval and timeout cannot be designed | NF-5 | Medium |
| L4 | Errors are free text in the error field, no codes | NF-4 | Medium |
| L5 | Enrollment state values are only in a description ("active, paused, ended"), no enum, no transitions | NF-3 | Medium |
| L6 | No immediate cancellation, and refunds are not supported; conflicts with a platform refund flow | OP-3 | Medium |
| L7 | Auth by static API key in header; no sandbox; no versioning policy | NF-7, NF-9, NF-10 | Low |
| L8 | No plan change | OP-4 | Low (phase 2) |

Good: idempotency via X-Request-Id with 24 h window.

## Kestrel Shield (kestrel-shield-guide.pdf): legacy, the most gaps

Coverage: OP-1, OP-2, OP-3 (end of term only), OP-4 (upgrade only) present. OP-5, OP-6 missing. No webhooks.

| # | Finding | Contract | Severity |
|---|---|---|---|
| K1 | No SUSPEND / RESUME; platform cannot pause access for unpaid users | OP-5, OP-6 | High |
| K2 | API key in query string: leaks into logs and proxies | NF-7 | High |
| K3 | Undocumented status GRACE appears in the example response | NF-3 | High |
| K4 | No notifications; the guide suggests polling all licenses daily, so cancellations are seen up to 24 h late | EV-2 | High |
| K5 | Auto-renewal and Kestrel billing the reseller monthly: who owns renewal and billing must be agreed | NF-8 | High |
| K6 | No idempotency on CreateLicense; "Customer already has a license" suggests duplicates are rejected by customer_ref, not documented | NF-1 | Medium |
| K7 | No sandbox; tests run on production with test=true | NF-9 | Medium |
| K8 | Errors are free text; "please try again later" mixes retryable and final errors | NF-4 | Medium |
| K9 | "Usually processed quickly": no SLA | NF-5 | Medium |
| K10 | No immediate cancellation; no downgrade | OP-3, OP-4 | Low |

## Questions to send each partner
The tool should turn every High and Medium finding into a concrete question, e.g. for Z1:
"If our POST /subscriptions times out and we retry, how do we avoid creating a second subscription? Can you support an Idempotency-Key header?"
