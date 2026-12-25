// Where the panel of dots lays a plane figure, and what a state and a tap do on it: on every scene
// vector of a plane figure, at a phone's panel, a phone's width, the test host's and an iPad's, the
// figure, its words and every part within the panel, each outline one the protocol takes, the
// sides' bands parted, a side a target a finger's size wherever the scene plays a move on it, and
// each length's words clear of every ring the sheet lays and of one another; the lengths given,
// asked, written and their ticks; the ladybird and her trail; the steps pushed out, by a tap on one;
// a length written by a tap on a side and one on its number, and refused while no side is chosen or
// the walk waits; the answer on the figure and framed; the words in both languages; and a strip of
// six cells, whose twenty copies take four lines of a phone.
import { describe, expect, test } from "vitest";
import { dots } from "../../kinds/dots/index.ts";
import type { Move, Scene, State } from "../../kinds/dots/kind.ts";
import { overlap as overlapping } from "../../template/outline.ts";
import type { Box } from "../frame.ts";
import { bounds, type Drawn } from "../line/shapes.ts";
import { copiesLaid } from "./copies.ts";
import { hit, movedParts, tapSaid, targets } from "./gesture.ts";
import { layout, panelParts, TARGET } from "./layout.ts";
import { markFigures, panelMarks } from "./marks.ts";
import { type LaidEdge, lengthWords } from "./plane.ts";
import { heldOf, shownParts, stateLaid } from "./showing.ts";
import { shownLaid } from "./shown.ts";
import { answerOf } from "./stickShown.ts";
import { edgeLabel, edgeLook, planeLook, refusal, said } from "./text.ts";
import {
  allVectors,
  expectOutlines,
  jsonOf,
  PANEL,
  sceneOf,
  WIDTHS,
  within,
} from "./vectors.fixture.ts";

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

/** How far a box stands from a side's line, by the nearest of the box's edge points. */
const clearOf = (box: Box, edge: LaidEdge): number => {
  let nearest = Number.POSITIVE_INFINITY;
  const steps = 60;
  for (let i = 0; i <= steps; i++) {
    const x = edge.from.x + ((edge.to.x - edge.from.x) * i) / steps;
    const y = edge.from.y + ((edge.to.y - edge.from.y) * i) / steps;
    const dx = Math.max(box.x - x, 0, x - box.x - box.width);
    const dy = Math.max(box.y - y, 0, y - box.y - box.height);
    nearest = Math.min(nearest, Math.hypot(dx, dy));
  }
  return nearest;
};

