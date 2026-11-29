// main.ts — entry point for the rubiks-cube-solver-01-run-20261129 entry.
//
// Reads every instance under the input directory (default /input), solves it
// with the two-phase solver in solver.ts, and writes
// /output/<id>/solution.txt for each one.
//
// The whole set shares one deterministic, work-counted node budget: each cube
// gets a fair share, and nodes a cube does not use (because it reached a
// near-optimal solution early) roll over to the cubes after it. No clock, no
// environment value and no randomness influence the output, so two runs on
// the same set write identical bytes.

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fromFacelets, moveName, solveCube, solveFirst } from './solver.ts';

// Total search nodes for the whole set of 10 cubes. Tuned so the run stays
// well inside the 60-second wall on one CPU while still searching deep enough
// to beat the house baseline's first-solution-of-22: at 20M nodes a cube the
// search runs about 2.5 s locally, so the whole set takes roughly 25 s
// including table building, and even a twice-slower grader CPU stays safe.
// (Measured on the practice set: 3M nodes/cube scores 634k, 10M scores 654k,
// 20M scores 658k, 30M scores 662k — the gains flatten fast, so extra budget
// buys little and mostly buys timeout risk.)
const TOTAL_NODES = 200000000;
// Stop searching a cube once a solution this short is found: 15 moves scores
// at least 897 of 1000 on every practice cube, and the nodes are worth more
// on the cubes still above it.
const EARLY_EXIT = 15;

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const ids = readdirSync(I).sort();
const fairShare = Math.floor(TOTAL_NODES / ids.length);
let leftover = 0;
for (const id of ids) {
  const cube = fromFacelets(readFileSync(join(I, id, 'cube.txt'), 'utf8').trim());
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);
  const allowance = fairShare + leftover;
  const { moves, nodes } = solveCube(cube, allowance, EARLY_EXIT);
  leftover = allowance - nodes;
  let final = moves;
  if (final === null) final = solveFirst(cube).moves ?? [];
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), final.map(moveName).join(' ') + '\n');
}
