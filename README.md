# Bet Tournament Service

NestJS service that turns `bet.settled` / `bet.rollback` RabbitMQ events into a tournament leaderboard.

Stack: **NestJS + PostgreSQL + RabbitMQ**. Agent environment based on [fintech-agent-boilerplate](https://github.com/GarageInc/fintech-agent-boilerplate).

## Rules

- **+points** on `bet.settled`: `floor(winAmount × FX[currency→USD])` → integer points (1 USD ≈ 1 point).
- **−points** on `bet.rollback` for that `betId` (idempotent; supports rollback-before-settle).
- **Leaderboard:** `GET /leaderboard` with header `X-Player-Id: <uuid>` → top 100 + caller rank.

See [DECISIONS.md](./DECISIONS.md) for design trade-offs. Agent contract: [AGENTS.md](./AGENTS.md).

## Quick start

```bash
cp .env.example .env
docker compose up -d postgres rabbitmq
npm install
npx prisma generate
npx prisma migrate deploy
npm run start:dev
```

Open the local sim UI: [http://localhost:3000/](http://localhost:3000/)

Or drive events from the CLI:

```bash
npm run producer -- demo
curl -s -H "X-Player-Id: <player-uuid-from-demo>" http://localhost:3000/leaderboard | jq
```

Or full stack via Compose (API + migrate):

```bash
docker compose up --build
```

RabbitMQ UI: http://localhost:15672 (guest/guest). Postgres on host port **5433**.

## Local sim UI

Static panel at `/` calls the same scoring path as Rabbit consumers:

| Method | Path | Description |
| --- | --- | --- |
| POST | `/sim/settle` | Apply settle + optional broker mirror |
| POST | `/sim/rollback` | Apply rollback + optional broker mirror |
| POST | `/sim/demo` | Seed a few players / bets (includes one rollback) |

Walkthrough screenshots: [docs/demo/](./docs/demo/).

## Event schema

Routing keys on topic exchange `bets` (configurable):

### `bet.settled`

```json
{
  "betId": "uuid",
  "playerId": "uuid",
  "currency": "USD",
  "stake": "10",
  "winAmount": "25.5",
  "settledAt": "2026-03-08T12:00:00.000Z"
}
```

### `bet.rollback`

```json
{
  "betId": "uuid",
  "playerId": "uuid"
}
```

`playerId` is required if rollback may arrive before settle.

## Producer (test)

```bash
npm run producer -- settle --player <uuid> --win 100 --currency EUR
npm run producer -- rollback --bet <uuid> --player <uuid>
npm run producer -- demo
```

## API

| Method | Path | Headers | Description |
| --- | --- | --- | --- |
| GET | `/` | — | Local sim UI (static) |
| GET | `/leaderboard` | `X-Player-Id` (UUID); optional `X-Api-Key` | Top-100 + `me` |
| GET | `/health` | — | Readiness (Postgres/Rabbit/Redis); 503 if DB down |
| GET | `/health/live` | — | Liveness |
| GET | `/metrics` | — | In-process counters / latency |
| POST | `/sim/settle` | JSON body; optional `X-Api-Key` | Apply settle (demo) |
| POST | `/sim/rollback` | JSON body; optional `X-Api-Key` | Apply rollback (demo) |
| POST | `/sim/demo` | `{ "mode": "quick"\|"full" }` | Seed demo data |

![Local sim walkthrough](./docs/demo/walkthrough.gif)


## Reliability & scale notes

- Ledger keyed by `betId`; `processed_messages` written in the **same** transaction as score changes.
- `READ COMMITTED` + bounded retries on write conflicts (`P2034` / `P2002`).
- Prefetch default 10; durable queues; capped DLQ `${queue}.dlq.v2`.
- Leaderboard: Prisma by default; set `REDIS_URL` for ZSET projection (falls back to Postgres).
- Pool + `statement_timeout` / `lock_timeout` applied via `DATABASE_URL` helpers.
- Settle payloads: decimal **strings** only for `stake` / `winAmount`.
- Domain decisions in pure `ledger-decision`; no raw SQL in scoring/leaderboard paths.

## Checks

```bash
npm run typecheck
npm test
./scripts/secret-scan.sh
./scripts/unsafe-pattern-scan.sh
```

## License

MIT
