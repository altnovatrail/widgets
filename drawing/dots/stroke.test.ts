// A figure drawn in one stroke on the panel: at every width each point a square a finger holds,
// clear of every other's, with its disc and its name; a tap on a point that leads the pencil there,
// and what the panel says of it and of a tap the rules refuse; an option's stroke, numbered in its
// order with no number over a point, a line or another; and what the tutor shows of the next line
// and of the answer.
import { describe, expect, test } from "vitest";
import { dots } from "../../kinds/dots/index.ts";
import type { Move, Scene, State } from "../../kinds/dots/kind.ts";
import type { Box } from "../frame.ts";
import type { Language } from "../line/text.ts";
import { movedParts, refusalWords, tap, tapSaid, targets } from "./gesture.ts";
import { layout } from "./layout.ts";
import { heldOf, shownParts, stateLaid } from "./showing.ts";
import { joined, NOTHING, type Showing, shownLaid } from "./shown.ts";
import { answerOf, moveShown } from "./stickShown.ts";
import { layStroke, linesOf, strokeFigures } from "./stroke.ts";
import { refusal, said } from "./text.ts";
import { allVectors, jsonOf, overlap, PANEL, sceneOf, WIDTHS } from "./vectors.fixture.ts";

const named = (name: string): Scene => sceneOf(jsonOf(name));
const unasked = () => {
  throw new Error("the solver is asked");
};
const middle = ({ x, y, width, height }: Box) => ({ x: x + width / 2, y: y + height / 2 });

function stateOf(scene: Scene, stroke: string): State {
  let state = dots.start(scene);
  for (const point of stroke) {
    const played = dots.play(scene, state, { draw: point }, { version: 0, seed: "0" });
    if (!played.ok) throw new Error(played.reason);
    state = played.state;
  }
  return state;
}

/** The parts of a scene at a state that say something, with what they say. */
function looks(scene: Scene, state: State, lang: Language, showing?: Showing) {
  const l = layout(scene, PANEL);
  const held = heldOf(scene, state);
  const laid = stateLaid(l, held);
  const told = showing === undefined ? undefined : shownLaid(l, laid.height, showing);
  return Object.fromEntries(
    shownParts(l, held, laid, lang, told)
      .filter((part) => part.look !== "")
      .map((part) => [part.id, part.look]),
  );
}

const figures = allVectors.filter(({ scene }) => scene.stroke);

