// Three lists of things on the panel of logic: the three tables beside one column of names, on a
// phone's panel and at the test host's width, each cell a tap's size; the fork's supposition, whose
// line lies under the table that breaks and within the panel; and the solver's showings of what goes
// with a thing by a thing of the list between, in both languages.
import { describe, expect, test } from "vitest";
import { logic } from "../../kinds/logic/index.ts";
import type { State } from "../../kinds/logic/kind.ts";
import { PAGE_WIDTH } from "../../template/host.ts";
import type { Box } from "../frame.ts";
import { wordsWidth } from "../line/words.ts";
import { layout, panelParts, SIZES } from "./layout.ts";
import { heldOf, stateLaid, stateMarks } from "./showing.ts";
import { answerShown, stepShown, toldLaid } from "./told.ts";
import { named, overlap, PANEL } from "./vectors.fixture.ts";

const key = named("ordering-4-key");
const fork = named("ordering-4-fork");

describe("three tables side by side", () => {
  test.each([
    ["on a phone", PANEL, { names: 44, column: 26, gap: 6, line: 40 }],
    ["at the page's width", PAGE_WIDTH, { names: 100, column: 51, gap: 18, line: 52 }],
  ])("%s: the names once, a gap between the lists, a row through all", (_, width, at) => {
    const l = layout(key, width);
    const wide = at.names + 9 * at.column + 2 * at.gap;
    const x0 = (width - wide) / 2;
    expect(x0).toBeGreaterThanOrEqual(SIZES[l.device].side);
    expect(l.table?.box).toMatchObject({ x: x0, width: wide, height: 4 * at.line });
    expect(l.table?.rows.map((r) => [r.box.x, r.box.width])).toEqual(key.who.map(() => [x0, wide]));
    expect(l.table?.columns.map((c) => c.box.x)).toEqual(
      Array.from({ length: 9 }, (_, j) => {
        return x0 + at.names + j * at.column + Math.floor(j / 3) * at.gap;
      }),
    );
    expect(l.table?.cells).toHaveLength(27);
    for (const { box } of l.table?.cells ?? []) {
      expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(24);
    }
    const frames = l.figures.filter((f) => f.look === "frame") as unknown as Box[];
    expect(frames.map((f) => [f.x, f.width])).toEqual(
      [0, 1, 2].map((list) =>
        list === 0
          ? [x0, at.names + 3 * at.column]
          : [x0 + at.names + list * (3 * at.column + at.gap), 3 * at.column],
      ),
    );
  });

  test("draw each thing within its head, a place's card among them, clear of the options", () => {
    for (const width of [PANEL, PAGE_WIDTH]) {
      const l = layout(key, width);
      const heads = l.table?.things ?? [];
      expect(heads).toHaveLength(9);
      const within = heads.filter(({ box }) =>
        l.stamps.some(
          (stamp) => stamp.box.x >= box.x && stamp.box.x + stamp.box.width <= box.x + box.width,
        ),
      );
      expect(within).toHaveLength(9);
      for (const item of l.items) expect(overlap(item.box, l.table?.box as Box)).toBe(false);
    }
  });

  test("name a place's column and its cells by its number, in both languages", () => {
    const labels = (lang: "en" | "ru") =>
      new Map(panelParts(key, layout(key, PANEL), lang).map((p) => [p.id, p.label]));
    expect(labels("en").get("cell:kai:third")).toBe("Kai, 3");
    expect(labels("ru").get("col:third")).toBe("Столбец: 3");
  });
});

describe("the fork's supposition", () => {
  const laid = (name: string, lang: "en" | "ru", width: number) => {
    const state = { chosen: null, supposed: { pairs: { [name]: "mouse" } } } as State;
    const l = layout(fork, width);
    const held = heldOf(fork, state);
    return { l, marks: stateMarks(fork, held, l), ...stateLaid(fork, held, l, lang) };
  };

  test("says its line under the table that breaks, within the panel's sides", () => {
    for (const width of [PANEL, PAGE_WIDTH]) {
      for (const lang of ["en", "ru"] as const) {
        const [eva, sam] = [laid("eva", lang, width), laid("sam", lang, width)];
        for (const { l, written } of [eva, sam]) {
          expect(written).toHaveLength(1);
          const said = written[0] as { text: string; size: number; at: { x: number } };
          const half = wordsWidth(said.text, said.size) / 2;
          expect(said.at.x - half).toBeGreaterThanOrEqual(0);
          expect(said.at.x + half).toBeLessThanOrEqual(l.width);
        }
        // Sam's ball is in the middle table, Eva's places in the last.
        expect(sam.written[0]?.at.x).toBeLessThan(eva.written[0]?.at.x as number);
      }
    }
  });

  test("rings the cells of the table that breaks and lays what follows in every table", () => {
    expect(laid("eva", "en", PANEL).marks.map((m) => m.id)).toEqual([
      "cell:eva:second",
      "cell:eva:third",
    ]);
    expect(laid("sam", "en", PANEL).marks.map((m) => m.id)).toEqual(["cell:sam:purple"]);
    const leo = laid("leo", "en", PANEL);
    expect(leo.marks).toEqual([]);
    expect(leo.written).toEqual([]);
    expect(leo.figures.map((f) => f.look)).toEqual([
      "tick supposed",
      ...Array(4).fill("tick supposed derived"),
    ]);
  });
});

describe("the showings", () => {
  test("of what goes with a thing names both clues of its last step", () => {
    const scene = named("logic-thirds-with");
    const { steps } = scene.answer as { steps: readonly unknown[] };
    const step = stepShown(scene, steps.length);
    if (typeof step === "string") throw new Error(step);
    expect(step.heads).toEqual({ framed: ["owl", "third"], crossed: ["first", "second"] });
    const held = heldOf(scene, logic.start(scene));
    const line = (lang: "en" | "ru") =>
      toldLaid(scene, held, layout(scene, PANEL), step, lang).line;
    expect(line("en")).toBe(`Step ${steps.length}: by clues 1 and 2.`);
    expect(line("ru")).toBe(`Шаг ${steps.length}: по условиям 1 и 2.`);
  });

  test("of the answer mark the cells of the three tables", () => {
    const answer = answerShown(key);
    if (typeof answer === "string") throw new Error(answer);
    expect(answer.box).toEqual(["jo"]);
    expect(answer.pairs.filter((p) => p.mark === "tick")).toHaveLength(9);
    expect(answer.pairs).toHaveLength(27);
  });
});
