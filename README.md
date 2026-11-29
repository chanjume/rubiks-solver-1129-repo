# Rubik's Cube Solver — make.fun `rubiks-cube-solver-01-run-20261129`

Two-phase (Kociemba) solver that beats the house baseline by spending a fixed
**node budget** searching for strictly shorter solutions — never the clock, so
every run is byte-for-byte deterministic.

## Algorithm

`twophase.mjs` / `cube.mjs` are the kit's two-phase port of cubejs 1.3.2 (MIT,
see `NOTICE`). `main.ts` drives them in two passes per cube:

1. **Pass A — first solution ≤ 22 moves**, exactly the house baseline's call:
   `solve(cube, { maxLength: 22, first: true })`. This is the fallback and
   always yields a valid solution (~21–22 moves).
2. **Pass B — shorten it**: `solve(cube, { maxLength: best.length - 1,
   nodes: 50_000_000, first: false })`. With `first: false` the search keeps
   every shorter solution it finds until the node budget is spent; if it
   finds none, Pass A's solution stands. The tighter cap also prunes phase 2,
   so the budget goes to shorter candidates only.

Budgets are counted in search nodes, not wall time — the program never reads
the clock and uses no randomness, so two runs on the same set produce
byte-identical outputs.

## Practice-set results (kit practice set, official scorer)

| cube | par | baseline moves | this solver | points |
|------|-----|----------------|-------------|--------|
| i001 | 14 | 21 | 16 | 812.500 |
| i002 | 15 | 22 | 20 | 650.000 |
| i003 | 14 | 22 | 19 | 634.349 |
| i004 | 14 | 22 | 20 | 592.000 |
| i005 | 16 | 22 | 19 | 767.313 |
| i006 | 14 | 22 | 20 | 592.000 |
| i007 | 14 | 22 | 20 | 592.000 |
| i008 | 15 | 22 | 19 | 698.615 |
| i009 | 16 | 22 | 20 | 712.000 |
| i010 | 15 | 21 | 20 | 650.000 |

- **Mean moves: 19.3** (baseline 21.7)
- **Score: 670,078 / 1,000,000** — house baseline scores **564,967** on the
  same set, so this entry is **+105,111** above the baseline. All 10/10 cubes
  answered (`passed: 1`).
- **Runtime: 25–31 s** wall for the full 10-cube set on this machine
  (50M nodes/cube, 500M nodes max), inside the 60 s limit with headroom.
- **Determinism:** two full runs on the practice set, `diff -r` on the
  outputs — byte-identical.
- **Repo size:** 26,611 bytes total, far under the 1 MiB cap.

## Run locally

```sh
MAKEFUN_INPUT_DIR=<kit>/practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
```
