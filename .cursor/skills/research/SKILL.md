---
name: research
description: Multi-source investigation for markets, protocols, competitors, or tech choices; synthesizes a narrative report. Use when the user asks to research, compare options, survey an industry, or deep-dive a topic.
---

# Research

Coordinate thorough research. Prefer spawning parallel subagents when available; otherwise research directly with the same structure.

## Process

1. Clarify only if ambiguity would change the research plan.
2. Pick a short title (3–6 words, sentence case) and create:
   - `research_notes/<title>/`
   - `reports/`
3. Decompose into MECE subtopics (default **3** researchers; more for large landscapes).
4. Investigate each subtopic; save notes to `research_notes/<title>/<topic>.md`.
5. Optionally one follow-up round for gaps only.
6. Write `reports/<title>.md` and deliver it.

## Subtopic prompt template

```
Research {narrow topic}.

Objective: {what the notes must cover}
Key questions:
- ...
Suggested sources: primary docs, specs, dashboards, filings, reputable analysis
Constraints: {time range, geography, chain, risk appetite}
Save notes to {abs}/research_notes/{title}/{topic}.md
```

## Source quality

- Prefer primary sources (docs, whitepapers, audits, on-chain data, RFCs).
- Label claims: **fact** / **estimate** / **opinion**.
- Date every time-sensitive claim. Markets and protocols change.
- For crypto: cite chain, contract address when relevant; note audit status without treating audits as guarantees.
- Never paste secrets, private keys, or non-public credentials into notes.

## Report shape

```markdown
# {Title}

## Executive summary
## Findings
## Comparison / options (if applicable)
## Risks and unknowns
## Recommendation
## Sources
```

Keep the coordinator context clean: notes on disk, report as the user deliverable.
