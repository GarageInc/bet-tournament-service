---
paths:
  - "**/*.{test,spec}.{ts,tsx,js,jsx}"
  - "**/*_test.rs"
  - "**/tests/**/*.rs"
  - "**/__tests__/**"
  - "**/test/**"
  - "**/fixtures/**"
---

# Testing

- Bug fix = **failing test first**, then fix.
- Must-test for fintech paths: decimal math, rounding, orderbook apply/gap, order state reducer, adapter mappers (fixture in → normalized out).
- Prefer fixtures recorded from real payloads (sanitized — no secrets, no live keys).
- Assert observable behavior: returned values, stored state, emitted payloads, thrown categories, important non-events.
- Use fake timers for expiry/backoff; controlled promises for races; never rely on wall-clock flakiness.
- Keep fixtures small. Mocks that accept anything prove little.
- Component/E2E: mock venues/RPCs; never hit mainnet with real funds in CI.
- Before claiming done: run the project’s unit tests for the touched area; broaden when money/signing paths changed.
- Also follow `.claude/rules/safe-tests.md` — no greenwash, no secret fixtures, no skipped money/signing coverage without backlog.
