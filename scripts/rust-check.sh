#!/usr/bin/env bash
# Run when the repo has Cargo.toml. No-ops with OK if none found.
# Portable: avoids bash-4-only features (macOS /bin/bash is 3.2).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

cargos="$(find . -name Cargo.toml -not -path './target/*' -not -path './.git/*' | sort)"
if [[ -z "$cargos" ]]; then
  echo "OK: no Cargo.toml — rust-check skipped"
  exit 0
fi

echo "== rust-check =="
echo "$cargos"

if ! command -v cargo >/dev/null 2>&1; then
  echo "FAIL: cargo not installed but Cargo.toml present"
  exit 1
fi

run_in() {
  local dir="$1"
  echo "--- $dir ---"
  (
    cd "$dir"
    cargo fmt --all -- --check
    cargo clippy --all-targets --all-features -- -D warnings
    cargo test --all-features
  )
}

fail=0
if [[ -f ./Cargo.toml ]]; then
  run_in . || fail=1
else
  # Unique parent dirs of each Cargo.toml
  dirs="$(echo "$cargos" | while IFS= read -r m; do dirname "$m"; done | sort -u)"
  while IFS= read -r dir; do
    [[ -z "$dir" ]] && continue
    run_in "$dir" || fail=1
  done <<EOF
$dirs
EOF
fi

if [[ "$fail" -ne 0 ]]; then
  echo "FAIL: rust-check"
  exit 1
fi
echo "OK: rust-check passed"
exit 0
