// The solver's showings on the panel of sums, in Node: the steps and the answer of the lesson's
// scenes and a task's, their refusals, two showings of one version together, what each lays over the
// layout — a badge at each step's place, the rings and the "?" framed —, the numbers shown in place
// of what the state lays, the parts' words in both languages, and every vector at every width.
import { describe, expect, test } from "vitest";
import { sums } from "../../kinds/sums/index.ts";
import type { Drawn } from "../line/shapes.ts";
import { panelLayout } from "./layout.ts";
import { markShape } from "./marks.ts";
import { answerShown, joined, type Showing, shownLaid, shownSaid, stepsShown } from "./showings.ts";
import { partsOf, shownFigures } from "./shown.ts";
import { named, PANEL, sceneOf, vectors, WIDTHS, within } from "./vectors.fixture.ts";

const key = named("sums-key");
const fork = named("sums-fork");
const priya = named("number-puzzles-priya-wall");

/** A showing as the handles give it, or the test fails on a refusal. */
const surely = (shown: Showing | string): Showing => {
  if (typeof shown === "string") throw new Error(`refused: ${shown}`);
  return shown;
};

const texts = (figures: readonly Drawn[]) =>
  figures.flatMap((f) => (f.el === "text" ? [[f.look, f.text]] : []));

describe("the steps", () => {
  test("the key: the '?' tried with 3, then the middle row by the pairs under it", () => {
    expect(stepsShown(key)).toEqual({
      numbers: new Map([
        ["brick-1-2", 3],
        ["brick-2-1", 5],
        ["brick-2-2", 10],
      ]),
      steps: ["brick-1-2", "brick-2-1", "brick-2-2"],
      ringed: ["brick-1-1", "brick-1-2", "brick-1-3"],
      framed: [],
    });
  });

  test("the fork: the left side first, then the bottom and the right, each side ringed", () => {
    expect(surely(stepsShown(fork))).toMatchObject({
      steps: ["slot-5", "slot-3", "slot-2"],
      ringed: ["line-left", "line-bottom", "line-right"],
    });
    expect([...surely(stepsShown(fork)).numbers.values()]).toEqual([6, 4, 3]);
  });

  test("Priya's wall: the middle row first, then the top, which is asked", () => {
    expect(surely(stepsShown(priya))).toMatchObject({
      steps: ["brick-2-1", "brick-2-2", "brick-3-1"],
      ringed: ["brick-1-1", "brick-1-2", "brick-1-3", "brick-2-1", "brick-2-2"],
    });
  });
});

describe("the answer", () => {
  test("every place's number, the '?' framed", () => {
    expect(answerShown(key)).toEqual({
      numbers: new Map([
        ["brick-1-2", 3],
        ["brick-2-1", 5],
        ["brick-2-2", 10],
      ]),
      steps: [],
      ringed: [],
      framed: ["brick-1-2"],
    });
    expect(surely(answerShown(fork)).framed).toEqual(["slot-2"]);
    expect(surely(answerShown(priya)).numbers.get("brick-3-1")).toBe(17);
  });

  test("frames nothing on a figure that asks no place", () => {
    expect(surely(answerShown(named("sums-look"))).framed).toEqual([]);
  });
});

describe("the refusals", () => {
  test("on a target, and where the figure settles no place", () => {
    const target = sceneOf({ targets: [{ id: "a", rings: [3, 1], hits: [1] }] });
    expect(stepsShown(target)).toBe("no-figure");
    expect(answerShown(target)).toBe("no-figure");
    const open = named("sums-cases");
    expect(stepsShown(open)).toBe("no-steps");
    expect(answerShown(open)).toBe("no-answer");
  });
});

describe("two showings of one version", () => {
  test("the steps and the answer together: their numbers, the steps, the rings and the frame", () => {
    const both = joined(surely(stepsShown(key)), surely(answerShown(key)));
    expect(both).toEqual({
      numbers: surely(answerShown(key)).numbers,
      steps: ["brick-1-2", "brick-2-1", "brick-2-2"],
      ringed: ["brick-1-1", "brick-1-2", "brick-1-3"],
      framed: ["brick-1-2"],
    });
    expect(joined(both, surely(stepsShown(key)))).toEqual(both);
  });
});

