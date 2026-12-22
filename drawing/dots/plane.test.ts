// Where the panel of dots lays a plane figure, and what a state and a tap do on it: on every scene
// vector of a plane figure, at a phone's panel, a phone's width, the test host's and an iPad's, the
// figure, its words and every part within the panel, each outline one the protocol takes, the
// sides' bands parted, and a side a target a finger's size wherever the scene plays write; the
// lengths given, asked, written and their ticks; the steps pushed out; a length written by a tap on
// a side and one on its number, and refused while no side is chosen; the answer framed; the words
// in both languages; and a strip of six cells, whose twenty copies take four lines of a phone.
import { describe, expect, test } from "vitest";
import { dots } from "../../kinds/dots/index.ts";
import type { Move, Scene, State } from "../../kinds/dots/kind.ts";
import { overlap as overlapping } from "../../template/outline.ts";
import type { Box } from "../frame.ts";
import { bounds, type Drawn } from "../line/shapes.ts";
import { copiesLaid } from "./copies.ts";
import { movedParts, tapSaid, targets } from "./gesture.ts";
import { layout, panelParts, TARGET } from "./layout.ts";
import { markFigures, panelMarks } from "./marks.ts";
import { lengthWords } from "./plane.ts";
import { heldOf, shownParts, stateLaid } from "./showing.ts";
import { answerOf } from "./stickShown.ts";
import { edgeLabel, edgeLook, planeLook, refusal, said } from "./text.ts";
import { allVectors, expectOutlines, PANEL, sceneOf, WIDTHS, within } from "./vectors.fixture.ts";

const planes = allVectors.filter(({ scene }) => scene.plane !== null);
const named = (file: string): Scene =>
  (planes.find((v) => v.file === `${file}.json`) as { scene: Scene }).scene;
const IPAD = 1024;
const widths = [...WIDTHS, IPAD];

const boxOf = (figure: Drawn): Box => {
  const b = bounds(figure);
  return { x: b.x0, y: b.y0, width: b.x1 - b.x0, height: b.y1 - b.y0 };
};

const at = { version: 0, seed: "0" };

const play = (scene: Scene, state: State, move: Move): State => {
  const played = dots.play(scene, state, move, at);
  if (!played.ok) throw new Error(played.reason);
  return played.state;
};

const unasked = () => {
  throw new Error("the solver is asked");
};

