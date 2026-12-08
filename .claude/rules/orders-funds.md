---
paths:
  - "**/*{order,trade,swap,transfer,deposit,withdraw,position,exchange}/**"
---

# Orders & fund moves (CRITICAL)

- Mint a client order / intent id **before** signing. Use it for idempotency and reconciliation.
- Model lifecycle as a discriminated union, e.g. `draft → signing → submitted → acked → filled | cancelled | rejected`.
- Disable submit while `signing` / `submitted`. Guard double-submit in the mutation, not only the button.
- Optimistic UI keyed by client id; reconcile against WS/events; roll back on reject with the venue error verbatim.
- Pre-trade checks client-side (min notional, tick/lot, balances, slippage). Venue/chain remains authority.
- **Never** auto-retry placement after timeout without first querying status by client id / tx hash.
- One in-flight money action per tab/session slot unless the product explicitly supports parallel intents.
- An outcome that is unknown is **in doubt** — not failed, not safe to send again.
- Large / high-impact actions go through an explicit review step.
- Kill switches / pause flags: refuse with a clear message on money paths — never silent success.
