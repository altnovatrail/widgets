// Three lists of things on the panel of logic: the three tables beside one column of names at the
// test host's width, and on a phone's panel two of them over the third, each cell a tap's size even
// on a sheet drawn back, a row one part of two stretches; the fork's supposition, whose
// line lies under the table that breaks and within the panel; and the solver's showings of what goes
// with a thing by a thing of the list between, in both languages.
import { describe, expect, test } from "vitest";
import { logic } from "../../kinds/logic/index.ts";
import type { State } from "../../kinds/logic/kind.ts";
import { PAGE_WIDTH } from "../../template/host.ts";
import type { Box } from "../frame.ts";
import { wordsWidth } from "../line/words.ts";
import { layout, panelParts, SIZES, tablesInBand } from "./layout.ts";
import { heldOf, rowPieces, stateLaid, stateMarks } from "./showing.ts";
import { answerShown, stepShown, toldLaid } from "./told.ts";
import { named, overlap, PANEL } from "./vectors.fixture.ts";

const key = named("ordering-4-key");
const fork = named("ordering-4-fork");

describe("three tables side by side", () => {
  test("at the page's width: the names once, a gap between the lists, a row through all", () => {
    const at = { names: 100, column: 51, gap: 18, line: 52 };
    const l = layout(key, PAGE_WIDTH);
    const wide = at.names + 9 * at.column + 2 * at.gap;
    const x0 = (PAGE_WIDTH - wide) / 2;
    expect(x0).toBeGreaterThanOrEqual(SIZES[l.device].side);
    expect(l.table?.box).toMatchObject({ x: x0, width: wide, height: 4 * at.line });
    expect(l.table?.rows.map((r) => [r.box.x, r.box.width])).toEqual(key.who.map(() => [x0, wide]));
    expect(l.table?.columns.map((c) => c.box.x)).toEqual(
      Array.from({ length: 9 }, (_, j) => {
        return x0 + at.names + j * at.column + Math.floor(j / 3) * at.gap;
      }),
    );
    expect(l.table?.cells).toHaveLength(27);
    expect(rowPieces(l).size).toBe(0);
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

  test("on a phone: two tables over the third, the names at the start of each band", () => {
    const l = layout(key, PANEL);
    const table = l.table as NonNullable<typeof l.table>;
    // A band is its heads and three rows of 32; the third table stands 8 under the first two.
    expect(table.box).toEqual({ x: 4, y: 6, width: 290, height: 2 * 128 + 8 });
    expect(table.columns.map((c) => [c.box.x, c.box.y])).toEqual(
      [
        [52, 6],
        [177, 6],
        [52, 142],
      ].flatMap(([x, y]) => [0, 1, 2].map((j) => [(x as number) + 39 * j, y])),
    );
    // Drawn back to 0.77, as a sheet too tall for a phone is, a cell keeps the 24 a tap asks.
    for (const { box } of table.cells) {
      expect(Math.min(box.width, box.height) * 0.77).toBeGreaterThanOrEqual(24);
    }
    const names = l.written.filter((w) => w.text === "Ida" && w.at.y < 270);
    expect(names.map((w) => w.at.x)).toEqual([28, 28]);
    const frames = l.figures.filter((f) => f.look === "frame") as unknown as Box[];
    expect(frames.map((f) => [f.x, f.y, f.width])).toEqual([
      [4, 6, 165],
      [177, 6, 117],
      [4, 142, 165],
    ]);
  });

  test("on a phone a row is one part of two stretches, which a mark rings each", () => {
    const l = layout(key, PANEL);
    const parts = new Map(panelParts(key, l, "en").map((p) => [p.id, p]));
    const row = parts.get("row:jo");
    // Its box covers no other name's row, as the host's hint frames it.
    expect(row?.box).toEqual({ x: 4, y: 70, width: 290, height: 32 });
    expect(rowPieces(l).get("row:jo")).toEqual([
      { x: 4, y: 70, width: 290, height: 32 },
      { x: 4, y: 206, width: 165, height: 32 },
    ]);
    expect(parts.get("head:jo")?.box.y).toBe(70);
  });

  test("stand as many in a band as keep a column wide enough, two at most on a phone", () => {
    const room = PANEL - 2 * SIZES.phone.side;
    const inBand = (count: number, lists: number) => tablesInBand("phone", count, room, lists);
    expect([inBand(3, 1), inBand(3, 2), inBand(4, 2), inBand(3, 3), inBand(3, 4)]).toEqual([
      1, 2, 2, 2, 2,
    ]);
    // Two lists of four stand side by side on a narrower phone too.
    expect(tablesInBand("phone", 4, 260, 2)).toBe(2);
    // Two lists of five would leave a column 24: each has a band.
    expect(inBand(5, 2)).toBe(1);
    expect(tablesInBand("ipad", 3, PAGE_WIDTH - 2 * SIZES.ipad.side, 4)).toBe(4);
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
        // Sam's ball is in the middle table, Eva's places in the last, which on a phone stands
        // under the first.
        const [ball, places] = [sam.written[0]?.at.x, eva.written[0]?.at.x] as [number, number];
        expect(ball < places).toBe(width === PAGE_WIDTH);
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
