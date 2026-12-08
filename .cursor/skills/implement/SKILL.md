---
name: implement
description: Surgical implementation loop with explicit success criteria, scoped checks, and fintech-safe defaults. Use when building features, fixing bugs, or when the user asks to implement, ship, or code a change.
---

# Implement

## Before code

1. Restate the goal as **verifiable success criteria**.
2. List files likely touched and risks (money, signing, secrets, realtime).
3. If criteria or approach are ambiguous — ask. If roasting is needed, switch to `roasting` first.
4. Read matching rules under `.claude/rules/` for the area.

## During

1. Smallest change that meets criteria. Match local style.
2. No drive-by refactors. No new deps without asking.
3. For money/signing: follow `money-math`, `orders-funds`, `security-wallets`.
4. After each meaningful step, run scoped typecheck/tests.

## Done checklist

- [ ] Success criteria met with evidence (commands run, results)
- [ ] Tests added/updated when logic changed
- [ ] Fintech invariants in `AGENTS.md` not violated
- [ ] No secrets introduced; `.env` examples updated with placeholders only if needed
- [ ] Owning `README.md` / `docs/` updated when behavior changed (Pit-style: part of the task)
- [ ] Unfinished work recorded in `docs/backlog.md`; no new central progress log
- [ ] For merge-ready claims, run `ship-check`
- [ ] Report: changes, verification, docs touched, blockers

## Parallelism

Use `multi-agent` / explore subagents for search and reading. Keep implementation and final verification in the main thread.
