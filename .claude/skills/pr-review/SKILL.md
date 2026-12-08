---
name: pr-review
description: Review a pull request or local diff for correctness, fintech safety, docs discipline, and agent-maintainability. Use when asked to review a PR, review a diff, or code-review before merge.
---

# PR review

## Method

1. Read the PR description / commit range and stated intent.
2. Inspect the full diff (not only the latest commit).
3. Check against `AGENTS.md` invariants and touched `.claude/rules/*`.
4. Prefer findings tied to paths and lines; skip style nits the formatter owns.

## Severity

- **Critical** — money loss, double-send, key leak, auth bypass
- **High** — incorrect state machine, missing reconcile, PII in logs
- **Medium** — missing tests/docs for behavior change, unsafe retry
- **Low** — clarity, naming, minor structure
- **Note** — optional follow-up

## Checklist

- [ ] Success criteria clear and met; PR Why/What/Verification filled
- [ ] One concern; size justified if >~400 meaningful lines
- [ ] Commits atomic / Conventional; no AI footers unless requested
- [ ] No float money / blind retries / secrets in diff
- [ ] No malicious patterns (pipe-to-shell, obfuscation, exfil, shady postinstall)
- [ ] Tests for logic; fixtures sanitized; no mock-only greenwash
- [ ] Docs/README updated when behavior changed
- [ ] No unrelated drive-by refactors
- [ ] No CI/hook bypass (`--no-verify`, deleted gates, force-push)
- [ ] Rollback / unknown-status behavior considered on money paths
- [ ] Control-plane files (`.claude/settings.json`, hooks, workflows) get human scrutiny

## Output

```markdown
## Summary
## Findings
### [Severity] Title
- Evidence:
- Impact:
- Fix:
## Questions
## Verdict: approve | request changes
```
