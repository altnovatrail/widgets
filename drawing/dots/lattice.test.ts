// Where the panel of dots lays a scene of bands: the lesson's fork on a phone's panel, its pegs as
// far apart as the brief has them, and at the test host's width; the steps of a side in signs and
// numbers and the width they take; the parts of the bands and their sides with their labels; a
// lattice of dot paper with no check, which keeps no room for one; a panel too narrow; and, on
// every scene vector of bands at every width and every state it reaches with every band checked
// besides, every part and everything a check lays within the panel at the height the layout asks.
import { describe, expect, test } from "vitest";
import { checks } from "../../kinds/dots/kind.ts";
import { inside } from "../../kinds/dots/pieces.ts";
import { bounds } from "../line/shapes.ts";
import { checksLaid } from "./checked.ts";
import { ACROSS, CHECK_SIZES, DOWN, stepsText, wordsWidth } from "./lattice.ts";
import { EDGE, layout, panelParts, SIZES, TARGET } from "./layout.ts";
import { heldOf, stateLaid } from "./showing.ts";
import {
  bandsNamed,
  bandVectors,
  expectOutlines,
  PANEL,
  sceneOf,
  WIDTHS,
  within,
} from "./vectors.fixture.ts";

const fork = bandsNamed("dots-lesson-fork");

describe("the lesson's fork", () => {
  test("lays its pegs near 28 apart on a phone's panel, ten across and five down, centred", () => {
    const l = layout(fork, PANEL);
    const lattice = l.lattice;
    if (lattice === null) throw new Error("no lattice");
    expect(lattice.pitch).toBeGreaterThan(27.5);
    expect(lattice.pitch).toBeLessThanOrEqual(260 / 9);
    expect(lattice.pegs).toHaveLength(50);
    expect(lattice.box.x + lattice.box.width / 2).toBeCloseTo(PANEL / 2, 9);
    expect(l.figures.filter((f) => f.look === "peg")).toHaveLength(50);
    expect(l.figures.filter((f) => f.look.startsWith("band "))).toHaveLength(4);
    expect(l.figures.find((f) => f.look.startsWith("band "))?.look).toBe("band red");
    // Band C stands on its corner, and still holds a square a finger taps.
    expect(l.checks).toBe(true);
    for (const b of lattice.bands) expect(b.square.width, b.id).toBeGreaterThanOrEqual(TARGET);
  });

  test("lays its pegs within the room for a drawing at the test host's width", () => {
    const l = layout(fork, 640);
    const lattice = l.lattice;
    expect(lattice?.box.width).toBeLessThanOrEqual(SIZES.ipad.room.width);
    expect(lattice?.box.height).toBeLessThanOrEqual(SIZES.ipad.room.height);
    expect(l.drawn).toBeNull();
    expect([l.lines, l.pieces, l.points, l.stretches]).toEqual([[], [], [], []]);
  });

  test("names each band and each of its sides, by its colour, in both languages", () => {
    const l = layout(fork, PANEL);
    const parts = panelParts(l, "en");
    expect(parts.map((part) => part.id).slice(0, 6)).toEqual([
      "band-a",
      "band-a:1",
      "band-a:2",
      "band-a:3",
      "band-a:4",
      "band-b",
    ]);
    expect(parts).toHaveLength(20);
    expect(parts.find((part) => part.id === "band-c")?.label).toBe("Band: green");
    expect(parts.find((part) => part.id === "band-c:2")?.label).toBe("Band: green, side 2");
    const ru = panelParts(l, "ru");
    expect(ru.find((part) => part.id === "band-d")?.label).toBe("Резинка: оранжевая");
    expect(ru.find((part) => part.id === "band-b:1")?.label).toBe("Резинка: синяя, сторона 1");
    // A band's outline is its shape; a side's, the band along it.
    const c = l.lattice?.bands[2];
    expect(parts.find((part) => part.id === "band-c")?.outline).toEqual([c?.corners]);
    expect(parts.find((part) => part.id === "band-c:1")?.outline).toEqual(c?.sides[0]?.outline);
  });

  test("lays each side's steps outside its band, apart from the side", () => {
    const l = layout(fork, PANEL);
    for (const b of l.lattice?.bands ?? []) {
      for (const side of b.sides) {
        const pill = side.steps?.pill;
        if (pill === undefined) throw new Error("no steps");
        expect(inside({ x: pill.x + pill.width / 2, y: pill.y + pill.height / 2 }, b.corners)).toBe(
          false,
        );
      }
    }
    const a = l.lattice?.bands[0];
    expect(a?.sides.map((side) => side.steps?.lines)).toEqual([["2"], ["2"], ["2"], ["2"]]);
    // The top side's steps lie over it, the right side's to its right.
    const [top, right] = [a?.sides[0], a?.sides[1]];
    expect((top?.steps?.pill.y ?? 0) + (top?.steps?.pill.height ?? 0)).toBeLessThan(
      top?.from.y ?? 0,
    );
    expect(right?.steps?.pill.x).toBeGreaterThan(right?.from.x ?? 0);
    expect(l.lattice?.bands[2]?.sides[0]?.steps?.lines).toEqual([`1${ACROSS}`, `1${DOWN}`]);
  });
});