describe("a plane figure laid", () => {
  test("is every vector's, within the panel at every width", { timeout: 60_000 }, () => {
    expect(planes.length).toBeGreaterThan(5);
    for (const { file, scene, states } of planes) {
      for (const width of widths) {
        const at = `${file} ${width}`;
        const l = layout(scene, width);
        const panel = { x: 0, y: 0, width, height: l.height };
        expect(l.plane, at).not.toBeNull();
        for (const state of states) {
          const held = heldOf(scene, state);
          const laid = stateLaid(l, held);
          const parts = shownParts(l, held, laid, "en");
          expectOutlines(parts, at);
          for (const part of parts) expect(within(part.box, panel), `${at} ${part.id}`).toBe(true);
          // Words are told within the panel by their reckoned width, as the box's sums are.
          for (const figure of [...l.figures, ...laid.lengths]) {
            expect(within(boxOf(figure), panel), `${at} ${figure.look}`).toBe(true);
          }
        }
      }
    }
  });

  test("parts the sides' bands, and lets a finger tap each side wherever the scene plays write", {
    timeout: 60_000,
  }, () => {
    for (const { file, scene } of planes) {
      for (const width of widths) {
        const plane = layout(scene, width).plane;
        const edges = plane?.edges ?? [];
        for (const [i, a] of edges.entries()) {
          for (const b of edges.slice(i + 1)) {
            expect(overlapping(a.band, b.band), `${file} ${width} ${a.number} ${b.number}`).toBe(
              false,
            );
          }
        }
        expect(plane?.writes, `${file} ${width}`).toBe(scene.plays.has("write"));
        if (plane?.writes !== true) continue;
        for (const edge of edges) {
          expect(
            Math.min(edge.box.width, edge.box.height),
            `${file} ${width}`,
          ).toBeGreaterThanOrEqual(TARGET);
        }
      }
    }
  });

  test("names the figure and its sides after the symbols, with their words", () => {
    const key = named("dots-plane-key");
    const l = layout(key, PANEL);
    const parts = panelParts(l, "en");
    expect(parts.map((part) => part.id).slice(0, 6)).toEqual([
      "plane",
      "side-1",
      "side-2",
      "side-3",
      "side-4",
      "side-5",
    ]);
    expect(parts[0]?.label).toBe("Figure");
    expect(parts[2]?.label).toBe("Side 2");
    expect(panelParts(l, "ru")[2]?.label).toBe("Сторона 2");
    // The figure in the ink, then the ticks and the lengths the picture gives.
    expect(l.plane?.figures[0]).toMatchObject({ el: "path", look: "plane" });
    expect(l.plane?.figures.some((f) => f.look === "tick")).toBe(true);
    expect(l.figures).toEqual(expect.arrayContaining([...(l.plane?.figures ?? [])]));
  });

  test("writes a length's words with the scene's unit, and none where it writes no unit", () => {
    expect(lengthWords(9, "cm")).toBe("9 cm");
    expect(lengthWords(9, null)).toBe("9");
    expect(lengthWords("?", "cm")).toBe("?");
  });

  test("lays the iPad's words larger than the phone's", () => {
    const key = named("dots-plane-key");
    expect(layout(key, IPAD).plane?.size).toBeGreaterThan(layout(key, PANEL).plane?.size ?? 0);
  });
});

describe("a length written on a side", () => {
  const key = named("dots-plane-key");
  const l = layout(key, PANEL);
  const start = dots.start(key);
  const open = (key.plane?.sides ?? []).find((side) => typeof side.length !== "number");
  const side = open?.number ?? 0;
  const length = key.box[0] as number;

  test("is chosen by a tap on its side, and then played by one on its number", () => {
    const before = targets(key, l, null, [], undefined);
    const sides = before.filter((t) => t.id.startsWith("side-"));
    // Only the sides the picture leaves to the learner take a tap.
    expect(sides.length).toBe(
      (key.plane?.sides ?? []).filter((s) => typeof s.length !== "number").length,
    );
    expect(sides.every((t) => t.lift === t.id && t.move === undefined)).toBe(true);
    const item = before.find((t) => t.id === `box-${length}`);
    expect(item).toMatchObject({ refused: "no-side" });
    const after = targets(key, l, null, [], `side-${side}`);
    expect(after.find((t) => t.id === `box-${length}`)).toMatchObject({
      move: { write: { side, length } },
    });
  });

  test("lays its words in the learner's colour in place of nothing, says so, and is marked as it is chosen", () => {
    const state = play(key, start, { write: { side, length } });
    const held = heldOf(key, state);
    const laid = stateLaid(l, held);
    const written = laid.lengths.filter((f) => f.look === "written");
    expect(written).toHaveLength(1);
    expect(written[0]).toMatchObject({ text: lengthWords(length, key.plane?.unit ?? null) });
    const parts = shownParts(l, held, laid, "en");
    const target = {
      id: `box-${length}`,
      box: l.items[0]?.box as Box,
      move: { write: { side, length } },
    };
    expect(tapSaid(target, parts, undefined, "en")).toContain(`Side ${side}`);
    expect(tapSaid(target, parts, undefined, "en")).toContain("written:");
    expect(movedParts({ move: { write: { side, length } } })).toEqual([
      `side-${side}`,
      `box-${length}`,
    ]);
    // The side chosen: its look says so, and its band is marked.
    const chosen = stateLaid(l, heldOf(key, start), `side-${side}`);
    expect(chosen.side).toBe(`side-${side}`);
    const chosenParts = shownParts(l, heldOf(key, start), chosen, "en");
    expect(chosenParts.find((p) => p.id === `side-${side}`)?.look).toContain("chosen");
    const marks = panelMarks(heldOf(key, start), [], undefined, [], undefined, chosen.side);
    expect(markFigures(marks, chosenParts, l, l.height)).toEqual([
      expect.objectContaining({ el: "path", look: "mark chosen" }),
    ]);
  });

  test("is refused with the words of a side first, and of a side whose length is given", () => {
    const target = { id: `box-${length}`, box: l.items[0]?.box as Box, refused: "no-side" };
    expect(tapSaid(target, [], "no-side", "en")).toBe(said("en").noSide);
    expect(refusal("no-side", "ru")).toBe(said("ru").noSide);
    expect(refusal("given", "en")).toBe(said("en").given);
    expect(refusal("given", "ru")).toBe(said("ru").given);
    expect(dots.play(key, start, { write: { side: 99, length } }, at)).toMatchObject({
      ok: false,
      reason: "no-side",
    });
  });

  test("leaves no side chosen on a figure too small for a finger", () => {
    const narrow = layout(key, 60);
    expect(narrow.plane?.writes).toBe(false);
    expect(stateLaid(narrow, heldOf(key, start), "side-2").side).toBeUndefined();
    expect(targets(key, narrow, null, [], "side-2").some((t) => t.id.startsWith("side-"))).toBe(
      false,
    );
  });
});

