// Two lists of things on the panel of logic: both tables beside one column of names, on a phone's
// panel and at the test host's width, each cell a tap's size; the fork's supposition, whose ring and
// whose line lie at the table that breaks; and the solver's showings, the last step of what goes
// with a thing at the heads of the two, in both languages.
import { describe, expect, test } from "vitest";
import { logic } from "../../kinds/logic/index.ts";
import type { Scene, State } from "../../kinds/logic/kind.ts";
import { TABLES } from "../../kinds/logic/match.ts";
import { PAGE_WIDTH } from "../../template/host.ts";
import type { Box } from "../frame.ts";
import { wordsWidth } from "../line/words.ts";
import { layout, panelParts, SIZES } from "./layout.ts";
import { heldOf, shownParts, stateLaid, stateMarks } from "./showing.ts";
import { answerShown, type Showing, stepShown, toldLaid } from "./told.ts";
import { jsonOf, named, overlap, PANEL, sceneOf } from "./vectors.fixture.ts";

const key = named("who-has-what-3-key");
const fork = named("who-has-what-3-fork");
const four = named("logic-lists-four");

const boxOf = (scene: Scene, width: number, id: string): Box => {
  const part = panelParts(scene, layout(scene, width), "en").find((p) => p.id === id);
  if (part === undefined) throw new Error(`no part ${id}`);
  return part.box;
};
const shown = (showing: Showing | string): Showing => {
  if (typeof showing === "string") throw new Error(showing);
  return showing;
};
const lineOf = (scene: Scene, n: number, lang: "en" | "ru") =>
  toldLaid(
    scene,
    heldOf(scene, logic.start(scene)),
    layout(scene, PANEL),
    shown(stepShown(scene, n)),
    lang,
  ).line;

describe("two tables side by side", () => {
  test.each([
    ["three on a phone", key, PANEL, { names: 48, column: 39, gap: 8, line: 40 }],
    ["four on a phone", four, PANEL, { names: 50, column: 29, gap: 8, line: 40 }],
    ["three at the page's width", key, PAGE_WIDTH, { names: 100, column: 80, gap: 18, line: 52 }],
    ["four at the page's width", four, PAGE_WIDTH, { names: 100, column: 60, gap: 18, line: 52 }],
  ])("%s: the names once, a gap between the lists, a row through both", (_, scene, width, at) => {
    const l = layout(scene, width);
    const count = scene.what.length;
    const wide = at.names + 2 * count * at.column + at.gap;
    const x0 = (width - wide) / 2;
    expect(x0).toBeGreaterThanOrEqual(SIZES[l.device].side);
    expect(l.table?.box).toMatchObject({ x: x0, width: wide, height: (count + 1) * at.line });
    expect(l.table?.names).toHaveLength(count);
    expect(l.table?.rows.map((r) => [r.box.x, r.box.width])).toEqual(
      scene.who.map(() => [x0, wide]),
    );
    const columns = [...scene.what, ...scene.second].map((t) => t.id);
    expect(l.table?.columns.map((c) => c.id)).toEqual(columns);
    expect(l.table?.columns.map((c) => c.box.x)).toEqual(
      columns.map((_, j) => x0 + at.names + j * at.column + (j < count ? 0 : at.gap)),
    );
    expect(l.table?.cells).toHaveLength(2 * count * count);
    for (const { box } of l.table?.cells ?? []) {
      expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(24);
    }
    // Each table has a frame of its own, and nothing is drawn between the two.
    const frames = l.figures.filter((f) => f.look === "frame") as unknown as Box[];
    expect(frames.map((f) => [f.x, f.width])).toEqual([
      [x0, at.names + count * at.column],
      [x0 + at.names + count * at.column + at.gap, count * at.column],
    ]);
  });

  test("draw each thing within its head, and keep the options clear of the tables", () => {
    for (const width of [PANEL, PAGE_WIDTH]) {
      const l = layout(four, width);
      const heads = l.table?.things ?? [];
      heads.forEach(({ box }, j) => {
        const stamp = (l.stamps[j] as { box: Box }).box;
        expect(stamp.width).toBeGreaterThanOrEqual(24);
        expect(stamp.x).toBeGreaterThanOrEqual(box.x);
        expect(stamp.x + stamp.width).toBeLessThanOrEqual(box.x + box.width);
      });
      for (const item of l.items) expect(overlap(item.box, l.table?.box as Box)).toBe(false);
    }
  });

  test("give a name with a picture its words' whole room at the head of its row", () => {
    const json = jsonOf("who-has-what-3-key") as { who: object[] };
    const who = json.who.map((name) => ({ ...name, picture: "cat" }));
    const [plain, pictured] = [key, sceneOf({ ...json, who })].map((s) => layout(s, PANEL));
    expect(pictured?.written).toEqual(plain?.written);
    expect(pictured?.stamps).toEqual(plain?.stamps);
  });

  test("hide the options on a step and leave the tables where they are", () => {
    for (const width of [PANEL, PAGE_WIDTH]) {
      expect(layout(key, width, ["box"]).table).toEqual(layout(key, width).table);
      expect(layout(key, width, ["box"]).items).toEqual([]);
    }
  });

  test("lay the options of the second list as what they are, with a word beside them", () => {
    const l = layout(named("who-has-what-bus-garage-colour"), PANEL);
    expect(l.items.map((i) => i.id)).toEqual(["blue", "green", "yellow", "untold", "none"]);
    expect(
      panelParts(key, layout(key, PANEL), "ru")
        .filter((p) => ["col:white", "cell:rita:green"].includes(p.id))
        .map((p) => p.label),
    ).toEqual(["Столбец: белая", "Rita, зелёная"]);
  });
});

