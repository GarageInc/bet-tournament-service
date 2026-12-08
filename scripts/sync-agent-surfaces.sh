#!/usr/bin/env bash
# Canonical skills live in .claude/skills/. Mirror to .cursor/skills and .agents/skills.
# Also rebuilds .cursor/rules/*.mdc from .claude/rules/*.md.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SRC="$ROOT/.claude/skills"
for dest in "$ROOT/.cursor/skills" "$ROOT/.agents/skills"; do
  mkdir -p "$dest"
  rsync -a --delete \
    --exclude '.DS_Store' \
    "$SRC/" "$dest/"
  echo "Synced -> $dest"
done

export ROOT
python3 <<'PY'
from pathlib import Path
import os, re
root = Path(os.environ['ROOT'])
globs = {
  'money-math': '**/*.{ts,tsx,js,jsx,rs}',
  'security-wallets': '**/*{auth,wallet,sign,key,secret,session,api}*',
  'orders-funds': '**/*{order,trade,swap,transfer,deposit,withdraw,position,exchange}*',
  'realtime': '**/*{ws,socket,stream,realtime,ticker,orderbook,market}*',
  'testing': '**/*.{test,spec}.{ts,tsx,js,jsx},**/tests/**/*.rs,**/*_test.rs',
  'web-stack': '**/*.{ts,tsx,js,jsx}',
  'ledger-audit': '**/*{ledger,account,balance,journal,settlement,payment,transfer}*',
  'observability': '**/*{telemetry,analytics,sentry,logger,log,tracking}*',
  'safe-code': '**/*.{ts,tsx,js,jsx,mjs,cjs,py,rs,sh,yml,yaml}',
  'safe-tests': '**/*.{test,spec}.{ts,tsx,js,jsx},**/tests/**/*.rs,**/*_test.rs',
  'safe-shipping': '**/.github/**/*',
  'commits-prs': '**/*',
  'rust': '**/*.{rs,toml}',
}
descs = {
  'money-math': 'Decimal/money arithmetic rules for financial apps',
  'security-wallets': 'Secrets, wallets, signing, and API security',
  'orders-funds': 'Order lifecycle and fund-move safety',
  'realtime': 'WebSocket and hot-path realtime architecture',
  'testing': 'Test-first and fintech fixture standards',
  'web-stack': 'Suggested TypeScript/React/Next structure',
  'ledger-audit': 'Ledger honesty, audit trails, idempotency',
  'observability': 'Telemetry and PII redaction',
  'safe-code': 'Anti-malware and supply-chain safe coding rules',
  'safe-tests': 'Honest tests without secrets or greenwash',
  'safe-shipping': 'No unchecked PRs; branch and CI discipline',
  'commits-prs': 'Conventional Commits and PR size/description policy',
  'rust': 'Rust fintech conventions, unsafe, cargo checks',
}
rules = root / '.claude' / 'rules'
out = root / '.cursor' / 'rules'
out.mkdir(parents=True, exist_ok=True)
for name, glob in globs.items():
    src = rules / f'{name}.md'
    if not src.exists():
        continue
    body = re.sub(r'^---\n.*?\n---\n', '', src.read_text(), count=1, flags=re.S).strip()
    (out / f'{name}.mdc').write_text(f"""---
description: {descs[name]}
globs: {glob}
alwaysApply: false
---

{body}
""")
print('Mirrored .cursor/rules/*.mdc')
PY
echo "Done."
