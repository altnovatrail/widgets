// The lesson of remainders of grade 3 on the stage, worked out in Node at a phone's sheet and an
// iPad's: the sign that the fork's row goes on, which no goal of it tells, and the row that stands
// still from the key to the fork's last step; every part a step takes a tap on wide enough for a
// finger; the twelve prints, a whole part a line on a phone; and the answer shown on the row where
// the panel has no options.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { line } from "../../kinds/line/index.ts";
import type { Scene } from "../../kinds/line/kind.ts";
import type { PatternOptions } from "../../kinds/line/pattern.ts";
import { layout, TARGET, turns } from "./layout.ts";
import { goesOn, picture, stageParts } from "./picture.ts";
import { answerOf, laysAnswer, ruleLaid } from "./rule.ts";

const PHONE = 298;
const WIDE = 630;
const WIDTHS = [PHONE, 390, WIDE];

const sceneOf = (name: string): Scene => {
  const read = line.read(
    (
      JSON.parse(
        readFileSync(
          new URL(`../../kinds/line/vectors/remainders-3-${name}.json`, import.meta.url),
          "utf8",
        ),
      ) as { scene: unknown }
    ).scene,
  );
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return read.scene;
};
const laidOf = (scene: Scene, width: number, hidden: readonly string[] = []) =>
  layout(scene.line, width, false, false, false, hidden, goesOn(scene));
const partsOf = (scene: Scene, width: number, hidden: readonly string[] = []) =>
  new Map(
    stageParts(picture(scene, line.start(scene), hidden), laidOf(scene, width, hidden), "en").map(
      (part) => [part.id, part],
    ),
  );
const numbered = (to: number) => Array.from({ length: to }, (_, i) => String(i + 1));

describe("the row of the key and the fork", () => {
  test("goes on past its last place on every scene, the fork's by the line's own word", () => {
    for (const name of ["riddle", "box", "key", "fork", "fork-answer", "fork-next"]) {
      const scene = sceneOf(name);
      expect(picture(scene, line.start(scene)).goesOn, name).toBe(true);
      for (const width of WIDTHS) {
        const l = laidOf(scene, width);
        const last = (l.spots.at(-1)?.at.x ?? 0) + l.thing / 2;
        expect(l.onward?.x, name).toBeGreaterThan(last);
        expect(l.onward?.x, name).toBeLessThan(width);
      }
    }
    const fork = sceneOf("fork");
    expect(goesOn({ ...fork, line: { ...fork.line, goesOn: false } })).toBe(false);
  });

  test("moves no place from the key's first step to the fork's last, nor in the last stage", () => {
    for (const width of WIDTHS) {
      const boxes = (name: string, count: number, hidden: readonly string[] = []) => {
        const laid = partsOf(sceneOf(name), width, hidden);
        return numbered(count).map((id) => laid.get(id)?.box);
      };
      const first = boxes("key", 10, ["box"]);
      expect(boxes("key", 10)).toEqual(first);
      expect(boxes("fork", 10, ["box"])).toEqual(first);
      expect(boxes("fork-next", 10)).toEqual(first);
      expect(boxes("box", 8, ["box"])).toEqual(boxes("box", 8));
      expect(boxes("riddle", 8)).toEqual(boxes("box", 8));
    }
  });

  test("takes a tap on each place and each option of a step", () => {
    const options = ["apple", "banana", "kiwi", "lemon", "pear"].map((id) => `box-${id}`);
    const numbers = [2, 37, 38, 39, 50].map((n) => `box-n${n}`);
    for (const width of WIDTHS) {
      for (const [name, ids] of [
        ["key", [...numbered(10), ...options]],
        ["fork-next", options],
        ["riddle", numbers],
        ["box", [...numbered(8), ...numbers]],
      ] as const) {
        const laid = partsOf(sceneOf(name), width);
        for (const id of ids) {
          const box = laid.get(id)?.box;
          const least = Math.min(box?.width ?? 0, box?.height ?? 0);
          expect(least, `${name} ${id} at ${width}`).toBeGreaterThanOrEqual(TARGET);
        }
      }
    }
  });
});

