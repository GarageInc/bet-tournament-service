# Rust skeleton (optional)

Suggested layout for a Rust fintech/blockchain crate or workspace. Copy and adapt.

```
Cargo.toml           # workspace or single package
rust-toolchain.toml  # pin channel
crates/
  core/              # domain: decimal, types — no HTTP
  adapters/          # chain/RPC/vendor SDKs
  api/               # HTTP / JSON-RPC boundary
tests/
  fixtures/          # sanitized payloads
```

Commands:

```bash
cargo fmt --all -- --check
cargo clippy --all-targets --all-features -- -D warnings
cargo test --all-features
./scripts/rust-check.sh
./scripts/secret-scan.sh
./scripts/unsafe-pattern-scan.sh
```

See `.claude/rules/rust.md`.
