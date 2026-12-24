// Where the panel of dots lays figures on squared paper, and what a state and a tap do on them: on
// every scene vector, at every width, the sheet, its letters and every part within the panel and
// each square whose halves a tap joins a finger's size; two halves joined by a tap on each, with
// the words of every refusal and the squares made in the tray; how an option takes the halves,
// counted by numbers; the tutor's count, and the box round a slanting side; and the words in both
// languages.
import { describe, expect, test } from "vitest";
import { dots } from "../../kinds/dots/index.ts";
import type { Move, Scene, State } from "../../kinds/dots/kind.ts";
import type { Box } from "../frame.ts";
import { bounds, type Drawn } from "../line/shapes.ts";
import { movedParts, refusalWords, type Target, tapSaid, targets } from "./gesture.ts";
import { layout, TARGET } from "./layout.ts";
import { heldOf, heldUnder, shownParts, stateLaid } from "./showing.ts";
import { shownLaid } from "./shown.ts";
import { answerOf } from "./stickShown.ts";
import { refusal } from "./text.ts";
import { allVectors, expectOutlines, PANEL, sceneOf, WIDTHS, within } from "./vectors.fixture.ts";

const sheets = allVectors.filter(({ scene }) => scene.squares !== null);
const named = (file: string): Scene =>
  (sheets.find((v) => v.file === `${file}.json`) as { scene: Scene }).scene;
const at = { version: 0, seed: "0" };

const play = (scene: Scene, state: State, move: Move): State => {
  const played = dots.play(scene, state, move, at);
  if (!played.ok) throw new Error(played.reason);
  return played.state;
};

const boxOf = (figure: Drawn): Box => {
  const b = bounds(figure);
  return { x: b.x0, y: b.y0, width: b.x1 - b.x0, height: b.y1 - b.y0 };
};

const unasked = () => {
  throw new Error("the solver is asked");
};

const looksOf = (figures: readonly Drawn[], look: string) =>
  figures.filter((figure) => figure.look === look);
const textsOf = (figures: readonly Drawn[], look: string) =>
  looksOf(figures, look).map((figure) => ("text" in figure ? figure.text : ""));

describe("a figure on squared paper laid", () => {
  test("is every vector's, within the panel at every width, its squares a finger's size where a tap joins them", {
    timeout: 60_000,
  }, () => {
    expect(sheets.length).toBeGreaterThan(5);
    for (const { file, scene, states } of sheets) {
      for (const width of [...WIDTHS, 1024]) {
        const l = layout(scene, width);
        const panel = { x: 0, y: 0, width, height: l.height };
        for (const state of states) {
          const held = heldOf(scene, state);
          const laid = stateLaid(l, held);
          const parts = shownParts(l, held, laid, "en");
          expect(new Set(parts.map((part) => part.id)).size, file).toBe(parts.length);
          expectOutlines(parts, file);
          for (const part of parts) {
            expect(within(part.box, panel), `${file} ${width} ${part.id}`).toBe(true);
          }
          for (const figure of l.figures) {
            expect(within(boxOf(figure), panel), `${file} ${width} ${figure.look}`).toBe(true);
          }
          for (const target of targets(scene, l, null, [], undefined, [], held.joined)) {
            expect(Math.min(target.box.width, target.box.height)).toBeGreaterThanOrEqual(TARGET);
          }
        }
      }
    }
  });

  test("writes a figure's letter where four of its whole squares meet, or in one, or at its middle", () => {
    const l = layout(named("area-3-two"), PANEL);
    const { cell, sheet } = l.squares as NonNullable<typeof l.squares>;
    const [a] = looksOf(l.figures, "letter");
    // The middle of a figure of 4 by 3 squares lies on no crossing: the nearest is a half up or down.
    expect(a).toMatchObject({ text: "A", x: sheet.x + 2 * cell });
    const letterOf = (corners: number[][]) => {
      const scene = sceneOf({
        squares: { across: 4, down: 4, figures: [{ label: "K", corners }] },
        operations: {},
      });
      const laid = layout(scene, 640);
      const { cell: c, sheet: s } = laid.squares as NonNullable<typeof laid.squares>;
      const letter = looksOf(laid.figures, "letter")[0] as unknown as { x: number; y: number };
      return [(letter.x - s.x) / c, (letter.y - s.y) / c];
    };
    expect(
      letterOf([
        [0, 0],
        [3, 0],
        [3, 1],
        [0, 1],
      ]),
    ).toEqual([1.5, 0.5]);
    expect(
      letterOf([
        [0, 0],
        [4, 0],
        [0, 1],
      ]),
    ).toEqual([2, 0.5]);
  });
});

