---
paths:
  - "**/*{ledger,account,balance,journal,settlement,reconcile,idempoten}/**"
  - "**/*{payment,transfer,deposit,withdraw}/**"
---

# Ledger, audit, idempotency

Fintech systems fail when they invent money, lose history, or trust unverified external state.

## Principles

1. **No invented data** — balances and positions come from recorded entries or authoritative venue/chain reads, never from guessed math in the UI.
2. **No lost data** — money movements are persisted; corrections are new entries (or explicit compensating txs), not silent overwrites of history when an audit trail is required.
3. **No blind trust** — verify venue/chain/indexer responses; fail loudly when invariants break.

## Idempotency

- Every external side effect that moves money needs a stable idempotency / client intent key minted **before** the first attempt.
- Replays of the same key must not double-apply. Unknown outcome after timeout → query status; do not “just send again.”
- Store enough to resume: key, last known state, timestamps.

## Audit

- Prefer append-only journals for ledgers. Mutations of historical rows need a product reason and still leave a trail.
- Record who/what initiated an action at a safe granularity (opaque actor id), never raw secrets.
- Reconciliation jobs compare internal state to external statements and surface diffs — don’t auto-heal by inventing entries.

## FX / rates

- Store currency (or asset id) with every amount.
- Rate source, timestamp, and rounding mode are part of the calculation contract.
