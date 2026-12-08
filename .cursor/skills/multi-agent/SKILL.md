---
name: multi-agent
description: Coordinate parallel exploration and implementation for large agent-driven tasks. Use when the user asks for multi-agent, parallel agents, swarm, or when a task spans many files/domains.
---

# Multi-agent coordination

Keep the **main thread** for decisions and final implementation. Use subagents for search, reading, and isolated research.

## Pattern

1. **Decompose** into independent workstreams (e.g. “find call sites”, “read venue docs”, “draft test plan”).
2. **Spawn in parallel** with narrow prompts and absolute paths for outputs.
3. **Synthesize** in the main thread before editing.
4. **Single writer** for a given file set — avoid two agents editing the same files.
5. Money/signing paths: one agent implements; another may review via `security-review` / `pr-review` after.

## Prompt quality

Each subagent gets: objective, key questions, constraints, where to write notes, and “do not implement unless told.”

## Anti-patterns

- Dumping the whole repo task into one subagent.
- Parallel edits to the same module.
- Trusting a subagent’s “done” without running checks in the main thread.
