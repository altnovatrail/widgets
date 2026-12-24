// Grade 3's lesson of whole squares and halves on its scene vectors, by the lesson's brief: the
// cells its marks cross out are the boat's whole ones; each step that joins halves expects a state
// that meets the goal of its own, and every state it answers in other words is one the learner's
// taps reach there; the numbers its steps ring are what the figure's squares give, counted right or
// as one of the traps; the row of numbers comes and goes with no other part moved; and the numbers
// an option or the tutor writes on halves keep to their own side of the slanting line.
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove } from "../../cores/search.ts";
import { dots } from "../../kinds/dots/index.ts";
import type { Move, Scene, State } from "../../kinds/dots/kind.ts";
import { BOX_PART } from "../../kinds/dots/parts.ts";
import { boxPart } from "../../kinds/dots/scene.ts";
import type { SquaresFigure } from "../../kinds/dots/squares.ts";
import type { Point } from "../frame.ts";
import { targets } from "./gesture.ts";
import { layout } from "./layout.ts";
import { heldOf, shownParts, stateLaid } from "./showing.ts";
import { shownLaid } from "./shown.ts";
import { answerOf } from "./stickShown.ts";
import { allVectors, jsonOf, sceneOf, WIDTHS } from "./vectors.fixture.ts";

const named = (name: string): Scene => sceneOf(jsonOf(`area-3-${name}`));
const figureOf = (name: string) => named(name).squares?.figures[0] as SquaresFigure;
const keyOf = (name: string) =>
  (proofJson(prove(dots, jsonOf(`area-3-${name}`) as Json, "0")) as { key: number }).key;
const cells = (...names: readonly string[]) => names.map((name) => `cell-${name}`);

describe("the figures of the lesson", () => {
  test("are a boat whose nine whole cells the first step crosses out and whose six halves the second joins", () => {
    const boat = figureOf("key");
    expect(boat.wholes).toEqual(
      cells("3.2", "3.3", "4.3", "2.4", "3.4", "4.4", "5.4", "3.5", "4.5"),
    );
    expect(boat.halves.map((half) => half.cell)).toEqual(
      cells("3.1", "4.2", "1.4", "6.4", "2.5", "5.5"),
    );
  });

  test.each([
    ["riddle", 14, 6, [14, 17, 20]],
    ["key", 9, 6, [3, 6, 9, 12, 15]],
    ["fork", 7, 4, [7, 8, 9, 11]],
    ["box", 14, 6, [14, 17, 20]],
  ])(
    "offer on %s the answer beside the halves counted whole and left out",
    (name, wholes, halves, row) => {
      const figure = figureOf(name);
      expect([figure.wholes.length, figure.halves.length]).toEqual([wholes, halves]);
      expect(named(name).box).toEqual(row);
      expect(keyOf(name)).toBe(wholes + halves / 2);
      for (const number of [wholes, wholes + halves / 2, wholes + halves]) {
        expect(row).toContain(number);
      }
    },
  );

  test.each([
    ["red-rocket-paint-pots", 10],
    ["wrapped-sweet-size", 14],
    ["cat-mask-gold-foil", 21],
    ["skateboard-ramp-side", 11],
  ])(
    "of a child's own, %s, take no tap and no row, its cells a finger's size on a phone",
    (name, key) => {
      const scene = named(name);
      expect(keyOf(name)).toBe(key);
      expect(dots.start(scene)).toEqual({});
      for (const width of WIDTHS) {
        const laid = layout(scene, width);
        expect(laid.box).toBeNull();
        expect(targets(scene, laid, null, [])).toEqual([]);
        expect(laid.squares?.cell).toBeGreaterThanOrEqual(24);
      }
    },
  );
});

describe.each([
  ["key", 3, [cells("1.4", "6.4"), cells("3.1", "4.2", "1.4", "6.4")]],
  ["box", 3, [cells("2.1", "1.2"), cells("2.1", "6.1", "1.2", "6.4")]],
] as const)("the step that joins the halves of %s", (name, made, short) => {
  const halves = figureOf(name).halves.map((half) => half.cell);

  test("expects every half joined, which meets the goal of the step and not the scene's", () => {
    const right = { joined: halves } as State;
    expect(keyOf(`${name}-pairs`)).toBe(made);
    expect(dots.meets(named(`${name}-pairs`), right)).toBe(true);
    expect(dots.meets(named(name), right)).toBe(false);
  });

  test("answers in other words the states a tap reaches with some halves left, or none joined", () => {
    const step = `${name}-pairs`;
    const reached = allVectors.find(({ file }) => file === `area-3-${step}.json`)?.states;
    for (const joined of [[], ...short, halves]) {
      expect(reached).toContainEqual({ joined });
      if (joined.length < halves.length) {
        expect(dots.meets(named(step), { joined } as State)).toBe(false);
      }
    }
  });
});