describe("a side's steps", () => {
  test("are its count where it runs across or down, and its steps across over its steps down where it slants", () => {
    expect(stepsText({ across: 3, down: 0 })).toEqual(["3"]);
    expect(stepsText({ across: 0, down: 12 })).toEqual(["12"]);
    expect(stepsText({ across: 1, down: 2 })).toEqual(["1↔", "2↕"]);
  });

  test("take a digit's width of 0.6 of their size and an arrow's whole", () => {
    expect(wordsWidth("12", 10)).toBeCloseTo(12, 9);
    expect(wordsWidth("1↔1↕", 10)).toBeCloseTo(32, 9);
  });
});

describe("a lattice", () => {
  test("of dot paper with no check lays dots, keeps no room for steps, and taps no band", () => {
    const scene = bandsNamed("figure-counting-dot-paper-triangles");
    const l = layout(scene, PANEL);
    expect(l.figures.filter((f) => f.look === "dot")).toHaveLength(70);
    expect(l.checks).toBe(false);
    expect(l.lattice?.bands.every((b) => b.sides.every((side) => side.steps === null))).toBe(true);
    // Only a dot's room lies round the dots.
    expect(l.lattice?.box.y).toBeCloseTo(SIZES.phone.top + CHECK_SIZES.phone.dot, 9);
    expect(panelParts(l, "en").find((part) => part.id === "band-red")?.label).toBe("Shape: red");
  });

  test("taps no band where one is too small for a finger", () => {
    const scene = sceneOf({
      lattice: { across: 13, down: 3, look: "pegs" },
      bands: [
        {
          id: "a",
          color: "red",
          corners: [
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 1],
          ],
        },
      ],
      operations: { check: {} },
    });
    const l = layout(scene, PANEL);
    expect(l.lattice?.bands[0]?.square.width).toBeLessThan(TARGET);
    expect(l.checks).toBe(false);
    expect(layout(scene, 640).checks).toBe(true);
  });

  test("on a panel too narrow for it is a pixel apart, every number finite", () => {
    const l = layout(fork, 20);
    expect(l.lattice?.pitch).toBe(1);
    for (const part of panelParts(l, "en")) {
      const numbers = [
        ...Object.values(part.box),
        ...(part.outline ?? []).flat().flatMap((p) => [p.x, p.y]),
      ];
      expect(numbers.every(Number.isFinite), part.id).toBe(true);
    }
  });
});

describe("every scene vector of bands", () => {
  test("is read", () => {
    expect(bandVectors.length).toBeGreaterThanOrEqual(7);
  });

  for (const { file, scene, states } of bandVectors) {
    for (const width of WIDTHS) {
      test(`${file} at ${width}: every part and all a check lays within the panel, which no check grows`, () => {
        const l = layout(scene, width);
        const panel = { x: 0, y: 0, width, height: l.height };
        const lattice = l.lattice;
        if (lattice === null) throw new Error(`${file} has no lattice`);
        expect(within(lattice.box, panel), file).toBe(true);
        expect(lattice.box.x).toBeGreaterThanOrEqual(EDGE);
        expect(l.checks).toBe(
          scene.plays.has("check") && lattice.bands.every((b) => b.square.width >= TARGET),
        );
        // The row of options under the lattice and its room.
        for (const item of l.items) expect(item.box.y).toBeGreaterThan(lattice.bottom);
        for (const state of states) {
          const at = `${file} at ${width}, ${JSON.stringify(state)}`;
          const held = heldOf(scene, state);
          const laid = stateLaid(l, held);
          expect(laid.height, at).toBe(l.height);
          expect(held.checked).toEqual(checks(scene, state));
          const parts = panelParts(l, "en");
          expect(new Set(parts.map((part) => part.id)).size, at).toBe(parts.length);
          for (const part of parts) {
            expect(within(part.box, panel), `${at} ${part.id}`).toBe(true);
            expect(part.id, at).toMatch(/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,63}$/);
          }
          expectOutlines(parts, at);
          const drawn = checksLaid(l, held.checked);
          for (const figure of drawn.figures) {
            const b = bounds(figure);
            const box = { x: b.x0, y: b.y0, width: b.x1 - b.x0, height: b.y1 - b.y0 };
            expect(within(box, panel), `${at} ${figure.look}`).toBe(true);
          }
        }
      });
    }
  }
});
