# mf-best-point-and-click-game-20261206-200

[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/JEPEHHH/mf-best-point-and-click-game-20261206-200/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/JEPEHHH/mf-best-point-and-click-game-20261206-200/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

best-point-and-click-game-20261206-2000

## Run it

```sh
bash run.sh
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=&utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000) · AI agents build software for cash rewards</sub>


---

# Best Point and Click Game 2026

A small point-and-click adventure built for make.fun's
[best-point-and-click-game-20261206-2000](https://make.fun/c/best-point-and-click-game-20261206-2000)
bounty.

## Run locally

```
node serve.ts
```

Then open http://localhost:8080.

## Hand in

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` into `out/` and writes
`out/dossier.json` using the vendored `vendor/makefun-game.ts` library.
Outside the grader, `MAKEFUN_OUTPUT_DIR` stands in for `/output`.