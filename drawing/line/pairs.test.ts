// The arcs over a row joined in pairs: one within the other, each over its two cards with their sum,
// the row still whatever is joined; a pair of other cards clear of those over it; a count of pairs
// supposed; what a tap does; and what a card and an arc say.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { line } from "../../kinds/line/index.ts";
import type { Scene } from "../../kinds/line/kind.ts";
import type { State } from "../../kinds/line/line.ts";
import { pickedSaid } from "./barWords.ts";
import { enterDoes, release } from "./gesture.ts";
import { layout, type Point, placeBox, TARGET } from "./layout.ts";
import { ARC, pairsLaid } from "./pairs.ts";
import { barUnder, picture, stageParts } from "./picture.ts";
import { moveParts, stageMarks } from "./showing.ts";

const WIDTHS = [298, 630];
const vector = (name: string): Scene => {
  const read = line.read(
    (
      JSON.parse(
        readFileSync(
          new URL(`../../kinds/line/vectors/patterns-4-${name}.json`, import.meta.url),
          "utf8",
        ),
      ) as { scene: unknown }
    ).scene,
  );
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return read.scene;
};
const at = (name: string, more: object = {}, width = 298) => {
  const scene = vector(name);
  const state = { ...line.start(scene), ...more } as State;
  const shown = picture(scene, state);
  const l = layout(scene.line, width);
  return { scene, state, shown, l, laid: pairsLaid(shown, l) };
};
const middle = (b: { x: number; y: number; width: number; height: number }): Point => ({
  x: b.x + b.width / 2,
  y: b.y + b.height / 2,
});
const ends = [
  [1, 8],
  [2, 7],
  [3, 6],
  [4, 5],
];

describe("the arcs of the pairs joined", () => {
  test.each(WIDTHS)(
    "lie one within the other over the cards, each with its sum, on %i",
    (width) => {
      const { l, laid, shown } = at("key", { pairs: ends }, width);
      expect(laid.arcs.map(({ text }) => text.text)).toEqual(["29", "29", "29", "29"]);
      expect(new Set(laid.arcs.map(({ id }) => id))).toEqual(
        new Set(["pair-1-8", "pair-2-7", "pair-3-6", "pair-4-5"]),
      );
      const heights = ["pair-4-5", "pair-3-6", "pair-2-7", "pair-1-8"].map(
        (id) => laid.arcs.find((arc) => arc.id === id)?.text.at.y ?? 0,
      );
      for (let i = 1; i < heights.length; i++) {
        expect((heights[i - 1] ?? 0) - (heights[i] ?? 0)).toBeCloseTo(ARC.level);
      }
      const tops = (l.spots[0]?.at.y ?? 0) - l.thing / 2;
      expect((heights[0] ?? 0) + ARC.sum / 2).toBeLessThan(tops);
      expect((heights.at(-1) ?? 0) - ARC.sum / 2).toBeGreaterThanOrEqual(0);
      expect(laid.rings).toEqual([]);
      // Every card still takes a finger, clear of the arcs over it.
      for (let i = 0; i < shown.line.places; i++) {
        const box = placeBox(l, i);
        expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(TARGET);
        expect(box.y).toBeGreaterThan((heights[0] ?? 0) + ARC.sum / 2);
      }
    },
  );

  test("keep the height of a pair whatever is joined beside it", () => {
    const y = (pairs: number[][]) =>
      at("key", { pairs }).laid.arcs.find(({ id }) => id === "pair-2-7")?.text.at.y;
    expect(y([[2, 7]])).toBe(y(ends));
    // The key's wrong states: neighbours joined, or every other card, under two pairs from the ends.
    for (const wrong of [
      [
        [3, 4],
        [5, 6],
      ],
      [
        [3, 5],
        [4, 6],
      ],
    ]) {
      const heights = (pairs: number[][]) =>
        new Map(at("key-join", { pairs }).laid.arcs.map(({ id, text }) => [id, text.at.y]));
      const [laid, right] = [heights([...ends.slice(0, 2), ...wrong]), heights(ends)];
      for (const id of ["pair-1-8", "pair-2-7"]) expect(laid.get(id), id).toBe(right.get(id));
    }
  });

  test("of cards that cross each lie on a level of their own", () => {
    const pairs = [
      [1, 5],
      [2, 6],
      [3, 7],
      [4, 8],
    ];
    const { arcs } = at("key", { pairs }).laid;
    expect(new Set(arcs.map(({ text }) => text.at.y)).size).toBe(4);
    // Of ten cards 4 and 9 joined over 5 and 8 keep over them, with two pairs that cross both.
    const long = at("ten-cards", {
      pairs: [
        [2, 6],
        [3, 7],
        [4, 9],
        [5, 8],
      ],
    }).laid.arcs;
    const top = (id: string) => long.find((arc) => arc.id === id)?.text.at.y ?? Number.NaN;
    expect(top("pair-4-9")).toBeLessThan(top("pair-5-8"));
    const apart = at("key", {
      pairs: [
        [1, 2],
        [7, 8],
      ],
    }).laid.arcs;
    expect(new Set(apart.map(({ text }) => text.at.y)).size).toBe(1);
  });

  test("are none on a row joined in no pairs", () => {
    expect(at("riddle").laid.arcs).toEqual([]);
    expect(at("hundred").laid).toEqual({ arcs: [], supposed: false, rings: [] });
  });
});

