// A tower of dice: its reading, and the dots of its lying faces against each die's own.
import { describe, expect, test } from "vitest";
import { solids } from "./index.ts";

const tower = (dice: object[], top: number, more: object = {}) => ({
  tower: { dice, top, ...more },
});
const two = [
  { front: 2, right: 3 },
  { front: 6, right: 4 },
];
const errorsOf = (scene: unknown) => {
  const r = solids.read(scene);
  return r.ok ? [] : r.errors.map((e) => `${e.path}: ${e.message}`);
};

describe("a tower of dice", () => {
  test("is of two to four dice, each two faces side by side, and a top the highest has", () => {
    expect(errorsOf(tower(two, 5))).toEqual([]);
    expect(errorsOf(tower(two.slice(1), 5))).toHaveLength(1);
    expect(errorsOf(tower([...two, ...two, ...two], 5))).toHaveLength(1);
    expect(errorsOf(tower([{ front: 4, right: 4 }, ...two], 5))).toEqual([
      "/tower/dice/0: two faces of a die side by side: not alike, not 7",
    ]);
    // With 6 in front and 4 on the right the top is 5 or 2.
    expect(errorsOf(tower(two, 3))).toEqual([
      "/tower/top: a top the highest die can have beside its front and its right",
    ]);
    expect(errorsOf(tower([{ front: 0 }, ...two], 5)).length).toBeGreaterThan(0);
    expect(errorsOf({ tower: 3 })).toHaveLength(1);
  });

  test("has seven on the lying faces of each die, less its top", () => {
    const scene = {
      ...tower(two, 5, { label: "Mia's" }),
      box: [{ number: 9 }, { number: 14 }],
      goal: { lying: true },
    };
    const r = solids.read(scene);
    expect(r.ok && r.scene.answer).toEqual({
      thing: "9",
      value: 9,
      witness: { dice: 2, top: 5 },
    });
    expect(errorsOf({ ...scene, box: [{ number: 14 }] })).toEqual([
      "/box: a card of the dots on the lying faces, 9",
    ]);
  });

  test("lies alone, and only its goal asks of it", () => {
    expect(errorsOf({ ...tower(two, 5), suppose: true })).toEqual([
      "/suppose: none: the scene lays a tower of dice alone",
    ]);
    const building = { building: { rows: [[1]] }, box: [{ number: 9 }], goal: { lying: true } };
    expect(errorsOf(building)).toEqual([
      ': the member "tower" is missing: the goal lying asks of it',
    ]);
  });
});
