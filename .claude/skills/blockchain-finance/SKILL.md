---
name: blockchain-finance
description: Domain patterns for web3, DeFi, trading UIs, wallets, and financial backends. Use when building or reviewing chain integrations, swaps, order books, custody flows, or fintech product behavior.
---

# Blockchain & finance patterns

## Architecture defaults

- **Adapters over SDKs:** features talk to `core/` facades; vendor imports stay inside one module so swaps are one-file changes.
- **Normalize early:** raw chain/venue payloads → zod (or equivalent) → app types. UI never sees raw vendor shapes.
- **Decimals:** work in integer minor units or a decimal type; convert at edges.
- **Idempotency:** client intent ids for orders; tx hash + nonce awareness for chain sends.
- **Status truth:** chain/venue is authority; optimistic UI must reconcile and roll back.

## Custody models (name which one you are building)

| Model | Implication |
| --- | --- |
| Non-custodial (user wallet) | App proposes; user signs; never hold keys |
| Embedded wallet (MPC/AA) | Treat vendor as sensitive; wipe sessions; limit message types |
| Custodial | Server signing is a vault — audit, HSM/KMS, dual control |

## Common product surfaces

- **Spot swap:** quote freshness, slippage, price impact review, allowance/approve steps, unknown-status handling.
- **Perps / orders:** cloid, margin checks, leverage confirmations, no blind retry.
- **Transfers / bridges:** pin contracts; show exact amount/destination; receipt for in-doubt sends.
- **Read paths:** indexers can lag — don’t size sells solely from a stale list without a chain read when it matters.

## Threats to design for

- Quoting/oracle manipulation and stale quotes
- Allowance infinite-approve footguns
- Phishing typed-data / wrong chain id
- Reorgs and dropped transactions
- Admin key compromise and upgrade rugs
- RPC lying or truncating logs

## When implementing

Read `money-math`, `orders-funds`, `security-wallets`, `realtime`. Prefer `implement` for the coding loop and `security-review` before merge on signing paths. For Rust crates (on-chain programs, indexers, settlement), also use the `rust` skill and `.claude/rules/rust.md`.
