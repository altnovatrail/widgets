// The solver's showings of logic, worked out in Node: the answer the clues decide, whole or in
// part, and the two matches where they cannot tell; each step of the derivation — a try's among
// them — and its line in both languages; what each lays in the table's cells and in the slots, over
// what the state holds there; what the showings refuse; and, on every scene vector, that all of it
// lies within the panel, in a cell or a slot, on parts the layout names.
import { describe, expect, test } from "vitest";
import type { Step } from "../../cores/constraints.ts";
import { logic } from "../../kinds/logic/index.ts";
import type { Scene, State } from "../../kinds/logic/kind.ts";
import { matchOf } from "../../kinds/logic/match.ts";
import { PAGE_WIDTH } from "../../template/host.ts";
import type { Box } from "../frame.ts";
import { bounds } from "../line/shapes.ts";
import { decidedBy } from "../line/told.ts";
import { layout, panelParts } from "./layout.ts";
import { heldOf, stateLaid } from "./showing.ts";
import { answerShown, latest, type Showing, stepShown, toldLaid } from "./told.ts";
import { jsonOf, named, PANEL, sceneOf, vectors, within } from "./vectors.fixture.ts";

/** A showing's pairs, each as its name and member, "+" ticked or "x" crossed, "~" where faded. */
const pairsOf = (showing: Showing): readonly string[] =>
  showing.pairs.map(
    (p) => `${p.name}:${p.member}${p.mark === "tick" ? "+" : "x"}${p.faded ? "~" : ""}`,
  );
const answer = (scene: Scene): Showing => {
  const shown = answerShown(scene);
  if (typeof shown === "string") throw new Error(shown);
  return shown;
};
const step = (scene: Scene, n: number): Showing => {
  const shown = stepShown(scene, n);
  if (typeof shown === "string") throw new Error(shown);
  return shown;
};
/** A scene whose key's witness is the steps given. */
const witnessed = (file: string, steps: readonly Step[]): Scene => {
  const scene = named(file);
  return { ...scene, answer: { ...scene.answer, steps } as Scene["answer"] };
};
const laidOf = (
  scene: Scene,
  showing: Showing | undefined,
  state: State = logic.start(scene),
  lang: "en" | "ru" = "en",
  width = PANEL,
) => toldLaid(scene, heldOf(scene, state), layout(scene, width), showing, lang);
const pathBox = (figure: Parameters<typeof bounds>[0]): Box => {
  const b = bounds(figure);
  return { x: b.x0, y: b.y0, width: b.x1 - b.x0, height: b.y1 - b.y0 };
};

describe("the answer", () => {
  test("ticks each pair the clues decide, crosses what each name lost and frames the item", () => {
    const shown = answer(named("logic-lesson-key"));
    expect(shown.box).toEqual(["remy"]);
    expect(shown.rings).toEqual([]);
    expect(shown.step).toBeUndefined();
    expect(pairsOf(shown).filter((p) => p.endsWith("+"))).toEqual([
      "kit:drum+",
      "remy:robot+",
      "zuri:kite+",
    ]);
    expect(pairsOf(shown).filter((p) => p.endsWith("x"))).toHaveLength(6);
  });

  test("frames the card of a place where the goal asks where a name is", () => {
    const shown = answer(named("who-has-what-castles-ravi"));
    expect(shown.box).toEqual(["3"]);
    expect(pairsOf(shown)).toContain("ravi:3+");
    expect(pairsOf(shown)).toHaveLength(9);
  });

  test("marks no more than the clues decide where they decide the answer alone", () => {
    const shown = answer(named("who-has-what-pets-no-mouse"));
    expect(shown.box).toEqual(["lars"]);
    expect([...pairsOf(shown)].sort((a, b) => Number(a > b) - Number(a < b))).toEqual([
      "ayo:mousex",
      "kemi:mousex",
      "lars:fishx",
      "lars:mouse+",
      "lars:rabbitx",
    ]);
  });

  test("lays the first of two matches faded, rings where the second differs and frames the option", () => {
    const shown = answer(named("who-has-what-treats-undecided"));
    expect(shown.box).toEqual(["untold"]);
    expect(pairsOf(shown)).toEqual(["jada:doughnut+~", "rafe:cupcake+~", "cleo:lollipop+~"]);
    expect(shown.rings).toEqual([
      ["rafe", "lollipop"],
      ["cleo", "cupcake"],
    ]);
  });

  test("past the limit of work, takes what the witness's steps leave each name", () => {
    const key = named("logic-lesson-key");
    const { problem } = matchOf(key);
    const steps = (key.answer as { readonly steps: readonly Step[] }).steps;
    expect(decidedBy(problem, steps, 0)).toEqual([[0], [2], [1]]);
    expect(decidedBy(problem, steps)).toEqual([[0], [2], [1]]);
    expect(decidedBy(problem, steps.slice(0, 1), 0)).toEqual([
      [0, 1],
      [0, 1, 2],
      [0, 1, 2],
    ]);
  });

  test("is refused where the scene has no goal", () => {
    expect(answerShown(named("logic-no-goal"))).toBe("no-goal");
    expect(answerShown(named("logic-lesson-fork"))).toBe("no-goal");
  });
});

