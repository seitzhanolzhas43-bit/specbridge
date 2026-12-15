# Platform Subscription Contract (reference)

Fictional reference contract used by the SpecBridge demo.
A "platform" (a super-app that resells partner subscriptions and bills the user) expects every partner to support the lifecycle below.

## 1. Operations the platform calls on the partner

| Code | Operation | Required for launch |
|---|---|---|
| OP-1 | ACTIVATE: create a subscription for a platform user | Yes |
| OP-2 | GET_STATUS: current status of a subscription | Yes |
| OP-3 | DEACTIVATE: cancel a subscription (immediately or at period end) | Yes |
| OP-4 | CHANGE_PLAN: upgrade / downgrade | No (phase 2) |
| OP-5 | SUSPEND: pause access (e.g. user has unpaid bill) | Yes |
| OP-6 | RESUME: restore access after SUSPEND | Yes |

## 2. Events the partner sends to the platform (webhooks)

| Code | Event | Required for launch |
|---|---|---|
| EV-1 | subscription.activated: async activation finished | Yes, if ACTIVATE is async |
| EV-2 | subscription.cancelled: user cancelled on the partner side | Yes |
| EV-3 | subscription.failed: activation or change failed after acceptance | Yes, if any operation is async |
| EV-4 | subscription.plan_changed | No |

## 3. Non-functional requirements

| Code | Requirement |
|---|---|
| NF-1 | Idempotency: every mutating call accepts an idempotency key; a repeated key returns the original result and never creates a duplicate |
| NF-2 | Identifiers: partner returns its own stable subscription ID; platform user ID is stored on the partner side |
| NF-3 | Status model: all statuses and allowed transitions are documented |
| NF-4 | Errors: machine-readable error codes, each marked retryable or not |
| NF-5 | Timeouts: documented response time (p95 under 3 s for sync calls) and maximum processing time for async calls |
| NF-6 | Webhook security: signed payloads (HMAC or equivalent) and a documented retry policy |
| NF-7 | Authentication: OAuth 2.0 client credentials or mTLS; secrets never in URLs |
| NF-8 | Billing trigger: the platform starts billing only when activation is confirmed; the confirmation carries a timestamp |
| NF-9 | Sandbox: a test environment with test credentials |
| NF-10 | Versioning: API version in path or header; deprecation policy |