describe("the points of a figure to draw", () => {
  test("take a finger each at every width, clear of the others, their discs within the panel", {
    timeout: 60_000,
  }, () => {
    expect(figures.length).toBeGreaterThanOrEqual(12);
    for (const { file, scene } of figures) {
      for (const width of [240, ...WIDTHS, 1024]) {
        const l = layout(scene, width);
        const stroke = l.stroke as NonNullable<typeof l.stroke>;
        const at = `${file} at ${width}`;
        expect(stroke.draws, at).toBe(scene.plays.has("draw"));
        for (const [i, node] of stroke.nodes.entries()) {
          const { target, box } = node;
          expect(target.width, at).toBeGreaterThanOrEqual(24);
          expect(target.width, at).toBeLessThanOrEqual(44.001);
          expect(box.width + 0.001, at).toBeGreaterThanOrEqual(24);
          expect(box.x, at).toBeGreaterThanOrEqual(0);
          expect(box.y, at).toBeGreaterThanOrEqual(0);
          expect(box.x + box.width, at).toBeLessThanOrEqual(width);
          expect(box.y + box.height, at).toBeLessThanOrEqual(l.box?.box.y ?? l.height);
          for (const other of stroke.nodes.slice(i + 1)) {
            expect(overlap(target, other.target), at).toBe(false);
            expect(overlap(box, other.box), at).toBe(false);
          }
        }
      }
    }
  });

  test("take no tap where two stand closer than a finger, and their discs keep apart", () => {
    const close = sceneOf({
      points: { A: [0, 0], B: [1, 0], C: [24, 0], D10: [24, 24] },
      lines: [
        ["A", "B", "C"],
        ["C", "D10"],
      ],
      operations: { draw: {} },
      goal: { "one-stroke": {} },
    });
    const l = layout(close, PANEL);
    expect(l.stroke?.draws).toBe(false);
    expect(l.stroke?.radius).toBeLessThan(5);
    expect(targets(close, l, null)).toEqual([]);
    expect(refusalWords(close, l, "en")).toEqual([]);
    const names = stateLaid(l, heldOf(close, dots.start(close))).lengths.filter(
      (one) => one.el === "text",
    );
    expect(names.map((one) => one.text)).toEqual(["A", "B", "C", "D10"]);
  });

  test("are smaller where a line passes one by, and keep off the line", () => {
    const by = sceneOf({
      points: { A: [0, 0], B: [24, 0], C: [12, 5], D: [12, 17], E: [0, 12] },
      lines: [
        ["A", "B"],
        ["C", "D"],
        ["D", "E"],
        ["E", "A"],
        ["B", "D"],
      ],
      operations: { draw: {} },
      goal: { "one-stroke": {} },
    });
    const l = layout(by, 240);
    const at = (name: string) => l.stroke?.nodes.find((node) => node.name === name)?.at;
    const off = (at("C")?.y ?? 0) - (at("A")?.y ?? 0);
    const { radius = 0 } = l.stroke ?? {};
    expect(radius).toBeCloseTo(Math.min(11, off - 5), 6);
    expect(off - radius).toBeGreaterThanOrEqual(5);
  });

  test("lie lower over the row of options only while a finger still tells them apart", () => {
    const at = (name: string) => layout(named(name), PANEL).drawn as Box;
    expect(at("dots-stroke-window").height).toBeCloseTo(150, 6);
    const { box: _box, ...alone } = jsonOf("dots-stroke-window") as Record<string, unknown>;
    const free = sceneOf({ ...alone, operations: { draw: {} }, goal: { strokes: {} } });
    expect((layout(free, PANEL).drawn as Box).height).toBeCloseTo(220, 6);
    const thin = {
      points: { A: [0, 0], B: [0, 1], C: [0, 2], D: [0, 3], E: [0, 4] },
      lines: [["A", "B", "C", "D", "E"]],
      box: [1, 2],
      operations: { draw: {} },
      goal: { "one-stroke": {} },
    };
    const high = layout(sceneOf(thin), PANEL);
    expect((high.drawn as Box).height).toBeCloseTo(220, 6);
    expect(high.stroke?.draws).toBe(true);
  });

  test("are no figure's of any other drawing", () => {
    const l = layout(named("dots-lesson-key"), PANEL);
    expect(l.stroke).toBeNull();
    expect(layStroke(named("dots-lesson-key"), "phone", l.points)).toBeNull();
  });
});

describe("the pencil led by taps", () => {
  const scene = named("paths-4-key");
  const l = layout(scene, PANEL);
  const list = targets(scene, l, null);

  test("goes to the point tapped, anywhere in its square", () => {
    for (const node of l.stroke?.nodes ?? []) {
      const at = { x: node.target.x + 2, y: node.target.y + 2 };
      expect(tap(list, at, at)?.move).toEqual({ draw: node.name });
      expect(tap(list, middle(node.box), middle(node.box))?.id).toBe(`point:${node.name}`);
    }
    expect(movedParts({ move: { draw: "B" } })).toEqual(["point:B"]);
    expect(movedParts({ move: { suppose: { stroke: ["A", "B", "E", "B"] } } as Move })).toEqual([
      "point:A",
      "point:B",
      "point:E",
    ]);
  });

  test("leaves each line drawn and stands where it came to, said in both languages", () => {
    const state = stateOf(scene, "BAF");
    expect(looks(scene, state, "en")).toEqual({
      "seg:A-B": "drawn",
      "seg:A-F": "drawn",
      "point:F": "draw from here",
    });
    expect(looks(scene, state, "ru")).toEqual({
      "seg:A-B": "проведён",
      "seg:A-F": "проведён",
      "point:F": "веди отсюда",
    });
    const laid = stateLaid(l, heldOf(scene, state));
    expect(laid.lengths.filter(({ look }) => look === "drawn-line")).toHaveLength(2);
    expect(laid.lengths.filter(({ look }) => look === "node pencil")).toHaveLength(1);
    const target = list.find(({ id }) => id === "point:F") as (typeof list)[number];
    const parts = shownParts(l, heldOf(scene, state), laid, "en");
    expect(tapSaid(target, parts, undefined, "en")).toBe("Point F, draw from here");
    expect(tapSaid(target, parts, "drawn", "en")).toBe("This line is drawn.");
  });

  test("says why it goes nowhere, in the line whose room the panel keeps", () => {
    for (const lang of ["en", "ru"] as const) {
      const w = said(lang);
      const why = [w.here, w.noLine, w.drawnAlready, w.drawnWhole];
      expect(refusalWords(scene, l, lang)).toEqual([...why, w.refused]);
      expect(["here", "no-line", "drawn", "whole"].map((reason) => refusal(reason, lang))).toEqual(
        why,
      );
    }
  });
});