describe("a step of the derivation", () => {
  test("crosses what the name lost, ticks the one left and names the clues by their places", () => {
    const key = named("logic-lesson-key");
    expect(step(key, 1)).toEqual({
      pairs: [{ name: "kit", member: "robot", mark: "cross", faded: false }],
      box: [],
      rings: [],
      step: { n: 1, by: [2] },
    });
    expect(pairsOf(step(key, 2))).toEqual(["zuri:drumx", "zuri:robotx", "zuri:kite+"]);
    expect(step(key, 2).step).toEqual({ n: 2, by: [1] });
    expect(step(key, 3).step).toEqual({ n: 3, by: ["one-each"] });
    const row = named("logic-lesson-fork-answer");
    expect(pairsOf(step(row, 1))).toEqual(["una:1x", "una:2x", "una:3x", "una:4+"]);
    expect(step(row, 1).step).toEqual({ n: 1, by: ["given"] });
    expect(step(row, 3).step).toEqual({ n: 3, by: [1, "one-each"] });
  });

  test("shows a try as one step: the pair tried crossed, its own steps faded, the name it strands", () => {
    const row = step(named("logic-lesson-fork-answer"), 5);
    expect(pairsOf(row)).toEqual(["mae:2x", "mae:1+", "lio:2x~", "teo:1x~", "teo:2x~", "teo:3x~"]);
    expect(row.step).toEqual({ n: 5, stuck: "Teo" });
    const table = step(named("who-has-what-pets-no-mouse"), 3);
    expect(pairsOf(table)).toEqual([
      "lars:rabbitx",
      "kemi:rabbitx~",
      "kemi:fish+~",
      "ayo:rabbitx~",
      "ayo:fishx~",
    ]);
    expect(table.step).toEqual({ n: 3, stuck: "Ayo" });
  });

  test("keeps the step's own mark over its try's, and a try's later cross over its tick", () => {
    const [first, second] = named("logic-lesson-key").who.map((m) => m.id) as [string, string];
    const [a, , c] = named("logic-lesson-key").what.map((m) => m.id) as [string, string, string];
    const tried: Step[] = [
      { variable: 1, lost: [1, 2], left: [0], by: [0] },
      { variable: 0, lost: [2], left: [0, 1], by: [0] },
      { variable: 1, lost: [0], left: [], by: [1] },
    ];
    const scene = witnessed("logic-lesson-key", [{ variable: 0, lost: [2], left: [0, 1], tried }]);
    const shown = step(scene, 1);
    expect(shown.pairs).toContainEqual({ name: first, member: c, mark: "cross", faded: false });
    expect(shown.pairs).toContainEqual({ name: second, member: a, mark: "cross", faded: true });
    expect(shown.pairs).toHaveLength(4);
    expect(shown.step).toEqual({ n: 1, stuck: scene.who[1]?.name });
    // A try within a try strands its own name; one that strands none names the name it tried.
    const nested = witnessed("logic-lesson-key", [
      { variable: 0, lost: [2], left: [0, 1], tried: [{ ...tried[1], tried } as Step] },
      { variable: 2, lost: [0], left: [1, 2], tried: [tried[1] as Step] },
    ]);
    expect(step(nested, 1).step).toEqual({ n: 1, stuck: scene.who[1]?.name });
    expect(step(nested, 2).step).toEqual({ n: 2, stuck: scene.who[2]?.name });
  });

  test("is refused with no goal, no derivation, nothing to mark it in, and no step of the number", () => {
    expect(stepShown(named("logic-no-goal"), 1)).toBe("no-goal");
    expect(stepShown(named("who-has-what-treats-undecided"), 1)).toBe("no-steps");
    expect(stepShown(witnessed("logic-lesson-key", []), 1)).toBe("no-steps");
    expect(stepShown(named("logic-cases"), 1)).toBe("nothing-to-mark");
    expect(stepShown(named("logic-lesson-key"), 5)).toBe("no-step");
    expect(stepShown(named("logic-lesson-key"), 4)).not.toBe("no-step");
  });

  test("is marked in the slots of the things where the panel lays no table and no row", () => {
    const { table: _, ...rest } = jsonOf("logic-lesson-key");
    const scene = sceneOf(rest);
    const laid = laidOf(scene, step(scene, 2));
    expect(laid.written.map((w) => [w.text, w.look])).toEqual([
      ["Zuri", "held shown"],
      ["Zuri", "held shown"],
      ["Zuri", "held shown"],
    ]);
    expect(laid.figures.map((f) => f.look)).toEqual(["cross shown", "cross shown"]);
    expect([...laid.covered]).toEqual(["drum", "robot", "kite"]);
  });
});

