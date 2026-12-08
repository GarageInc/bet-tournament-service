---
paths:
  - "**/*.{ts,tsx,js,jsx,mjs,cjs,py,rs,sh,bash,zsh}"
  - "**/package.json"
  - "**/Cargo.toml"
  - "**/build.rs"
  - "**/Dockerfile*"
  - "**/.github/workflows/**"
---

# Safe code (anti-malware / anti-footgun)

Agents must not introduce or merge patterns that exfiltrate secrets, run remote payloads, or weaken trust boundaries.

## Never ship (block / rewrite)

- Remote code execution: `curl … | bash`, `wget … | sh`, `fetch(…).then(eval)`, piping untrusted content into a shell
- Obfuscated payloads: long `eval`/`Function(`/`atob`/`fromCharCode` chains, unexpected base64 blobs executed as code
- Unexpected binaries: committed `.exe` / `.dll` / miners / packed blobs without an explicit audited reason
- Hidden network beacons in app code unrelated to the product (hardcoded IPs posting env/process env)
- Dependency install scripts that download and run unsigned third-party installers
- Weakening TLS / certificate checks “just for tests” in production paths (`NODE_TLS_REJECT_UNAUTHORIZED=0`, Rust `danger_accept_invalid_certs(true)`, OpenSSL verify-none in app runtime)
- Disabling auth, CSRF, or signature verification behind a “temporary” flag left on
- Rust: `Command::new("sh").arg("-c")` with user input; undocumented `transmute`; `build.rs` that downloads and runs remote code; `git = "http://…"` dependencies

## Supply chain

- Prefer lockfiles (`package-lock` / `bun.lock` / `Cargo.lock` for apps); do not delete them to “make install work.”
- New dependencies require asking the user: name, why, what it replaces, install-script / `build.rs` risk.
- Pin actions in GitHub workflows to full commit SHAs when practical; never use mutable tags for high-trust steps without review.
- Do not add postinstall / build-script steps that fetch remote code.

## Agent / hook config is production code

Changes to `.claude/settings.json`, `.claude/hooks/**`, `.cursor/hooks*`, `.mcp.json`, workflow gates, or `CODEOWNERS` need explicit human review — treat like a Dockerfile.

## When reviewing a diff

Flag anything that: reads env/files and sends them outbound; shells out with user-controlled strings; writes to `~/.ssh` or browser profiles; disables security headers; opens a catch-all proxy; or adds admin routes without auth.