describe("two halves joined by a tap on each", () => {
  const scene = named("area-3-key");
  const l = layout(scene, PANEL);
  const start = dots.start(scene);
  const tapsAt = (state: State, chosen?: string) =>
    targets(scene, l, null, [], chosen, [], heldOf(scene, state).joined);
  const on = (list: readonly Target[], id: string) => list.find((t) => t.id === id) as Target;

  test("choose the first and join the second, a tap on the first again letting it go", () => {
    expect(on(tapsAt(start), "cell-1.4")).toMatchObject({ lift: "cell-1.4" });
    const list = tapsAt(start, "cell-1.4");
    expect(on(list, "cell-1.4")).toMatchObject({ lift: "cell-1.4" });
    const second = on(list, "cell-6.4");
    expect(second.move).toEqual({ join: ["cell-1.4", "cell-6.4"] });
    expect(movedParts({ move: second.move as Move })).toEqual(["cell-1.4", "cell-6.4"]);
  });

  test("lie tinted and as a square in the tray, which says how many it holds", () => {
    const state = play(scene, start, { join: ["cell-1.4", "cell-6.4"] });
    const held = heldOf(scene, state);
    const laid = stateLaid(l, held);
    const figures = [...laid.shaded, ...laid.sticks, ...laid.lengths];
    expect(looksOf(figures, "half-joined")).toHaveLength(2);
    expect(looksOf(figures, "made-square")).toHaveLength(1);
    const said = (lang: "en" | "ru") => {
      const second = on(tapsAt(start, "cell-1.4"), "cell-6.4");
      return tapSaid(second, shownParts(l, held, laid, lang), undefined, lang);
    };
    expect(said("en")).toMatch(/1/);
    expect(said("ru")).toMatch(/[а-я].*1/i);
  });

  test("say why a square is no half to join, and why one is joined already", () => {
    const state = play(scene, start, { join: ["cell-1.4", "cell-6.4"] });
    const list = tapsAt(state);
    expect(on(list, "cell-3.3").refused).toBe("no-half");
    expect(on(list, "cell-1.4").refused).toBe("joined");
    expect(on(list, "cell-0.0")).toBeUndefined();
    for (const lang of ["en", "ru"] as const) {
      const words = refusalWords(scene, l, lang);
      expect(words).toContain(refusal("no-half", lang));
      expect(words).toContain(refusal("joined", lang));
    }
  });

  test("take no tap on a sheet whose squares are narrower than a finger", () => {
    const wide = sceneOf({
      squares: {
        across: 12,
        down: 4,
        figures: [
          {
            corners: [
              [0, 0],
              [1, 0],
              [2, 1],
              [2, 2],
              [1, 2],
              [0, 1],
            ],
          },
        ],
      },
      operations: {},
    });
    const narrow = layout(wide, 240).squares;
    // A phone's panel holds the widest sheet's squares at a finger's size.
    expect(layout(wide, PANEL).squares?.cell).toBe(TARGET);
    expect(narrow?.cell).toBeLessThan(TARGET);
    expect(narrow?.joins).toBe(false);
  });
});

