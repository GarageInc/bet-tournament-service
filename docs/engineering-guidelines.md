# Engineering Guidelines for Agents

Loaded on demand from `AGENTS.md`. Keep this file as the long-form reference; do not paste it back into the always-on agent entrypoint.

**Apply a concept only where it solves a concrete problem. Never add a pattern, abstraction, dependency, or layer merely to follow this guide. A direct implementation is often correct.**

Examples use TypeScript. Translate into the project’s language. Explicit task requirements and established project rules take precedence.

## 1. Make each design choice earn its place

Before introducing a technique, identify the current problem, the simpler alternative, the benefit, the cost, and the evidence that the complexity helps.

Defaults that travel well:

- Prefer explicit data and control flow.
- Keep related behavior together.
- Make ownership and side effects visible.
- Represent real constraints in names, types, and runtime checks.
- Verify observable behavior at the boundary where it matters.

Builders, DI containers, plugin systems, generic repositories, caching, lazy loading, and automatic retries need a specific reason. None is a baseline requirement.

## 2. Understand the existing path before changing it

Read project instructions, docs, callers, implementation, and tests. Trace input → validation → transform → state → effects → result → cleanup. State important assumptions before implementing. Match surrounding style.

## 3. Name things by their role and behavior

| What | Convention | Example |
| --- | --- | --- |
| Operation | Verb for effect | `loadDraft`, `validateInput` |
| Data / state | Noun for meaning | `pendingRequest`, `retryDelayMs` |
| Boolean | Question form | `isExpired`, `canRetry` |
| Conversion | Destination | `toJson`, `parseConfig` |
| Units | Include units | `timeoutSeconds`, `sizeBytes` |
| Identifier | Entity it identifies | `workspaceId`, `requestId` |

Use domain words consistently. Short names for short scopes; descriptive names across async boundaries. Avoid empty suffixes (`Manager`, `Helper`, `Service`) unless they name a real responsibility.

## 4. Formatting and control flow

Let the formatter settle style. Prefer early returns. Use `const` until reassignment is needed. Extract a function when it names a meaningful operation or centralizes an invariant — not to meet a line limit.

## 5. Organize around responsibilities

Keep code together when it changes for the same reason. Separate when ownership, contracts, side effects, or dependencies differ. Useful separations: business decisions vs HTTP; transforms vs I/O; state ownership vs storage. These can be functions in one file — folders and interfaces are optional.

## 6. Types express useful constraints

Use discriminated unions for multi-state data. Validate untrusted input at the boundary (JSON, env, chain payloads, user input). Distinguish absence from valid falsy values. Localize casts at the boundary that needs them.

## 7. Call sites that are hard to misuse

Essential args obvious; options objects for several optionals; no unlabeled boolean piles; one stable return contract. Make mutation, ownership transfer, and I/O visible.

## 8. Configuration

Normalize once at an entry point. Use nullish defaults when `0` / `false` / `""` are meaningful. Add an option only for a supported variation.

## 9. Compose when there is a real sequence

Pipelines/middleware earn their place when independent steps repeatedly wrap the same operation. Otherwise use a direct call sequence.

## 10. State ownership

Know who creates, mutates, and shares each mutable value. Prefer operation-local state. Fresh mutable initial state per owner — never share a module-level mutable collection as “defaults.”

## 11. Async as a lifecycle

Initialize before exposing dependent operations. Await work or hand it to an owner. Propagate cancellation. Release resources in `finally`. Define what `stop` means (no new work vs abort in-flight vs wait for completion).

## 12. Ordering and concurrency

Preserve sequence when later work depends on earlier effects. Parallelize only independent work. Bound concurrency on large collections. Keep output order stable when callers depend on it.

## 13. Failure is part of the contract

Distinguish invalid input, precondition bugs, external rejection, transport failure, timeout, and cancellation. Catch only when you can recover, translate, or add useful context. Document partial effects — exceptions do not undo completed I/O.

**Timeouts** bound waiting; they do not stop work unless connected to cancellation.

**Retries** only for plausibly transient, safe-to-repeat failures. Bound attempts; make backoff cancelable; never auto-retry ambiguous money or signing side effects.

## 14. Persistence

Define load/missing/write/delete/conflict semantics before wrapping storage. Migrations when persisted shapes change. Expiration needs a clear clock and retention policy.

## 15. Representations and transport

Simple internal model; translate at boundaries. Check HTTP status before treating a body as success. Streams are often single-use — retries must respect that.

## 16. Security at the protecting boundary

Authenticate/authorize before the protected effect. Use established crypto primitives. Keep secrets out of logs, URLs, fixtures, and error messages shown to users. For financial/web3 specifics see `.claude/rules/security-wallets.md` and `.claude/rules/money-math.md`.

## 17. Portability and extension

Adapters only when multiple environments are actually supported. Extension points only when multiple real behaviors must vary independently.

## 18. Optimize what matters

Correct first. Optimize repeated work, avoidable I/O, unbounded allocation, or a measured hot path. Each optimization must preserve semantics.

## 19. Document what callers cannot guess

Assumptions, units, defaults, mutation, I/O, errors, cancellation, partial completion. Comments explain *why*, not what the code already says.

## 20. Test the promises

Prefer observable behavior over private structure. Bug fix = failing test first. Cover defaults, boundaries, ordering, failure, and important non-events (no double submit, no stale overwrite).

## 21. Reproducible verification

Use the project’s formatter, typechecker, tests, and build. Run from the correct directory. Report what passed, what was skipped, and what remains.

## 22. Smallest useful form

Complexity should match the problem. Before finishing, answer: What requirement did this satisfy? What had to stay true? Are ownership, side effects, and failure clear? Would a simpler design preserve the same guarantees?

**Success is a change whose complexity matches the problem.**
