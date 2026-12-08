---
paths:
  - "**/*{telemetry,analytics,sentry,logger,log,tracking,posthog}/**"
  - "**/instrumentation*.ts"
---

# Observability & PII

- Route diagnostics through a shared logger / analytics facade — not `console.*` on hot paths.
- Identify users with **opaque ids** only in events (never email, wallet, handle, phone, seed, private key).
- Exact monetary amounts: prefer bands or omit on marketing/analytics planes; debugging planes may keep detail only if the product explicitly allows and access is controlled.
- Never log auth headers, full signed payloads, mnemonics, or raw session tokens.
- Breadcrumbs: route/status only — not request bodies.
- Crashes and product analytics may be different vendors; keep one facade so call sites don’t fan out.
- New events go through a typed catalog when the project has one.
