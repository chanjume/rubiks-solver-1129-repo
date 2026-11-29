// Rubik's Cube solver for make.fun rubiks-cube-solver-01-run-20261129.
//
// Strategy: Kociemba two-phase search (twophase.mjs, ported from cubejs 1.3.2,
// MIT — see NOTICE), driven in two passes per cube, all budgets counted in
// search nodes so the run is byte-for-byte deterministic (no clock, no RNG):
//
//   Pass A — first solution of at most 22 moves, exactly the house baseline's
//            call: solve(cube, { maxLength: 22, first: true }). This always
//            yields a valid solution (~21-22 moves) and is our fallback.
//   Pass B — shorten it: solve(cube, { maxLength: best.length - 1,
//            nodes: NODES_PER_CUBE, first: false }). With first:false the
//            search keeps every phase-1 leaf's phase-2 result that beats the
//            current best, so it returns the shortest solution it can find
//            within the node budget, or null (then Pass A's solution stands).
//
// Why this beats the baseline: the baseline stops at the first solution the
// DFS happens to reach (~21-22 moves). Pass B spends a fixed node budget
// looking for strictly shorter ones. On the practice set Pass B moves the
// mean from 21.7 to 19.3 moves (see README for the measured numbers).
//
// Budget: 50M nodes/cube x 10 cubes = 500M nodes max, ~21.5s on this machine
// for the whole set (initTables included), well inside the 60s wall budget.
// The node counter, not the clock, cuts the search off, so two runs on the
// same set produce byte-identical outputs.

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Fixed node budget per cube for the shortening pass. Deterministic: the
// search stops when the counter is spent, never when a clock says so.
const NODES_PER_CUBE = 50_000_000;

initTables();

for (const id of readdirSync(I).sort()) {
  const cube = Cube.fromFacelets(readFileSync(join(I, id, 'cube.txt'), 'utf8').trim());
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);

  // Pass A: first solution of at most 22 moves (the house baseline's call).
  let best = solve(cube, { maxLength: 22, first: true }).moves;

  if (best === null) {
    // Should not happen (the baseline always finds one), but never leave a
    // cube unanswered: run the full search once with the same node budget.
    best = solve(cube, { maxLength: 22, nodes: NODES_PER_CUBE, first: false }).moves ?? [];
  } else {
    // Pass B: look for a strictly shorter solution within the node budget.
    // The cap best.length - 1 also prunes phase-2: only totals below the
    // incumbent are ever tried, so the budget goes to shorter candidates.
    const shorter = solve(cube, {
      maxLength: best.length - 1,
      nodes: NODES_PER_CUBE,
      first: false,
    });
    if (shorter.moves !== null) best = shorter.moves;
  }

  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), best.map(moveName).join(' ') + '\n');
}
