---
name: safe-pr
description: Open or update a pull request only after secret scan, unsafe-pattern scan, ship-check, and a review pass. Use when creating a PR, pushing for review, or when the user asks for a safe PR / guarded merge path.
---

# Safe PR

Agents must not push unchecked work. Follow this gate before `gh pr create` / pushing a review branch.

## Gate (in order)

1. Confirm branch is **not** `main`/`master` (create a feature branch if needed).
2. Ensure commits follow `commits-prs` (use `commit` skill; squash noisy WIP).
3. Check size: ~200–400 meaningful lines / one concern — otherwise stack or split and say why.
4. Run `ship-check` (project checks + DoD + docs).
5. Run `unsafe-code-scan` (scripts + diff checklist).
6. Run `pr-review` on `$(git merge-base main HEAD)...HEAD` (or `master`).
7. If money/signing/hooks/CI changed → also `security-review`.
8. Only then: push branch + open/update PR using `.github/pull_request_template.md`.

If any gate is BLOCK / NOT READY / request changes → **stop** and report. Do not push “to discuss” with known Critical/High issues.

## PR title & body

- Title = good Conventional Commit subject (`fix(spot): …`)
- Fill **Why / What / Verification / Risk / Docs / Size** from the template — no “see commits”
- No AI attribution in PR body or commits (`Co-Authored-By`, “Generated with …”, Cursor/Claude/Copilot session links)

## Never

- `--no-verify`, force-push to shared branches, deleting gate workflows to go green
- Direct push to `main`/`master`
- Kitchen-sink PRs or self-declaring “LGTM” without running the gates