describe("an option's stroke", () => {
  test("is numbered in its order, no number over a point, a line of another or a number", {
    timeout: 60_000,
  }, () => {
    for (const { file, scene } of figures) {
      for (const width of WIDTHS) {
        const l = layout(scene, width);
        const stroke = l.stroke as NonNullable<typeof l.stroke>;
        const answer = answerOf(scene, dots.start(scene), unasked);
        const points = typeof answer === "string" ? undefined : answer.stroke?.points;
        if (points === undefined) continue;
        const { under, over } = strokeFigures(stroke, points, 1, " supposed");
        expect(under, file).toHaveLength(points.length - 1);
        const discs = over.flatMap((one) =>
          one.el === "circle" && one.look === "order supposed" ? [one] : [],
        );
        expect(discs, file).toHaveLength(points.length - 1);
        const at = `${file} at ${width}`;
        for (const [i, disc] of discs.entries()) {
          for (const { at: p } of stroke.nodes) {
            expect(Math.hypot(p.x - disc.cx, p.y - disc.cy), at).toBeGreaterThan(
              stroke.radius + stroke.number,
            );
          }
          for (const other of discs.slice(i + 1)) {
            expect(Math.hypot(other.cx - disc.cx, other.cy - disc.cy), at).toBeGreaterThan(
              2 * stroke.number,
            );
          }
        }
        const numbers = over.flatMap((one) =>
          one.el === "text" && one.look === "order-number supposed" ? [one.text] : [],
        );
        expect(numbers, file).toEqual(discs.map((_, i) => String(i + 1)));
      }
    }
  });

  test("has smaller numbers where larger ones would lie on a point or on one another", () => {
    const crowded = sceneOf({
      points: { A: [9, 0], B: [0, 18], C: [0, 6], D: [15, 15], E: [15, 12] },
      lines: ["CD", "AE", "BE", "AB", "DE"].map((line) => [...line]),
      goal: { "one-stroke": {} },
      operations: { draw: {} },
    });
    const { stroke } = layout(crowded, PANEL);
    const laid = stroke as NonNullable<typeof stroke>;
    const answer = answerOf(crowded, dots.start(crowded), unasked) as Showing;
    const { over } = strokeFigures(laid, answer.stroke?.points ?? [], 1, "");
    const discs = over.flatMap((one) => (one.el === "circle" && one.look === "order" ? [one] : []));
    expect(discs.map(({ r }) => r)).toEqual([6, 6, 6, 6, 6]);
    for (const [i, disc] of discs.entries()) {
      for (const { at } of laid.nodes) {
        expect(Math.hypot(at.x - disc.cx, at.y - disc.cy)).toBeGreaterThan(
          laid.radius + disc.r - 1,
        );
      }
      for (const other of discs.slice(i + 1)) {
        expect(Math.hypot(other.cx - disc.cx, other.cy - disc.cy)).toBeGreaterThan(2 * disc.r - 1);
      }
    }
  });

  test("says of each line which it is, and leaves the rest as they were", () => {
    const scene = named("paths-4-fork-look");
    const played = dots.play(
      scene,
      dots.start(scene),
      { suppose: { stroke: [..."ABC"] } },
      { version: 0, seed: "0" },
    );
    if (!played.ok) throw new Error(played.reason);
    expect(looks(scene, played.state, "en")).toEqual({
      "seg:A-B": "line of the stroke: 1",
      "seg:B-C": "line of the stroke: 2",
    });
    expect(looks(scene, played.state, "ru")["seg:B-C"]).toBe("линия росчерка: 2");
  });

  test("lays no line between two points none joins", () => {
    const { stroke } = layout(named("paths-4-key"), PANEL);
    expect(linesOf(stroke?.lines ?? [], ["A", "D", "C"]).map(({ line }) => line.id)).toEqual([
      "seg:C-D",
    ]);
    expect(strokeFigures(stroke as NonNullable<typeof stroke>, [], 1, "")).toEqual({
      under: [],
      over: [],
    });
  });
});

