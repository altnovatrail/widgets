// The panel of balance where the sum of the rows is shared: its place laid for every row at once and
// four rows within a phone's sheet and an iPad's; letters in place of shapes; the button and a row
// taken off the share; what a fork supposes of one of each, at the "?", under it and in the marks; the
// parts and their words.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { balance } from "../../kinds/balance/index.ts";
import type { Move, Scene, State } from "../../kinds/balance/kind.ts";
import { parts } from "../../kinds/balance/parts.ts";
import { overlap, within } from "../boxes.fixture.ts";
import type { Drawn } from "../line/shapes.ts";
import { answerShown, valuesShown } from "./answer.ts";
import { targets } from "./gesture.ts";
import { layout, panelParts } from "./layout.ts";
import { rowFigures, shownFigures } from "./picture.ts";
import {
  drawnItems,
  heldUnder,
  rowLooks,
  rowMarks,
  rowsHeldOf,
  sumWords,
  togetherNote,
} from "./rowShowing.ts";
import type { LaidRows } from "./rows.ts";
import { tapped } from "./showing.ts";
import { refusedSaid, thingWord } from "./text.ts";

const read = (name: string): Scene => {
  const file = new URL(`../../kinds/balance/vectors/${name}.json`, import.meta.url);
  const done = balance.read(JSON.parse(readFileSync(file, "utf8")).scene);
  if (!done.ok) throw new Error(JSON.stringify(done.errors));
  return done.scene;
};
const key = read("shape-sums-5-key");
const fork = read("shape-sums-5-fork");
const played = (scene: Scene, ...moves: object[]): State =>
  moves.reduce<State>((state, move, version) => {
    const done = balance.play(scene, state, move as Move, { version, seed: "0" });
    if (!done.ok) throw new Error(done.reason);
    return done.state;
  }, balance.start(scene));
const join = (row: number) => ({ join: row });
const share = { share: true };
const suppose = (together: number) => ({ suppose: { together } });
const every = [1, 2, 3, 4].map(join);
const STATES = [[], [join(1)], every, [...every, share], [...every, share, join(1)]];

const laid = (
  scene: Scene,
  state: State = balance.start(scene),
  width = 298,
  lang: "en" | "ru" = "en",
  hidden: readonly string[] = [],
) => layout(scene, width, lang, hidden, state).rows as LaidRows;
const texts = (figures: readonly Drawn[]): string[] =>
  figures.flatMap((f) => (f.el === "text" ? [f.text] : []));

describe("the place of a sum shared", () => {
  test.each([298, 306, 634, 760])(
    "keeps every part where it lies in whatever state, each target of a finger's size, at %i CSS px",
    (width) => {
      const first = laid(key, undefined, width);
      const { height } = layout(key, width, "en");
      for (const moves of STATES) {
        const state = played(key, ...moves);
        const l = laid(key, state, width);
        expect([l.sum?.box, l.sum?.button?.box, l.rows, l.numbers]).toEqual([
          first.sum?.box,
          first.sum?.button?.box,
          first.rows,
          first.numbers,
        ]);
        expect(layout(key, width, "en", [], state).height).toBe(height);
        for (const { box } of l.sum?.row?.items ?? []) {
          expect(within(box, first.sum?.box ?? box)).toBe(true);
        }
        const reach = targets(key, layout(key, width, "en", [], state));
        reach.forEach(({ box }, i) => {
          expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(24);
          for (const other of reach.slice(i + 1)) expect(overlap(box, other.box)).toBe(false);
        });
      }
    },
  );

  test("keeps four rows within a tapped step's height, on a phone and on an iPad", () => {
    expect(layout(key, 298, "en").height).toBeLessThanOrEqual(350);
    expect(layout(key, 634, "en").height).toBeLessThanOrEqual(470);
    // Two rows on an iPad keep the sizes of any other new row.
    const pill = (scene: Scene) => laid(scene, undefined, 634).numbers[0]?.box.height ?? 0;
    expect(pill(fork)).toBeGreaterThan(pill(key));
  });

  test("rings the row off the share, and says so", () => {
    const state = played(key, ...every, share, join(1));
    const looks = Object.fromEntries(rowLooks(key, laid(key, state), rowsHeldOf(key, state), "en"));
    expect(looks).toMatchObject({
      "row-1": "taken off the new row",
      "row-2": "in the new row",
      sum: "shapes: 1, together 24",
      share: "shared by 3, not now",
    });
    const badges = laid(key, state)
      .figures.map(({ look }) => look)
      .filter((look) => /badge/.test(look));
    expect(badges).toEqual(["row-badge off", "row-badge", "row-badge", "row-badge"]);
  });

  test("says on its place and its button what a tap does, in both languages", () => {
    const said = (lang: "en" | "ru", ...moves: object[]) =>
      texts(sumWords(laid(key, played(key, ...moves), 298, lang), lang));
    expect(said("en")).toEqual(["the added rows go here", "Share"]);
    expect(said("ru")).toEqual(["сюда складываются ряды", "Поделить"]);
    expect(said("en", ...every)).toEqual(["Share"]);
  });

  test("is tapped to share, the button hidden or not", () => {
    expect(tapped(key)({ move: share } as never)).toEqual(["share"]);
    for (const hidden of [[], ["share"], ["number-84"]]) {
      for (const moves of STATES) {
        const state = played(key, ...moves);
        const l = layout(key, 298, "en", hidden, state);
        const ids = parts(key, hidden, state).map((p) => p.id);
        expect(panelParts(key, l, "en").map((p) => p.id)).toEqual(ids);
        expect(ids.includes("share")).toBe(!hidden.includes("share"));
      }
    }
  });

  test("has words for each refusal of a tap in both languages", () => {
    const reasons = ["nothing-joined", "not-held", "row-off", "unlike-counts", "one-of-each"];
    for (const lang of ["en", "ru"] as const) {
      const said = reasons.map((reason) => refusedSaid(reason, lang));
      expect(new Set([...said, refusedSaid("other", lang)]).size).toBe(reasons.length + 1);
    }
  });
});