describe("one showing at a time", () => {
  test("the later of a version stands alone", () => {
    const key = named("logic-lesson-key");
    expect(latest(answer(key), step(key, 1))).toEqual(step(key, 1));
  });

  test("none lays nothing", () => {
    expect(laidOf(named("logic-lesson-key"), undefined)).toEqual({
      figures: [],
      stamps: [],
      written: [],
      covered: new Set(),
      marks: [],
      line: null,
    });
  });
});

describe("the answer on the panel", () => {
  test("lays a tick or a cross in each cell, each name in its thing's slot, and frames the item", () => {
    const key = named("logic-lesson-key");
    const l = layout(key, PANEL);
    const laid = laidOf(key, answer(key));
    expect(laid.figures.map((f) => f.look).filter((look) => look === "tick shown")).toHaveLength(3);
    expect(laid.figures.map((f) => f.look).filter((look) => look === "cross shown")).toHaveLength(
      6,
    );
    for (const figure of laid.figures) {
      expect(l.table?.cells.some((cell) => within(pathBox(figure), cell.box))).toBe(true);
    }
    expect(laid.written.map((w) => [w.text, w.look])).toEqual([
      ["Kit", "held shown"],
      ["Remy", "held shown"],
      ["Zuri", "held shown"],
    ]);
    expect([...laid.covered]).toEqual(["drum", "robot", "kite"]);
    expect(laid.marks).toEqual([{ id: "box-remy", kind: "answer" }]);
    expect(laid.line).toBeNull();
  });

  test("leaves a slot that holds its pair already, and writes over one a fill put another name in", () => {
    const key = named("logic-lesson-key");
    const right = { pairs: { kit: "drum", remy: "robot", zuri: "kite" }, chosen: null };
    const done = laidOf(key, answer(key), right);
    expect(done.written).toEqual([]);
    expect(done.covered.size).toBe(0);
    expect(done.figures).toHaveLength(9);
    const wrong = { pairs: { kit: "kite", remy: "robot" }, chosen: null };
    const over = laidOf(key, answer(key), wrong);
    expect(over.written.map((w) => w.text)).toEqual(["Kit", "Zuri"]);
    expect([...over.covered]).toEqual(["drum", "kite"]);
    // The state's own laying leaves the slots the showing writes in to it.
    const l = layout(key, PANEL);
    const under = stateLaid(key, heldOf(key, wrong), l, "en", over.covered);
    expect(under.written.map((w) => w.text)).toEqual(["Remy"]);
  });

  test("takes a member it lays out of the slot the state has it in, and leaves another's", () => {
    const row = named("logic-row-cases");
    const l = layout(row, PANEL);
    // The try lays Mae under house 1 and crosses her under 2: her own fill under 3 would be a third.
    const hers = { pairs: { mae: "3" }, chosen: null };
    const moved = laidOf(row, step(row, 5), hers);
    expect([...moved.covered]).toEqual(["2", "1", "3"]);
    expect(stateLaid(row, heldOf(row, hers), l, "en", moved.covered).written).toEqual([]);
    const other = { pairs: { lio: "3" }, chosen: null };
    const kept = laidOf(row, step(row, 5), other);
    expect([...kept.covered]).toEqual(["2", "1"]);
    expect(
      stateLaid(row, heldOf(row, other), l, "en", kept.covered).written.map((w) => w.text),
    ).toEqual(["Lio"]);
  });

  test("leaves the scene's own tick and slot of a pair given, in a table and with none", () => {
    const given = sceneOf({ ...jsonOf("logic-lesson-key"), given: { zuri: "kite" } });
    const table = laidOf(given, answer(given));
    expect(table.figures.map((f) => f.look).filter((look) => look === "tick shown")).toHaveLength(
      2,
    );
    expect(table.written.map((w) => w.text)).toEqual(["Kit", "Remy"]);
    // The names with a thing each: the things laid as pictures in the names' slots, no cross.
    const cases = named("logic-cases");
    const slots = laidOf(cases, answer(cases));
    expect(slots.figures).toEqual([]);
    expect(slots.stamps.map((s) => s.look)).toEqual(["thing shown", "thing shown"]);
    expect([...slots.covered]).toEqual(["ben", "cal"]);
    expect(slots.marks).toEqual([{ id: "box-cup", kind: "answer" }]);
  });

  test("lays each name under its place on a row, with no cross", () => {
    const row = named("logic-lesson-fork-answer");
    const laid = laidOf(row, answer(row));
    expect(laid.figures).toEqual([]);
    expect(laid.written.map((w) => [w.text, w.look])).toEqual([
      ["Lio", "held shown"],
      ["Mae", "held shown"],
      ["Teo", "held shown"],
    ]);
    expect([...laid.covered]).toEqual(["2", "1", "3"]);
    expect(laid.marks).toEqual([{ id: "box-teo", kind: "answer" }]);
  });

  test("lays one of two matches faded and rings each cell of the other", () => {
    const treats = named("who-has-what-treats-undecided");
    const laid = laidOf(treats, answer(treats));
    expect(laid.figures.map((f) => f.look)).toEqual([
      "tick shown tried",
      "tick shown tried",
      "tick shown tried",
    ]);
    expect(laid.marks).toEqual([
      { id: "box-untold", kind: "answer" },
      { id: "cell:rafe:lollipop", kind: "other" },
      { id: "cell:cleo:cupcake", kind: "other" },
    ]);
  });
});