describe("a count of pairs supposed", () => {
  test("is dashed, the middle card left out, doubled on an arc of its own, or alone on a stem", () => {
    const of = (supposed: object) => at("fork", { supposed }).laid;
    const two = of({ pairs: 2 });
    expect(two.supposed).toBe(true);
    expect(two.arcs.map(({ text }) => text.text)).toEqual(["22", "22"]);
    expect(two.rings).toHaveLength(1);
    const three = of({ pairs: 3 });
    expect(three.arcs.map(({ id, text }) => [id, text.text])).toContainEqual(["pair-3-3", "22"]);
    expect(three.rings).toEqual(two.rings);
    const alone = of({ pairs: 2, alone: true });
    expect(alone.arcs.map(({ id, text }) => [id, text.text])).toContainEqual(["pair-3-3", "11"]);
    expect(alone.rings).toEqual([]);
    // The one pair of four cards left is ringed too.
    expect(of({ pairs: 1 }).rings).toHaveLength(3);
  });

  test("says of each card what comes of it", () => {
    const label = (supposed: object, id: string) => {
      const { shown, l } = at("fork", { supposed });
      return stageParts(shown, l, "en").find((part) => part.id === id);
    };
    expect(label({ pairs: 2 }, "1")?.label).toContain("in a pair, 22 together");
    expect(label({ pairs: 2 }, "3")?.label).toContain("left out of the pairs");
    expect(label({ pairs: 3 }, "3")?.label).toContain("counted twice");
    expect(label({ pairs: 2, alone: true }, "3")?.label).toContain("added alone");
    expect(label({ pairs: 2 }, "3")?.look).toContain("break");
    expect(label({ pairs: 2 }, "1")?.look).toContain("paired");
    expect(label({ pairs: 3 }, "pair-3-3")?.label).toBe("Pair: 22 together");
  });
});

describe("a tap on a card", () => {
  const tap = (place: number, picked?: number, pairs: number[][] = []) => {
    const { shown, l } = at("key", { pairs });
    const p = middle(placeBox(l, place - 1));
    const { focus, ...does } = release(shown, l, p, p, 1, picked);
    expect(focus).toBe(place - 1);
    return does;
  };

  test("chooses it, joins it with the next, lets go, and parts a pair", () => {
    expect(tap(8)).toEqual({ picked: 8 });
    expect(tap(1, 8)).toEqual({ move: { pair: [1, 8] }, picked: null });
    expect(tap(8, 8)).toEqual({ picked: null });
    expect(tap(8, 2, [[1, 8]])).toEqual({ move: { pair: [1, 8] }, picked: null });
    // The card chosen was given a pair since: the tap chooses anew.
    expect(tap(2, 8, [[1, 8]])).toEqual({ picked: 2 });
  });

  test("is Enter's too, and brings no words under the row", () => {
    const { shown } = at("key");
    expect(enterDoes(shown)).toBe("pair");
    expect(barUnder(shown)).toBe(true);
    expect(pickedSaid(shown, 3, "en")).toBeUndefined();
  });
});

describe("the marks", () => {
  test("of a pair go on its two cards, and one that names an arc frames its top", () => {
    const { scene, state, shown, l } = at("key", { pairs: [[1, 8]] });
    const stage = { state, move: { pair: [1, 8] } };
    expect(moveParts(shown, stage, line.start(scene))).toEqual(["1", "8"]);
    expect(stageMarks(shown, l, [{ id: "pair-1-8", kind: "highlight" }])).toHaveLength(1);
    expect(stageMarks(shown, l, [{ id: "pair-2-7", kind: "highlight" }])).toEqual([]);
  });
});
