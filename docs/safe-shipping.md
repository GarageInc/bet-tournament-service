# Safe shipping (humans + agents)

## Enable on GitHub (required for real protection)

Rules/skills/hooks reduce risk; **branch protection** stops merges.

1. Settings → Branches → protect `main` (and `master` if used):
   - Require a pull request before merging
   - Require approvals (at least 1)
   - Require status checks: `secret-scan`, `unsafe-pattern-scan` (add `rust-check` when you have crates)
   - Require conversation resolution
   - Do not allow bypassing for admins in production orgs if policy allows
2. Keep `CODEOWNERS` reviewers current for `.claude/`, hooks, workflows.
3. Optionally: `git config core.hooksPath .githooks` so local pushes run `pre-push-check`.

## Agent path

```text
feature branch → ship-check → unsafe-code-scan → pr-review → safe-pr → CI pr-gates → human review → merge
```

## What is blocked locally (Claude Code)

- Writes to `.env` / key material paths
- `curl|bash`, force-push, `--no-verify`, direct `git push origin main|master`
