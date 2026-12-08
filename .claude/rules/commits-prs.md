---
paths:
  - "**/.github/**"
  - "**/COMMIT_EDITMSG"
  - "**/*"
---

# Commits & pull requests (engineering policy)

## Commits — Conventional Commits

```
<type>(<scope>): <imperative summary>

<body — why, constraints, alternatives tried>

<footer — BREAKING CHANGE / Fixes #123>
```

| Type | Use for |
| --- | --- |
| `feat` | User-visible capability |
| `fix` | Bug fix |
| `refactor` | Same behavior, clearer structure |
| `perf` | Performance, behavior otherwise same |
| `test` | Tests only |
| `docs` | Docs only |
| `ci` | CI / workflows |
| `build` | Build / deps tooling |
| `chore` | Housekeeping that isn’t the above |
| `revert` | Revert of a prior commit |

### Subject rules

- Imperative mood: `add`, `fix`, `remove` — not `added` / `fixes`
- ~72 chars; no trailing period; lowercase type; scope optional but preferred (`feat(auth): …`)
- One logical change per commit. If the subject needs “and”, split.
- Refactor that enables a feature = **two commits** (refactor green first, then feat)

### Body rules

- Subject = what; body = **why**, what you rejected, non-obvious constraints
- Link issue/incident when one exists (`Fixes #123` / `Refs #123`)
- **Never** add AI attribution to commits or PRs: no `Co-Authored-By` for Cursor / Claude / Copilot / Codex / GPT / Grok / etc., no “Generated with …”, no model session links. Local `commit-msg` hook strips these; CI `check-commit-messages.sh` rejects them.

### History hygiene

- Local WIP/`fix typo`/`address review` commits: squash before merge when they add no story
- Keep separate commits when each step is independently meaningful (migration steps, refactor→feat)
- Prefer squash-merge to `main` when the PR is one concern; keep multi-commit history when the sequence matters for bisect/rollback

## Pull requests

### Size & focus

- **One concern** per PR. No drive-by refactors or unrelated formatting
- Aim ~**200** lines of meaningful diff; soft ceiling ~**400** lines / ~20 files (generated moves/lockfiles exempt — say so in the description)
- Larger work: stacked PRs, or a prep/scaffold PR then the behavior PR
- Behavior change and its tests/docs land **together**

### Before requesting review

- CI green (or note flakes with evidence)
- `ship-check` + `unsafe-code-scan` clean
- Branch up to date enough to merge; no `--no-verify`
- Self-review the diff as if you were the reviewer

### Description (required sections)

1. **Why** — problem / link
2. **What** — approach; call out surprises
3. **Verification** — commands, tests, scans
4. **Risk & rollout** — money/signing, migrations, flags, rollback
5. **Docs** — what reference docs changed (Pit-style)

Use `.github/pull_request_template.md`. Title should read like a good commit subject.

### Review expectations

- Authors respond to Critical/High before merge; don’t resolve threads without fixing or explaining
- Reviewers: correctness and risk first; leave formatter nits to the linter
- Money/signing/hooks/CI control-plane: require human review (`CODEOWNERS`)

### Agents specifically

- Open/update PRs via `safe-pr`
- Write commits via `commit` skill (or equivalent Conventional Commit discipline)
- Never push straight to `main`/`master`; never force-push shared branches; never claim LGTM without gates