describe("a step on the panel", () => {
  test("is marked in the table alone where there is one, a try's own steps faded, and said under it", () => {
    const key = named("logic-lesson-key");
    const second = laidOf(key, step(key, 2));
    expect(second.figures.map((f) => f.look)).toEqual(["cross shown", "cross shown", "tick shown"]);
    expect(second.written).toEqual([]);
    expect(second.covered.size).toBe(0);
    expect(second.marks).toEqual([]);
    expect(second.line).toBe("Step 2: by clue 1.");
    expect(laidOf(key, step(key, 3), undefined, "ru").line).toBe(
      "Шаг 3: по правилу «каждому одно».",
    );
    const pets = named("who-has-what-pets-no-mouse");
    const tried = laidOf(pets, step(pets, 3));
    expect(tried.figures.map((f) => f.look)).toEqual([
      "cross shown",
      "cross shown tried",
      "tick shown tried",
      "cross shown tried",
      "cross shown tried",
    ]);
    expect(tried.line).toBe("Step 3: a try, which leaves Ayo nothing.");
    expect(laidOf(pets, step(pets, 3), undefined, "ru").line).toBe(
      "Шаг 3: проба. Ayo: ничего не остаётся.",
    );
  });

  test("on a row crosses the name under each place it lost and lays it under the one left", () => {
    const row = named("logic-lesson-fork-answer");
    const l = layout(row, PANEL);
    // The place given keeps its own name: only the crosses are laid.
    const first = laidOf(row, step(row, 1));
    expect(first.written.map((w) => w.text)).toEqual(["Una", "Una", "Una"]);
    expect(first.figures.map((f) => f.look)).toEqual(["cross shown", "cross shown", "cross shown"]);
    expect([...first.covered]).toEqual(["1", "2", "3"]);
    for (const [i, figure] of first.figures.entries()) {
      expect(within(pathBox(figure), l.slots[i]?.box as Box)).toBe(true);
    }
    expect(first.line).toBe("Step 1: by the name given on its place.");
    // A name loses the place given to another: the line alone says it.
    const second = laidOf(row, step(row, 2));
    expect([second.written, second.figures]).toEqual([[], []]);
    expect(second.line).toBe("Step 2: by one name to a place.");
    // A try: the place tried crossed, the place left laid, the try's own steps aside.
    const fifth = laidOf(row, step(row, 5));
    expect(fifth.written.map((w) => w.text)).toEqual(["Mae", "Mae"]);
    expect(fifth.figures.map((f) => f.look)).toEqual(["cross shown"]);
    expect([...fifth.covered]).toEqual(["2", "1"]);
    expect(fifth.line).toBe("Step 5: a try, which leaves Teo no place.");
    expect(laidOf(row, step(row, 5), undefined, "ru").line).toBe(
      "Шаг 5: проба. Teo: места не остаётся.",
    );
  });

  test("on a row over a table is marked in the table", () => {
    const both = sceneOf({ ...jsonOf("logic-lesson-fork-answer"), table: true });
    const laid = laidOf(both, step(both, 5));
    expect(laid.written).toEqual([]);
    expect(laid.figures.map((f) => f.look)).toEqual([
      "cross shown",
      "tick shown",
      "cross shown tried",
      "cross shown tried",
      "cross shown tried",
      "cross shown tried",
    ]);
  });
});