describe("an option's count of the halves", () => {
  const scene = named("area-3-fork");
  const l = layout(scene, PANEL);
  const start = dots.start(scene);
  const counted = (halves: "as-wholes" | "left-out" | "in-twos") => {
    const held = heldOf(scene, play(scene, start, { suppose: { halves } }));
    const laid = stateLaid(l, held);
    return {
      figures: [...laid.shaded, ...laid.sticks, ...laid.lengths],
      parts: shownParts(l, held, laid, "ru"),
    };
  };

  test("numbers every square it counts: each half a whole one, none, or two and two", () => {
    const last = (halves: "as-wholes" | "left-out" | "in-twos") =>
      textsOf(counted(halves).figures, "counted").at(-1);
    expect(last("as-wholes")).toBe("11");
    expect(last("left-out")).toBe("7");
    expect(last("in-twos")).toBe("9");
    expect(looksOf(counted("left-out").figures, "count-out")).toHaveLength(4);
    expect(movedParts({ move: { suppose: { halves: "in-twos" } } })).toEqual(["figure-1"]);
    const looks = (["as-wholes", "left-out", "in-twos"] as const).map(
      (halves) => counted(halves).parts.find((part) => part.id === "figure-1")?.look,
    );
    expect(new Set(looks).size).toBe(3);
  });
});

describe("the answer on squared paper", () => {
  const shownOn = (file: string) => {
    const scene = named(file);
    const l = layout(scene, PANEL);
    const start = dots.start(scene);
    const showing = answerOf(scene, start, unasked);
    if (typeof showing === "string") throw new Error(showing);
    const held = heldOf(scene, start);
    const laid = stateLaid(l, held);
    const told = shownLaid(l, laid.height, showing);
    const parts = shownParts(l, held, laid, "en", told);
    return { showing, figures: [...told.under, ...told.over], parts };
  };

  test("numbers the squares of each figure asked and frames the area", () => {
    const key = shownOn("area-3-key");
    expect(key.showing).toMatchObject({ framed: 12, areas: [1] });
    expect(textsOf(key.figures, "counted shown")).toHaveLength(15);
    const two = shownOn("area-3-two");
    expect(two.showing).toMatchObject({ framed: 2, areas: [2, 1] });
    expect(two.parts.find((part) => part.id === "figure-2")?.look).toContain("answer");
  });

  test("marks a half with no other a half, where only the difference of two figures is whole", () => {
    const trapezoid = (x: number, wide: number, label: string) => ({
      label,
      corners: [
        [x, 0],
        [x + wide, 0],
        [x + wide + 1, 1],
        [x, 1],
      ],
    });
    const scene = sceneOf({
      squares: { across: 11, down: 3, figures: [trapezoid(0, 5, "A"), trapezoid(7, 3, "B")] },
      operations: { choose: {} },
      box: [2, 3],
      goal: { area: { more: 1, than: 2 } },
    });
    const l = layout(scene, 640);
    const showing = answerOf(scene, dots.start(scene), unasked);
    if (typeof showing === "string") throw new Error(showing);
    const over = shownLaid(l, l.height, showing).over;
    expect(textsOf(over, "counted shown")).toEqual([
      "1",
      "2",
      "3",
      "4",
      "5",
      "½",
      "1",
      "2",
      "3",
      "½",
    ]);
  });

  test("stands alone over an option's count, which it lets go while it stands", () => {
    const scene = named("area-3-fork");
    const start = dots.start(scene);
    const state = play(scene, start, { suppose: { halves: "as-wholes" } });
    const showing = answerOf(scene, state, unasked);
    if (typeof showing === "string") throw new Error(showing);
    expect(heldUnder(scene, state, showing).supposed).toBeNull();
    expect(heldUnder(scene, state, undefined).supposed).toEqual({ halves: "as-wholes" });
  });

  test("lays the box a slanting side of another slope halves, and the pairs of halves alone", () => {
    expect(looksOf(shownOn("area-3-half-of-its-box").figures, "halved")).toHaveLength(1);
    const pairs = shownOn("area-3-key-pairs");
    expect(pairs.showing).toMatchObject({ squared: true, framed: null });
    expect(textsOf(pairs.figures, "counted shown")).toEqual(["1", "1", "2", "2", "3", "3"]);
  });
});
