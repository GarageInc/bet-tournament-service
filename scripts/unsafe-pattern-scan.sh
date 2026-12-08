#!/usr/bin/env bash
# Static heuristics for malicious / unsafe patterns (JS/TS + Rust + shell).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

echo "== Unsafe pattern scan in $ROOT =="

python3 <<'PY'
from pathlib import Path
import re
import sys

root = Path('.').resolve()
skip_parts = {
    '.git', 'node_modules', '.bun', 'dist', '.next', 'target',
    'docs', '.claude', '.cursor', '.agents',
}
skip_names = {
    'unsafe-pattern-scan.sh', 'block-dangerous-bash.sh',
    'AGENTS.md', 'CLAUDE.md', 'README.md',
}

# (regex, label, optional suffix filter — None = all text files)
patterns = [
    (r'curl[^|\n]*\|\s*(ba)?sh', 'curl-pipe-shell', None),
    (r'wget[^|\n]*\|\s*(ba)?sh', 'wget-pipe-shell', None),
    (r'NODE_TLS_REJECT_UNAUTHORIZED\s*=\s*0', 'tls-disabled', None),
    (r'child_process\.exec\([^)]*\$\{|execSync\([^)]*\$\{', 'shell-interpolation', None),
    (r'new Function\s*\(|\beval\s*\(', 'eval-function', None),
    (r'dangerouslySetInnerHTML\s*:\s*\{\s*__html:\s*[^}]+\+', 'xss-html-concat', None),
    (r'"postinstall"\s*:\s*"[^"]*(curl|wget|https?://)', 'postinstall-remote', None),
    # Rust
    (r'danger_accept_invalid_certs\s*\(\s*true\s*\)', 'rust-tls-insecure', {'.rs'}),
    (r'SSL_VERIFY_NONE|ssl_verify_mode\(.*NONE', 'rust-ssl-verify-none', {'.rs'}),
    (r'Command::new\s*\(\s*["\'](?:ba)?sh["\']\s*\)', 'rust-shell-command', {'.rs'}),
    (r'\.arg\s*\(\s*["\']-[c]["\']\s*\)', 'rust-shell-c-flag', {'.rs'}),
    (r'mem::transmute\s*[!<]', 'rust-transmute', {'.rs'}),
    (r'#\[allow\(unsafe_code\)\]|#!\[allow\(unsafe_code\)\]', 'rust-allow-unsafe-code', {'.rs'}),
    (r'reqwest::get\s*\(\s*&?format!\s*\(', 'rust-format-url', {'.rs'}),
    # build.rs / Cargo supply chain heuristics in .rs build scripts and toml
    (r'Command::new\s*\([^\)]*\).*(curl|wget)|std::process::Command.*https?://', 'rust-build-remote-exec', {'.rs'}),
    (r'git\s*=\s*"http://', 'cargo-http-git-dep', {'.toml'}),
]

fail = False
files = []
for path in root.rglob('*'):
    if not path.is_file():
        continue
    if any(p in skip_parts for p in path.parts):
        continue
    if path.name in skip_names:
        continue
    if path.suffix.lower() in {'.png', '.jpg', '.jpeg', '.webp', '.gif', '.woff', '.woff2', '.ico', '.rlib', '.rmeta'}:
        continue
    files.append(path)

for pat, label, suffixes in patterns:
    rx = re.compile(pat)
    hits = []
    for path in files:
        if suffixes is not None and path.suffix.lower() not in suffixes:
            # also allow build.rs named file for .rs patterns
            if not (path.name == 'build.rs' and '.rs' in suffixes):
                if path.suffix.lower() not in suffixes and not (
                    path.name == 'Cargo.toml' and suffixes == {'.toml'}
                ):
                    continue
        try:
            text = path.read_text(encoding='utf-8', errors='ignore')
        except OSError:
            continue
        for i, line in enumerate(text.splitlines(), 1):
            if rx.search(line):
                hits.append(f'{path}:{i}:{line.strip()[:200]}')
    if hits:
        fail = True
        print(f'MATCH ({label}):')
        print('\n'.join(hits))

if fail:
    print('FAIL: unsafe patterns detected — review before merge')
    sys.exit(1)
print('OK: no high-signal unsafe patterns found')
sys.exit(0)
PY
