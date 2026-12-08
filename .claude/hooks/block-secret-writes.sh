#!/usr/bin/env bash
# PreToolUse (Write|Edit): block writes to secret-looking paths.
set -euo pipefail
input="$(cat)"
path="$(printf '%s' "$input" | python3 -c 'import json,sys; d=json.load(sys.stdin); print(d.get("tool_input",d.get("input",{})).get("path") or d.get("tool_input",d.get("input",{})).get("file_path") or "")' 2>/dev/null || true)"
base="$(basename "$path")"
case "$base" in
  .env|.env.local|.env.production|.env.development|*.pem|*.p12|id_rsa|id_rsa.pub|*.keystore)
    echo "Blocked write to secret-looking path: $path" >&2
    exit 2
    ;;
esac
# allow .env.example
exit 0
