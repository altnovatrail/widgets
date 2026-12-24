// Paper on the flat panel of cells: its lines and their bands, a tap on a line folding the
// statement's or the narrower part over and on a cell punching it, the holes' shapes, what the paper lays and says at a state,
// the task of folding a star's hole played by taps alone to the picture it meets, and a tall sheet
// folded twice measured on a phone.
import { describe, expect, test } from "vitest";
import { cells as kind } from "../../kinds/cells/index.ts";
import type { Move, Scene } from "../../kinds/cells/kind.ts";
import type { PaperAs } from "../../kinds/cells/punch.ts";
import { flat, middle, named, PANEL, read, stateAfter, within } from "./flat.fixture.ts";
import { flatLayout, flatParts, flatShown } from "./flat.ts";
import { tap, targets } from "./flatGesture.ts";
import {
  foldTapped,
  holeShapes,
  LINE_REACH,
  linesAt,
  linesParts,
  paperAt,
  paperLook,
  paperShown,
  punchable,
  punchTapped,
} from "./flatPaper.ts";
import { HELD_NONE } from "./flatPieces.ts";

const star = (): Scene => named("paper-flat-star");
const fold: Move = { paper: { fold: { line: "v2", lay: "left" } } };
const punch: Move = { paper: { punch: { cell: "B4" } } };
/** The fold of the star's statement, right onto left. */
const stated: Move = { paper: { fold: { line: "v2", lay: "right" } } };

/** The boxes of a scene's cells at a phone's panel. */
const cellsOf = (scene: Scene) => flatLayout(scene, PANEL).cells;

describe("the lines of the paper", () => {
  test("run across it, each with a band 24 across that takes a tap, and are gone once open", () => {
    const scene = star();
    const cells = cellsOf(scene);
    const shown = paperAt(scene, kind.start(scene));
    if (shown === undefined) throw new Error("no paper");
    const [line] = linesAt(shown, cells);
    const [a1] = cells;
    expect(line?.from).toEqual([(a1?.x ?? 0) + 2 * (a1?.width ?? 0), a1?.y]);
    expect(line?.box.width).toBe(LINE_REACH);
    expect(line?.box.height).toBe(3 * (a1?.width ?? 0));
    expect(linesParts(shown, cells, "en")).toMatchObject([{ id: "v2", look: "" }]);
    const open = paperAt(scene, stateAfter(scene, fold, punch));
    expect(open && linesAt(open, cells)).toEqual([]);
    expect(linesParts(undefined, cells, "en")).toEqual([]);
    expect(paperAt(named("mirror-and-turn-key"), kind.start(named("mirror-and-turn-key")))).toBe(
      undefined,
    );
  });

  test("fold the part the statement folds at a tap, else their narrower one, the left on a tie", () => {
    const scene = star();
    const shown = paperAt(scene, kind.start(scene));
    if (shown === undefined) throw new Error("no paper");
    expect(foldTapped(scene, shown, "v2")).toEqual(stated);
    expect(foldTapped({ ...scene, goal: null }, shown, "v2")).toEqual(fold);
    expect(foldTapped(scene, shown, "nothing")).toBeUndefined();
    const wide = read({
      sheet: { rows: 1, cols: 4 },
      view: "flat",
      operations: { paper: { lines: ["v1", "v3"] } },
    });
    const open = paperAt(wide, kind.start(wide));
    if (open === undefined) throw new Error("no paper");
    expect(foldTapped(wide, open, "v1")).toEqual({ paper: { fold: { line: "v1", lay: "left" } } });
    expect(foldTapped(wide, open, "v3")).toEqual({ paper: { fold: { line: "v3", lay: "right" } } });
    // A line tapped before the statement's own order may have its side wider, which no fold lays over.
    const goal = scene.goal;
    if (goal === null) throw new Error("no goal");
    const lays = new Map([["v3", "left"]]);
    const early = { ...wide, goal: { ...goal, options: { ...(goal.options as PaperAs), lays } } };
    const narrow: Move = { paper: { fold: { line: "v3", lay: "right" } } };
    expect(foldTapped(early, open, "v3")).toEqual(narrow);
    expect(stateAfter(wide, narrow).paper).toMatchObject({ folded: { A4: "A3" } });
  });
});

describe("a punch", () => {
  test("goes through each cell the paper lies on while folded, and none once open", () => {
    const scene = star();
    const state = stateAfter(scene, fold);
    const folded = paperAt(scene, state);
    if (folded === undefined) throw new Error("no paper");
    expect(punchable(scene, state, folded)).toEqual([2, 3, 6, 7, 10, 11]);
    expect(punchTapped(folded, 7)).toEqual(punch);
    const after = stateAfter(scene, fold, punch);
    const open = paperAt(scene, after);
    expect(open && punchable(scene, after, open)).toEqual([]);
  });
});