describe("what a showing lays", () => {
  test("a badge with each step at the top right of its place, the rings and the frame", () => {
    const l = panelLayout(key, PANEL);
    const shown = shownLaid(l, joined(surely(stepsShown(key)), surely(answerShown(key))));
    expect(texts(shown.figures)).toEqual([
      ["shown-way", "1"],
      ["shown-way", "2"],
      ["shown-way", "3"],
    ]);
    const badges = shown.figures.filter((f) => f.look === "shown-badge");
    for (const [i, badge] of badges.entries()) {
      const box = l.places.find((p) => p.id === ["brick-1-2", "brick-2-1", "brick-2-2"][i])?.box;
      if (badge.el !== "rect" || box === undefined) throw new Error("no badge");
      expect(within(badge, box)).toBe(true);
      expect(badge.x + badge.width).toBeCloseTo(box.x + box.width);
      expect(badge.y).toBeCloseTo(box.y);
    }
    expect(shown.marks).toEqual([
      { id: "brick-1-1", kind: "step" },
      { id: "brick-1-2", kind: "step" },
      { id: "brick-1-3", kind: "step" },
      { id: "brick-1-2", kind: "answer" },
    ]);
    expect(shownLaid(l, undefined)).toEqual({ figures: [], marks: [] });
  });

  test("its numbers in the green in place of the learner's fill and a supposition", () => {
    const l = panelLayout(fork, PANEL);
    const state = {
      ...sums.start(fork),
      filled: { "slot-3": 3 },
      supposed: { at: "slot-2", number: 4 },
    };
    const numbers = surely(answerShown(fork)).numbers;
    const laid = texts(shownFigures(l, fork, state, undefined, numbers).figures);
    expect(laid.filter(([look]) => look === "number shown")).toEqual([
      ["number shown", "3"],
      ["number shown", "4"],
      ["number shown", "6"],
    ]);
    expect(laid.some(([look]) => look === "number supposed" || look === "number filled")).toBe(
      false,
    );
  });

  test("says each place's step and number, a number shown, a ring and the answer, in both languages", () => {
    const l = panelLayout(key, PANEL);
    const parts = partsOf(l, key, { filled: { "brick-1-2": 5 }, chosen: null }, "en");
    const both = joined(surely(stepsShown(key)), surely(answerShown(key)));
    const looks = (lang: "en" | "ru") =>
      new Map(
        shownSaid(partsOf(l, key, sums.start(key), lang), both, lang).map((p) => [p.id, p.look]),
      );
    expect(looks("en").get("brick-1-2")).toBe("step 1: 3, ringed, answer");
    expect(looks("en").get("brick-2-2")).toBe("step 3: 10");
    expect(looks("en").get("brick-1-1")).toBe("ringed");
    expect(looks("en").get("box")).toBe("");
    expect(looks("ru").get("brick-1-2")).toBe("шаг 1: 3, обведено, ответ");
    const answered = shownSaid(parts, surely(answerShown(key)), "en");
    expect(answered.find((p) => p.id === "brick-1-2")?.look).toBe("5, shown 3, answer");
    expect(shownSaid(parts, undefined, "en")).toBe(parts);
  });
});

describe("every vector at every width", () => {
  test("lays each showing's badges within their places and every mark round a part, within the panel", () => {
    let laid = 0;
    for (const { file, scene } of vectors) {
      for (const width of WIDTHS) {
        const l = panelLayout(scene, width);
        const parts = new Map(partsOf(l, scene, sums.start(scene), "en").map((p) => [p.id, p]));
        for (const shown of [stepsShown(scene), answerShown(scene)]) {
          if (typeof shown === "string") continue;
          const { figures, marks } = shownLaid(l, shown);
          for (const badge of figures.filter((f) => f.look === "shown-badge")) {
            if (badge.el !== "rect") throw new Error("a badge is a rectangle");
            expect(
              l.places.some((p) => within(badge, p.box)),
              `${file} ${width}`,
            ).toBe(true);
          }
          for (const mark of marks) {
            const part = parts.get(mark.id);
            expect(part, `${file} ${width} ${mark.id}`).toBeDefined();
            const shape = markShape(mark, part as NonNullable<typeof part>, l);
            const points = "rect" in shape ? [shape.rect] : shape.polygon;
            for (const p of points) {
              expect(p.x, file).toBeGreaterThanOrEqual(0);
              expect(p.y, file).toBeGreaterThanOrEqual(0);
              expect(p.x, file).toBeLessThanOrEqual(l.width);
              expect(p.y, file).toBeLessThanOrEqual(l.height);
            }
          }
          laid += 1;
        }
      }
    }
    expect(laid).toBeGreaterThan(60);
  });
});
