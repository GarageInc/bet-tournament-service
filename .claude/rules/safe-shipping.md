---
paths:
  - "**/.github/**"
  - "**/CODEOWNERS"
  - "**/*.{yml,yaml}"
  - "**/pull_request_template.md"
---

# Safe shipping (no unchecked PRs)

## Agents must not

- Push directly to `main`/`master` unless the user explicitly orders it for this repo and understands the risk
- Merge their own PR without a review when the project requires reviews
- Force-push shared branches
- Bypass CI with empty commits, `--no-verify`, or deleting required workflows
- Mark a PR “ready” without running `ship-check` + `unsafe-code-scan` (or equivalent CI)

## Before opening / updating a PR

1. `ship-check` (or project check + secret-scan)
2. `unsafe-code-scan` / `./scripts/unsafe-pattern-scan.sh`
3. `pr-review` on the diff (second pass or subagent when money/signing touched)
4. PR template filled: what, why, how verified, risk, docs

## Humans should enable (document in adopting)

- Branch protection on `main`: require PR, require status checks, dismiss stale reviews
- Required checks: at least `secret-scan` + `unsafe-pattern-scan` (+ app test/typecheck when present)
- CODEOWNERS review for `.claude/`, `.cursor/`, hooks, workflows
