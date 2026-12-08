---
name: commit
description: Create a high-quality Conventional Commit from the staged or unstaged diff — atomic, why-focused, no AI footers. Use when the user asks to commit, write a commit message, or stage and commit.
---

# Commit

Follow `.claude/rules/commits-prs.md` and the user/repo git safety rules.

## Steps

1. `git status` / `git diff` / `git diff --staged` / recent `git log` (style).
2. Stage **only** files that belong to this logical change. Leave unrelated work unstaged.
3. If the diff mixes concerns (refactor + feat, or two fixes), **split** into separate commits.
4. Draft message:

```text
type(scope): imperative summary

Why this change. Constraints or alternatives rejected.
```

5. Commit with a HEREDOC (no `--no-verify` unless the user explicitly orders it).
6. Never add AI attribution (`Co-Authored-By: Cursor|Claude|…`, “Generated with …”, model session links). The commit-msg hook strips them; do not re-add.
7. `git status` after to confirm cleanliness.

## Message quality bar

| Bad | Good |
| --- | --- |
| `update stuff` | `fix(orders): reconcile unknown status before retry` |
| `WIP` | squash before asking for review |
| subject with “and” | two commits |
| body empty on non-trivial change | body explains why |

## After commit

If the user wants a PR next → `safe-pr`. Do not push to `main`.
