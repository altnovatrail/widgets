// The operations and goals of the kind cells. A new operation or goal is a module of its own,
// listed here, with the next minor version: nothing else of the kind changes for it.
import { fold } from "./fold.js";
import type { Registry } from "./operation.js";
import { paint } from "./paint.js";
import { allPainted, cellsPainted } from "./painted.js";

export const registry: Registry = {
  version: "1.1",
  operations: [fold, paint],
  goals: [allPainted, cellsPainted],
};
