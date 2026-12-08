# AGENTS.md

Source of truth for coding agents on **bet-tournament-service**.

Long-form engineering guide: [docs/engineering-guidelines.md](docs/engineering-guidelines.md) (from the fintech agent boilerplate). Design choices: [DECISIONS.md](./DECISIONS.md).

---

## Project

NestJS tournament scoring from RabbitMQ bet events → PostgreSQL aggregates → leaderboard HTTP API.

### Commands

```bash
npm install
npx prisma generate
npx prisma migrate deploy
npm run start:dev
npm run typecheck
npm test
npm run producer -- demo
./scripts/secret-scan.sh
./scripts/unsafe-pattern-scan.sh
docker compose up -d postgres rabbitmq
```

### Working rules

- Ask when unclear; surgical diffs; check-first (failing test → fix).
- Update README / DECISIONS / this file when behavior changes (same task).
- Unfinished work → `docs/backlog.md`. Never AI attribution in commits/PRs (`Co-Authored-By: Cursor|Claude|…`, “Generated with …”).
- Prefer PRs into `main`; no force-push / `--no-verify` / direct prod deploys from agents.

---

## Critical invariants

1. **No float money** — `decimal.js` + Prisma `Decimal`; points are `bigint`.
2. **Idempotent settle/rollback** — `bet_ledger.bet_id` is the truth; duplicates are no-ops.
3. **Ack after commit** — `processed_messages` lands in the same Prisma txn as ledger/score; never ack before that commit.
4. **No invented FX** — unknown currency fails the message (DLQ), does not guess a rate.
5. **Leaderboard ties** — order `points DESC, player_id ASC`; rank uses the same rule.
6. **Secrets** — only env; never commit `.env`.

Path rules/skills: `.claude/rules/`, `.cursor/rules/`, skills under `.claude/skills/` (sync with `./scripts/sync-agent-surfaces.sh`).

---

## Definition of done

- [ ] Behavior covered by tests where logic changed (especially `money.ts` / scoring)
- [ ] `npm run typecheck` + `npm test`
- [ ] Scans clean when shipping
- [ ] README / DECISIONS updated if semantics changed
