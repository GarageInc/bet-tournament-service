#!/usr/bin/env bash
# Local gate before push. Install via: git config core.hooksPath .githooks
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

echo "== pre-push-check =="
bash "$ROOT/scripts/secret-scan.sh"
bash "$ROOT/scripts/unsafe-pattern-scan.sh"
bash "$ROOT/scripts/rust-check.sh"
echo "OK: pre-push checks passed"
