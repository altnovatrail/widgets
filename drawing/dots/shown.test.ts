// The solver's showings on the panel of dots: the figures of a size or all and the answer, read off
// the scene's goal, and their refusals; two showings of one version together; the line of figures
// under what the state lays, past a hairline, with the height the panel then asks, and the answer's
// marks; the parts that say the showing in both languages; and, on every scene vector of lines and
// of squared paper and every state it reaches, the answer within the panel under every part of the
// state, which it moves none of.
import { describe, expect, test } from "vitest";
import type { State } from "../../kinds/dots/kind.ts";
import { layout } from "./layout.ts";
import { heldOf, shownParts, sized, stateLaid } from "./showing.ts";
import { answerShown, figuresShown, joined, type Showing, shownLaid } from "./shown.ts";
import { bandsNamed, named, PANEL, vectors, WIDTHS, within } from "./vectors.fixture.ts";

const key = named("dots-lesson-key-copies");
const SIX = [[1], [2], [3], [1, 2], [2, 3], [1, 2, 3]];
const showing = (shown: Showing | string): Showing => {
  if (typeof shown === "string") throw new Error(`refused: ${shown}`);
  return shown;
};

describe("what the showings read off the scene", () => {
  test("the figures of a size, or all in the count's order, and the answer with its count", () => {
    expect(figuresShown(key, 1)).toEqual({ figures: SIX.slice(0, 3), count: null, bands: [] });
    expect(figuresShown(key, 2)).toEqual({
      figures: [
        [1, 2],
        [2, 3],
      ],
      count: null,
      bands: [],
    });
    expect(figuresShown(key, undefined)).toEqual({ figures: SIX, count: null, bands: [] });
    expect(answerShown(key)).toEqual({ figures: SIX, count: 6, bands: [] });
    expect(showing(answerShown(named("dots-lesson-riddle"))).figures).toHaveLength(8);
  });

  test("on bands, the answer is the bands that are the shape, the count framed where a box holds it", () => {
    expect(answerShown(bandsNamed("dots-lesson-fork"))).toEqual({
      figures: [],
      count: null,
      bands: ["a", "c"],
    });
    const leaning = showing(answerShown(bandsNamed("figure-counting-bands-leaning-squares")));
    expect(leaning.count).toBe(leaning.bands.length);
    expect(figuresShown(bandsNamed("dots-lesson-fork"), undefined)).toBe("no-drawing");
  });

  test("refuse a scene with no goal, a goal of no drawing and a size no figure has", () => {
    expect(figuresShown(named("dots-cases"), 1)).toBe("no-goal");
    expect(answerShown(named("dots-cases"))).toBe("no-goal");
    expect(answerShown(bandsNamed("dots-bands-cases"))).toBe("no-goal");
    expect(figuresShown(key, 4)).toBe("no-figure");
    // A drawing that holds no figure of the shape shows no copy, and frames 0.
    const none = named("dots-copies-none");
    expect(figuresShown(none, undefined)).toBe("no-figure");
    expect(answerShown(none)).toEqual({ figures: [], count: 0, bands: [] });
  });

  test("two of one version lie together, each figure once in the count's order", () => {
    const two = showing(figuresShown(key, 2));
    const one = showing(figuresShown(key, 1));
    expect(joined(two, one).figures).toEqual(SIX.slice(0, 5));
    expect(joined(two, showing(answerShown(key)))).toEqual({ figures: SIX, count: 6, bands: [] });
    expect(joined(showing(answerShown(key)), one).count).toBe(6);
  });
});

