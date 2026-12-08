#!/usr/bin/env bash
# Remove AI co-author / "generated with" footers from a commit message file.
# Used by .githooks/commit-msg and history rewrites.
set -euo pipefail

MSG_FILE="${1:?commit message file required}"
tmp="$(mktemp)"

# Drop AI attribution lines (Cursor, Claude, Copilot, Codex, etc.).
grep -Eiv \
  -e '^[[:space:]]*Co-Authored-By:[[:space:]]*.*(Cursor|Claude|Anthropic|Copilot|Codex|OpenAI|Gemini|GPT|Grok)' \
  -e '^[[:space:]]*Generated with[[:space:]]' \
  -e '^[[:space:]]*Made with Cursor' \
  -e '^[[:space:]]*https://claude\.ai/code' \
  -e '^[[:space:]]*https://chatgpt\.com/' \
  "$MSG_FILE" >"$tmp" || true

# Trim trailing blank lines
python3 - "$tmp" "$MSG_FILE" <<'PY'
import pathlib, sys
src, dest = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
text = src.read_text(encoding="utf-8")
text = text.rstrip() + "\n"
dest.write_text(text, encoding="utf-8")
PY

rm -f "$tmp"