describe("the prints, two parts of six", () => {
  const prints = sceneOf("animal-prints");

  test("lie a whole part a line on a phone, the sign after the last, and in one line on an iPad", () => {
    const l = laidOf(prints, PHONE);
    expect(l.lines?.rows).toEqual([
      [0, 5],
      [6, 11],
    ]);
    // Place 7, the part over again, stands under place 1.
    expect(l.spots[6]?.at.x).toBe(l.spots[0]?.at.x);
    expect(l.onward?.y).toBe(l.spots[11]?.at.y);
    expect(l.onward?.x).toBeGreaterThan((l.spots[11]?.at.x ?? 0) + l.thing / 2);
    expect(l.onward?.x).toBeLessThan(PHONE - 4);
    expect(l.thing).toBeGreaterThan(TARGET);
    for (const id of numbered(12)) {
      expect(partsOf(prints, PHONE).get(id)?.box.width, id).toBeGreaterThanOrEqual(TARGET);
    }
    expect(laidOf(prints, WIDE).lines).toBeUndefined();
  });

  test("turn ten a line where a line of ten cuts no copy, or the row repeats no part", () => {
    const row = (ids: readonly string[], more: object = {}) => {
      const things = Object.fromEntries(
        [...new Set(ids)].map((id) => [
          id,
          /^c/.test(id) ? { card: Number(id.slice(1)) } : { picture: id },
        ]),
      );
      const read = line.read({
        line: { places: ids.length, first: 1, numbers: "none", things, holds: ids, ...more },
        operations: {},
      });
      if (!read.ok) throw new Error(JSON.stringify(read.errors));
      return read.scene.line;
    };
    const rows = (of: Scene["line"]) =>
      layout(of, PHONE, false, false, false, [], true).lines?.rows.map(([, last]) => last + 1);
    const times = (part: readonly string[], n: number) => Array(n).fill(part).flat();
    expect(rows(row(times(["fox", "owl", "duck", "bear", "frog"], 3)))).toEqual([10, 15]);
    expect(rows(row(times(["fox", "owl", "duck", "bear"], 3)))).toEqual([8, 12]);
    expect(rows(row(times(["fox", "owl", "duck"], 4)))).toEqual([9, 12]);
    expect(rows(row(Array.from({ length: 12 }, (_, i) => `c${i + 1}`)))).toEqual([10, 12]);
    // From its first place on, whatever its number: place 0 stands before no tens.
    expect(
      rows(row(times(["fox", "owl", "duck", "fox", "bear", "frog"], 2), { first: 0 })),
    ).toEqual([6, 12]);
    // A row that ends where it is drawn keeps its tens, and one with numbers its one line.
    const twelve = row(times(["fox", "owl", "duck", "fox", "bear", "frog"], 2));
    expect(turns(twelve, PHONE)).toBe(false);
    expect(turns(twelve, PHONE, true)).toBe(true);
    expect(layout(twelve, 240).lines?.rows[0]).toEqual([0, 9]);
    expect(turns({ ...twelve, numbers: "front" }, PHONE, true)).toBe(false);
  });
});

describe("the answer shown with no options", () => {
  test("frames the first place that gives the thing asked", () => {
    for (const [name, place] of [
      ["album-stamps", 2],
      ["animal-prints", 6],
    ] as const) {
      const scene = sceneOf(name);
      const goal = scene.goal?.options as PatternOptions;
      expect(laysAnswer(scene.line, goal)).toBe(true);
      const answer = answerOf(scene.line, goal, line.start(scene));
      expect(answer.places).toMatchObject([{ place, right: true }]);
      const l = laidOf(scene, PHONE);
      const laid = ruleLaid(picture(scene, line.start(scene)), l, [], answer);
      expect(laid.things).toEqual([]);
      expect(laid.frames).toHaveLength(1);
    }
    // With options the answer is the option, and no place of the row.
    const key = sceneOf("key");
    const answer = answerOf(key.line, key.goal?.options as PatternOptions, line.start(key));
    expect(answer).toMatchObject({ places: [], box: ["lemon"] });
  });
});
