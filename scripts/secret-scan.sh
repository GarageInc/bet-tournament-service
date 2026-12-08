#!/usr/bin/env bash
# Fail if likely secrets or private key material appear in the tree.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

echo "== Secret scan in $ROOT =="

fail=0
tmp="$(mktemp)"
trap 'rm -f "$tmp"' EXIT

# Collect files (exclude deps/build/git/binaries)
find . -type f \
  -not -path './.git/*' \
  -not -path './node_modules/*' \
  -not -path './.bun/*' \
  -not -path './dist/*' \
  -not -path './.next/*' \
  -not -name '*.png' -not -name '*.jpg' -not -name '*.webp' -not -name '*.gif' \
  -not -name '*.woff*' -not -name '*.ico' \
  -print0 > "$tmp.list"

# High-signal assignment / material patterns (avoid educational mentions)
check_regex() {
  local pat="$1"
  local label="$2"
  if find . -type f \
    -not -path './.git/*' \
    -not -path './node_modules/*' \
    -not -path './.bun/*' \
    -not -path './dist/*' \
    -not -path './.next/*' \
    -not -path './target/*' \
    -not -name 'secret-scan.sh' \
    -print0 \
    | xargs -0 grep -InE --binary-files=without-match -e "$pat" 2>/dev/null \
    | grep -Ev '\.env\.example|secret-scan\.sh' \
    | grep -Ev 'never|Never|don.t|Do not|Do Not|No private|no private|mnemonics in|seed phrases' \
    > "$tmp"; then
    if [[ -s "$tmp" ]]; then
      echo "MATCH ($label):"
      cat "$tmp"
      fail=1
    fi
  fi
}

check_regex 'BEGIN (RSA |OPENSSH |EC |DSA )?PRIVATE KEY' 'pem-block'
check_regex '-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----' 'pem-begin'
check_regex 'AKIA[0-9A-Z]{16}' 'aws-access-key'
check_regex 'ghp_[A-Za-z0-9]{36}' 'github-pat'
check_regex 'github_pat_[A-Za-z0-9_]{20,}' 'github-fine-grained'
check_regex 'xox[baprs]-[A-Za-z0-9-]{10,}' 'slack-token'
check_regex 'sk_live_[A-Za-z0-9]+' 'stripe-live'
check_regex '(api[_-]?key|api[_-]?secret|client_secret|private_key|secret_key)["'"'"' ]*[:=]["'"'"'][^"'"'"']{12,}' 'assigned-secret'

# BIP39-looking lines: 12+ lowercase words (heuristic) in non-md files
if find . -type f \( -name '*.ts' -o -name '*.tsx' -o -name '*.js' -o -name '*.json' -o -name '*.env*' \) \
  -not -name '.env.example' \
  -not -path './.git/*' \
  -print0 \
  | xargs -0 grep -InE --binary-files=without-match \
    -e '^[[:space:]]*[a-z]+( [a-z]+){11,}[[:space:]]*$' 2>/dev/null \
  | grep -Ev 'node_modules|\.env\.example' > "$tmp"; then
  if [[ -s "$tmp" ]]; then
    echo "MATCH (possible mnemonic line):"
    cat "$tmp"
    fail=1
  fi
fi

# Tracked env files only — a gitignored local .env is expected for development.
while IFS= read -r f; do
  if git ls-files --error-unmatch "$f" >/dev/null 2>&1; then
    echo "Found tracked env file that should not be committed: $f"
    fail=1
  fi
done < <(find . \( -name '.env' -o -name '.env.local' -o -name '.env.production' -o -name '.env.development' \) -not -name '.env.example')

# Unexpected Windows binaries
while IFS= read -r f; do
  echo "Found unexpected binary: $f"
  fail=1
done < <(find . -type f \( -name '*.exe' -o -name '*.dll' -o -name '*.scr' \) -not -path './.git/*')

rm -f "$tmp.list"

if [[ "$fail" -ne 0 ]]; then
  echo "FAIL: potential secrets or unsafe files detected"
  exit 1
fi

echo "OK: no high-signal secrets found"
exit 0
