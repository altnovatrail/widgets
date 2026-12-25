// A painted block whole and sawn apart as the panel lays it: every cube once, apart from its
// neighbours, as many regions with paint as painted faces, no layer past the width; and the
// buttons, the parts and the marks that go with it.
import { describe, expect, test } from "vitest";
import { solids } from "../../kinds/solids/index.ts";
import type { State } from "../../kinds/solids/kind.ts";
import { blockFaces, paintedOf } from "../../kinds/solids/paint.ts";
import type { Drawn } from "../line/shapes.ts";
import { answerShown } from "./answer.ts";
import { layBlock } from "./block.ts";
import { tapOn, targets } from "./gesture.ts";
import { layout } from "./layout.ts";
import { laySawn } from "./sawn.ts";
import { shown, tapped } from "./showing.ts";
import { SIZES } from "./sizes.ts";
import { named, read, SHEET, within } from "./vectors.fixture.ts";

const at = { x: 10, y: 20 };
const key = named("views-4-key");
const block = (size: readonly number[], more: object = {}) => {
  const { block: own } = read({ block: { size, paint: blockFaces, saw: true, ...more } });
  if (own === null) throw new Error("no block");
  return own;
};
const looks = (figures: readonly { readonly look: string }[], look: string) =>
  figures.filter((f) => f.look.split(" ").includes(look)).length;

describe("a block sawn apart", () => {
  test("lays every cube once and apart, within the width, with a region painted for each painted face", () => {
    for (const size of [
      [4, 3, 3],
      [6, 3, 2],
      [2, 2, 4],
      [3, 3, 4],
      [5, 2, 3],
    ]) {
      const own = block(size);
      for (const [sizes, width] of [
        [SIZES.phone, 290],
        [SIZES.ipad, 598],
      ] as const) {
        const laid = laySawn(own, null, sizes, width, at, "ru");
        expect(laid.box.width, String(size)).toBeLessThanOrEqual(width + 0.01);
        expect(laid.cubes.map((c) => c.id)).toEqual(
          own.cubes.map((c) => `cube-${c.x + 1}-${c.y + 1}-${c.z + 1}`),
        );
        expect(laid.layers.map((layer) => layer.level)).toEqual(
          Array.from({ length: own.high }, (_, i) => i + 1),
        );
        for (const cube of laid.cubes) {
          expect(within(cube.box, laid.box)).toBe(true);
          expect(cube.painted).toEqual(paintedOf(own, blockFaces, cube.cube));
          for (const other of laid.cubes) {
            if (other === cube) continue;
            const apart =
              Math.abs(other.box.x - cube.box.x) >= cube.box.width ||
              Math.abs(other.box.y - cube.box.y) >= cube.box.height;
            expect(apart, `${cube.id} ${other.id}`).toBe(true);
          }
        }
        const painted = laid.cubes.reduce((sum, c) => sum + c.painted.length, 0);
        expect(looks(laid.figures, "painted")).toBe(painted);
        // A finger's least on a phone: a cube with half the room round it.
        const [first] = laid.layers;
        expect((first?.box.width ?? 0) / own.long).toBeGreaterThanOrEqual(24);
      }
    }
  });

  test("wears the colour the scene names, whole and sawn, and blue by no name of its own", () => {
    const named = (figures: readonly Drawn[]) => looks(figures, "paint-yellow");
    const whole = (own: ReturnType<typeof block>) =>
      layBlock(own, { taken: [], lifted: [] }, { cube: 26, arrow: null }, at).figures;
    const yellow = block([3, 3, 3], { color: "yellow" });
    const drawn = whole(yellow);
    // Nine squares of each face in sight, a shade over the front's and the right's.
    expect([named(drawn), looks(drawn, "painted"), looks(drawn, "shade")]).toEqual([27, 27, 18]);
    const sawn = laySawn(yellow, null, SIZES.phone, 290, at, "en").figures;
    expect([named(sawn), looks(sawn, "painted")]).toEqual([54, 54]);
    const blue = whole(block([3, 3, 3]));
    expect([named(blue), looks(blue, "painted"), looks(blue, "shade")]).toEqual([0, 27, 0]);
  });

  test("puts the layers from the top one, each over its name", () => {
    const words = (language: "en" | "ru", size: readonly number[]) =>
      laySawn(block(size), null, SIZES.phone, 290, at, language).figures.flatMap((f: Drawn) =>
        f.el === "text" ? [f.text] : [],
      );
    expect(words("en", [4, 3, 3])).toEqual(["Top", "Middle", "Bottom"]);
    expect(words("ru", [2, 2, 4])).toEqual(["Верх", "Слой 3", "Слой 2", "Низ"]);
    expect(words("en", [2, 2, 2])).toEqual(["Top", "Bottom"]);
  });

  test("keeps every other part where it lay, the button in the other words", () => {
    const l = layout(key, SHEET, "en");
    const start = solids.start(key);
    const whole = shown(key, start, l, "en", null).parts;
    const sawn = shown(key, { ...start, sawn: true }, l, "en", null).parts;
    const moves = /^(cube|layer)-/;
    const still = (all: typeof whole) =>
      all.filter((p) => !moves.test(p.id)).map(({ id, box }) => ({ id, box }));
    expect(still(sawn)).toEqual(still(whole));
    expect(whole.find((p) => p.id === "saw")?.label).toBe("Saw apart");
    expect(sawn.find((p) => p.id === "saw")?.label).toBe("Put together");
    expect(sawn.filter((p) => p.id.startsWith("cube-"))).toHaveLength(36);
    expect(sawn.find((p) => p.id === "cube-1-1-1")?.look).toBe("paint: bottom, back, left");
    expect(sawn.find((p) => p.id === "cube-2-2-2")?.look).toBe("no paint");
    const room = l.block?.room;
    if (room === undefined) throw new Error("no room");
    for (const part of [...whole, ...sawn]) {
      if (moves.test(part.id)) expect(within(part.box, room), part.id).toBe(true);
    }
  });

  test("tints the cubes a supposition counts, whole and sawn", () => {
    const fork = named("views-4-fork");
    const l = layout(fork, SHEET, "ru");
    const state = (more: Partial<State>) => ({ ...solids.start(fork), ...more });
    const all = state({ supposed: { painted: [1], all: true }, sawn: true });
    const own = state({ supposed: { painted: [1] }, sawn: true });
    const tinted = (s: State) => looks(shown(fork, s, l, "ru", null).figures, "tint-edge");
    expect([tinted(all), tinted(own)]).toEqual([6, 9]);
    const whole = shown(fork, { ...own, sawn: false }, l, "ru", null);
    // In sight: the middle of the top, two of the front and two of the right.
    expect(looks(whole.figures, "tinted")).toBe(5);
    expect(whole.parts.filter((p) => p.look === "предположение")).toHaveLength(5);
    const parts = shown(fork, own, l, "ru", null).parts;
    expect(parts.find((p) => p.id === "cube-2-2-3")?.look).toBe("краска: верх, предположение");
  });

  test("paints no face a layer lifted brings in sight", () => {
    const lifted = named("solids-paint-lift");
    const l = layout(lifted, SHEET, "en");
    const state = { ...solids.start(lifted), lifted: [2, 3] };
    const { figures } = shown(lifted, state, l, "en", null);
    const tops = figures.filter((f) => f.look.startsWith("cube-top"));
    expect([tops.length, looks(tops, "painted")]).toEqual([27, 9]);
  });
});

