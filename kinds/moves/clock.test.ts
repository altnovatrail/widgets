// A road whose log tells the time of day and draws the gap, with letters at its ends or none, and
// with one of the two setting out late:
// what a scene of it may say and what it may not, the part of what a minute did, and the hours the
// solver proves, which neither the clock nor the drawing changes.
import { Ajv2020 } from "ajv/dist/2020.js";
import { expect, test } from "vitest";
import { proofJson, prove } from "../../cores/search.ts";
import { moves } from "./index.ts";
import { parts } from "./parts.ts";
import { type Road, widestGap } from "./road.ts";
import type { RoadScene } from "./scene.ts";
import { movesSchema } from "./schema.ts";

const road = (more: object = {}) => ({
  road: {
    length: 480,
    unit: "km",
    movers: [
      { id: "tractor", picture: "tractor", at: 0, speed: 40, goes: "right" },
      { id: "bus", picture: "bus", at: 480, speed: 80, goes: "left", waits: 3 },
    ],
    ...more,
  },
  moves: ["minute"],
  goal: { meet: true },
});
const read = (input: unknown) => {
  const r = moves.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene as RoadScene;
};
const valid = new Ajv2020({ strict: true, strictTypes: false, allErrors: true }).compile(
  movesSchema(),
);

test("a clock and the gap drawn are read, none and not where the scene is silent", () => {
  const { clock, gap } = read(road({ clock: 0, gap: true }));
  expect([clock, gap]).toEqual([0, true]);
  const plain = read(road());
  expect([plain.clock, plain.gap, plain.letters]).toEqual([null, false, []]);
});

test("the schema and the kind refuse the same hours, words and letters", () => {
  const cases: [object, boolean][] = [
    [{ clock: 23 }, true],
    [{ clock: 24 }, false],
    [{ clock: -1 }, false],
    [{ clock: 6.5 }, false],
    [{ gap: false }, true],
    [{ gap: 1 }, false],
    [{ letters: ["A", "B"] }, true],
    [{ letters: ["A"] }, false],
    [{ letters: ["A", "A"] }, false],
    [{ letters: ["A", "BC"] }, false],
  ];
  for (const [more, takes] of cases) {
    expect(valid(road(more)), JSON.stringify(more)).toBe(takes);
    expect(moves.read(road(more)).ok, JSON.stringify(more)).toBe(takes);
  }
});

test("neither changes what the solver proves", () => {
  const proof = (more: object) => proofJson(prove(moves, road(more) as never, "0"));
  expect(proof({ clock: 6, gap: true })).toEqual(proof({}));
  expect(proof({})).toMatchObject({ key: 6 });
});

test("what a minute did to the gap is a part a step can hide, where the gap is drawn", () => {
  const ids = (input: unknown, hidden: readonly string[] = []) =>
    parts(read(input), hidden).map(({ id }) => id);
  expect(ids(road({ gap: true }))).toContain("change");
  expect(ids(road({ gap: true }), ["change"])).not.toContain("change");
  expect(ids(road())).not.toContain("change");
});

test("the widest gap is the widest of every minute the road runs to", () => {
  expect(widestGap(read(road()).road)).toBe(480);
  const after: Road = {
    length: 420,
    movers: [
      { id: "a", picture: "lorry", name: null, at: 0, speed: 60, goes: "right", waits: 0 },
      { id: "b", picture: "car", name: null, at: 0, speed: 90, goes: "right", waits: 2 },
    ],
  };
  expect(widestGap(after)).toBe(120);
});
