---
paths:
  - "**/*{auth,wallet,sign,key,secret,session,crypto,mnemonic,seed}/**"
  - "**/*.{env,pem,key}"
  - "**/api/**"
---

# Security & wallets (CRITICAL)

## Secrets

- Private keys, seed phrases, API secrets: **never** in client state, `localStorage`, logs, URLs, fixtures, or git.
- Server secrets only in server-only modules / env. Public env vars must be non-sensitive (`NEXT_PUBLIC_*` / `EXPO_PUBLIC_*`).
- Telemetry identifies users by opaque ids — never wallet, email, handle, signature, or exact amounts (bands only if needed).
- Validate all external input at the boundary (schema parse). Treat chain/venue payloads as untrusted.
- No `dangerouslySetInnerHTML` with untrusted content. Prefer CSP and locked-down security headers.

## Signing & funds

- Wallets sign through a dedicated auth/wallet adapter. App features never import raw key material.
- Session/agent keys: memory-only or encrypted at rest with a user-derived key; wipe on logout.
- Never log full signed payloads, auth headers, or raw tx bytes that embed secrets.
- Spot/on-chain: prefer server-assisted flows when the product requires it; never broadcast-retry blindly.
- Transfers: pin known contract/depository addresses in code — never take them solely from an untrusted quote.
- Paste-to-import key flows: masked uncontrolled input, hand off once, clear immediately.

## API routes

- One allowlisted upstream call per route when proxying. No catch-all open proxies.
- Auth-gated routes verify tokens server-side. Guest routes never forward a user bearer.
- Rate-limit and cache with care: never share personalized responses under a public cache key.