describe("the fork's supposition", () => {
  const supposing = (pairs: Record<string, string>): State =>
    ({ chosen: null, supposed: { pairs } }) as State;
  const laid = (pairs: Record<string, string>, lang: "en" | "ru" = "en", width = PANEL) => {
    const l = layout(fork, width);
    const held = heldOf(fork, supposing(pairs));
    return { l, marks: stateMarks(fork, held, l), ...stateLaid(fork, held, l, lang) };
  };

  test("ticks the pair in its table and rings the place that breaks in the other", () => {
    const { marks, figures, written } = laid({ sara: "star" });
    expect(marks).toEqual([{ id: "cell:sara:green", kind: "break" }]);
    expect(figures.map((f) => f.look)).toEqual(["tick supposed", "tick supposed derived"]);
    expect(written.map((w) => w.text)).toEqual(["Nothing is left for Sara."]);
    expect(laid({ sara: "star" }, "ru").written[0]?.text).toBe("Sara: ничего не осталось.");
    const looks = shownParts(fork, supposing({ sara: "star" }), layout(fork, PANEL), "en").filter(
      (p) => p.look !== "",
    );
    expect(looks.map((p) => [p.id, p.look])).toEqual([
      ["cell:sara:star", "supposed"],
      ["cell:sara:green", "follows from the supposition, breaks the supposition"],
    ]);
  });

  test("says the line under the table that breaks, within the panel's sides", () => {
    for (const width of [PANEL, PAGE_WIDTH]) {
      const middleOf = (from: string, to: string) => {
        const [a, b] = [boxOf(fork, width, from), boxOf(fork, width, to)];
        return (a.x + b.x + b.width) / 2;
      };
      for (const lang of ["en", "ru"] as const) {
        const stickers = laid({ sara: "moon" }, lang, width);
        const notebooks = laid({ sara: "star" }, lang, width);
        for (const { l, written } of [stickers, notebooks]) {
          const said = written[0] as {
            text: string;
            size: number;
            room: number;
            at: { x: number };
          };
          const half = wordsWidth(said.text, said.size) / 2;
          expect(said.at.x - half).toBeGreaterThanOrEqual(0);
          expect(said.at.x + half).toBeLessThanOrEqual(l.width);
          expect(said.room).toBeGreaterThanOrEqual(2 * half - 1e-9);
        }
        expect(stickers.written[0]?.at.x).toBeLessThan(notebooks.written[0]?.at.x as number);
        if (width === PAGE_WIDTH) {
          expect(stickers.written[0]?.at.x).toBeCloseTo(middleOf("col:sun", "col:star"), 5);
          expect(notebooks.written[0]?.at.x).toBeCloseTo(middleOf("col:orange", "col:purple"), 5);
        }
      }
    }
  });

  test("ticks the moon a clue gives Arjun in the cell it rings, below the one supposed Sara's", () => {
    const { marks, figures } = laid({ sara: "moon" });
    expect(marks).toEqual([{ id: "cell:arjun:moon", kind: "break" }]);
    expect(figures.map((f) => f.look)).toEqual(["tick supposed", "tick supposed derived"]);
  });

  test("lays all that follows where every clue holds, with no ring and no line", () => {
    const { marks, figures, written } = laid({ sara: "sun" });
    expect(marks).toEqual([]);
    expect(written).toEqual([]);
    expect(figures.map((f) => f.look)).toEqual([
      "tick supposed",
      ...Array.from({ length: 3 }, () => "tick supposed derived"),
    ]);
  });
});

