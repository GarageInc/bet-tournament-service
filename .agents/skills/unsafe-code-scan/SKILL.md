---
name: unsafe-code-scan
description: Scan a diff or tree for malicious patterns, supply-chain risks, unsafe tests, and CI bypasses. Use before push/PR, when reviewing unknown code, or when the user asks for malware/unsafe-code scan.
---

# Unsafe code scan

## Run automatically

```bash
./scripts/secret-scan.sh
./scripts/unsafe-pattern-scan.sh
./scripts/rust-check.sh   # no-ops if no Cargo.toml
```

Then inspect the git diff (or PR range) manually for what scanners miss.

## Diff checklist

- [ ] No remote pipe-to-shell, obfuscated `eval`, unexpected binaries
- [ ] No new dependency without user approval; lockfile consistent; no shady `postinstall` / `build.rs` download
- [ ] No secrets / `.env` / keys / PEM added
- [ ] No TLS/auth disabled in runtime paths (JS or Rust)
- [ ] Rust: no undocumented `transmute` / `allow(unsafe_code)` / `sh -c` Command
- [ ] No catch-all open proxy or unauthenticated admin route
- [ ] Tests honest — not mock-only greenwash; no live secrets in fixtures
- [ ] Agent hooks/settings/workflows not silently weakened
- [ ] No `--no-verify` / deleted required CI / force-push instructions

## Output

```markdown
## Unsafe-code scan
- Scanners:
- Diff findings:
- Verdict: CLEAN | BLOCK
- Required fixes:
```

`BLOCK` means do not open/merge the PR until fixed.
