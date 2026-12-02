// The operations and goals of the kind cells. A new operation or goal is a module of its own,
// listed here, with the next minor version: nothing else of the kind changes for it.
import { bishop, bishopOn } from "./bishop.js";
import { fold } from "./fold.js";
import { knight, knightOn } from "./knight.js";
import type { Registry } from "./operation.js";
import { paint } from "./paint.js";
import { allPainted, cellsPainted } from "./painted.js";
import { step, stepOn } from "./step.js";

export const registry: Registry = {
  version: "1.2",
  operations: [fold, paint, step, knight, bishop],
  goals: [allPainted, cellsPainted, stepOn, knightOn, bishopOn],
};
