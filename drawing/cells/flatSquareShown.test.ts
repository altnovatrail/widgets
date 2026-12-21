// What the tutor shows of a square to fill on the flat panel, worked out in Node: the row and the
// column of the "?" shaded under the things; what each bare cell's lines leave it, laid small, the
// one left too, and counted with the learner's fills; the filling the derivation fixes laid faded
// in the cells left bare, the "?" ringed, small in its corner, and its thing ringed in the row of options,
// a square of several fillings filled only where the rows and the columns fix it; a showing's
// things hiding the state's candidates in a cell; the cells' looks in both languages; every figure
// inside its cell at a phone's panel and at the test host's width; and why there is none to show.
import { describe, expect, test } from "vitest";
import type { Move, Scene } from "../../kinds/cells/kind.ts";
import type { State } from "../../kinds/cells/sheet.ts";
import { PAGE_WIDTH } from "../../template/host.ts";
import type { Box } from "../frame.ts";
import { named, PANEL, read, stateAfter, within, written } from "./flat.fixture.ts";
import { flatLayout, flatParts, flatShown } from "./flat.ts";
import { type FlatShowing, shownFigures } from "./flatShowing.ts";
import { CANDIDATE_SIZES } from "./flatSquare.ts";
import { asksSquare, type SquareShowing, squareTold } from "./flatSquareShown.ts";

const key = () => named("rows-and-columns-key");
const fork = () => named("rows-and-columns-fork");

/** What a showing lays at a state, or why it lays nothing. */
function told(scene: Scene, shown: SquareShowing, ...moves: readonly Move[]): FlatShowing {
  const showing = squareTold(scene, stateAfter(scene, ...moves), shown);
  if (typeof showing === "string") throw new Error(showing);
  return showing;
}

/** The panel at a width with a showing: what the state lays, what the tutor lays and the parts. */
function laid(scene: Scene, showing: FlatShowing, state: State, width = PANEL) {
  const l = flatLayout(scene, width);
  const parts = flatParts(scene, state, l, "en", undefined, showing);
  const asked = { lesson: undefined, showing, highlights: [], names: false };
  return {
    l,
    parts: new Map(parts.map((p) => [p.id, p])),
    shown: flatShown(scene, state, l, undefined, showing),
    figures: shownFigures(scene, l, parts, asked),
  };
}