describe("what the answer lays on the key's panel of 298", () => {
  const l = layout(key, PANEL);
  const state: State = { picked: [2], kept: [[1]], chosen: 3 };
  const held = heldOf(key, state);
  const laid = stateLaid(l, held);
  const told = shownLaid(l, laid.height, showing(answerShown(key)));

  test("a hairline and six copies in green under the line of copies, the panel a line higher", () => {
    expect(told.figures[0]).toMatchObject({ el: "rect", look: "hair", y: laid.height - 0.5 });
    const frames = told.figures.filter((f) => f.look === "copy shown");
    expect(frames).toHaveLength(6);
    expect(told.figures.filter((f) => f.look === "copy-shade shown")).toHaveLength(6);
    expect(told.box).toMatchObject({ y: laid.height + 8, width: 288, height: 36 });
    expect(told.height).toBe(laid.height + 8 + 36 + 6);
    expect(told.marks).toEqual([{ id: "box-6", kind: "answer" }]);
    const grown = sized(l, key, state, told.showing);
    expect(grown.height).toBe(told.height);
    expect(sized(grown, key, state, told.showing)).toBe(grown);
    expect(sized(grown, key, state).height).toBe(laid.height);
  });

  test("says the answer on its number and each figure on the line's part, in both languages", () => {
    const looks = (lang: "en" | "ru") =>
      shownParts(l, held, laid, lang, told)
        .filter((part) => part.look !== "" && !part.id.startsWith("copies"))
        .map((part) => [part.id, part.label, part.look]);
    expect(looks("en")).toEqual([
      ["piece-2", "Piece 2", "shaded"],
      ["box-3", "Pip's box: 3", "chosen"],
      ["box-6", "Pip's box: 6", "answer"],
      ["shown", "Figures shown", "figures: 1; 2; 3; 1, 2; 2, 3; 1, 2, 3"],
    ]);
    expect(looks("ru").slice(2)).toEqual([
      ["box-6", "Коробка Пипа: 6", "ответ"],
      ["shown", "Показанные фигуры", "фигуры: 1; 2; 3; 1, 2; 2, 3; 1, 2, 3"],
    ]);
    const chosen = heldOf(key, { picked: [], kept: [], chosen: 6 });
    const box = shownParts(l, chosen, stateLaid(l, chosen), "en", told).find(
      (part) => part.id === "box-6",
    );
    expect(box?.look).toBe("chosen; answer");
  });

  test("on bands rings each band of the answer, says it, and lays no line", () => {
    const fork = bandsNamed("dots-lesson-fork");
    const lf = layout(fork, PANEL);
    const checked = heldOf(fork, { checked: ["a"] });
    const laidF = stateLaid(lf, checked);
    const ringed = shownLaid(lf, laidF.height, showing(answerShown(fork)));
    expect(ringed.figures).toEqual([]);
    expect(ringed.height).toBe(laidF.height);
    expect(ringed.marks).toEqual([
      { id: "band-a", kind: "answer" },
      { id: "band-c", kind: "answer" },
    ]);
    const parts = shownParts(lf, checked, laidF, "en", ringed);
    expect(parts.find((part) => part.id === "band-a")?.look).toMatch(/^checked; .*; answer$/);
    expect(parts.find((part) => part.id === "band-c")?.look).toBe("answer");
    expect(parts.some((part) => part.id === "shown")).toBe(false);
  });
});

describe("the answer on every scene vector of lines and of squared paper, at every state it reaches", () => {
  for (const { file, scene, states } of vectors) {
    const answer = answerShown(scene);
    if (typeof answer === "string") continue;
    for (const width of WIDTHS) {
      test(`${file} at ${width}: within the panel, under every part of the state`, () => {
        const l = layout(scene, width);
        for (const state of states) {
          const held = heldOf(scene, state);
          const laid = stateLaid(l, held);
          const told = shownLaid(l, laid.height, answer);
          const at = `${file} at ${width}, ${JSON.stringify(state)}`;
          const panel = { x: 0, y: 0, width, height: told.height };
          const before = shownParts(l, held, laid, "en");
          const parts = shownParts(l, held, laid, "en", told);
          expect(
            parts.slice(0, before.length).map((p) => p.box),
            at,
          ).toEqual(before.map((p) => p.box));
          expect(new Set(parts.map((part) => part.id)).size, at).toBe(parts.length);
          for (const part of parts) expect(within(part.box, panel), `${at} ${part.id}`).toBe(true);
          if (told.box !== null) expect(told.box.y, at).toBeGreaterThan(laid.height);
        }
      });
    }
  }
});
