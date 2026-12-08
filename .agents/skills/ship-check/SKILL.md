---
name: ship-check
description: Pre-merge done gate — runs project checks, secret scan, fintech invariant review, and docs/backlog completeness. Use when the user asks if work is merge-ready, to ship-check, pre-merge, or verify definition of done.
---

# Ship-check

Run before claiming a change is merge-ready.

## Steps

1. Restate success criteria from the task.
2. Run project checks that exist (typecheck, test, build, lint if the project requires it).
3. Run `./scripts/secret-scan.sh` and `./scripts/unsafe-pattern-scan.sh`.
4. If `Cargo.toml` exists, run `./scripts/rust-check.sh` (or project cargo fmt/clippy/test).
5. Diff review against invariants in `AGENTS.md` (money, retries, keys, WS, ledger, PII, safe-code, safe-tests, rust).
6. Confirm tests are honest (not mock-only / secret fixtures / skipped money paths).
7. Confirm owning `README.md` / `docs/` updated if behavior changed; backlog updated if unfinished.
8. Confirm PR/commit message would explain why, not only what.
9. If opening a PR next, continue with `safe-pr` (do not push unchecked).

## Output

```markdown
## Ship-check
- Criteria:
- Commands run:
- secret-scan / unsafe-pattern-scan / rust-check:
- Invariants:
- Tests honesty:
- Docs:
- Verdict: READY | NOT READY
- Blockers:
```

Do not say READY if checks were skipped without stating why.
