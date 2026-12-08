# Commits & PRs — team policy

Canonical agent rules: `.claude/rules/commits-prs.md` (mirrored under `.cursor/rules/`).
Skills: `commit`, `safe-pr`, `pr-review`, `ship-check`.

## Quick reference

### Commit

```text
feat(scope): add thing
fix(scope): correct thing
refactor(scope): restructure without behavior change
```

- Imperative subject; body = why
- One logical change; **never** AI `Co-Authored-By` (Cursor/Claude/…) or “Generated with …” — stripped by `.githooks/commit-msg`, blocked by `scripts/check-commit-messages.sh`
- Squash noisy WIP before merge; keep meaningful multi-step history when bisect/rollback needs it

### PR

| Prefer | Avoid |
| --- | --- |
| One concern, ~200–400 lines | Kitchen-sink diffs |
| Why / what / verification / risk / docs | “See commits” |
| Tests + docs with behavior | Follow-up “I’ll docs later” |
| Stacked or prep PRs for large work | Untestable megamerges |
| Green CI before review | Asking review on red builds |

### Merge

- Prefer **squash merge** for single-concern PRs (title becomes the main commit)
- Prefer **merge commit / rebase** only when the commit sequence is the product (migrations)
- Protect `main`: PR required, approvals, required `pr-gates` checks — `docs/safe-shipping.md`

## Examples

**Good commit**

```text
fix(spot): treat timeout as in-doubt until status reconcile

Blind retry after RPC timeout double-submitted client orders in staging.
Query by cloid before any resend; leave UI in pending-unknown.
```

**Good PR title**

```text
fix(spot): reconcile unknown status before retry
```
