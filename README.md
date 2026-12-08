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

In another terminal:

```bash
npm run producer -- demo
curl -s -H "X-Player-Id: <player-uuid-from-demo>" http://localhost:3000/leaderboard | jq
```

Or full stack via Compose (API + migrate):

```bash
docker compose up --build
```

RabbitMQ UI: http://localhost:15672 (guest/guest). Postgres on host port **5433**.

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
| GET | `/leaderboard` | `X-Player-Id` (UUID) | Top-100 + `me` |
| GET | `/health` | — | Liveness |

## Reliability & scale notes

- Ledger keyed by `betId`; processed message ids for at-least-once consumers.
- Serializable transactions on settle/rollback.
- Prefetch limit; durable queues; DLX/DLQ for poison messages.
- Leaderboard index `(points DESC, player_id ASC)`; Redis ZSET documented as optional next step in DECISIONS.md.

## Checks

```bash
npm run typecheck
npm test
./scripts/secret-scan.sh
./scripts/unsafe-pattern-scan.sh
```

## License

MIT
