# CLAUDE.md

@AGENTS.md

This is the **bet-tournament-service** interview task: NestJS + PostgreSQL + RabbitMQ tournament scoring.

## Behavior

1. Think before coding; push back on float money / non-idempotent consumers.
2. Simplicity first; Correctness > KISS > YAGNI > DRY.
3. Surgical changes; check-first.
4. Update README / DECISIONS.md when semantics change.

## Don’ts

- Don’t use JS `number` for FX or stake/win math.
- Don’t ack Rabbit messages before DB commit.
- Don’t guess FX for unknown currencies.
- Don’t commit `.env` or secrets.
- Don’t push unchecked to `main` — use `safe-pr` when collaborating.

Skills from the boilerplate still apply (`commit`, `ship-check`, `unsafe-code-scan`, `testing`, …).
