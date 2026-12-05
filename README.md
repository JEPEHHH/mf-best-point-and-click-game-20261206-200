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