describe("the button that saws", () => {
  test("is a target a tap plays, and no part on a child's task the host takes", () => {
    const l = layout(key, SHEET, "en");
    const target = targets(key, l, solids.start(key)).find((t) => t.id === "saw");
    expect(target).toBeDefined();
    if (target !== undefined) {
      expect(tapOn(key, target, null)).toEqual({ move: { saw: true }, square: null });
      expect(target.box.height).toBeGreaterThanOrEqual(24);
    }
    const hosted = layout(key, SHEET, "en", [], true);
    expect(hosted.buttons).toEqual([]);
    expect(hosted.height).toBeLessThan(l.height);
    expect(tapped({ move: { saw: true } })).toEqual(["saw"]);
  });

  test("goes on a step that hides it, its room kept, and takes no tap there", () => {
    const all = layout(key, SHEET, "ru", ["box"]);
    const l = layout(key, SHEET, "ru", ["box", "saw"]);
    expect(l.buttons).toEqual([]);
    expect(l.height).toBe(all.height);
    expect(targets(key, l, solids.start(key))).toEqual([]);
  });

  test("and the cubes that answer are outlined by the answer", () => {
    const step = named("views-4-key-sawn");
    expect(answerShown(step)).toMatchObject({ makers: ["saw"], things: [] });
    const showing = answerShown(key);
    if (typeof showing === "string") throw new Error(showing);
    expect(showing.makers).toHaveLength(16);
    const l = layout(key, SHEET, "en");
    const outlined = (state: State) =>
      looks(shown(key, state, l, "en", null, showing).figures, "maker");
    expect(outlined({ ...solids.start(key), sawn: true })).toBe(16);
    const button = answerShown(step);
    if (typeof button === "string") throw new Error(button);
    const own = layout(step, SHEET, "en");
    expect(looks(shown(step, solids.start(step), own, "en", null, button).figures, "maker")).toBe(
      1,
    );
  });
});
