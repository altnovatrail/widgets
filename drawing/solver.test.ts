// The bar's line of the distance on a key of several numbers read off the scene, with words of the
// test's own: the kinds' tests hold the other keys in their own words.
import { expect, test } from "vitest";
import type { Json } from "../cores/kind.ts";
import type { Answers } from "../shell/widget.ts";
import { distanceLine, type SolverWords } from "./solver.ts";

const said: SolverWords = {
  distance: (n) => `distance ${n}`,
  unreachable: "unreachable",
  counted: (n) => `counted ${n}`,
  noneCounted: "none counted",
  readOff: "read off",
  best: (n) => `best ${n}`,
  metShort: "met short",
  short: "short",
  layered: "layered",
};

const at = (distance: number | null): Answers<Json, Json> => ({
  asks: "values",
  distance,
  nearest: distance,
  next: [],
  best: [],
  layers: [],
});

test("says that numbers read off the scene stand where no move reaches them, and else the distance", () => {
  expect(distanceLine(said, at(null))).toBe(said.readOff);
  expect(distanceLine(said, at(1))).toBe(said.distance(1));
  expect(distanceLine(said, at(0))).toBe(said.distance(0));
});
