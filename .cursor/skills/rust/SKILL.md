---
name: rust
description: Implement or review Rust crates for fintech/blockchain apps — money types, unsafe discipline, cargo fmt/clippy/test, build.rs safety. Use when editing .rs/Cargo.toml or when the user asks for Rust, cargo, clippy, or Solana/Anchor/CosmWasm Rust work.
---

# Rust

Read `.claude/rules/rust.md` first.

## Implementation loop

1. Match existing workspace layout and error style.
2. No `f64` money; prefer `Decimal` / fixed-point newtypes.
3. Every `unsafe` needs a **Safety:** comment.
4. Run `./scripts/rust-check.sh` (fmt + clippy `-D warnings` + test).
5. Run `./scripts/secret-scan.sh` and `./scripts/unsafe-pattern-scan.sh` before PR.
6. Update owning README/docs if behavior changed.

## Review focus

- `unwrap` on money/signing/network paths
- TLS verify disabled
- `Command` with shell strings
- `build.rs` network/exec
- Broad `allow(unsafe_code)` / dead `allow`s
- Lockfile / new deps without asking

## Related

- Domain: `blockchain-finance`, `money-math`, `security-wallets`
- Ship: `ship-check`, `unsafe-code-scan`, `safe-pr`
