# DECISIONS.md

Questions that came up while building the interview task, and the choices made.

## 1. What does “1 point per 1 USD won” mean for fractional amounts?

**Options:** round half-up, ceil, floor, or store fractional points.

**Decision:** floor (`Decimal.ROUND_DOWN`) after FX conversion to USD.  
**Why:** tournament points are integers; flooring never invents a point from a fractional dollar. Documented in README. Configurable later if product wants bankers’ rounding.

## 2. How is FX defined?

**Options:** live FX API, DB table, env/config.

**Decision:** `FX_TO_USD` JSON in config/env (defaults for USD/EUR/GBP/RUB).  
**Why:** task said “курс из конфига”; no external network dependency; deterministic tests. Unknown currency → hard fail the message (nack → DLQ) so we do not invent rates.

## 3. Event ordering: settle vs rollback

**Options:** assume settle-before-rollback only; or handle both orders.

**Decision:** handle both.

- Settle then rollback → reverse the awarded points atomically.
- Rollback before settle → write a `ROLLED_BACK` ledger row with 0 points (requires `playerId` on rollback); a later settle for the same `betId` is ignored.

**Why:** at-least-once queues re-order under retry; “0 data loss / no invented points” requires not awarding after a known rollback.

## 4. Idempotency / at-least-once delivery

**Decision:**

- `bet_ledger.bet_id` primary key — one logical settle outcome per bet.
- `processed_messages.message_id` — written **in the same Prisma transaction** as ledger/score mutations.
- Stable ids: `settle:${betId}`, `rollback:${betId}` (no timestamps).
- Ack only after that transaction commits. Incomplete rollback (no ledger row, no `playerId`) is **not** marked — nack to DLQ.

**Why:** RabbitMQ at-least-once + crash between write and ack must not double-count; marker outside the txn raced under prefetch.

## 5. Isolation level

**Decision:** `READ COMMITTED` + bounded in-process retry on Prisma `P2034` / `P2002`.  
**Why:** score updates are commutative increments; `SERIALIZABLE` aborted concurrent same-player settles into the DLQ. Ledger PK + retries preserve idempotency without SSI abort storms.

## 6. Leaderboard at “millions of users”

**Options:** Redis ZSET, continuous rank column, Postgres only.

**Decision (v1):** PostgreSQL only (matches required stack).

- Aggregate table `player_scores(player_id, points)` with index `(points DESC, player_id ASC)`.
- Top-100: index-only friendly `ORDER BY … LIMIT 100`.
- Player rank: `LeaderboardRankStore` — Postgres Prisma `count` by default; optional Redis ZSET when `REDIS_URL` is set (rebuild-on-empty, fall back to Postgres on errors). Tie-break stays `points DESC, playerId ASC`.

**Why:** Postgres remains source of truth; Redis is an optional O(log N) projection, not required to boot the service.

## 7. Money types

**Decision:** `DECIMAL(36,18)` in DB; `decimal.js` in app; points as `BIGINT`. Never JS `number` for FX math.  
**Why:** fintech invariant from the agent boilerplate — float money is a vulnerability class.

## 8. API shape

**Decision:** `GET /leaderboard` with required `X-Player-Id` (UUID). Response:

```json
{ "top": [{"rank":1,"playerId":"…","points":"…"}], "me": {"rank":N,"playerId":"…","points":"…"} | null }
```

**Why:** top-100 + caller position in one round-trip; `points` as string to avoid JSON number precision issues for large aggregates.

## 9. Security / abuse surface

**Decisions:**

- Validate event payloads with Zod before mutation.
- No open admin routes; producer is a CLI, not a public HTTP publish API.
- Secrets only via env; `.env` gitignored; hooks/scans from boilerplate retained.
- Prefetch capped (`RABBITMQ_PREFETCH`, default 10) so consumers do not overload DB.
- Incomplete messages go to versioned DLQ `${queue}.dlq.v2` with `x-max-length` (avoids PRECONDITION_FAILED on older uncapped queues).
- Transient DB conflicts retry in-process then requeue.
- `/sim` applies scoring in-process; Rabbit mirror is opt-in (`SIM_PUBLISH_TO_RABBIT`) via a long-lived publisher.
- Event money fields are **decimal strings only** (JSON numbers rejected — float hazard).
- Prisma `DATABASE_URL` gets `connection_limit` + Postgres `statement_timeout` / `lock_timeout` unless already set.

## 10. What we explicitly did not build

- Full JWT/mTLS (optional shared `API_KEY` via `X-Api-Key` when configured).
- Multi-tournament / seasons (single global ladder; Redis key is still one ZSET).
- Live FX providers.
- OpenTelemetry export (in-process `/metrics` only).
