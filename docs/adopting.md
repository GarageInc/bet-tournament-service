# Adopting this boilerplate

## New app

1. Clone or `degit` this repo as your project root.
2. Run `./scripts/sync-agent-surfaces.sh`.
3. Scaffold your framework (`create-next-app`, Vite, Expo, Foundry, etc.) into the same folder, keeping agent files.
4. Fill `.env` from `.env.example` — never commit real values.
5. Customize Commands + project instructions in `AGENTS.md`.
6. Keep a real owning `README.md` / `docs/` surface — agents must update them when behavior changes (Pit-style).
7. Prefer `commit` + `safe-pr` / `ship-check` / `unsafe-code-scan` before merge; leave unfinished work in `docs/backlog.md`.
8. Read `docs/commits-and-prs.md` — Conventional Commits, PR size, squash policy.
9. Turn on GitHub branch protection + required `pr-gates` checks (`docs/safe-shipping.md`). Optionally `git config core.hooksPath .githooks`.
10. Replace `@GarageInc` in `.github/CODEOWNERS` with your reviewers.
11. Delete `templates/` once you’ve copied what you need, or keep it as reference.

## Existing app

Copy into the repo root:

- `AGENTS.md`, `CLAUDE.md`
- `.claude/` and `.cursor/`
- optionally `scripts/secret-scan.sh` and docs

Merge carefully if you already have agent files.

## Keeping it safe

- Run `./scripts/secret-scan.sh` before making the repo public or pushing.
- Do not vendor real product configs, RPC keys, or wallet fixtures with funds.
- When adding community skills, keep their `LICENSE` files.
