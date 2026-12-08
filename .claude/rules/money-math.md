---
paths:
  - "**/*decimal*"
  - "**/*money*"
  - "**/*price*"
  - "**/*balance*"
  - "**/*order*"
  - "**/*trade*"
  - "**/*pnl*"
  - "**/*fee*"
  - "**/*amount*"
  - "**/*.{ts,tsx,js,jsx,rs}"
  - "**/*{finance,trading,exchange,portfolio,wallet}/**"
---

# Numbers & money (CRITICAL)

- **Never** use floating `number` / `float` / `f32` / `f64` for price, size, notional, fee, PnL, or balance arithmetic.
- Prefer a decimal / fixed-point type (`Decimal`, `Big`, `rust_decimal::Decimal`, fixed-scale integer, or chain-native units as integers).
- Wire format: keep monetary values as **strings** or integers from API → storage. Convert to the decimal type only when doing math.
- `number` is allowed only for: rendering-only chart series, bar percentages, timestamps, counts of items.
- Round to market tick/lot (or token decimals) **before** signing or sending. Rounding direction must be explicit.
- Format for display through a shared formatter — don’t construct `Intl.NumberFormat` in hot render paths without caching.
- Any new money math function needs unit tests including: `0`, dust, max precision, negative PnL, and rounding edges.
- A figure that is only drawn (pushed balance, chart line) must not silently become an order input unless the user typed/picked it.
