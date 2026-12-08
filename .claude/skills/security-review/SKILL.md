---
name: security-review
description: Review diffs and designs for wallet, signing, secrets, auth, and money-path risks. Use when the user asks for a security review, threat model, or audit of auth/wallet/trading code.
---

# Security review

## Scope

Focus on: credentials, key material, signing surfaces, authz gaps, injection, unsafe retries, PII in logs, open proxies, and custody mistakes.

## Method

1. Identify the trust boundaries (browser, server, wallet, venue, RPC, indexer).
2. Trace one happy path and one failure path for each money/signing action.
3. Check the list below; cite file paths and line-level issues.
4. Severity: **Critical** / **High** / **Medium** / **Low** / **Note**.
5. Propose a concrete fix per finding — no vague “be careful.”

## Checklist

- [ ] No private keys/mnemonics in repo, logs, client storage, or URLs
- [ ] Server secrets not prefixed for public inlining
- [ ] Auth verified server-side before private data or privileged actions
- [ ] External input parsed at boundary
- [ ] Signing limited to intended message types/domains
- [ ] Transfer destinations pinned or explicitly user-confirmed
- [ ] Timeout handling does not double-spend / double-order
- [ ] Admin/upgrade keys and pause switches documented if contracts involved
- [ ] Dependency and script install paths look non-malicious
- [ ] `secret-scan` clean on the diff

## Output format

```markdown
## Summary
## Findings
### [Critical] Title
- Evidence: `path:line`
- Impact:
- Fix:
## Residual risks
## Test plan
```