test("a row of numbers a step hides takes its room with it and moves nothing above it", () => {
  for (const name of ["key", "fork", "box"]) {
    const scene = named(name);
    for (const width of WIDTHS) {
      const partsOf = (hidden: readonly string[]) => {
        const laid = layout(scene, width, hidden);
        const held = heldOf(scene, dots.start(scene));
        return shownParts(laid, held, stateLaid(laid, held), "en").map(({ id, box }) => [id, box]);
      };
      const row = [BOX_PART, ...scene.box.map(boxPart)];
      expect(partsOf([BOX_PART])).toEqual(
        partsOf([]).filter(([id]) => !row.includes(id as string)),
      );
    }
  }
});

/** The corners of a number's box, taken wide: its digits' height and the room each takes. */
const cornersOf = (x: number, y: number, size: number, text: string): Point[] =>
  [-1, 1].flatMap((h) =>
    [-1, 1].map((v) => ({ x: x + h * text.length * size * 0.29, y: y + v * size * 0.36 })),
  );

/** The numbers written on halves of cells, each with its cell's half, and whether it is clear. */
function onHalves(name: string, width: number, state: Move | "answer") {
  const scene = named(name);
  const l = layout(scene, width);
  const start = dots.start(scene);
  const figures = (() => {
    if (state === "answer") {
      const showing = answerOf(scene, start, () => {
        throw new Error("the solver is asked");
      });
      if (typeof showing === "string") throw new Error(showing);
      const told = shownLaid(l, l.height, showing);
      return [...told.under, ...told.over];
    }
    const played = dots.play(scene, start, state, { version: 0, seed: "0" });
    if (!played.ok) throw new Error(played.reason);
    const laid = stateLaid(l, heldOf(scene, played.state));
    return [...laid.shaded, ...laid.sticks, ...laid.lengths];
  })();
  return (l.squares?.cells ?? []).flatMap(({ box, half }) => {
    if (half === undefined) return [];
    return figures.flatMap((figure) => {
      if (figure.el !== "text" || !figure.look.startsWith("counted")) return [];
      const { x, y, size, text } = figure;
      if (x <= box.x || x >= box.x + box.width || y <= box.y || y >= box.y + box.height) return [];
      const [mx, my] = [box.x + box.width / 2, box.y + box.height / 2];
      // The way from the cell's middle to the half's square corner, straight across the slant.
      const way = half.reduce(
        (sum, p) => ({ x: sum.x + Math.sign(p.x - mx), y: sum.y + Math.sign(p.y - my) }),
        { x: 0, y: 0 },
      );
      const corners = cornersOf(x, y, size, text);
      const off = Math.min(
        ...corners.map((p) => ((p.x - mx) * way.x + (p.y - my) * way.y) / 2 ** 0.5),
      );
      const within = corners.every(
        (p) => p.x > box.x && p.x < box.x + box.width && p.y > box.y && p.y < box.y + box.height,
      );
      return [{ text, off, within }];
    });
  });
}

describe("a number written on a half", () => {
  test.each([
    ["fork", { suppose: { halves: "as-wholes" } }, ["8", "9", "10", "11"]],
    ["fork", { suppose: { halves: "in-twos" } }, ["8", "8", "9", "9"]],
    ["key", "answer", ["10", "10", "11", "11", "12", "12"]],
    ["cat-mask-gold-foil", "answer", ["19", "19", "20", "20", "21", "21"]],
  ] as const)("stands clear of the slanting line on %s, %j", (name, state, texts) => {
    for (const width of [...WIDTHS, 1024]) {
      const numbers = onHalves(name, width, state as Move | "answer");
      expect(numbers.map(({ text }) => text)).toEqual(texts);
      for (const { text, off, within } of numbers) {
        expect(off, `${width} ${text}`).toBeGreaterThan(1.25);
        expect(within, `${width} ${text}`).toBe(true);
      }
    }
  });
});