const meet = (a: Box, b: Box): boolean =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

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

  test("parts the sides' bands, and lets a finger tap each side wherever the scene plays a move there", {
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
        const plays = (["walk", "write", "measure", "push"] as const).filter((name) =>
          scene.plays.has(name),
        );
        expect([...(plane?.taps ?? [])], `${file} ${width}`).toEqual(plays);
        // A side said by the short ones is tapped at its number's place, however short it is.
        if (plays.length === 0 || scene.plays.has("measure")) continue;
        for (const edge of edges) {
          expect(
            Math.min(edge.box.width, edge.box.height),
            `${file} ${width}`,
          ).toBeGreaterThanOrEqual(TARGET);
        }
      }
    }
  });

  test("stands each length clear of every side's ring, of the other lengths and of the ladybird", {
    timeout: 60_000,
  }, () => {
    // The sheet's widest ring runs along a side's band, twelve pixels off the line, five and a
    // quarter to its outer edge.
    const ring = 17.25;
    for (const { file, scene } of planes) {
      for (const width of widths) {
        const l = layout(scene, width);
        const edges = (l.plane?.edges ?? []).filter((edge) => edge.label.width > 0);
        for (const [i, a] of edges.entries()) {
          const at = `${file} ${width} ${a.number}`;
          expect(clearOf(a.label, a), at).toBeGreaterThan(ring);
          for (const b of l.plane?.edges ?? []) {
            expect(clearOf(a.label, b), `${at} by ${b.number}`).toBeGreaterThan(ring);
          }
          for (const b of edges.slice(i + 1)) {
            expect(meet(a.label, b.label), `${at} and ${b.number}`).toBe(false);
          }
        }
      }
    }
  });

  test("lays the lengths of a notch clear of each other, inside the figure where the notch is full", () => {
    const notch = (sides: object[], corners: number[][], more: object = {}) =>
      sceneOf({ plane: { corners, sides, unit: "cm" }, goal: { perimeter: {} }, ...more });
    const written = notch(
      [{ length: 4 }, { length: 3 }, {}, {}, { length: 7 }, { length: 8 }],
      [
        [0, 0],
        [4, 0],
        [4, 3],
        [7, 3],
        [7, 8],
        [0, 8],
      ],
      { box: [3, 5], operations: { write: {} } },
    );
    const given = notch(
      [{ length: 6 }, { length: 3 }, { length: 3 }, { length: 4 }, { length: 9 }, { length: 7 }],
      [
        [0, 0],
        [6, 0],
        [6, 3],
        [9, 3],
        [9, 7],
        [0, 7],
      ],
    );
    for (const scene of [written, given]) {
      for (const width of widths) {
        const l = layout(scene, width);
        const edges = l.plane?.edges ?? [];
        for (const [i, a] of edges.entries()) {
          expect(within(a.label, { x: 0, y: 0, width, height: l.height }), `${width}`).toBe(true);
          for (const b of edges) {
            expect(clearOf(a.label, b), `${width} ${a.number} ${b.number}`).toBeGreaterThan(17.25);
          }
          for (const b of edges.slice(i + 1)) {
            expect(meet(a.label, b.label), `${width} ${a.number} ${b.number}`).toBe(false);
          }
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
    expect(narrow.plane?.taps.size).toBe(0);
    expect(stateLaid(narrow, heldOf(key, start), "side-2").side).toBeUndefined();
    expect(targets(key, narrow, null, [], "side-2").some((t) => t.id.startsWith("side-"))).toBe(
      false,
    );
  });
});

describe("the ladybird's walk", () => {
  const key = named("lengths-2-key");
  const l = layout(key, PANEL);
  const start = dots.start(key);
  const walked = (count: number): State =>
    [1, 2, 3, 4, 5]
      .slice(0, count)
      .reduce((state: State, walk) => play(key, state, { walk }), start);
  const sides = (state: State, lifted?: string) =>
    targets(key, l, null, [], lifted, heldOf(key, state).walked).filter((t) =>
      t.id.startsWith("side-"),
    );

  test("takes a tap on any side until she is back, and then the sides to write on", () => {
    expect(sides(start).map((t) => t.move)).toEqual([1, 2, 3, 4, 5].map((walk) => ({ walk })));
    expect(sides(walked(4)).map((t) => t.move)).toEqual([1, 2, 3, 4, 5].map((walk) => ({ walk })));
    expect(sides(walked(5)).map((t) => t.lift ?? t.refused)).toEqual([
      "given",
      "given",
      "side-3",
      "side-4",
      "given",
    ]);
    // On a scene of the walk alone, a tap once she is back is refused by the rules, in its words.
    const alone = sceneOf({
      ...(jsonOf("lengths-2-key") as object),
      box: undefined,
      goal: undefined,
      operations: { walk: {} },
    });
    const lone = layout(alone, PANEL);
    const round = targets(alone, lone, null, [], undefined, [1, 2, 3, 4, 5]);
    expect(round.filter((t) => t.move !== undefined)).toHaveLength(5);
  });

  test("holds a number back until she is back, and says why", () => {
    const item = (state: State) =>
      targets(key, l, null, [], "side-3", heldOf(key, state).walked).find((t) => t.id === "box-7");
    expect(item(walked(4))?.refused).toBe("walk-first");
    expect(item(walked(5))?.move).toEqual({ write: { side: 3, length: 7 } });
    for (const lang of ["en", "ru"] as const) {
      const w = said(lang);
      expect(refusal("walk-first", lang)).toBe(w.walkFirst);
      expect(refusal("not-next", lang)).toBe(w.notNext);
      expect(refusal("walked-round", lang)).toBe(w.walkedRound);
      expect(refusal("no-step", lang)).toBe(w.noStep);
    }
  });

  test("lays her trail along the sides walked and stands her at the corner she has come to", () => {
    const at = (count: number) => {
      const laid = stateLaid(l, heldOf(key, walked(count)));
      const back = laid.lengths.find((f) => f.look === "lady-back");
      const corner = l.plane?.corners[count % 5] as { x: number; y: number };
      const box = boxOf(back as Drawn);
      return {
        trail: laid.shaded.filter((f) => f.look === "trail").length,
        off: Math.hypot(box.x + box.width / 2 - corner.x, box.y + box.height / 2 - corner.y),
      };
    };
    for (let count = 0; count <= 5; count++) {
      expect(at(count).trail).toBe(count);
      // Her back is a little behind the corner her middle stands on.
      expect(at(count).off).toBeLessThan(3);
    }
    const parts = shownParts(l, heldOf(key, walked(2)), stateLaid(l, heldOf(key, walked(2))), "ru");
    expect(parts.find((p) => p.id === "side-2")?.look).toContain(said("ru").walked);
    expect(parts.find((p) => p.id === "side-3")?.look).not.toContain(said("ru").walked);
    expect(movedParts({ move: { walk: 2 } })).toEqual(["side-2"]);
  });
});

describe("a side asked and the steps pushed", () => {
  test("take a tap on a step or its length, which pushes its way, and on a long side say a step is wanted", () => {
    const fork = named("lengths-2-fork");
    const l = layout(fork, PANEL);
    const all = targets(fork, l, null);
    expect(all.map((t) => t.move ?? t.refused)).toEqual([
      { push: "across" },
      "no-step",
      "no-step",
      { push: "down" },
      { push: "across" },
      { push: "down" },
      { push: "across" },
      { push: "down" },
    ]);
    const step = l.plane?.edges[4] as LaidEdge;
    const middle = { x: (step.from.x + step.to.x) / 2, y: (step.from.y + step.to.y) / 2 };
    expect(hit(all, middle)?.move).toEqual({ push: "across" });
    // The length of the floor, 13 cm, stands off its side and takes the same tap.
    const floor = l.plane?.edges[2] as LaidEdge;
    expect(hit(all, { x: floor.label.x + 2, y: floor.label.y + 2 })?.refused).toBe("no-step");
  });

  test("show the asked side's ?, until a length is written there", () => {
    const total = named("dots-plane-total");
    const l = layout(total, PANEL);
    const asked = total.plane?.asked as number;
    const start = dots.start(total);
    const asks = stateLaid(l, heldOf(total, start)).lengths;
    expect(asks.filter((f) => f.look === "length")).toEqual([
      expect.objectContaining({ look: "length", text: "?" }),
    ]);
    expect(asks.some((f) => f.look === "place-length")).toBe(true);
    const parts = shownParts(l, heldOf(total, start), stateLaid(l, heldOf(total, start)), "en");
    expect(parts.find((p) => p.id === `side-${asked}`)?.look).toContain("asked");
    const length = total.box.find((n) => n > 0) as number;
    const written = play(total, start, { write: { side: asked, length } });
    const laid = stateLaid(l, heldOf(total, written));
    expect(laid.lengths.map((f) => f.look)).toContain("place-length written-in");
    expect(laid.lengths.filter((f) => f.look === "written")).toHaveLength(1);
    expect(laid.lengths.some((f) => f.look === "length")).toBe(false);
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
    const looks = laid.lengths.map((f) => f.look);
    expect(looks.filter((look) => look.startsWith("pushed "))).toHaveLength(across + tall);
    // A ghost where each step that moved stood, over a cover of its old line.
    const moved = [...(l.plane?.pushed.across ?? []), ...(l.plane?.pushed.down ?? [])].filter(
      (step) => step.moved,
    ).length;
    expect(looks.filter((look) => look === "step-was")).toHaveLength(moved);
    expect(looks.filter((look) => look === "step-cover")).toHaveLength(moved);
    // The rectangle stands once both ways are out, and not after one.
    expect(laid.shaded.map((f) => f.look)).toContain("made");
    const one = stateLaid(l, heldOf(stairs, down));
    expect(one.shaded.map((f) => f.look)).not.toContain("made");
    const parts = shownParts(l, heldOf(stairs, both), laid, "en");
    expect(parts.find((p) => p.id === "plane")?.look).toBe("steps pushed: across, down");
    expect(movedParts({ move: { push: "down" } })).toEqual(["plane"]);
  });

  test("frame the length asked where the box holds it and a tap chooses it, and show the lengths told and the steps on the figure", () => {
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
    expect(answerOf(unboxed, dots.start(choose), unasked)).toMatchObject({
      framed: null,
      lengths: [
        { side: 2, length: 7 },
        { side: 5, length: 9 },
      ],
    });
    // A tap on a number of a scene that writes lengths writes it on a side: none is framed, and
    // the lengths the figure tells stand on their sides.
    expect(
      answerOf(named("lengths-2-key"), dots.start(named("lengths-2-key")), unasked),
    ).toMatchObject({
      framed: null,
      lengths: [
        { side: 3, length: 7 },
        { side: 4, length: 15 },
      ],
      pushed: [],
    });
    const box = named("lengths-2-box");
    expect(answerOf(box, dots.start(box), unasked)).toMatchObject({
      lengths: [],
      pushed: ["across", "down"],
    });
    const own = named("lengths-2-box-rectangle");
    expect(answerOf(own, dots.start(own), unasked)).toMatchObject({ pushed: ["across", "down"] });
    // The steps are shown on a scene that plays no push too.
    for (const file of ["lengths-2-stepped-playground", "lengths-2-riddle"]) {
      const scene = named(file);
      const showing = answerOf(scene, dots.start(scene), unasked);
      if (typeof showing === "string") throw new Error(showing);
      const laid = layout(scene, PANEL);
      const drawn = shownLaid(laid, laid.height, showing).over.map((f) => f.look);
      expect(drawn, file).toContain("pushed across shown");
      expect(drawn, file).toContain("pushed down shown");
    }
    // Steps that would lie over one another when pushed are no staircase's: a length told is shown alone.
    const { corners } = (jsonOf("dots-plane-push-u") as { plane: { corners: number[][] } }).plane;
    const sides = [
      { length: 3 },
      { length: 6 },
      { length: 3 },
      {},
      { length: 3 },
      { length: 9 },
      {},
      {},
    ];
    const u = sceneOf({ plane: { corners, sides }, goal: { perimeter: {} } });
    expect(answerOf(u, dots.start(u), unasked)).toMatchObject({
      lengths: [{ side: 7, length: 9 }],
      pushed: [],
    });
    // A walk is the learner's own: nothing on the figure is its answer.
    const round = named("lengths-2-key-round");
    expect(answerOf(round, dots.start(round), unasked)).toBe("no-answer");
    expect(answerOf(named("dots-plane-no-goal"), {} as State, unasked)).toBe("no-goal");
  });
});

describe("the answer on a plane figure", () => {
  test("stands in green over what the learner wrote, and on the parts in words", () => {
    const key = named("lengths-2-key");
    const l = layout(key, PANEL);
    const start = dots.start(key);
    const showing = answerOf(key, start, unasked);
    if (typeof showing === "string") throw new Error(showing);
    const told = shownLaid(l, l.height, showing);
    const looks = told.over.map((f) => f.look);
    expect(looks).toEqual(["told-room", "told", "told-room", "told"]);
    for (const figure of told.over) {
      expect(within(boxOf(figure), { x: 0, y: 0, width: PANEL, height: l.height })).toBe(true);
    }
    const held = heldOf(key, start);
    const parts = shownParts(l, held, stateLaid(l, held), "en", told);
    expect(parts.find((p) => p.id === "side-4")?.look).toContain("15 cm");
    const box = named("lengths-2-box");
    const boxed = layout(box, PANEL);
    const pushed = answerOf(box, dots.start(box), unasked);
    if (typeof pushed === "string") throw new Error(pushed);
    const shown = shownLaid(boxed, boxed.height, pushed);
    expect(shown.over.some((f) => f.look === "pushed across shown")).toBe(true);
    const at = heldOf(box, dots.start(box));
    expect(
      shownParts(boxed, at, stateLaid(boxed, at), "en", shown).find((p) => p.id === "plane")?.look,
    ).toBe("steps pushed: across, down");
  });
});

describe("the words of a plane figure", () => {
  const idle = { walked: false, chosen: false };

  test("say a side's length, asked or written, its ticks and its choice, in both languages", () => {
    expect(edgeLabel(3, "en")).toBe("Side 3");
    expect(edgeLabel(3, "ru")).toBe("Сторона 3");
    expect(edgeLook({ given: "9 cm", asked: false, written: null }, 2, idle, "en")).toBe(
      "9 cm; ticks: 2",
    );
    expect(
      edgeLook({ given: null, asked: true, written: null }, 0, { ...idle, chosen: true }, "en"),
    ).toBe("asked; chosen");
    expect(edgeLook({ given: null, asked: true, written: "5 cm" }, 0, idle, "ru")).toBe(
      "написано: 5 cm",
    );
    expect(edgeLook({ given: null, asked: false, written: null }, 1, idle, "ru")).toBe(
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

describe("a plane figure made of several joined at their sides", () => {
  const key = named("lengths-3-key");
  const l = layout(key, PANEL);

  test("draws its sides inside as the others, each a part whose tap says that it is not on the edge", () => {
    expect(l.plane?.inner).toHaveLength(2);
    const parts = panelParts(l, "ru");
    expect(parts.find((part) => part.id === "inner-1")?.label).toBe("Сторона внутри 1");
    const inner = targets(key, l, null, [], undefined, []).find((t) => t.id === "inner-1");
    expect(inner?.refused).toBe("inside");
    for (const lang of ["en", "ru"] as const) {
      expect(refusal("inside", lang)).not.toBe("");
    }
    const writes = sceneOf({
      plane: {
        ...(jsonOf("lengths-3-key").plane as object),
      },
      box: [5, 6],
      operations: { write: {} },
      goal: { perimeter: {} },
    });
    const wide = layout(writes, 640);
    expect(wide.plane?.taps.has("write")).toBe(true);
    expect(targets(writes, wide, null, [], undefined, []).map((t) => t.id)).toContain("inner-2");
  });

  test("lays a length of several sides past those sides' own, with a stroke at each end", () => {
    const run = named("lengths-3-run");
    for (const width of widths) {
      const laid = layout(run, width);
      const [top] = laid.plane?.runs ?? [];
      const sides = laid.plane?.edges.slice(0, 3) ?? [];
      expect(top?.sides).toEqual([1, 2, 3]);
      for (const side of sides) {
        expect(meet(top?.box as Box, side.label), `${width}`).toBe(false);
      }
      expect(panelParts(laid, "en").find((part) => part.id === "run-1")?.label).toBe("Sides 1–3");
    }
    const start = dots.start(run);
    const laid = layout(run, PANEL);
    const parts = shownParts(laid, heldOf(run, start), stateLaid(laid, heldOf(run, start)), "en");
    expect(parts.find((part) => part.id === "run-1")?.look).toBe("36 cm");
  });

  test("keeps the line beside a run of slanting sides within the panel", () => {
    const slope = sceneOf({
      plane: {
        corners: [
          [0, 0],
          [8, 0],
          [4, 8],
          [2, 4],
        ],
        inner: [
          [
            [2, 4],
            [8, 0],
          ],
        ],
        sides: [{ length: 5 }, { length: 5 }, { length: 2 }, { length: 3 }],
        runs: [{ from: 3, to: 4, length: 5 }],
        unit: "cm",
      },
      operations: {},
    });
    for (const width of [240, ...widths]) {
      const laid = layout(slope, width);
      const panel = { x: 0, y: 0, width, height: laid.height };
      const run = laid.plane?.runs[0]?.box as Box;
      expect(within(run, panel), `${width}`).toBe(true);
    }
  });

  test("lays a band under each side an option counts, and says so", () => {
    const fork = named("lengths-3-fork");
    const laid = layout(fork, PANEL);
    const state = play(fork, dots.start(fork), { suppose: { sides: ["side-1", "inner-1"] } });
    const held = heldOf(fork, state);
    const drawn = stateLaid(laid, held);
    const figures = [...drawn.shaded, ...drawn.sticks, ...drawn.lengths];
    expect(figures.filter((figure) => figure.look === "side-counted")).toHaveLength(2);
    const parts = shownParts(laid, held, drawn, "en");
    expect(parts.find((part) => part.id === "inner-1")?.look).toBe(said("en").counted);
    // A side counted keeps the words of its length.
    expect(parts.find((part) => part.id === "side-1")?.look).toBe(`asked; ${said("en").counted}`);
    expect(movedParts({ move: { suppose: { sides: ["side-1", "inner-1"] } } })).toEqual([
      "side-1",
      "inner-1",
    ]);
  });

  test("leaves out the lengths of equal sides that no clear place holds, on the figure and in words", () => {
    const plus = named("lengths-3-plus");
    const laid = layout(plus, PANEL);
    const bare = laid.plane?.edges.filter((edge) => edge.label.width === 0) ?? [];
    expect(bare.length).toBeGreaterThan(0);
    const start = dots.start(plus);
    const showing = answerOf(plus, start, unasked);
    if (typeof showing === "string") throw new Error(showing);
    const held = heldOf(plus, start);
    const state = stateLaid(laid, held);
    const told = shownLaid(laid, state.height, showing);
    const parts = shownParts(laid, held, state, "en", told);
    const id = `side-${bare[0]?.number}`;
    expect(parts.find((part) => part.id === id)?.look).toBe("");
    const written = told.over.filter((figure) => figure.look === "told");
    expect(written).toHaveLength(showing.lengths.length - bare.length);
  });
});
