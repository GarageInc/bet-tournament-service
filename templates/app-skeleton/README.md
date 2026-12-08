# App skeleton (optional)

Suggested layout for a TypeScript web trading / fintech app. Copy into your real `src/` when scaffolding.

```
src/
  app/         # routes only
  features/    # vertical slices; export public API from index.ts
  core/        # decimal, http, exchange adapters — no React
  shared/      # UI primitives, hooks
  test/        # fixtures + helpers
```

See `.claude/rules/web-stack.md` for import rules.
