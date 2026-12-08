---
paths:
  - "**/*.rs"
  - "**/Cargo.toml"
  - "**/Cargo.lock"
  - "**/rust-toolchain*"
  - "**/clippy.toml"
  - "**/rustfmt.toml"
  - "**/build.rs"
---

# Rust conventions (fintech / blockchain)

## Toolchain

- Commit `rust-toolchain.toml` (or `rust-toolchain`) when the project pins a channel/version.
- Prefer workspace `Cargo.toml` for multi-crate repos. Keep `Cargo.lock` committed for apps/binaries; libraries may omit it per team policy — be consistent.
- Before done on Rust changes: `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings` (or project equivalent), `cargo test`.

## Money & precision

- Never use `f32`/`f64` for balances, prices, fees, or PnL math.
- Prefer `rust_decimal::Decimal`, fixed-point integers, or domain newtypes over raw `u64` amounts without scale.
- Parse external amounts at boundaries; keep wire formats as strings or integer minor units.

## Errors & control flow

- Prefer `Result` + `thiserror`/`anyhow` at the right layer (typed errors in libraries, anyhow at binaries) — match existing crate style.
- Do not `unwrap()`/`expect()` on money, signing, or network paths in production code; tests may use them sparingly.
- Propagate cancellation/`Drop` cleanup for async tasks; document abort vs graceful shutdown.

## `unsafe`

- Minimize `unsafe`. Every `unsafe` block needs a one-line **Safety:** comment stating the invariant.
- No new `#![allow(unsafe_code)]` / broad `#![allow(...)]` without asking.
- Treat `transmute`, raw pointer casts, and FFI as high-risk review items.

## Security

- Do not disable TLS verification (`danger_accept_invalid_certs`, OpenSSL verify none) outside explicitly local test harnesses.
- Shell out via `std::process::Command` only with arg lists — never a single user-controlled shell string.
- Secrets: env/keystore only; never commit PEM/key material; redact in logs (`tracing` fields carefully).
- `build.rs`: no downloading/executing remote payloads; keep build scripts boring and offline-friendly.

## Async / web

- Prefer one runtime style per binary (`tokio`). Don’t nest runtimes.
- Validate untrusted input (HTTP/JSON/chain) at boundaries before domain logic.
- For Solana/EVM/Cosmos crates: keep vendor SDKs behind adapters in a dedicated crate/module.

## Tests

- Unit tests beside modules or in `tests/`; fixtures sanitized (no mainnet keys).
- Proptest / property tests for decimal rounding and parsers when available.
- Follow `.claude/rules/safe-tests.md`.

## Checks script

When `Cargo.toml` exists, agents should run `./scripts/rust-check.sh` (or the project’s documented cargo scripts) before `ship-check` claims READY.
