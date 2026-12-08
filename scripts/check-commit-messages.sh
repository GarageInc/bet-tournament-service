#!/usr/bin/env bash
# Fail if recent commits contain AI co-author / generated footers.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

RANGE="${1:-}"
if [[ -z "$RANGE" ]]; then
  if git rev-parse --verify origin/main >/dev/null 2>&1; then
    RANGE="origin/main..HEAD"
  elif git rev-parse --verify origin/master >/dev/null 2>&1; then
    RANGE="origin/master..HEAD"
  else
    RANGE="HEAD~20..HEAD"
  fi
fi

pattern='(?i)^(Co-Authored-By:.*(Cursor|Claude|Anthropic|Copilot|Codex|OpenAI|Gemini|GPT|Grok)|Generated with |Made with Cursor|https://claude\.ai/code)'

bad=0
while IFS= read -r sha; do
  [[ -z "$sha" ]] && continue
  if git log -1 --format=%B "$sha" | grep -Eiq "$pattern"; then
    echo "AI attribution trailer found in $sha:"
    git log -1 --format='%h %s' "$sha"
    git log -1 --format=%B "$sha" | grep -Ei "$pattern" || true
    bad=1
  fi
done < <(git rev-list "$RANGE" 2>/dev/null || git rev-list -n 20 HEAD)

if [[ "$bad" -ne 0 ]]; then
  echo "Remove AI Co-Authored-By / Generated-with footers (see docs/commits-and-prs.md)."
  exit 1
fi

echo "commit-message attribution check ok ($RANGE)"
