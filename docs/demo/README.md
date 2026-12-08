# Local sim walkthrough

All frames captured after seeding real settle/rollback scores (no empty board).
Demo seats use distinct win bases so totals differ (not a flat tie board).

![Walkthrough](./walkthrough.gif)

| Frame | File | What it shows |
| --- | --- | --- |
| 1 | [01-seeded.png](./01-seeded.png) | Demo seed — varied seat totals on the board |
| 2 | [02-leaderboard.png](./02-leaderboard.png) | Leaderboard panel close-up |
| 3 | [03-after-settle.png](./03-after-settle.png) | EUR settle (+95 pts) |
| 4 | [04-settle-usd.png](./04-settle-usd.png) | Another USD settle |
| 5 | [05-after-rollback.png](./05-after-rollback.png) | Rollback (−42 pts) |
| 6 | [06-final-board.png](./06-final-board.png) | Final overview with filled board |

Health: `GET /health` (Postgres/Rabbit/Redis readiness) and `GET /health/live`.

Open the live panel at http://localhost:3000/ after Quick start.