describe("a letter on a row", () => {
  test("is written as it is and said as it is, two of them smaller", () => {
    const size = (letter: string) => {
      const [figure] = shownFigures({ letter });
      return figure?.el === "text" ? figure.size : 0;
    };
    expect(texts(shownFigures({ letter: "x" }))).toEqual(["x"]);
    expect(size("ab")).toBeLessThan(size("x"));
    for (const lang of ["en", "ru"] as const) expect(thingWord({ letter: "x" }, lang)).toBe("x");
    expect(texts(rowFigures({ look: { letter: "x" }, written: null }))).toEqual(["x"]);
  });

  test("stands small over the number written for it", () => {
    const written = rowFigures({ look: { letter: "x" }, written: 12 });
    expect(texts(written)).toEqual(["x", "12"]);
    const [over, under] = written;
    if (over?.el !== "text" || under?.el !== "text") throw new Error("no text");
    expect(over.size).toBeLessThan(under.size);
    expect(over.y).toBeLessThan(under.y);
  });
});

describe("what a fork supposes of one of each", () => {
  const show = (width: number, lang: "en" | "ru", ...moves: object[]) => {
    const state = played(fork, ...moves);
    const l = laid(fork, state, width, lang);
    const held = rowsHeldOf(fork, state);
    return { l, held, said: texts(togetherNote(l, held, lang)) };
  };

  test("says what the new row then comes to, against what it holds", () => {
    const both = [join(1), join(2)];
    expect(show(298, "en", suppose(75), ...both).said).toEqual(["3 × 75 = 225,", "not 150"]);
    expect(show(298, "ru", suppose(10), ...both).said).toEqual(["3 × 10 = 30,", "а не 150"]);
    expect(show(298, "en", suppose(50), ...both).said).toEqual(["3 × 50 = 150"]);
    expect(show(298, "en", suppose(75), ...both, share).said).toEqual(["75,", "not 50"]);
    for (const moves of [[suppose(75)], [suppose(75), join(1)], both]) {
      expect(show(298, "en", ...moves).said).toEqual([]);
    }
  });

  test("is written in its room, clear of the rows, the button and the box", () => {
    for (const width of [298, 306, 634]) {
      for (const lang of ["en", "ru"] as const) {
        const { l, held } = show(width, lang, suppose(150), join(1), join(2));
        const note = l.sum?.note ?? { x: 0, y: 0, width: 0 };
        const button = l.sum?.button?.box ?? { x: 0, y: 0, width: 0, height: 0 };
        const lines = togetherNote(l, held, lang);
        expect(lines).toHaveLength(2);
        const middles = lines.map((f) => (f.el === "text" ? f.y : 0));
        for (const y of middles) {
          expect(y).toBeGreaterThan(button.y);
          expect(y).toBeLessThan(button.y + button.height);
        }
        expect(note.width).toBeGreaterThan(60);
        expect(note.x + note.width).toBeLessThanOrEqual(button.x);
      }
    }
  });

  test('stands at the "?", rings the "=" it does not fit, and is said', () => {
    const { l, held } = show(298, "en", suppose(75), join(1), join(2));
    const items = drawnItems(fork, l, held);
    expect(JSON.stringify(items)).toContain('"number":75');
    const marks = rowMarks(l, held, null);
    const ids = (kind: string) => marks.filter((m) => m.kind === kind).map(({ id }) => id);
    expect(ids("break")).toEqual(["sum-eq"]);
    expect(ids("supposed")).toHaveLength(1);
    const looks = Object.fromEntries(rowLooks(fork, l, held, "en"));
    expect(looks.sum).toBe("shapes: 6, together 150, supposed 3 × 75 = 225, not 150");
    expect(looks[ids("supposed")[0] ?? ""]).toBe("supposed 75");
    const right = show(298, "en", suppose(50), join(1), join(2));
    expect(rowMarks(right.l, right.held, null).some((m) => m.kind === "break")).toBe(false);
  });

  test("gives way to the solver's answer", () => {
    const { held } = show(298, "en", suppose(75), join(1), join(2));
    expect(heldUnder(held, undefined).together).not.toBeNull();
    expect(heldUnder(held, undefined, 50).together).toBeNull();
  });
});

test("the solver shows one of each together, and no letter it cannot tell", () => {
  expect(answerShown(key)).toMatchObject({ asked: 84 });
  expect(answerShown(fork)).toMatchObject({ asked: 50 });
  expect(valuesShown(read("shape-sums-5-letters-in-pairs"))).toBe("no-values");
});
