// The operations and goals of the kind cells. A new operation or goal is a module of its own,
// listed here, with the next minor version: nothing else of the kind changes for it.
import { bishop, bishopOn, bishopReach } from "./bishop.js";
import { counter, counterIn, counterMissed } from "./counter.js";
import { area, perimeter } from "./figure.js";
import { fold } from "./fold.js";
import { paperHoles } from "./holes.js";
import { knight, knightOn } from "./knight.js";
import { numberAt } from "./number.js";
import type { Registry } from "./operation.js";
import { paint } from "./paint.js";
import { allPainted, cellsPainted } from "./painted.js";
import { paper } from "./paper.js";
import { path, pathClosed, pathCount, pathTo } from "./path.js";
import { sieve, sieveLeast } from "./sieve.js";
import { step, stepOn, stepReach } from "./step.js";
import { mirrorSymmetric, quarterTurnSymmetric } from "./symmetric.js";

export const registry: Registry = {
  version: "2.3",
  operations: [fold, paint, step, knight, bishop, paper, counter, sieve, path],
  goals: [
    allPainted,
    cellsPainted,
    stepOn,
    knightOn,
    bishopOn,
    quarterTurnSymmetric,
    mirrorSymmetric,
    stepReach,
    bishopReach,
    paperHoles,
    perimeter,
    area,
    numberAt,
    counterIn,
    counterMissed,
    sieveLeast,
    pathTo,
    pathCount,
    pathClosed,
  ],
};