describe("a side asked and the steps pushed", () => {
  test("show the asked side's ?, until a length is written there", () => {
    const total = named("dots-plane-total");
    const l = layout(total, PANEL);
    const asked = total.plane?.asked as number;
    const start = dots.start(total);
    expect(stateLaid(l, heldOf(total, start)).lengths).toEqual([
      expect.objectContaining({ look: "length", text: "?" }),
    ]);
    const parts = shownParts(l, heldOf(total, start), stateLaid(l, heldOf(total, start)), "en");
    expect(parts.find((p) => p.id === `side-${asked}`)?.look).toContain("asked");
    const length = total.box.find((n) => n > 0) as number;
    const written = play(total, start, { write: { side: asked, length } });
    const laid = stateLaid(l, heldOf(total, written));
    expect(laid.lengths.map((f) => f.look)).toEqual(["written"]);
  });

  test("lay the staircase's steps of each way on the sides of its box, and say so", () => {
    const stairs = named("dots-plane-staircase");
    const l = layout(stairs, PANEL);
    const start = dots.start(stairs);
    expect(stateLaid(l, heldOf(stairs, start)).lengths).toEqual([]);
    const down = play(stairs, start, { push: "down" });
    const both = play(stairs, down, { push: "across" });
    const laid = stateLaid(l, heldOf(stairs, both));
    const across = l.plane?.pushed.across.length ?? 0;
    const tall = l.plane?.pushed.down.length ?? 0;
    expect(across).toBeGreaterThan(1);
    expect(tall).toBeGreaterThan(1);
    expect(laid.lengths.filter((f) => f.look === "pushed")).toHaveLength(across + tall);
    const parts = shownParts(l, heldOf(stairs, both), laid, "en");
    expect(parts.find((p) => p.id === "plane")?.look).toBe("steps pushed: across, down");
    expect(movedParts({ move: { push: "down" } })).toEqual(["plane"]);
  });

  test("frame the length asked where the box holds it and a tap chooses it, and refuse to elsewhere", () => {
    for (const [file, framed] of [
      ["dots-plane-choose", 44],
      ["dots-plane-garden", 18],
      ["dots-plane-staircase", 42],
    ] as const) {
      const scene = named(file);
      expect(answerOf(scene, dots.start(scene), unasked), file).toMatchObject({ framed });
    }
    const choose = named("dots-plane-choose");
    const unboxed = { ...choose, box: choose.box.filter((n) => n !== 44) };
    expect(answerOf(unboxed, dots.start(choose), unasked)).toBe("no-answer");
    // A tap on a number of a scene that writes lengths writes it on a side: none is the answer.
    for (const file of ["dots-plane-key", "dots-plane-total"]) {
      expect(answerOf(named(file), dots.start(named(file)), unasked), file).toBe("no-answer");
    }
    expect(answerOf(named("dots-plane-no-goal"), {} as State, unasked)).toBe("no-goal");
  });
});

