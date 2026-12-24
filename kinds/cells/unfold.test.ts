// Paper that opens fold by fold: its folds, punches and openings in their order and what each is
// refused for, the holes copied across each fold as it is opened, the states a report from outside
// may hold, the goals read on it, one of the sheet half open met beside pictures whichever is
// chosen among them, several folds opened in one move, paper only shown, a corner snipped off, and the size of its graphs against the
// kind's limit. Its holes once open are held to those of paper that opens whole.
import { readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { punchedOf } from "./holes.ts";
import { cells, limit } from "./index.ts";
import type { Move, Scene } from "./kind.ts";
import { parts } from "./parts.ts";
import { cellName, type State, signShown } from "./sheet.ts";
import { holesNow, isOpen, keptOf } from "./unfold.ts";

const at = { version: 0, seed: "0" };
const fold = (line: string, lay: string) => ({ paper: { fold: { line, lay } } });
const punch = (cell: string) => ({ paper: { punch: { cell } } });
const unfold = { paper: { unfold: {} } };
const unfolds = (folds: unknown) => ({ paper: { unfold: { folds } } });

const sheet = { rows: 4, cols: 6 };
const twice = {
  folds: [
    { line: "h2", lay: "top" },
    { line: "v3", lay: "left" },
  ],
  punches: [{ cell: "C5" }],
};
const scene = (paper: unknown, goal?: unknown, on: unknown = sheet) => ({
  sheet: on,
  view: "flat",
  operations: { paper },
  ...(goal === undefined ? {} : { goal }),
});
const drawn = { lines: ["h2", "v3"], unfold: true };
const packet = [fold("h2", "top"), fold("v3", "left")];

function read(input: unknown): Scene {
  const r = cells.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
}
const errors = (input: unknown) => {
  const r = cells.read(input);
  return r.ok ? [] : r.errors;
};

/** The state the moves lead to, or the reason of the first refused. */
function played(s: Scene, ...moves: readonly unknown[]): State | string {
  let state = cells.start(s);
  for (const move of moves) {
    const p = cells.play(s, state, move as Move, at);
    if (!p.ok) return p.reason;
    state = p.state;
  }
  return state;
}
const stood = (s: Scene, ...moves: readonly unknown[]): State => {
  const state = played(s, ...moves);
  if (typeof state === "string") throw new Error(state);
  return state;
};
const showing = (s: Scene, state: State): readonly string[] => {
  const kept = keptOf(s.sheet, state);
  return kept === undefined ? [] : [...holesNow(kept).keys()].map((c) => cellName(s.sheet, c));
};

describe("paper that opens fold by fold", () => {
  test("keeps its folds in their order, and copies the holes across each fold it opens, the last first", () => {
    const s = read(scene(drawn));
    const punched = stood(s, ...packet, punch("C5"));
    expect(punched.paper).toEqual({ folds: twice.folds, punches: ["C5"], opened: 0 });
    expect(showing(s, punched)).toEqual(["C5"]);
    expect(showing(s, stood(s, ...packet, punch("C5"), unfold))).toEqual(["C2", "C5"]);
    const open = stood(s, ...packet, punch("C5"), unfold, unfold);
    expect(showing(s, open)).toEqual(["B2", "B5", "C2", "C5"]);
    expect(isOpen(keptOf(s.sheet, open) as never)).toBe(true);
    // The other order of the folds opens the other way: over the last fold's line first.
    const other = stood(s, fold("v3", "left"), fold("h2", "top"), punch("C5"), unfold);
    expect(showing(s, other)).toEqual(["B5", "C5"]);
  });

  test("opens on the holes of paper that opens whole, whichever way it was folded", () => {
    const kept = read(scene({ unfold: true }));
    const whole = read(scene({}));
    for (const moves of [
      [fold("v2", "left"), fold("v4", "left"), punch("B5")],
      [fold("h2", "bottom"), fold("v3", "right"), fold("v1", "left"), punch("A2")],
      [fold("h1", "top"), punch("C6")],
      [punch("D1")],
    ]) {
      const opened = moves.slice(0, -1).map(() => unfold);
      const state = stood(kept, ...moves, ...opened);
      const flat = stood(whole, ...moves);
      expect([...(punchedOf(kept.sheet, state) ?? [])].sort((a, b) => a - b)).toEqual(
        [...(punchedOf(whole.sheet, flat) ?? [])].sort((a, b) => a - b),
      );
    }
  });

  test("is open to no goal of holes until its last fold is", () => {
    const s = read(scene(drawn));
    expect(punchedOf(s.sheet, stood(s, ...packet, punch("C5"), unfold))).toBeUndefined();
  });

  test("refuses a move out of the order of folds, punches and openings", () => {
    const s = read(scene(drawn));
    const done = [...packet, punch("C5")];
    expect(played(s, unfold)).toBe("not-punched");
    expect(played(s, ...packet, unfold)).toBe("not-punched");
    expect(played(s, punch("C5"))).toBe("fold-first");
    expect(played(s, ...packet, punch("A1"))).toBe("off-paper");
    expect(played(s, ...packet, punch("Z9"))).toBe("no-cell");
    expect(played(s, ...done, fold("h3", "bottom"))).toBe("no-more-folds");
    expect(played(s, ...done, punch("C6"))).toBe("no-more-punches");
    expect(played(s, ...done, unfold, punch("C6"))).toBe("no-more-punches");
    expect(played(s, ...done, unfold, unfold, unfold)).toBe("unfolded");
    expect(played(s, ...done, unfold, unfold, punch("C6"))).toBe("opened");
    expect(played(s, ...done, unfold, unfold, fold("v3", "left"))).toBe("opened");
    expect(played(s, fold("h1", "top"))).toBe("not-given");
    expect(played(s, fold("h9", "top"))).toBe("no-line");
    expect(played(s, fold("h2", "left"))).toBe("no-side");
    expect(played(s, { paper: { unfold: { line: "h2" } } })).toBe("not-a-move");
    // Paper that opens whole takes no opening.
    expect(played(read(scene({})), unfold)).toBe("not-a-move");
  });

  test("takes as many punches as the scene says, each place once, in one order", () => {
    const s = read(scene({ ...drawn, punches: 2 }));
    expect(played(s, ...packet, punch("C5"), punch("C5"))).toBe("punched-there");
    expect(stood(s, ...packet, punch("D6"), punch("C4")).paper).toEqual(
      stood(s, ...packet, punch("C4"), punch("D6")).paper,
    );
    expect(played(s, ...packet, punch("D6"), punch("C4"), punch("C5"))).toBe("no-more-punches");
    // Punched with no fold made, the sheet lies open.
    expect(played(read(scene({ unfold: true, punches: 2 })), punch("A1"), punch("A2"))).toBe(
      "opened",
    );
  });

  test("reads no paper from a state the rules never reach, and plays nothing on it", () => {
    const s = read(scene(drawn));
    const good = { folds: twice.folds, punches: ["C5"], opened: 1 };
    const state = (paper: unknown) => ({ marks: {}, paper }) as State;
    expect(keptOf(s.sheet, state(good))).toBeDefined();
    for (const paper of [
      { folded: {} },
      { ...good, more: 1 },
      { ...good, folds: "h2" },
      { ...good, folds: [{ line: "h2" }] },
      { ...good, folds: [{ line: "h1", lay: "bottom" }] },
      { ...good, folds: [{ line: "x", lay: "top" }] },
      { ...good, punches: "C5" },
      { ...good, punches: ["A1"] },
      { ...good, punches: ["C6", "C5"] },
      { ...good, punches: [], opened: 1 },
      { folds: [], punches: ["A1", "A2"], opened: 0 },
      { ...good, opened: 3 },
      { ...good, opened: 0.5 },
      { ...good, opened: "1" },
    ]) {
      expect(keptOf(s.sheet, state(paper)), JSON.stringify(paper)).toBeUndefined();
      expect(cells.play(s, state(paper), unfold as Move, at)).toEqual({
        ok: false,
        reason: "no-paper",
      });
      expect(cells.moves(s, state(paper))).toEqual([]);
    }
  });
});

describe("folds opened several in one move", () => {
  const s = read(scene(drawn));
  const done = [...packet, punch("C5")];

  test("leave the paper as one opened at a time do, the last fold first", () => {
    expect(stood(s, ...done, unfolds(2))).toEqual(stood(s, ...done, unfold, unfold));
    expect(stood(s, ...done, unfolds(1))).toEqual(stood(s, ...done, unfold));
  });

  test("are refused past the folds left, before the punch and as no count", () => {
    expect(played(s, ...done, unfolds(3))).toBe("too-many-folds");
    expect(played(s, ...done, unfold, unfolds(2))).toBe("too-many-folds");
    expect(played(s, ...done, unfolds(2), unfolds(1))).toBe("unfolded");
    expect(played(s, ...packet, unfolds(2))).toBe("not-punched");
    for (const folds of [0, 51, 1.5, "2"]) {
      expect(played(s, ...done, unfolds(folds)), String(folds)).toBe("not-a-move");
    }
  });

  test("are no move of the search, which opens one at a time as the learner taps", () => {
    expect(cells.moves(s, stood(s, ...done))).toEqual([unfold]);
  });
});

const pictures = ["C5", "C2", "B2"].map((cell, i) => ({
  id: "abc"[i],
  sheet: { ...sheet, punches: Object.fromEntries(["C5", cell].map((at) => [at, {}])) },
}));

describe("a goal of the sheet half open", () => {
  const goal = (opened: unknown, more = {}) => ({ paper_as: { ...twice, opened, ...more } });
  const beside = (given: unknown) => ({ ...scene(drawn, given), options: pictures });

  test("is met by the folds, the punch and the folds opened of the statement alone, whichever picture is chosen", () => {
    const s = read(beside(goal(1)));
    const punched = [...packet, punch("C5")];
    const at = (...moves: readonly unknown[]) => cells.meets(s, stood(s, ...moves));
    expect(at(...punched, unfold)).toBe(true);
    expect(at(...punched, unfold, { option: "a" })).toBe(true);
    expect(at(...punched)).toBe(false);
    expect(at(...punched, unfold, unfold)).toBe(false);
    expect(at(...packet, punch("C6"), unfold)).toBe(false);
    expect(at(fold("v3", "left"), fold("h2", "top"), punch("C5"), unfold)).toBe(false);
    expect(at(fold("h2", "bottom"), fold("v3", "left"), punch("B5"), unfold)).toBe(false);
    expect(at({ option: "a" })).toBe(false);
    const open = read(beside(goal(2)));
    expect(cells.meets(open, stood(open, ...punched, unfold, unfold))).toBe(true);
    expect(cells.meets(open, cells.start(open))).toBe(false);
    const closed = read(scene(drawn, goal(0)));
    expect(cells.meets(closed, stood(closed, ...punched))).toBe(true);
    // As many punches as the statement's, and no fewer.
    const pair = { paper_as: { ...twice, punches: [{ cell: "C5" }, { cell: "D6" }], opened: 0 } };
    const two = read(scene({ ...drawn, punches: 2 }, pair));
    expect(cells.meets(two, stood(two, ...packet, punch("C5")))).toBe(false);
    expect(cells.meets(two, stood(two, ...packet, punch("D6"), punch("C5")))).toBe(true);
  });

  test("has for its key the fewest moves, beside pictures too", () => {
    for (const s of [scene(drawn, goal(1)), beside(goal(1))]) {
      expect(proofJson(prove(cells, s, "0"))).toMatchObject({ key: 4 });
      expect(cells.asks?.(read(s))).toMatchObject({ key: "fewest" });
    }
  });

  test.each([
    ["more folds than the statement's", drawn, goal(3), "/goal/paper_as/opened"],
    ["no count", drawn, goal("1"), "/goal/paper_as/opened"],
    ["the count of the holes", drawn, goal(2, { count: true }), "/goal/paper_as/opened"],
    ["paper that opens whole", {}, goal(1), "/goal/paper_as/opened"],
    ["paper only shown", { ...drawn, shown: true }, goal(1), "/goal/paper_as"],
  ])("is refused with %s", (_what, paper, given, path) => {
    expect(errors(scene(paper, given)).map((e) => e.path)).toEqual([path]);
  });
});

describe("paper only shown", () => {
  const shown = { ...drawn, shown: true };
  const holes = { ...sheet, punches: { B2: {}, B5: {}, C2: {}, C5: {} } };
  const options = [
    { id: "a", sheet: holes },
    { id: "b", sheet: { ...sheet, punches: { C5: {} } } },
  ];
  const beside = { ...scene(shown, { paper_as: twice }), options };

  test("takes its moves where a step or a fork's option plays them, and gives the search none", () => {
    const s = read(beside);
    const state = stood(s, ...packet, punch("C5"), unfolds(2));
    expect(showing(s, state)).toEqual(["B2", "B5", "C2", "C5"]);
    for (const at of [cells.start(s), stood(s, ...packet), state]) {
      expect(cells.moves(s, at)).toEqual([{ option: "a" }, { option: "b" }]);
    }
    expect(proofJson(prove(cells, beside, "0"))).toMatchObject({ key: ["option-a"] });
    expect(parts(s).filter(({ of }) => of === "unfold")).toEqual([]);
    expect(parts(read(scene(drawn))).filter(({ of }) => of === "unfold")).toEqual([
      { id: "unfold", of: "unfold" },
      { id: "undo", of: "unfold" },
    ]);
  });

  test("bears no goal the learner would fold, punch or open it for", () => {
    expect(errors(scene(shown, { paper_as: twice }))).toEqual([
      {
        path: "/goal/paper_as",
        message:
          "paper only shown, which the learner never folds or opens: no state meets the goal",
      },
    ]);
    expect(errors(scene(shown, { paper_holes: {} }))).toEqual([
      { path: "/goal/paper_holes", message: "paper only shown, which the learner never punches" },
    ]);
  });
});

describe("the scene of such paper", () => {
  const schema = JSON.parse(readFileSync(new URL("cells.schema.json", import.meta.url), "utf8"));
  const valid = new Ajv2020({ strict: true, strictTypes: false }).compile(schema);

  test.each([
    ["unfold that is not true", { unfold: false }, "/operations/paper/unfold"],
    ["punches with no unfold", { punches: 2 }, "/operations/paper/punches"],
    ["punches past the most", { unfold: true, punches: 5 }, "/operations/paper/punches"],
    ["shown that is not true", { unfold: true, shown: false }, "/operations/paper/shown"],
    ["shown with no unfold", { shown: true }, "/operations/paper/shown"],
  ])("is refused with %s, by the schema too", (_what, paper, path) => {
    expect(errors(scene(paper)).map((e) => e.path)).toEqual([path]);
    expect(valid(scene(paper))).toBe(false);
  });

  test("takes a statement of as many punches as its paper, and refuses more and fewer", () => {
    const goal = (n: number) => ({
      paper_as: { ...twice, punches: ["C4", "C5", "C6"].slice(0, n).map((cell) => ({ cell })) },
    });
    expect(errors(scene({ ...drawn, punches: 2 }, goal(2)))).toEqual([]);
    expect(errors(scene({ ...drawn, punches: 2 }, goal(3)))).toEqual([
      {
        path: "/goal/paper_as/punches/2",
        message: "a move of paper that opens fold by fold, which refuses no-more-punches",
      },
    ]);
    // Two holes of one fold and one punch could be punched on the sheet with no fold at all.
    expect(errors(scene({ unfold: true, punches: 2 }, goal(1))).map((e) => e.path)).toEqual([
      "/goal/paper_as/punches",
    ]);
  });

  test("asks the count of the holes where the goal does, true alone", () => {
    const goal = { paper_as: { ...twice, count: true } };
    expect(proofJson(prove(cells, scene(drawn, goal), "0"))).toMatchObject({ key: 4, asks: "max" });
    const no = { paper_as: { ...twice, count: 4 } };
    expect(errors(scene(drawn, no))).toEqual([
      { path: "/goal/paper_as/count", message: "true, or left out" },
    ]);
  });
});

test("a corner snipped off is the next one as clock hands go by a quarter or by a mirror", () => {
  const corner = (turned: number, mirrored = false) =>
    signShown({ sign: "corner", turned: turned as 0, ...(mirrored && { mirrored }) });
  expect(new Set([0, 1, 2, 3].map((turned) => corner(turned))).size).toBe(4);
  expect([corner(0, true), corner(3, true)]).toEqual([corner(1), corner(0)]);
});

test("the graphs of the lesson's paper stand within the kind's limit", { timeout: 60_000 }, () => {
  const states = (paper: unknown, on?: unknown) => {
    const g = stateGraph(cells, scene(paper, undefined, on), "0");
    return g.ok ? g.graph.nodes.length : g.undecided;
  };
  expect(limit).toBe(3_000);
  // The key's sheet of 4 by 6 folded twice, with one punch and up to four; a tap on one of four
  // pictures beside it multiplies each by five.
  expect([1, 2, 3, 4].map((punches) => states({ ...drawn, punches }))).toEqual([
    157, 517, 997, 1357,
  ]);
  const middles = { lines: ["h3", "v3"], unfold: true };
  expect(states({ ...middles, punches: 2 }, { rows: 6, cols: 6 })).toBe(1_093);
  // With no line drawn a sheet of 4 by 4 takes more orders of folds than the kind counts.
  expect(states({ unfold: true }, { rows: 4, cols: 4 })).toBe("limit");
});
