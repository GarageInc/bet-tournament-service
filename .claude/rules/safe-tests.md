---
paths:
  - "**/*.{test,spec}.{ts,tsx,js,jsx}"
  - "**/*_test.rs"
  - "**/tests/**/*.rs"
  - "**/__tests__/**"
  - "**/test/**"
  - "**/fixtures/**"
  - "**/playwright/**"
  - "**/e2e/**"
---

# Safe & honest tests

Bad tests are a merge hazard: they greenwash malware, skip money paths, or embed secrets.

## Forbidden in tests

- Real private keys, production API tokens, mainnet funded mnemonics, or live customer PII in fixtures
- Tests that **only** assert a mock was called and never check observable outcomes
- “Security” tests that disable TLS verification globally and leave it disabled
- Skipping authz checks with `it.skip` / `xit` for money or signing paths without a backlog issue
- Hitting real mainnet / production custodial APIs from CI
- Snapshots of entire modules that hide money/rounding bugs inside noise
- Rust tests that `danger_accept_invalid_certs(true)` and leak that client into non-test code
- Committing `#[ignore]` on money/signing tests without a backlog issue

## Required for fintech logic

- Decimal/rounding edges: `0`, dust, max precision, negative PnL
- Order/tx unknown-status: timeout → reconcile, not double-send
- Adapter fixtures: sanitized real shapes → normalized types
- Important non-events: no second submit, no stale overwrite

## Honesty

- A test that cannot fail is not a test — delete or fix it.
- Prefer one sharp assertion over many soft ones.
- If you cannot test safely in CI, document the manual gate in the PR and `docs/backlog.md` — do not fake coverage.
