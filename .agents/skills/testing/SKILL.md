---
name: testing
description: Turn bugs and features into verifiable checks first — fixtures, unit tests, and money-path coverage. Use when writing tests, fixing bugs, or when the user asks for test-first / TDD / regression coverage.
---

# Testing

## Default loop

1. Name the observable contract that must hold.
2. Write a **failing** check that would catch the bug or lock the feature.
3. Implement the minimum fix.
4. Re-run until green; broaden if money/signing/realtime touched.

## What to test in this domain

| Area | Examples |
| --- | --- |
| Money | rounding, dust, negative PnL, tick/lot, decimal parse |
| Orders | state machine transitions, double-submit guard, timeout-in-doubt |
| Books | applyDelta, gap → resnapshot, ordering |
| Adapters | fixture payload → normalized type |
| Auth | no secret in logs; wipe on logout |
| Races | stale response must not overwrite newer state |

## Fixtures

- Store under `src/test/fixtures/` (or project equivalent).
- Sanitize: strip auth headers, cookies, private keys, real emails/wallets if not required.
- Prefer realistic shapes over hand-wavy mocks.

## Commands

Use the project’s own scripts (`bun test`, `vitest`, `pytest`, etc.). Prefer scoped runs while iterating; full suite before merge on money paths.

## Anti-patterns

- Tests that only assert mocks were called.
- Snapshots of incidental structure that hide money bugs.
- Hitting mainnet or real custodial APIs in CI.
- Flaky sleeps instead of fake timers / deferred promises.
