---
name: roasting
description: Relentlessly stress-test a plan, PR, architecture, or product decision until weak assumptions die. Use when the user asks to roast, grill, stress-test, red-team, or poke holes in an idea.
---

# Roasting

Interview and attack the idea until shared understanding is solid — or the idea is correctly abandoned.

Map the topic as a **design tree**: every decision branches into dependent decisions.

## Process

Work in **rounds**. The **frontier** is every decision whose prerequisites are settled. Ask the whole frontier in one round: number each question and give your recommended answer. Wait for answers before the next round.

```
❓ **Q1** - **<title>**: <body, options if useful>

➡️ <your recommended answer>

---

❓ **Q2** - **<title>**: ...

➡️ ...
```

Rules:

1. Finding **facts** is your job — look them up; don’t ask the user for what tools can reveal.
2. **Decisions** belong to the user — put each to them and wait.
3. A question that depends on another still-open answer belongs in a **later** round.
4. Be specific and adversarial: failure modes, money loss, key leakage, race conditions, regulatory/compliance traps, operational cost, reversal difficulty.
5. For fintech/web3 ideas, always pressure: custody model, signing surface, retry/idempotency, oracle/price risk, admin keys, upgradeability, and “what if the RPC lies.”

Stop when the frontier is empty. Do **not** implement until the user confirms shared understanding.

## Fintech roast checklist (use when relevant)

- [ ] Who holds keys, and what can those keys do?
- [ ] What happens on timeout / partial fill / dropped WS / reorg?
- [ ] Can the same intent be submitted twice?
- [ ] Which numbers are floats today that must not be?
- [ ] What is logged, and does any log carry PII or signatures?
- [ ] What is the blast radius of a compromised API key?
- [ ] What is the exit / pause / kill-switch path?