describe("the showings of a square to fill", () => {
  test("shade the row and the column of the ?, every cell of both, under the things", () => {
    const scene = key();
    const showing = told(scene, "lines");
    // B1, B2, B3 and A2, C2: the ? at B2 once.
    expect(showing).toEqual({ lines: [1, 3, 4, 5, 7] });
    const { l, figures, parts } = laid(scene, showing, stateAfter(scene));
    expect(figures.tints.map((f) => f.look)).toEqual(Array(5).fill("flat-tint lines"));
    expect(figures.tints[0]).toMatchObject({ x: l.cells[1]?.x, y: l.cells[1]?.y });
    expect(parts.get("B1")?.look).toBe("in the row or the column of ?");
    expect(parts.get("A1")?.look).toBe("");
  });

  test("lay small in every bare cell what its lines leave it, the learner's fills counted, the one left small too", () => {
    const scene = key();
    // A3, B1, B2, C2, C3 bare at the start: each left one thing by its lines.
    expect(told(scene, "candidates")).toEqual({
      left: [
        [2, ["rabbit"]],
        [3, ["fox"]],
        [4, ["rabbit"]],
        [7, ["owl"]],
        [8, ["fox"]],
      ],
    });
    // The fox put on A3, against the column: B1 keeps it, A3 is no longer bare, C3 loses the fox.
    const moves: Move[] = [{ fill: { at: "A3", thing: "fox" } }];
    const showing = told(scene, "candidates", ...moves);
    expect(showing.left?.map(([cell]) => cell)).toEqual([3, 4, 7, 8]);
    expect(showing.left?.at(-1)).toEqual([8, []]);
    const state = stateAfter(scene, ...moves);
    for (const width of [PANEL, PAGE_WIDTH]) {
      const { l, shown, parts } = laid(scene, showing, state, width);
      const small = shown.stamps.filter((s) => s.look === "thing flat-candidate");
      expect(small).toHaveLength(3);
      const side = CANDIDATE_SIZES[l.device].few;
      expect(small.every((s) => s.box.width <= side)).toBe(true);
      for (const [stamp, cell] of small.map((s, i) => [s, [3, 4, 7][i] as number] as const)) {
        expect(within(stamp.box, l.cells[cell] as Box)).toBe(true);
      }
      // The ? goes small in its corner while a showing lays its candidate there.
      const mark = shown.stamps.find((s) => s.look === "flat-asked")?.box as Box;
      expect(mark.width).toBeLessThan((l.cells[4] as Box).width / 2);
      expect(parts.get("C2")?.look).toBe("can take: owl");
      expect(parts.get("C3")?.look).toBe("nothing can go here");
    }
    const ru = flatParts(scene, state, flatLayout(scene, PANEL), "ru", undefined, showing);
    expect(ru.find((p) => p.id === "C2")?.look).toBe("подходит: сова");
  });

  test("lay the filling faded in the bare cells, ring the ? and its thing in the row of options", () => {
    const scene = key();
    const showing = told(scene, "answer");
    expect(showing).toEqual({
      answer: [4],
      filling: [
        [2, "rabbit"],
        [3, "fox"],
        [4, "rabbit"],
        [7, "owl"],
        [8, "fox"],
      ],
      boxed: "rabbit",
    });
    // A cell the learner filled keeps its thing, the wrong one too.
    const moves: Move[] = [{ fill: { at: "A3", thing: "owl" } }];
    const after = told(scene, "answer", ...moves);
    expect(after.filling?.map(([cell]) => cell)).toEqual([3, 4, 7, 8]);
    const state = stateAfter(scene, ...moves);
    for (const width of [PANEL, PAGE_WIDTH]) {
      const { l, shown, figures, parts } = laid(scene, after, state, width);
      const faded = shown.stamps.filter((s) => s.look === "thing flat-filling");
      expect(faded).toHaveLength(4);
      expect(faded.every((s) => s.box.width === l.thing)).toBe(true);
      // The owl the learner put on A3 stays, whole.
      expect(shown.stamps.filter((s) => s.look === "thing")).toHaveLength(1);
      expect(figures.under.filter((f) => f.look === "mark answer")).toHaveLength(1);
      const ringed = figures.over.filter((f) => f.look === "mark answer");
      expect(ringed).toHaveLength(1);
      expect(within(ringed[0] as Box, parts.get("box-rabbit")?.box as Box)).toBe(true);
      expect(parts.get("box-rabbit")?.look).toBe("the answer");
      expect(parts.get("box-owl")?.look).toBe("");
      expect(parts.get("C2")?.look).toBe("owl shown");
    }
    const ru = flatParts(scene, state, flatLayout(scene, PANEL), "ru", undefined, after);
    expect(ru.find((p) => p.id === "C2")?.look).toBe("показано: сова");
  });

  test("fill a square of several fillings only where its rows and columns fix it", () => {
    // The fork's square: A2 the drum, B3, the ?, the balloon, C3 the bell; the rest stay open.
    expect(told(fork(), "answer")).toEqual({
      answer: [6],
      filling: [
        [1, "drum"],
        [6, "balloon"],
        [10, "bell"],
      ],
      boxed: "balloon",
    });
  });

  test("lay the filling in place of the candidates where both are shown at one version", () => {
    const scene = fork();
    const state = stateAfter(scene);
    const both = { ...told(scene, "candidates"), ...told(scene, "answer") };
    const { shown } = laid(scene, both, state);
    const faded = shown.stamps.filter((s) => s.look === "thing flat-filling");
    expect(faded).toHaveLength(3);
    // Ten bare cells but the three filled show their candidates.
    const small = shown.stamps.filter((s) => s.look === "thing flat-candidate");
    const { l } = laid(scene, both, state);
    const cellOf = (box: Box) => l.cells.findIndex((c) => within(box, c));
    expect(new Set(small.map((s) => cellOf(s.box))).size).toBe(7);
    expect(small.some((s) => [1, 6, 10].includes(cellOf(s.box)))).toBe(false);
  });

  test("hide the state's candidates in a cell where a showing lays its things, the ring kept", () => {
    const scene = fork();
    const moves: Move[] = [{ candidates: { cell: "C3" } }];
    const state = stateAfter(scene, ...moves);
    const bare = laid(scene, {}, state).shown;
    expect(bare.stamps.filter((s) => s.look.includes("flat-candidate one"))).toHaveLength(1);
    const { shown, parts } = laid(scene, told(scene, "answer", ...moves), state);
    expect(shown.stamps.filter((s) => s.look.includes("flat-candidate"))).toHaveLength(0);
    expect(shown.figures.filter((f) => f.look === "flat-candidates")).toHaveLength(1);
    // The cell says what lies there, the tutor's thing, and not the candidates it hides.
    expect(parts.get("C3")?.look).toBe("bell shown");
    // The tutor's candidates over the state's own are said once.
    const both = laid(scene, told(scene, "candidates", ...moves), state);
    expect(both.parts.get("C3")?.look).toBe("can take: bell");
  });

  test("refuse on the table, with no goal, on a goal of no square, and with no cell left bare", () => {
    const scene = key();
    const { view: _view, ...onTable } = written("rows-and-columns-key");
    const table = read(onTable);
    expect(squareTold(table, stateAfter(table), "lines")).toBe("not-seen-flat");
    const { goal: _, ...open } = written("rows-and-columns-key");
    const loose = read(open);
    expect(squareTold(loose, stateAfter(loose), "answer")).toBe("no-goal");
    const positions = named("positions-key");
    expect(asksSquare(positions)).toBe(false);
    expect(squareTold(positions, stateAfter(positions), "candidates")).toBe("no-square");
    const full: Move[] = ["A3", "B1", "B2", "C2", "C3"].map((at, i) => ({
      fill: { at, thing: ["rabbit", "fox", "rabbit", "owl", "fox"][i] as string },
    }));
    expect(squareTold(scene, stateAfter(scene, ...full), "candidates")).toBe("nothing-to-show");
    expect(told(scene, "answer", ...full)).toMatchObject({ filling: [], boxed: "rabbit" });
  });
});
