# Local sim walkthrough

Captured against a local Nest process (`npm run start:dev`) with Postgres + RabbitMQ from `docker compose`.

![Walkthrough](./walkthrough.gif)

| Frame | File | What it shows |
| --- | --- | --- |
| 1 | [01-empty.png](./01-empty.png) | Empty board, API up |
| 2 | [02-after-settle.png](./02-after-settle.png) | Single settle → points on leaderboard |
| 3 | [03-after-demo.png](./03-after-demo.png) | Seeded demo (9 settles, 1 rollback) |
| 4 | [04-leaderboard.png](./04-leaderboard.png) | Leaderboard panel close-up |
| 5 | [05-settle-again.png](./05-settle-again.png) | Another settle on the active player |
| 6 | [06-after-rollback.png](./06-after-rollback.png) | Rollback removes those points |

Open the live panel at http://localhost:3000/ after Quick start.
