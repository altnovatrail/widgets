// A painted cube told by its cubes without paint: those alone in the middle of the whole's room, on
// no floor and with no layer named; the layer of paint see-through round them; sawn apart up to 64
// cubes, on lines that keep the panel's height; its edges tinted and a corner marked three times;
// the buttons dead by turns, and the solver's answer on the button of a step.
import { describe, expect, test } from "vitest";
import type { Move } from "../../kinds/solids/kind.ts";
import { usual } from "../cards/task.ts";
import { answerShown, type Showing } from "./answer.ts";
import { layButtons } from "./buttons.ts";
import { layout } from "./layout.ts";
import { panelAfter } from "./modes.fixture.ts";
import { BUTTON_STATES, buttonLabel } from "./text.ts";
import { named } from "./vectors.fixture.ts";

const key = "views-5-key-sawn";
const wrap: Move = { wrap: true };
const saw: Move = { saw: true };

describe("the cubes without paint", () => {
  test("lie alone on no floor, counted among themselves", () => {
    const { now, looks } = panelAfter(key);
    expect(looks("floor")).toBe(0);
    expect(looks("painted")).toBe(0);
    expect(now.parts.some((p) => p.id.startsWith("layer-"))).toBe(false);
    // The part tells the cube by its place in the whole, its words by the cubes in sight.
    expect(now.parts.find((p) => p.id === "cube-3-3-3")?.label).toBe(
      "Cube: place 2, row from the back 2, layer 2",
    );
  });

  test("are seen through the layer laid round them, which takes off again", () => {
    const { now, looks } = panelAfter(key, [wrap]);
    expect(looks("clear")).toBe(3 * 16);
    // The faces of the eight cubes in sight, beside those of the layer.
    expect(looks("cube-top")).toBe(16 + 4);
    // No line of the layer crosses them: each is laid before the first of theirs.
    const faces = now.figures.map((f) => f.look).filter((look) => look.startsWith("cube-"));
    expect(faces.slice(-3 * 4).every((look) => !look.includes("clear"))).toBe(true);
    expect(now.parts.filter((p) => p.id.startsWith("layer-"))).toHaveLength(4);
    expect(panelAfter(key, [wrap, wrap]).now).toEqual(panelAfter(key).now);
  });

  test("make a button dead: no saw before the layer, no layer off once sawn", () => {
    const on = (moves: Move[]) => {
      const { state, l } = panelAfter(key, moves);
      return layButtons(named(key), state, l.buttons, "en").map((b) => [b.label, b.on]);
    };
    expect(on([])).toEqual([
      ["Put a layer round", true],
      ["Saw apart", false],
    ]);
    expect(on([wrap])).toEqual([
      ["Take the layer off", true],
      ["Saw apart", true],
    ]);
    expect(on([wrap, saw])).toEqual([
      ["Take the layer off", false],
      ["Put together", true],
    ]);
  });
});

describe("the buttons under a cube", () => {
  test.each([219, 250, 298, 630])("keep room beside their words at every press, on %i", (width) => {
    for (const name of [key, "views-5-red-cube-to-saw"]) {
      for (const lang of ["en", "ru"] as const) {
        const { l } = panelAfter(name, [], { width, lang });
        const { pad, size: usually } = l.sizes.button;
        const boxes = l.buttons.map(({ box }) => box);
        for (const { id, box, size } of l.buttons) {
          expect(size).toBeGreaterThanOrEqual(width < 298 ? 11 : usually - 1);
          for (const state of BUTTON_STATES) {
            const words = usual(buttonLabel(id, state, lang)) * size;
            expect(words + 2 * pad, buttonLabel(id, state, lang)).toBeLessThanOrEqual(box.width);
          }
        }
        // One row, centred, none over another.
        const left = Math.min(...boxes.map(({ x }) => x));
        const right = Math.max(...boxes.map((box) => box.x + box.width));
        expect(left).toBeGreaterThanOrEqual(4 - 0.01);
        expect(left).toBeCloseTo(width - right);
        for (const [i, box] of boxes.entries()) {
          const next = boxes[i + 1];
          if (next !== undefined) expect(next.x - box.x - box.width).toBeGreaterThan(5.99);
        }
      }
    }
  });
});

describe("a cube of 64 sawn apart", () => {
  test("lies in two lines on a phone and in one on an iPad, within a step's height", () => {
    for (const [width, lines, height] of [
      [298, 2, 400],
      [630, 1, 510],
    ] as const) {
      for (const name of [key, "views-5-block-of-64-sawn", "views-5-red-cube-to-saw"]) {
        const { now, l } = panelAfter(
          name,
          name === "views-5-block-of-64-sawn" ? [saw] : [wrap, saw],
          {
            width,
          },
        );
        const tops = now.parts.filter((p) => p.id.startsWith("layer-")).map((p) => p.box.y);
        expect(new Set(tops.map(Math.round)).size, `${name} ${width}`).toBe(lines);
        expect(l.height, `${name} ${width}`).toBeLessThanOrEqual(height);
        expect(layout(named(name), width, "ru").height).toBeLessThanOrEqual(height);
      }
    }
  });

  test("tints the cubes along its edges, a corner marked 3 as each edge counts it", () => {
    const edges: Move = { suppose: { edges: true } };
    const { looks, words, now } = panelAfter(key, [wrap, saw, edges]);
    expect(looks("tint-edge")).toBe(32);
    expect(words.filter((w) => w === "3")).toHaveLength(8);
    expect(now.parts.filter((p) => p.look.includes("supposed"))).toHaveLength(32);
    // Whole, the same cubes are tinted with no number.
    const whole = panelAfter(key, [wrap, edges]);
    expect(whole.looks("tinted")).toBeGreaterThan(0);
    expect(panelAfter(key, [wrap, saw, { suppose: { painted: [2, 3] } }]).looks("times")).toBe(0);
  });
});

describe("the answer", () => {
  test("outlines the button that lays the layer, or rings the card of an edge", () => {
    expect(answerShown(named("views-5-key-wrapped"))).toMatchObject({ makers: ["wrap"] });
    expect(answerShown(named("views-5-key-whole"))).toMatchObject({ things: ["box-4"] });
    const showing = answerShown(named("views-5-key-wrapped")) as Showing;
    expect(panelAfter("views-5-key-wrapped", [], { showing }).looks("maker")).toBe(1);
  });
});
