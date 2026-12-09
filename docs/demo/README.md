# Local sim walkthrough

Classic casino / iGaming floor UI (cards, chips, marquee, roulette accents).
Frames captured after real settle/rollback scores (no empty board). Demo seats
use distinct win bases so totals differ.

![Walkthrough](./walkthrough.gif)

| Frame | File | What it shows |
| --- | --- | --- |
| 1 | [01-seeded.png](./01-seeded.png) | Pit Royale floor — demo seed, varied totals |
| 2 | [02-leaderboard.png](./02-leaderboard.png) | High Rollers board close-up |
| 3 | [03-after-settle.png](./03-after-settle.png) | EUR settle (+102 pts after FX) |
| 4 | [04-settle-usd.png](./04-settle-usd.png) | USD settle (+42 pts) |
| 5 | [05-after-rollback.png](./05-after-rollback.png) | Void / rollback (−42 pts) |
| 6 | [06-final-board.png](./06-final-board.png) | Final floor overview |

Health: `GET /health` (Postgres/Rabbit/Redis readiness) and `GET /health/live`.

Open the live panel at http://localhost:3000/ after Quick start.
