# Review & enhancements (agent-active boilerplate)

Snapshot of the hardening pass for continuous agent development.

## Review findings (addressed)

| Gap | Why it hurts agents | Change |
| --- | --- | --- |
| Always-on `AGENTS.md` too long | Long files reduce adherence; burns context | Engineering essay → `docs/engineering-guidelines.md`; lean always-on contract |
| No Commands / DoD | Agents invent checks or stop early | Commands template + Definition of done in `AGENTS.md` |
| Skills only under `.claude`/`.cursor` | Codex looks at `.agents/skills` | Sync script mirrors all three |
| Soft “don’t write secrets” only | Models can still Write `.env` | Deterministic PreToolUse hook + CI secret-scan |
| Missing ledger/PII rules | Fintech-specific failure modes | `ledger-audit.md`, `observability.md` |
| No pre-merge / review skills | Active agent teams need gates | `ship-check`, `pr-review`, `multi-agent` |
| Weak doc discipline | Drift | Pit-style README/docs updates required |

## Operating model for agent teams

1. **Rules** = always/path facts (invariants, layout, commands).
2. **Skills** = procedures (roast, research, implement, ship, review).
3. **Hooks / CI** = must-never-fail (secret writes, secret scan).
4. **Docs** = what behavior is, updated in the same PR.

## Safe shipping layer (added)

- Rules: `safe-code`, `safe-tests`, `safe-shipping`
- Skills: `unsafe-code-scan`, `safe-pr`
- Hooks: dangerous Bash deny (pipe-to-shell, force-push, `--no-verify`, push to main)
- CI: `pr-gates.yml`; CODEOWNERS; PR template; optional `.githooks/pre-push`
- Human must still enable branch protection — see `docs/safe-shipping.md`

## Commits & PRs (added)

- Rule: `commits-prs` — Conventional Commits, atomic commits, PR size, squash guidance, no AI footers (Pit-style)
- Skill: `commit`; `safe-pr` / `pr-review` updated for size + Why/What/Verification
- Docs: `docs/commits-and-prs.md`; richer PR template

## Rust support (added)

- Rule: `rust.md` — money types, unsafe discipline, clippy/fmt/test, build.rs safety
- Skill: `rust`; scanners cover Rust TLS/shell/transmute/`allow(unsafe_code)`/http git deps
- `scripts/rust-check.sh` + CI job (skips cleanly without Cargo.toml)
- Template: `templates/rust-skeleton/`

## Suggested next upgrades (optional)

- Add project `Stop` prompt-hook once you have real `bun run check` (require green before stop).
- Add gitleaks or trufflehog beside `secret-scan.sh` in CI.
- Add OpenAPI/contract test skill when you have a backend.
- Add Foundry/Hardhat rule pack if the app owns Solidity.
- Consider attach-guard / depcurfew for install-time malware blocking.