describe("what the tutor shows of a stroke", () => {
  const key = named("paths-4-key");

  test("is the point it begins at, then the next line from where the pencil stands", () => {
    expect(moveShown(key, dots.start(key), unasked)).toEqual({ ...NOTHING, points: ["B"] });
    const next = moveShown(key, stateOf(key, "BAF"), unasked);
    expect(next).toEqual({ ...NOTHING, stroke: { points: ["F", "E"], first: 3 } });
    expect(looks(key, stateOf(key, "BAF"), "en", next as Showing)["seg:F-E"]).toBe(
      "answer: line of the stroke: 3",
    );
  });

  test("is no line from a stroke that is stuck or drawn, or of a goal none meets", () => {
    for (const stroke of ["AB", "BAFEDCBE"]) {
      expect(moveShown(key, stateOf(key, stroke), unasked)).toBe("no-move");
    }
    const strokes = named("dots-stroke-window");
    expect(moveShown(strokes, dots.start(strokes), unasked)).toBe("no-move");
    const park = named("dots-stroke-walk");
    expect(moveShown(park, dots.start(park), unasked)).toBe("no-move");
    const suppose = named("dots-stroke-suppose");
    expect(moveShown(suppose, dots.start(suppose), unasked)).toBe("no-goal");
    expect(answerOf(suppose, dots.start(suppose), unasked)).toBe("no-goal");
  });

  test("is the rest of the learner's own stroke where it can be finished, else a whole one", () => {
    expect(answerOf(key, stateOf(key, "EDC"), unasked)).toEqual({
      ...NOTHING,
      stroke: { points: [..."CBAFEB"], first: 3 },
    });
    const whole = { ...NOTHING, stroke: { points: [..."BAFEDCBE"], first: 1 } };
    for (const stroke of ["", "AB", "BAFEDCBE"]) {
      expect(answerOf(key, stateOf(key, stroke), unasked)).toEqual(whole);
    }
  });

  test("rings the ends, or the points that let no one stroke draw the figure, the number framed", () => {
    const at = (name: string) => answerOf(named(name), dots.start(named(name)), unasked);
    expect(at("dots-stroke-ends")).toEqual({ ...NOTHING, points: ["B", "E"] });
    expect(at("dots-stroke-none")).toEqual({ ...NOTHING, points: [..."ABCD"] });
    expect(at("dots-stroke-window")).toEqual({ ...NOTHING, framed: 2, points: [..."BDFH"] });
    const strokes = named("dots-stroke-window");
    const shown = at("dots-stroke-window") as Showing;
    expect(looks(strokes, dots.start(strokes), "en", shown)).toEqual({
      "point:B": "answer",
      "point:D": "answer",
      "point:F": "answer",
      "point:H": "answer",
      "box-2": "answer",
    });
    const one = sceneOf({
      ...(jsonOf("dots-stroke-star") as object),
      box: [1, 2],
      operations: { choose: {} },
      goal: { strokes: {} },
    });
    expect(answerOf(one, dots.start(one), unasked)).toMatchObject({
      framed: 1,
      stroke: { first: 1 },
    });
  });

  test("rings every point of an odd number of lines where their number is asked, and frames it", () => {
    const beads = named("paths-4-red-beads-on-straws");
    expect(answerOf(beads, dots.start(beads), unasked)).toEqual({
      ...NOTHING,
      points: [..."ACEF"],
    });
    expect(moveShown(beads, dots.start(beads), unasked)).toBe("no-move");
    const asked = { operations: { draw: {}, choose: {} }, goal: { odd: {} } };
    const row = sceneOf({ ...jsonOf("paths-4-box"), ...asked, box: [1, 2] });
    expect(answerOf(row, dots.start(row), unasked)).toMatchObject({
      framed: 2,
      points: ["A", "E"],
    });
    expect(moveShown(row, dots.start(row), unasked)).toBe("no-move");
    const star = { ...jsonOf("dots-stroke-star"), goal: { odd: {} } };
    const none = sceneOf(star);
    expect(answerOf(none, dots.start(none), unasked)).toBe("no-answer");
    const zero = sceneOf({ ...star, box: [0, 1], operations: { choose: {} } });
    expect(answerOf(zero, dots.start(zero), unasked)).toEqual({ ...NOTHING, framed: 0 });
  });

  test("lies together with another showing of one reply", () => {
    const line: Showing = { ...NOTHING, stroke: { points: ["A", "B"], first: 1 } };
    const ring: Showing = { ...NOTHING, points: ["A"] };
    expect(joined(line, ring)).toEqual({ ...line, points: ["A"] });
    const next: Showing = { ...NOTHING, stroke: { points: ["D", "C"], first: 2 } };
    const rest: Showing = { ...NOTHING, stroke: { points: [..."DCBAFEB"], first: 2 } };
    expect(joined(rest, next)).toEqual(rest);
    expect(joined(next, rest)).toEqual(rest);
    expect(joined(ring, { ...line, points: ["A", "B"] })).toEqual({ ...line, points: ["A", "B"] });
  });
});
