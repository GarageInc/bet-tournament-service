#!/usr/bin/env bash
# PreToolUse Bash: fail closed on dangerous shell patterns.
set -euo pipefail

input="$(cat || true)"
if [[ -z "${input}" ]]; then
  echo "Blocked: empty Bash hook input (fail closed)" >&2
  exit 2
fi

cmd="$(printf '%s' "$input" | python3 -c '
import json,sys
try:
  d=json.load(sys.stdin)
except Exception as e:
  print("")
  sys.exit(0)
ti=d.get("tool_input") or d.get("input") or {}
print(ti.get("command") or "")
' 2>/dev/null || true)"

if [[ -z "$cmd" ]]; then
  # Not a bash command payload we understand — fail closed for Bash matcher
  echo "Blocked: could not parse Bash command (fail closed)" >&2
  exit 2
fi

# Normalize for matching
lower="$(printf '%s' "$cmd" | tr '[:upper:]' '[:lower:]')"

deny() {
  echo "Blocked dangerous Bash: $1" >&2
  echo "Command: $cmd" >&2
  exit 2
}

# Remote pipe-to-shell
if printf '%s' "$lower" | grep -Eq '(curl|wget|fetch).*\|\s*(ba)?sh'; then
  deny 'remote payload piped to shell'
fi
if printf '%s' "$lower" | grep -Eq '\|\s*(ba)?sh\s*$|\|\s*(ba)?sh\s+-'; then
  # broad pipe-to-shell; allow intentional local scripts only if not from curl/wget already caught
  if printf '%s' "$lower" | grep -Eq '(curl|wget|invoke-webrequest|iwr)'; then
    deny 'download piped to shell'
  fi
fi

# Decode-and-exec
if printf '%s' "$lower" | grep -Eq 'base64\s+(-d|--decode).*\|\s*(ba)?sh'; then
  deny 'base64 decode piped to shell'
fi
if printf '%s' "$lower" | grep -Eq 'eval\s*\(|\beval\s+[\"'\'']'; then
  deny 'eval in shell'
fi

# Force push / history rewrite on remotes
if printf '%s' "$lower" | grep -Eq 'git\s+push\s+.*(--force|--force-with-lease|\s-f\b)'; then
  deny 'git force-push'
fi
if printf '%s' "$lower" | grep -Eq 'git\s+push\s+[^|]*\s+(-f|--force)\b'; then
  deny 'git force-push'
fi

# Skip hooks
if printf '%s' "$lower" | grep -Eq 'git\s+commit\s+.*--no-verify|git\s+push\s+.*--no-verify'; then
  deny 'git --no-verify bypass'
fi

# Direct push to main/master (agents should use PRs)
if printf '%s' "$lower" | grep -Eq 'git\s+push\b.*\b(origin\s+)?(main|master)\b'; then
  deny 'direct push to main/master — open a PR instead (user may override explicitly)'
fi

# Production destructive cloud (heuristic)
if printf '%s' "$lower" | grep -Eq 'terraform\s+destroy|pulumi\s+destroy|kubectl\s+delete\s+ns'; then
  deny 'destructive infra command'
fi

exit 0