describe("the words of a plane figure", () => {
  test("say a side's length, asked or written, its ticks and its choice, in both languages", () => {
    expect(edgeLabel(3, "en")).toBe("Side 3");
    expect(edgeLabel(3, "ru")).toBe("Сторона 3");
    expect(edgeLook({ given: "9 cm", asked: false, written: null }, 2, false, "en")).toBe(
      "9 cm; ticks: 2",
    );
    expect(edgeLook({ given: null, asked: true, written: null }, 0, true, "en")).toBe(
      "asked; chosen",
    );
    expect(edgeLook({ given: null, asked: true, written: "5 cm" }, 0, false, "ru")).toBe(
      "написано: 5 cm",
    );
    expect(edgeLook({ given: null, asked: false, written: null }, 1, false, "ru")).toBe(
      "засечки: 1",
    );
    expect(planeLook([], "en")).toBe("");
    expect(planeLook(["across"], "ru")).toBe("ступеньки вынесены: вбок");
    expect(said("en").planePanel).not.toBe(said("ru").planePanel);
  });
});

describe("twenty copies of a strip of six cells", () => {
  const strip = sceneOf({
    paper: { across: 6, down: 1 },
    box: [20, 21],
    operations: { pick: {}, keep: {} },
    goal: { count: { of: "rectangle" } },
  });
  const runs: number[][] = [];
  for (let from = 1; from <= 6; from++) {
    for (let to = from; to <= 6; to++) {
      runs.push(Array.from({ length: to - from + 1 }, (_, i) => from + i));
    }
  }

  test("are kept, all twenty, and laid on four lines of a phone's panel", () => {
    expect(runs).toHaveLength(21);
    const kept = runs.slice(0, 20);
    let state = dots.start(strip);
    for (const run of kept) {
      for (const piece of run) state = play(strip, state, { pick: piece });
      state = play(strip, state, { keep: {} });
    }
    const held = heldOf(strip, state);
    expect(held.kept).toHaveLength(20);
    const l = layout(strip, PANEL);
    const laid = copiesLaid(l, held.kept);
    expect(laid?.places).toHaveLength(21);
    expect(laid?.lines).toBe(4);
    const places = laid?.places ?? [];
    for (const [i, a] of places.entries()) {
      expect(within(a.box, { x: 0, y: 0, width: PANEL, height: Number.POSITIVE_INFINITY })).toBe(
        true,
      );
      for (const b of places.slice(i + 1)) {
        const apart =
          a.box.x + a.box.width <= b.box.x ||
          b.box.x + b.box.width <= a.box.x ||
          a.box.y + a.box.height <= b.box.y ||
          b.box.y + b.box.height <= a.box.y;
        expect(apart, `${a.id} ${b.id}`).toBe(true);
      }
    }
  });
});

describe("a row of options of numbers to 100", () => {
  test("lays each number's card within its cell, on a phone's panel and an iPad's", () => {
    const scene = sceneOf({
      paper: { across: 4, down: 1 },
      box: [9, 47, 88, 100],
      operations: { choose: {} },
    });
    for (const width of [PANEL, IPAD]) {
      const l = layout(scene, width);
      expect(l.stamps).toHaveLength(4);
      for (const [i, stamp] of l.stamps.entries()) {
        expect(within(stamp.box, l.items[i]?.box as Box), `${width} ${i}`).toBe(true);
        expect(within(stamp.box, { x: 0, y: 0, width, height: l.height })).toBe(true);
      }
      expect(Math.min(...l.items.map((item) => item.box.width))).toBeGreaterThanOrEqual(TARGET);
    }
  });
});