describe("the showings", () => {
  test("of the answer mark both tables and frame the two things at their heads", () => {
    const answer = shown(answerShown(key));
    expect(answer.box).toEqual(["cat"]);
    expect(answer.heads).toEqual({ framed: ["white", "cat"], crossed: [] });
    expect(answer.pairs).toHaveLength(18);
    const ticks = answer.pairs.filter((p) => p.mark === "tick");
    expect(ticks.map((p) => `${p.name} ${p.member}`)).toEqual([
      "rita parrot",
      "lukas cat",
      "omid turtle",
      "rita yellow",
      "lukas white",
      "omid green",
    ]);
    const l = layout(key, PANEL);
    const laid = toldLaid(key, heldOf(key, logic.start(key)), l, answer, "en");
    expect(laid.marks.map((m) => m.id)).toEqual(["box-cat", "head:white", "head:cat"]);
    expect(laid.line).toBeNull();
  });

  test("of the last step cross the pets the house loses at their heads, and say the two tables", () => {
    const last = (key.answer as { steps: readonly unknown[] }).steps.length;
    const step = shown(stepShown(key, last));
    expect(step.pairs).toEqual([]);
    expect(step.heads).toEqual({ framed: ["white", "cat"], crossed: ["parrot", "turtle"] });
    const l = layout(key, PANEL);
    const laid = toldLaid(key, heldOf(key, logic.start(key)), l, step, "en");
    const crosses = laid.figures.filter((f) => f.look === "cross shown");
    expect(crosses).toHaveLength(2);
    expect(laid.marks.map((m) => m.id)).toEqual(["head:white", "head:cat"]);
    expect(lineOf(key, last, "en")).toBe(`Step ${last}: by clue 2 and the two tables.`);
    expect(lineOf(key, last, "ru")).toBe(`Шаг ${last}: по условию 2 и двум таблицам.`);
    expect(TABLES).toContain(" ");
  });

  test("of a step on a name mark its cells in the table it is of, with no head", () => {
    const steps = (key.answer as { steps: readonly { by?: unknown }[] }).steps;
    steps.slice(0, -1).forEach((_, i) => {
      const step = shown(stepShown(key, i + 1));
      expect(step.heads).toBeUndefined();
      const lists = new Set(step.pairs.map((p) => key.what.some((t) => t.id === p.member)));
      expect(lists.size, `step ${i + 1}`).toBe(1);
    });
  });

  test("of an open question lay the first match faded in both tables and ring the second", () => {
    const scene = named("logic-lists-untold");
    const answer = shown(answerShown(scene));
    expect(answer.box).toEqual(["untold"]);
    expect(answer.heads).toBeUndefined();
    expect(answer.pairs.map((p) => p.faded)).toEqual(Array.from({ length: 6 }, () => true));
    expect(answer.rings.length).toBeGreaterThan(0);
  });

  test("of a try on what goes with a thing name the thing in the panel's language", () => {
    // No name is told a thing, so the tables alone leave the white house two pets.
    const { clues: _, box: __, ...rest } = jsonOf("who-has-what-3-key") as Record<string, unknown>;
    const scene = sceneOf({
      ...rest,
      clues: [
        { id: "a", thing: "parrot", "not-with": "green" },
        { id: "b", thing: "cat", "not-with": "white" },
        { id: "c", thing: "cat", "not-with": "green" },
      ],
      box: ["parrot", "cat", "turtle"],
    });
    const { steps } = scene.answer as { steps: readonly { tried?: unknown }[] };
    const at = steps.findIndex((s) => s.tried !== undefined) + 1;
    expect(at).toBeGreaterThan(0);
    const [en, ru] = [lineOf(scene, at, "en"), lineOf(scene, at, "ru")];
    expect(en).toMatch(/^Step \d+: a try, which leaves /);
    expect(ru).not.toMatch(/white|green|yellow/);
  });
});
