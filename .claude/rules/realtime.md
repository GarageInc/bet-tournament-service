---
paths:
  - "**/*{ws,socket,stream,realtime,ticker,orderbook,market}/**"
---

# Realtime data

```
WS frame → parse/validate → normalize → store.apply (pure) → batched notify → selector → UI
```

- **One WebSocket per venue**, ref-counted. Never open a duplicate connection for the same stream set.
- Reconnect: exponential backoff + jitter. On reconnect: resubscribe, then **refetch snapshots**.
- Order books: a sequence gap means drop and resnapshot. Never render a book with a known gap.
- **Ticks never go through React `useState` / Context.** Put them in vanilla stores; read with narrow selectors; batch notifications per animation frame.
- Chart updates: imperative (`series.update`) from a store subscription — don’t re-render the whole chart per tick.
- Full schema parse on REST and snapshots; cheap structural guards on hot-path deltas in production.
- REST via a query library; WS events patch the cache instead of refetch loops when safe.
- Bound buffers (tape, logs, fills). Memory must be stable over long sessions.
- Every async surface needs loading / empty / stale / error states.
