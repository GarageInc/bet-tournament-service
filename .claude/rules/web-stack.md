---
paths:
  - "**/package.json"
  - "**/*.{tsx,jsx}"
  - "**/app/**"
  - "**/pages/**"
  - "**/src/**"
---

# Suggested web stack conventions

Not a lock — ask before adding alternatives.

| Concern | Prefer |
| --- | --- |
| Language | TypeScript `strict` |
| Web app | Next.js App Router or Vite + React |
| Server state | TanStack Query |
| Hot client state | Vanilla store + selectors (Zustand vanilla / equivalent) |
| Validation | Zod (or equivalent) at boundaries |
| Styling | Existing design system; semantic tokens, no raw hex sprawl |
| Lists | Virtualize long books/tapes |
| Money | Shared decimal module |
| Chain | viem / ethers / Solana kit **behind adapters** |

## Structure (adapt names to the app)

```
src/
  app/        # routes only — thin composition
  features/   # vertical slices; public API via index.ts
  core/       # framework-agnostic domain (decimal, exchange, http)
  shared/     # UI primitives, hooks
  test/       # fixtures, helpers
```

### Import rules

- `app` → `features` (public API), `shared`, `core`
- `features/A` → `core`, `shared`, other features **only via index**
- `core` → no React, no features
- Vendor SDKs (wallets, chains, analytics) import only inside their adapter

## React / Next habits

- RSC by default; `'use client'` at leaf panels.
- Error boundaries per panel so one failure doesn’t kill the page.
- No `useEffect` for derived state — derive in selectors.
- Named exports except framework route files.
- No `any` on money/signing paths; parse external data.