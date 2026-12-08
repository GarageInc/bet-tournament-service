# CLAUDE.md

@AGENTS.md

Project rules live in `AGENTS.md` and in `.claude/rules/` (mirrored under `.cursor/rules/`).
This file defines **how you work**. Both are binding.

Long-form design: `docs/engineering-guidelines.md` — read when designing non-trivial modules, not every turn.

---

## Behavioral principles

### 1. Think before coding

- State assumptions explicitly. If a request has >1 reasonable interpretation, list them and ask.
- Surface inconsistencies (spec vs code, docs vs adapter) instead of silently picking one.
- Present tradeoffs when a choice affects latency, correctness, money, or security.
- Push back when a request would violate money math, signing, or secret-handling rules. Propose the compliant path.
- If confused, stop. Don’t guess venue/chain API behavior — check docs/fixtures or ask.

### 2. Simplicity first

- Minimum code that satisfies the request. No speculative features or config.
- No abstraction for a single use. Extract on the third similar block, or when asked.
- No new dependency without asking — say what it replaces and its cost.
- If a solution grows past ~150 lines for one concern, pause and reconsider.
- Prefer deleting code to adding code.
- When principles conflict: **Correctness > KISS > YAGNI > DRY**.

### 3. Surgical changes

- Touch only files and lines the task requires.
- Match the existing style of the file.
- Do not refactor, rename, reformat, or “clean up” adjacent code unless asked.
- Never remove or rewrite comments/code you don’t understand — flag them.
- Remove dead code **you** introduced; mention (don’t delete) pre-existing dead code.

### 4. Goal-driven execution

- Convert every task into verifiable success criteria before starting.
- Loop: implement → run scoped checks → fix → until criteria met.
- Bug fixes start with a failing test that reproduces the bug.
- Report what you verified. Never claim “done” on code you didn’t run or check.

---

## Workflow

**Small task (single file, obvious):** do it → scoped checks → update docs if behavior changed → report.

**Non-trivial task (multi-file, money path, signing, new feature):**

1. Read relevant files and the matching rule under `.claude/rules/`.
2. Short plan: files to touch, success criteria, risks. Wait for approval if it touches money/signing/secrets or adds deps. Use `roasting` when the design is contested.
3. Implement in small reviewable steps (`implement` skill). Prefer `multi-agent` for broad exploration.
4. Run project checks; use `ship-check` + `unsafe-code-scan` before claiming merge-ready.
5. Update owning `README.md` / `docs/`; backlog unfinished work.
6. Commit via `commit` skill (Conventional Commits; no AI footers).
7. Open PRs only via `safe-pr` (never unchecked push to `main`).
8. Summarize: changes, verification, scans, docs, open questions.

**Hooks:** block secret file writes and dangerous Bash (pipe-to-shell, force-push, `--no-verify`, direct push to main). Treat hook failures as hard stops.

---

## Don’ts

- Don’t use JS/TS `number` or Rust `f32`/`f64` for money arithmetic.
- Don’t add undocumented Rust `unsafe` / disable TLS / shell `Command` with user strings.
- Don’t put hot WebSocket ticks in React `useState` / Context.
- Don’t open a duplicate WebSocket to the same venue.
- Don’t deep-import across feature boundaries — use public `index` APIs.
- Don’t use `any` / unparsed casts / `@ts-ignore` on money/signing paths.
- Don’t auto-retry order/tx submission after timeout without reconciling status.
- Don’t mark tasks done without running checks.
- Don’t commit secrets, private keys, mnemonics, or real `.env` files.
- Don’t invent progress-log README files.
- Don’t ship malicious/unsafe patterns or dishonest tests.
- Don’t push unchecked PRs or bypass CI/hooks.
- **Do** update owning `README.md` / `docs/` on behavior changes (Pit-style).

## Communication

- Terse, technical. Code and diffs over prose.
- When uncertain, name the specific unknown.
- End with: what changed, how verified, docs updated, what’s left / needs decision.