describe("on every scene vector, at the phone's width and the page's", () => {
  test("the answer and every step lie in a cell or a slot, and each mark is on a part", {
    timeout: 60_000,
  }, () => {
    let showings = 0;
    for (const { file, scene } of vectors) {
      const shown: Showing[] = [];
      const told = answerShown(scene);
      if (typeof told !== "string") shown.push(told);
      for (let n = 1; ; n += 1) {
        const next = stepShown(scene, n);
        if (typeof next === "string") break;
        shown.push(next);
      }
      for (const width of [PANEL, PAGE_WIDTH]) {
        const l = layout(scene, width);
        // On two lists what goes with no thing asked is struck out at its head.
        // Of tellers a sentence's sign and the prize have rooms of their own, and a case that
        // breaks is struck out at its head.
        const rooms = [
          ...[...(l.table?.cells ?? []), ...l.slots].map((room) => room.box),
          ...(scene.second.length === 0 ? [] : (l.table?.things ?? []).map((t) => t.box)),
          ...(l.tellers === null ? [] : (l.table?.names ?? []).map((name) => name.box)),
          ...(l.tellers?.signs ?? []).map((sign) => sign.box),
          ...(l.tellers?.tellers ?? []).map((t) => t.prize),
        ];
        const parts = new Set(panelParts(scene, l, "en").map((p) => p.id));
        for (const showing of shown) {
          const laid = toldLaid(scene, heldOf(scene, logic.start(scene)), l, showing, "en");
          const boxes = [...laid.figures.map(pathBox), ...laid.stamps.map((s) => s.box)];
          for (const box of boxes) {
            expect(
              rooms.some((room) => within(box, room)),
              file,
            ).toBe(true);
          }
          for (const w of laid.written) {
            expect(
              l.slots.some((slot) => within({ ...w.at, width: 0, height: 0 }, slot.box)),
              file,
            ).toBe(true);
          }
          for (const mark of laid.marks) expect(parts, `${file}: ${mark.id}`).toContain(mark.id);
          const n = showing.step?.n ?? showing.truth?.n;
          expect(laid.line === null, file).toBe(n === undefined);
          showings += 1;
        }
      }
    }
    expect(showings).toBeGreaterThan(200);
  });
});