describe("the holes' shapes", () => {
  test("are the goal's where the holes are the statement's", () => {
    const scene = star();
    expect([...holeShapes(scene, stateAfter(scene, fold, punch))]).toEqual([
      [4, { sign: "star" }],
      [7, { sign: "star", mirrored: true }],
    ]);
    expect(holeShapes(scene, kind.start(scene)).size).toBe(0);
  });

  test("are the statement's first sign upright elsewhere, and round where it names none", () => {
    const scene = star();
    const other = stateAfter(scene, fold, { paper: { punch: { cell: "A3" } } });
    expect([...holeShapes(scene, other).values()]).toEqual([{ sign: "star" }, { sign: "star" }]);
    const plain = read({
      sheet: { rows: 1, cols: 2 },
      view: "flat",
      operations: { paper: { lines: ["v1"] } },
    });
    const played = stateAfter(
      plain,
      { paper: { fold: { line: "v1", lay: "left" } } },
      { paper: { punch: { cell: "A2" } } },
    );
    expect([...holeShapes(plain, played).values()]).toEqual([{}, {}]);
  });
});

describe("what the paper lays and says", () => {
  test("is the stage where it is off, its back where folded over, and its count of layers", () => {
    const scene = star();
    const cells = cellsOf(scene);
    const folded = paperShown(scene, stateAfter(scene, fold), cells);
    const looks = folded.figures.map((f) => f.look);
    expect(looks.filter((l) => l === "flat-paper-off")).toHaveLength(6);
    expect(looks.filter((l) => l === "flat-paper-back")).toHaveLength(6);
    expect(looks.filter((l) => l === "count-pill")).toHaveLength(6);
    expect(looks).not.toContain("flat-fold-line");
    const start = paperShown(scene, kind.start(scene), cells).figures.map((f) => f.look);
    expect(start).toEqual(["flat-fold-line"]);
    expect(folded.stamps).toEqual([]);
    const open = paperShown(scene, stateAfter(scene, fold, punch), cells);
    expect(open.stamps.map((s) => s.look)).toEqual(["flat-hole", "flat-hole"]);
    expect(
      paperShown(named("mirror-and-turn-key"), kind.start(named("mirror-and-turn-key")), cells),
    ).toEqual({
      figures: [],
      stamps: [],
    });
  });

  test("says of each cell that it is off, folded over, its layers and punched", () => {
    const scene = star();
    const folded = paperAt(scene, stateAfter(scene, fold));
    expect(paperLook(folded, 0, "en")).toEqual(["no paper"]);
    expect(paperLook(folded, 3, "en")).toEqual(["folded over", "2 layers"]);
    const open = paperAt(scene, stateAfter(scene, fold, punch));
    expect(paperLook(open, 4, "en")).toEqual(["punched"]);
    expect(paperLook(undefined, 0, "en")).toEqual([]);
  });
});

describe("the task of a star's hole", () => {
  test("is played by taps alone: the line, a cell, then the picture C, which meets the goal", () => {
    const scene = flat("paper-flat-star");
    const l = flatLayout(scene, PANEL);
    let state = kind.start(scene);
    const tapOn = (id: string) => {
      const target = targets(scene, l, state).find((t) => t.id === id);
      if (target === undefined) throw new Error(`no target ${id}`);
      const move = tap(scene, l, middle(target.box), middle(target.box), null, {
        state,
        held: HELD_NONE,
      })?.move as Move;
      const played = kind.play(scene, state, move, { version: 0, seed: "0" });
      if (!played.ok) throw new Error(`refused ${id} ${JSON.stringify(move)} ${played.reason}`);
      state = played.state;
      return played;
    };
    tapOn("v2");
    tapOn("B1");
    expect(flatParts(scene, state, l, "en").find((p) => p.id === "B4")?.look).toContain("punched");
    expect(flatShown(scene, state, l).figures.some((f) => f.look === "flat-paper-off")).toBe(false);
    tapOn("option-c");
    expect(kind.meets(scene, state)).toBe(true);
  });
});

describe("a tall sheet folded twice on a phone", () => {
  test("lays the sheet of 6 by 4 and its five pictures within a phone's panel, at each fold, targets 24 by 24", () => {
    const scene = named("mirror-and-turn-cells-two-folds");
    const l = flatLayout(scene, PANEL);
    expect([l.sheet.width, l.sheet.height]).toEqual([160, 240]);
    // Five pictures of 6 by 4 lie three and two at a cell of 21, where one of 28 lays them in three
    // lines and a panel of 858, past a phone's screen.
    expect(l.height).toBe(572);
    expect([l.pictures?.cell, new Set(l.pictures?.copies.map((c) => c.box.y)).size]).toEqual([
      21, 2,
    ]);
    const panel = { x: 0, y: 0, width: PANEL, height: l.height };
    const folds: Move[] = [
      { paper: { fold: { line: "h3", lay: "bottom" } } },
      { paper: { fold: { line: "v2", lay: "right" } } },
      { paper: { punch: { cell: "A2" } } },
    ];
    for (let n = 0; n <= folds.length; n++) {
      const state = stateAfter(scene, ...folds.slice(0, n));
      for (const part of flatParts(scene, state, l, "en")) {
        expect(within(part.box, panel), `${part.id} after ${n}`).toBe(true);
      }
      for (const target of targets(scene, l, state)) {
        expect(Math.min(target.box.width, target.box.height), target.id).toBeGreaterThanOrEqual(24);
      }
    }
  });
});
