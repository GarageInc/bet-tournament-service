## Why

<!-- Problem, user impact, or link to issue/design. -->

-

## What

<!-- Approach. Call out anything surprising or deliberately out of scope. -->

-

## Verification

- [ ] Project checks run (typecheck / test / build as applicable)
- [ ] `./scripts/secret-scan.sh`
- [ ] `./scripts/unsafe-pattern-scan.sh`
- [ ] `./scripts/rust-check.sh` (or N/A — no Cargo.toml)
- [ ] `ship-check` / `pr-review` / `unsafe-code-scan` (note findings)

Commands / evidence:

```text

```

## Risk & rollout

- [ ] Touches money / signing / custody
- [ ] Touches secrets, hooks, agent settings, or CI gates
- [ ] Adds or upgrades dependencies
- [ ] Migration / backfill / feature flag / rollback notes:

-

## Docs

- [ ] Owning README / `docs/` updated (or N/A — no behavior change)
- [ ] Backlog updated for unfinished work

## Size

- [ ] One concern only
- [ ] Diff within ~400 meaningful lines **or** split/stacked with reason below

Reason if large:

-

## Notes for reviewers

-
