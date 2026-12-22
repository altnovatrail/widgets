// A piece laid over another piece or over the board's hole, and the goal of the option whose piece
// fills the hole, by the kind as the registry assembles it: what the scene vectors hold case by
// case, here rule by rule, with how a piece lies at its best, which no state keeps, the errors of
// their reading and the schema held to it by Ajv.
import { readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { shapeFills } from "./fills.ts";
import { cells } from "./index.ts";
import type { Move, Scene } from "./kind.ts";
import {
  type LayOn,
  laidOn,
  laidOver,
  layOn,
  layOver,
  layOverPiece,
  partLaidOn,
  pastBox,
} from "./lay.ts";
import { forms, type Square } from "./polyomino.ts";
import { registry } from "./registry.ts";
import type { State } from "./sheet.ts";

const at = { version: 0, seed: "0" };

function read(input: unknown): Scene {
  const r = cells.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
}

const errors = (input: unknown) => {
  const r = cells.read(input);
  return r.ok ? [] : r.errors;
};

const proof = (input: unknown) => proofJson(prove(cells, input, "0")) as { [m: string]: Json };

const play = (scene: Scene, state: State, move: unknown) => {
  const played = cells.play(scene, state, { lay_on: move } as Move, at);
  return played.ok ? played.state : played.reason;
};

/** The operation's parameters as the kind bound them. */
const bound = (scene: Scene): LayOn =>
  scene.operations.find(({ op }) => op === layOn)?.options as LayOn;

const squares = (text: string): Square[] =>
  text.split(" ").map((s): Square => {
    const [r, c] = s.split(",").map(Number);
    return [r as number, c as number];
  });

const shape = (cs: string, flip = false) => ({ polyomino: { shapes: [cs.split(" ")], flip } });
const option = (id: string, cs: string, flip = false) => ({ id, operations: shape(cs, flip) });

/** Four pieces of four squares: A an L, B and C the L turned, D a T. */
const fork = {
  sheet: { rows: 3, cols: 3 },
  operations: { lay_on: {} },
  options: [
    option("a", "A1 B1 C1 C2"),
    option("b", "A1 A2 A3 B1"),
    option("c", "A1 A2 B2 C2"),
    option("d", "A1 A2 A3 B2"),
  ],
};

const yellow = { color: "yellow" };
/** A floor of 3 by 4 whose tiles leave the hole B2, C2, C3 and C4, and a set of four pieces. */
const floor = {
  sheet: {
    rows: 3,
    cols: 4,
    marks: {
      A1: yellow,
      A2: yellow,
      A3: yellow,
      A4: yellow,
      B1: yellow,
      B3: yellow,
      B4: yellow,
      C1: yellow,
    },
  },
  operations: {
    polyomino: {
      set: [
        { id: "a", cells: ["A1", "A2", "A3"] },
        { id: "b", cells: ["A1", "A2", "A3", "B2"] },
        { id: "c", cells: ["A2", "B2", "C1", "C2"] },
        { id: "d", cells: ["A1", "A2", "B1", "B2", "C1"] },
      ],
      flip: false,
      pieces: 1,
      tiles: true,
    },
    lay_on: {},
  },
};

describe("the kind", () => {
  test("has a piece laid over and the piece that fills the hole, from the schema 3.22", () => {
    expect(registry.operations).toContain(layOn);
    expect(registry.goals).toContain(shapeFills);
    expect(layOn.flat).toBe(true);
    const [major, minor] = registry.version.split(".").map(Number);
    expect(major).toBe(3);
    expect(minor).toBeGreaterThanOrEqual(22);
  });
});

describe("a piece laid over squares", () => {
  const ell = forms(squares("0,0 1,0 2,0 2,1"), true, false);
  const tee = forms(squares("0,0 0,1 0,2 1,1"), true, false);

  test("lies in the turn that covers them, with no square left over or bare", () => {
    const turned = forms(squares("0,0 0,1 0,2 1,0"), true, false);
    expect(layOver(turned, ell[0] as Square[])).toEqual({
      squares: squares("0,0 1,0 2,0 2,1"),
      over: [],
      bare: [],
    });
  });

  test("lies where it covers the most, and names the squares left over and left bare", () => {
    // The T's bar along the L's arm: its foot sticks out at the left, the L's toe stays bare.
    expect(layOver(tee, ell[0] as Square[])).toEqual({
      squares: squares("0,0 1,-1 1,0 2,0"),
      over: squares("1,-1"),
      bare: squares("2,1"),
    });
  });

  test("over a piece, of the ways that cover as many takes the one that stays within the piece's box", () => {
    // The T's foot in the L's notch, not past its side, where the panel has drawn the L.
    expect(layOverPiece(tee, ell[0] as Square[])).toEqual({
      squares: squares("0,0 1,0 1,1 2,0"),
      over: squares("1,1"),
      bare: squares("2,1"),
    });
    // A line of four over a square of four sticks out however it lies: what is left stays past it.
    const line = forms(squares("0,0 0,1 0,2 0,3"), true, false);
    const lay = layOverPiece(line, squares("0,0 0,1 1,0 1,1"));
    expect(lay.over).toHaveLength(2);
    expect(lay.squares.filter(pastBox(squares("0,0 0,1 1,0 1,1")))).toHaveLength(2);
  });

  test("of the ways that cover as many takes the first way the piece lies, then the highest and the leftmost", () => {
    const domino = forms(squares("0,0 0,1"), true, false);
    // Lying, as the scene draws it, before standing; along the top row before the bottom one.
    expect(layOver(domino, squares("0,0 0,1 1,0 1,1")).squares).toEqual(squares("0,0 0,1"));
    expect(layOver(domino, squares("0,0 0,1 0,2")).squares).toEqual(squares("0,0 0,1"));
  });

  test("never turns a piece over where its polyomino does not", () => {
    const es = squares("0,1 0,2 1,0 1,1");
    const zed = squares("0,0 0,1 1,1 1,2");
    expect(layOver(forms(es, true, false), zed).over).toHaveLength(1);
    expect(layOver(forms(es, true, true), zed).over).toEqual([]);
  });

  test("keeps off the board the fewest squares it can, where the board is told", () => {
    const hole = squares("1,1 2,1 2,2 2,3");
    // As drawn the T's foot hangs under the board; turned half round its bar ends on a tile.
    expect(layOver(tee, hole)).toEqual({
      squares: squares("2,1 2,2 2,3 3,2"),
      over: squares("3,2"),
      bare: squares("1,1"),
    });
    expect(layOver(tee, hole, ([r]) => r > 2)).toEqual({
      squares: squares("1,1 2,0 2,1 2,2"),
      over: squares("2,0"),
      bare: squares("2,3"),
    });
  });
});

describe("lay_on", () => {
  test("keeps the piece and the piece it is laid over, another in its place", () => {
    const scene = read(fork);
    const start = cells.start(scene);
    expect(start).toEqual({ marks: {}, laid_on: null, option: null });
    expect(laidOn(bound(scene), start)).toBeUndefined();
    expect(laidOver(scene.sheet, bound(scene), start)).toBeUndefined();
    const b = play(scene, start, { piece: "b", on: "a" }) as State;
    expect(b).toEqual({ marks: {}, laid_on: { piece: "b", on: "a" }, option: null });
    expect(laidOn(bound(scene), b)).toEqual({ piece: "b", on: "a" });
    expect(laidOver(scene.sheet, bound(scene), b)).toMatchObject({ over: [], bare: [] });
    const d = play(scene, b, { piece: "d", on: "a" }) as State;
    expect(d.laid_on).toEqual({ piece: "d", on: "a" });
    expect(laidOver(scene.sheet, bound(scene), d)).toMatchObject({
      over: squares("1,1"),
      bare: squares("2,1"),
    });
    // The same again is the state itself.
    expect(play(scene, d, { piece: "d", on: "a" })).toBe(d);
    // A piece over itself covers itself.
    const a = play(scene, d, { piece: "a", on: "a" }) as State;
    expect(laidOver(scene.sheet, bound(scene), a)).toMatchObject({ over: [], bare: [] });
  });

  test("lays a piece of a set over the hole, on the sheet, where no piece is named to lie over", () => {
    const scene = read(floor);
    const start = cells.start(scene);
    expect(start).toMatchObject({ polyomino: [], laid_on: null });
    const tee = play(scene, start, { piece: "b" }) as State;
    expect(tee.laid_on).toEqual({ piece: "b" });
    expect(laidOver(scene.sheet, bound(scene), tee)).toEqual({
      squares: squares("1,1 2,0 2,1 2,2"),
      over: squares("2,0"),
      bare: squares("2,3"),
    });
    expect(play(scene, tee, { piece: "b" })).toBe(tee);
    const fits = play(scene, tee, { piece: "c" }) as State;
    expect(laidOver(scene.sheet, bound(scene), fits)).toEqual({
      squares: squares("1,1 2,1 2,2 2,3"),
      over: [],
      bare: [],
    });
    // A piece one square too big covers the hole with one square on a tile, none past the board.
    const five = play(scene, fits, { piece: "d" }) as State;
    const lay = laidOver(scene.sheet, bound(scene), five);
    expect(lay?.over.length).toBe(1);
    expect(lay?.squares.every(([r, c]) => r >= 0 && r < 3 && c >= 0 && c < 4)).toBe(true);
    // No figure is laid on the sheet by it.
    expect(five.polyomino).toEqual([]);
  });

  test("takes a set's figures before the options' own", () => {
    const scene = read({
      ...floor,
      options: [option("x", "A1 A2"), option("y", "A1 A2 A3")],
    });
    expect([...bound(scene).pieces.keys()]).toEqual(["a", "b", "c", "d"]);
    expect(play(scene, cells.start(scene), { piece: "x" })).toBe("not-a-piece");
  });

  test("counts a hole of the sheet off the board", () => {
    const scene = read({
      sheet: {
        rows: 3,
        cols: 3,
        holes: ["A3", "B3"],
        marks: { C1: yellow, C2: yellow, C3: yellow },
      },
      operations: { lay_on: {} },
      options: [option("a", "A1 A2 A3"), option("b", "A1 A2")],
    });
    // Lying, as it is drawn, the line of three would end on the cut-out A3 or past the board's
    // side; standing, it ends on the tile C1.
    const laid = play(scene, cells.start(scene), { piece: "a" }) as State;
    expect(laidOver(scene.sheet, bound(scene), laid)).toEqual({
      squares: squares("0,0 1,0 2,0"),
      over: squares("2,0"),
      bare: squares("0,1 1,1"),
    });
  });

  test("lays the pieces over the hole alone where the scene says so", () => {
    const scene = read({ ...floor, operations: { ...floor.operations, lay_on: { on: "hole" } } });
    const start = cells.start(scene);
    expect(bound(scene).holeOnly).toBe(true);
    expect(play(scene, start, { piece: "a" })).toMatchObject({ laid_on: { piece: "a" } });
    expect(play(scene, start, { piece: "a", on: "b" })).toBe("hole-only");
    // A state from outside that lays one over another lays none.
    expect(laidOn(bound(scene), { ...start, laid_on: { piece: "a", on: "b" } })).toBeUndefined();
  });

  test("refuses to lay over anything but a hole the scene has and its pieces reach", () => {
    const path = "/operations/lay_on/on";
    const options = [option("a", "A1 A2"), option("b", "A1 A2")];
    const lay_on = { on: "hole" };
    expect(errors({ ...floor, operations: { ...floor.operations, lay_on: { on: "a" } } })).toEqual([
      { path, message: "hole, or left out" },
    ]);
    const tiled = { rows: 1, cols: 2, marks: { A1: yellow, A2: yellow } };
    expect(errors({ sheet: tiled, operations: { lay_on }, options })).toEqual([
      { path, message: "the sheet has no cell to fill" },
    ]);
    const mat = {
      rows: 1,
      cols: 2,
      things: { a: { letter: "A" }, b: { letter: "B" } },
      holds: { A1: "a", A2: "b" },
    };
    expect(errors({ sheet: mat, operations: { cut: {}, lay_on } })).toEqual([
      {
        path,
        message: "the scene lays the parts of its sheet, one over another, never over a hole",
      },
    ]);
  });

  test("refuses what names no piece, a move of another shape and a hole the board lacks", () => {
    const scene = read(fork);
    const start = cells.start(scene);
    for (const move of [
      { piece: "e", on: "a" },
      { piece: "a", on: "e" },
      { piece: "a", on: null },
      { piece: 1, on: "a" },
      { on: "a" },
      { piece: "a", on: "b", turn: 1 },
      // A scene of pieces lays no part of its sheet.
      { part: "a", on: "b" },
      {},
      "a",
      null,
    ]) {
      expect(play(scene, start, move)).toBe("not-a-piece");
    }
    const tiled = read({
      sheet: { rows: 1, cols: 2, marks: { A1: yellow, A2: yellow } },
      operations: { lay_on: {} },
      options: [option("a", "A1 A2"), option("b", "A1 A2")],
    });
    expect(play(tiled, cells.start(tiled), { piece: "a" })).toBe("no-hole");
    expect(play(tiled, cells.start(tiled), { piece: "a", on: "b" })).toMatchObject({
      laid_on: { piece: "a", on: "b" },
    });
  });

  test("reads no piece of a state that names none of the scene", () => {
    const scene = read(fork);
    const options = bound(scene);
    const none: Json[] = [
      "a",
      { piece: "e", on: "a" },
      { piece: "a", on: "e" },
      { piece: "a", on: 1 },
      { on: "a" },
    ];
    for (const held of none) {
      expect(laidOn(options, { marks: {}, laid_on: held })).toBeUndefined();
    }
    expect(laidOn(options, { marks: {}, laid_on: { piece: "a" } })).toEqual({ piece: "a" });
    expect(
      laidOn({ ...options, hole: [] }, { marks: {}, laid_on: { piece: "a" } }),
    ).toBeUndefined();
    // A state from outside that names none is laid over anew.
    const outside = { marks: {}, laid_on: { piece: "e", on: "a" }, option: null };
    expect(play(scene, outside, { piece: "b", on: "a" })).toMatchObject({
      laid_on: { piece: "b", on: "a" },
    });
  });

  test("is no move the search tries, and changes nothing a goal reads", () => {
    const scene = read({ ...fork, goal: { odd_shape: {} } });
    const start = cells.start(scene);
    expect(cells.moves(scene, start)).toEqual(["a", "b", "c", "d"].map((id) => ({ option: id })));
    const laid = play(scene, start, { piece: "d", on: "a" }) as State;
    expect(cells.meets(scene, laid)).toBe(false);
    const graph = stateGraph(cells, { ...fork, goal: { odd_shape: {} } }, "0");
    expect(graph.ok && graph.graph.nodes.length).toBe(5);
  });

  test("stands beside the goal of a set's figures that fill, which counts the figures' states alone", () => {
    const filled = { ...floor, goal: { polyomino_fill: {} } };
    expect(errors(filled)).toEqual([]);
    expect(proof(filled).key).toEqual(["figure-c"]);
    expect(errors({ ...floor, goal: { polyomino_tilings: {} } })).toEqual([
      {
        path: "/goal/polyomino_tilings",
        message:
          "the scene allows lay_on beside polyomino: a count of figures counts the figures' states alone",
      },
    ]);
  });

  test("names a scene with no piece to lay, an option that is no piece and a parameter", () => {
    const at = "/operations/lay_on";
    const none =
      "the scene gives no piece to lay: a set of its operation polyomino, options that each give the polyomino one shape, or, with no polyomino, two things of the sheet, each in one cell, which name their parts";
    expect(errors({ sheet: { rows: 2, cols: 2 }, operations: { lay_on: {} } })).toEqual([
      { path: at, message: none },
    ]);
    expect(
      errors({ sheet: { rows: 2, cols: 2 }, operations: { ...shape("A1 A2"), lay_on: {} } }),
    ).toEqual([{ path: at, message: none }]);
    const no = (id: string) =>
      `the option ${id} gives the operation polyomino no one shape, so it is no piece to lay`;
    expect(
      errors({
        ...fork,
        options: [
          option("a", "A1 A2"),
          { id: "b", operations: { polyomino: { cells: 3 } } },
          { id: "c", operations: { paint: { color: "red" } } },
        ],
      }),
    ).toEqual([
      { path: at, message: no("b") },
      { path: at, message: no("c") },
    ]);
    // An option that only shows a sheet is no piece, though it stands beside the scene's figure.
    const shown = { sheet: { rows: 2, cols: 2, marks: { A1: yellow } } };
    expect(
      errors({
        sheet: { rows: 2, cols: 2 },
        operations: { ...shape("A1 A2"), lay_on: {} },
        options: [
          { id: "a", ...shown },
          { id: "b", ...shown },
        ],
      }),
    ).toEqual([
      { path: at, message: no("a") },
      { path: at, message: no("b") },
    ]);
    expect(errors({ ...fork, operations: { lay_on: { turn: true } } })).toEqual([
      { path: `${at}/turn`, message: "no member of this name is allowed here" },
    ]);
    // The scene's own errors stand alone: nothing is bound until the scene reads.
    expect(errors({ sheet: { rows: 0, cols: 2 }, operations: { lay_on: {} } })).toHaveLength(1);
  });

  test("is the scene's own to allow, never an option's", () => {
    const among = {
      sheet: { rows: 3, cols: 3 },
      operations: {},
      options: ["A1 A2", "A1 A2 A3"].map((cs, i) => ({
        id: "ab".charAt(i),
        operations: { ...shape(cs), lay_on: {} },
      })),
    };
    const message =
      "the operation lay_on is the scene's own to allow, never an option's: an option's operations are never played";
    expect(errors(among)).toEqual([
      { path: "/options/0/operations/lay_on", message },
      { path: "/options/1/operations/lay_on", message },
    ]);
  });

  test("is refused beside a card, which would turn the board under the hole", () => {
    const card = read({ sheet: { rows: 2, cols: 2 }, operations: { card: {} } });
    expect(card.operations).toHaveLength(1);
    expect(errors({ ...fork, operations: { card: {}, lay_on: {} } }).map((e) => e.path)).toContain(
      "/operations/card",
    );
  });
});

describe("a part of the sheet laid over another", () => {
  const letters = { a: { letter: "A" }, b: { letter: "B" }, c: { letter: "C" } };
  /** A mat of 3 by 3 in three parts: A a corner of three, B the corner turned half round, C a row. */
  const mat = {
    sheet: {
      rows: 3,
      cols: 3,
      walls: [
        ["A2", "A3"],
        ["A2", "B2"],
        ["B1", "B2"],
        ["B1", "C1"],
        ["B2", "C2"],
        ["B3", "C3"],
      ],
      things: letters,
      holds: { A1: "a", A3: "b", C1: "c" },
    },
    operations: { lay_on: {} },
  };
  /** A bar of 2 by 4 with a letter at each end, cut along whole lines. */
  const bar = {
    sheet: { rows: 2, cols: 4, things: letters, holds: { A1: "a", A4: "b" } },
    operations: { cut: { along: "line" }, lay_on: {} },
  };
  const cut = (scene: Scene, state: State, side: string): State => {
    const played = cells.play(scene, state, { cut: { side } }, at);
    if (!played.ok) throw new Error(played.reason);
    return played.state;
  };

  test("is named by the thing one of its cells holds, on a scene that gives no piece", () => {
    const scene = read(mat);
    expect(bound(scene).pieces.size).toBe(0);
    expect([...(bound(scene).parts ?? [])]).toEqual([
      ["a", 0],
      ["b", 2],
      ["c", 6],
    ]);
    // A thing two cells hold names no part, and a scene of pieces lays none.
    const twice = { ...mat.sheet, holds: { ...mat.sheet.holds, C2: "c" } };
    expect([...(bound(read({ ...mat, sheet: twice })).parts ?? [])].map(([id]) => id)).toEqual([
      "a",
      "b",
    ]);
    expect(bound(read({ ...fork, sheet: mat.sheet })).parts).toBeUndefined();
    expect(
      bound(read({ ...floor, sheet: { ...floor.sheet, things: letters, holds: { A1: "a" } } }))
        .parts,
    ).toBeUndefined();
  });

  test("lies on the sheet in the turn that covers the most, another in its place", () => {
    const scene = read(mat);
    const start = cells.start(scene);
    expect(start).toEqual({ marks: {}, laid_on: null });
    expect(partLaidOn(scene.sheet, bound(scene), start)).toBeUndefined();
    expect(laidOver(scene.sheet, bound(scene), start)).toBeUndefined();
    // B turned half round covers A.
    const b = play(scene, start, { part: "b", on: "a" }) as State;
    expect(b).toEqual({ marks: {}, laid_on: { part: "b", on: "a" } });
    expect(partLaidOn(scene.sheet, bound(scene), b)).toEqual({ part: "b", on: "a" });
    expect(laidOn(bound(scene), b)).toBeUndefined();
    expect(laidOver(scene.sheet, bound(scene), b)).toEqual({
      squares: squares("0,0 0,1 1,0"),
      over: [],
      bare: [],
    });
    // The row lies along A's top as it is drawn, one square left over and B1 left bare.
    const c = play(scene, b, { part: "c", on: "a" }) as State;
    expect(c.laid_on).toEqual({ part: "c", on: "a" });
    expect(laidOver(scene.sheet, bound(scene), c)).toEqual({
      squares: squares("0,0 0,1 0,2"),
      over: squares("0,2"),
      bare: squares("1,0"),
    });
    expect(play(scene, c, { part: "c", on: "a" })).toBe(c);
    // A over the row keeps on the sheet: standing in its corner turned, never hanging under it.
    const a = play(scene, c, { part: "a", on: "c" }) as State;
    const lay = laidOver(scene.sheet, bound(scene), a);
    expect(lay?.bare).toHaveLength(1);
    expect(lay?.squares.every(([r, col]) => r >= 0 && r < 3 && col >= 0 && col < 3)).toBe(true);
  });

  test("is never turned over", () => {
    // An S and a Z of four squares, side by side on a sheet of 2 by 6.
    const scene = read({
      sheet: {
        rows: 2,
        cols: 6,
        holes: ["A1", "B3", "A6", "B4"],
        walls: [["A3", "A4"]],
        things: letters,
        holds: { A2: "a", A4: "b" },
      },
      operations: { lay_on: {} },
    });
    const laid = play(scene, cells.start(scene), { part: "b", on: "a" }) as State;
    expect(laidOver(scene.sheet, bound(scene), laid)?.over.length).toBeGreaterThan(0);
  });

  test("is read as the state's cuts leave the sheet", () => {
    const scene = read(bar);
    const start = cells.start(scene);
    expect(start).toEqual({ marks: {}, cut: [], laid_on: null });
    // Uncut, both letters lie in one part.
    expect(play(scene, start, { part: "b", on: "a" })).toBe("same-part");
    const halves = cut(scene, start, "v2:A");
    const laid = play(scene, halves, { part: "b", on: "a" }) as State;
    expect(laid).toEqual({ marks: {}, cut: ["v2:A", "v2:B"], laid_on: { part: "b", on: "a" } });
    expect(laidOver(scene.sheet, bound(scene), laid)?.squares).toEqual(squares("0,0 0,1 1,0 1,1"));
    // A cut more, and the part laid is the part the letter now lies in.
    const quarters = cut(scene, laid, "h1:1");
    expect(quarters.laid_on).toEqual({ part: "b", on: "a" });
    expect(laidOver(scene.sheet, bound(scene), quarters)?.squares).toEqual(squares("0,0 0,1"));
    // A state whose cuts the rules never make is read as the sheet uncut, where nothing is laid.
    const outside = { ...laid, cut: ["v9:A"] };
    expect(partLaidOn(scene.sheet, bound(scene), outside)).toBeUndefined();
    expect(laidOver(scene.sheet, bound(scene), outside)).toBeUndefined();
  });

  test("refuses what names no part, a move of another shape and a part over itself", () => {
    const scene = read(mat);
    const start = cells.start(scene);
    for (const move of [
      { part: "d", on: "a" },
      { part: "b", on: "d" },
      { part: "b" },
      { part: 1, on: "a" },
      { piece: "b", on: "a" },
      { part: "b", on: "a", turn: 1 },
      {},
      "b",
      null,
    ]) {
      expect(play(scene, start, move), JSON.stringify(move)).toBe("not-a-part");
    }
    expect(play(scene, start, { part: "a", on: "a" })).toBe("same-part");
    // A state from outside that names none is laid over anew.
    for (const held of ["b", { part: "d", on: "a" }, { piece: "b", on: "a" }] as Json[]) {
      const outside = { marks: {}, laid_on: held };
      expect(partLaidOn(scene.sheet, bound(scene), outside)).toBeUndefined();
      expect(laidOver(scene.sheet, bound(scene), outside)).toBeUndefined();
      expect(play(scene, outside, { part: "b", on: "a" })).toMatchObject({
        laid_on: { part: "b", on: "a" },
      });
    }
  });

  test("is no move the search tries, and a thing on two cells alone gives no part to lay", () => {
    const graph = stateGraph(cells, mat, "0");
    expect(graph.ok && graph.graph.nodes.length).toBe(1);
    expect(proof(mat)).toEqual({ undecided: "no-goal" });
    const twice = { ...mat.sheet, things: { c: letters.c }, holds: { C1: "c", C2: "c" } };
    const none = {
      path: "/operations/lay_on",
      message: expect.stringMatching(/^the scene gives no piece/),
    };
    expect(errors({ ...mat, sheet: twice })).toEqual([none]);
    // One thing names one part, with none to lay it over; and beside a polyomino that gives no
    // set, the things name no parts at all.
    expect(errors({ ...mat, sheet: { ...mat.sheet, holds: { A1: "a" } } })).toEqual([none]);
    expect(errors({ ...mat, operations: { ...shape("A1 A2"), lay_on: {} } })).toEqual([none]);
  });

  test("is refused where every thing lies in one part and no cut could part them", () => {
    expect(errors({ sheet: bar.sheet, operations: { lay_on: {} } })).toEqual([
      {
        path: "/operations/lay_on",
        message:
          "the things that name parts lie in one part of the sheet, and the scene allows no cut to part them, so no part is laid over another",
      },
    ]);
    expect(errors(bar)).toEqual([]);
    expect(errors({ ...bar, operations: { cut: { sketch: true }, lay_on: {} } })).toEqual([]);
  });
});

describe("a piece laid over, to the solver", () => {
  test("is no state of the scene's graph: the solver is given the state with none laid", () => {
    expect(layOn.showing).toBe(true);
    const scene = read(floor);
    const start = cells.start(scene);
    const over = play(scene, start, { piece: "c" }) as State;
    expect(cells.graphState?.(scene, over)).toEqual(start);
    // A figure laid stays the state's own.
    const laid = cells.play(scene, over, { polyomino: { lay: { cells: ["B2", "C2"] } } }, at);
    const figure = laid.ok ? laid.state : start;
    expect(cells.graphState?.(scene, figure)).toEqual({ ...figure, laid_on: null });
    expect(cells.graphState?.(scene, start)).toBe(start);
  });

  test("of a part, beside a sketched cut, is set back with the cut", () => {
    const letters = { a: { letter: "A" }, b: { letter: "B" } };
    const bar = {
      sheet: { rows: 2, cols: 4, things: letters, holds: { A1: "a", A4: "b" } },
      operations: { cut: { along: "line", sketch: true }, lay_on: {} },
    };
    const scene = read(bar);
    const start = cells.start(scene);
    const cut = cells.play(scene, start, { cut: { side: "v2:A" } }, at);
    const parted = cut.ok ? cut.state : start;
    const over = play(scene, parted, { part: "b", on: "a" }) as State;
    expect(over.laid_on).toEqual({ part: "b", on: "a" });
    expect(cells.graphState?.(scene, over)).toEqual(start);
  });
});

describe("shape_fills", () => {
  const blue = { color: "blue" };
  /** A mat of 3 by 3 whose tiles leave the hole B2, B3 and C3, a corner of three. */
  const mat = {
    rows: 3,
    cols: 3,
    marks: { A1: blue, A2: blue, A3: blue, B1: blue, C1: blue, C2: blue },
  };
  const riddle = (options: readonly unknown[], sheet: unknown = mat) => ({
    sheet,
    operations: {},
    options,
    goal: { shape_fills: {} },
  });

  test("the option whose piece fills the hole, its witness how each lies over it at its best", () => {
    const found = proof(
      riddle([
        option("a", "A1 A2 A3"),
        option("b", "A1 B1 B2"),
        option("c", "A1 A2"),
        option("d", "A1 A2 B1 B2"),
      ]),
    );
    expect(found.key).toEqual(["option-b"]);
    expect(found.witness).toEqual({
      options: [
        { option: "a", fits: false, over: 1, bare: 1 },
        { option: "b", fits: true, over: 0, bare: 0 },
        { option: "c", fits: false, over: 0, bare: 1 },
        { option: "d", fits: false, over: 1, bare: 0 },
      ],
    });
  });

  test("is met by the tap on that option alone", () => {
    const scene = read(riddle([option("a", "A1 A2 A3"), option("b", "A1 B1 B2")]));
    const tap = (id: string) => cells.play(scene, cells.start(scene), { option: id }, at);
    const [a, b] = [tap("a"), tap("b")];
    expect(a.ok && cells.meets(scene, a.state)).toBe(false);
    expect(b.ok && cells.meets(scene, b.state)).toBe(true);
    expect(shapeFills.meets(scene.sheet, { piece: [] }, { marks: {} })).toBe(false);
  });

  test("turns a piece over only where its polyomino does", () => {
    // A hole of four in a zigzag, and its mirror among the pieces.
    const zigzag = { rows: 2, cols: 3, marks: { A3: blue, B1: blue } };
    const pieces = (flip: boolean) => [
      option("a", "A2 A3 B1 B2", flip),
      option("b", "A1 A2 A3 B2", flip),
    ];
    expect(proof(riddle(pieces(true), zigzag)).key).toEqual(["option-a"]);
    expect(errors(riddle(pieces(false), zigzag))).toEqual([
      { path: "/options", message: "no option leads to the goal, so the key would be none" },
    ]);
  });

  test("names a scene with no options, no figure, two shapes and no cell to fill", () => {
    const at = "/goal/shape_fills";
    expect(
      errors({ sheet: mat, operations: shape("A1 B1 B2"), goal: { shape_fills: {} } }),
    ).toEqual([
      {
        path: at,
        message:
          "the goal tells which of a task's options fills the cells, and the scene gives none",
      },
    ]);
    const two = {
      id: "b",
      operations: {
        polyomino: {
          shapes: [
            ["A1", "A2"],
            ["A1", "B1", "B2"],
          ],
        },
      },
    };
    const none = { id: "c", operations: { paint: { color: "red" } } };
    const full = { rows: 1, cols: 2, marks: { A1: blue, A2: blue } };
    expect(errors(riddle([option("a", "A1 A2"), two, none], full))).toEqual([
      {
        path: at,
        message: "every cell is a hole or carries a colour, so there is no cell to fill",
      },
      {
        path: at,
        message:
          "with the option b, the operation polyomino gives one shape, the figure an option shows",
      },
      {
        path: at,
        message:
          "with the option c, the scene allows no operation polyomino, so no figure is given",
      },
    ]);
    expect(
      errors({
        ...riddle([option("a", "A1 A2"), option("b", "A1 B1 B2")]),
        goal: { shape_fills: { flip: false } },
      }),
    ).toContainEqual({
      path: `${at}/flip`,
      message: "no member of this name is allowed here",
    });
  });
});

describe("the schema of the kind", () => {
  const schema = JSON.parse(readFileSync(new URL("./cells.schema.json", import.meta.url), "utf8"));
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(schema);
  const sceneValid = ajv.compile({ $ref: schema.$id });
  const moveValid = ajv.compile({
    $ref: `${schema.$id}#/$defs/move`,
    unevaluatedProperties: false,
  });
  const stateValid = ajv.compile({
    $ref: `${schema.$id}#/$defs/state`,
    unevaluatedProperties: false,
  });

  test("takes lay_on with no parameter, seen flat too, and refuses it beside a card", () => {
    expect(sceneValid(fork)).toBe(true);
    expect(sceneValid({ ...fork, view: "flat" })).toBe(true);
    expect(sceneValid({ ...floor, view: "flat" })).toBe(true);
    expect(errors({ ...floor, view: "flat" })).toEqual([]);
    expect(sceneValid({ ...fork, operations: { lay_on: { turn: true } } })).toBe(false);
    expect(sceneValid({ ...fork, operations: { card: {}, lay_on: {} } })).toBe(false);
    const among = (operations: object) => ({
      ...fork,
      options: [
        option("a", "A1 A2"),
        { id: "b", operations: { ...shape("A1 B1"), ...operations } },
      ],
    });
    expect(sceneValid(among({}))).toBe(true);
    expect(sceneValid(among({ lay_on: {} }))).toBe(false);
  });

  test("takes a move and a state of a piece laid over a piece or the hole, and no other", () => {
    for (const laid of [{ piece: "b", on: "a" }, { piece: "b" }]) {
      expect(moveValid({ lay_on: laid })).toBe(true);
      expect(stateValid({ marks: {}, laid_on: laid })).toBe(true);
    }
    expect(stateValid({ marks: {}, laid_on: null })).toBe(true);
    for (const laid of [
      { on: "a" },
      { piece: "B" },
      { piece: "b", on: null },
      { piece: "b", turn: 1 },
    ]) {
      expect(moveValid({ lay_on: laid })).toBe(false);
      expect(stateValid({ marks: {}, laid_on: laid })).toBe(false);
    }
    expect(moveValid({ lay_on: null })).toBe(false);
  });

  test("takes a move and a state of a part of the sheet laid over another, each named", () => {
    const laid = { part: "b", on: "a" };
    expect(moveValid({ lay_on: laid })).toBe(true);
    expect(stateValid({ marks: {}, laid_on: laid })).toBe(true);
    for (const other of [
      { part: "b" },
      { part: "b", on: null },
      { part: "B", on: "a" },
      { part: "b", piece: "c", on: "a" },
      { part: "b", on: "a", turn: 1 },
    ]) {
      expect(moveValid({ lay_on: other }), JSON.stringify(other)).toBe(false);
      expect(stateValid({ marks: {}, laid_on: other }), JSON.stringify(other)).toBe(false);
    }
    const mat = {
      sheet: {
        rows: 1,
        cols: 2,
        things: { a: { letter: "A" }, b: { letter: "B" } },
        holds: { A1: "a", A2: "b" },
      },
      view: "flat",
      operations: { cut: { sketch: true }, lay_on: {} },
    };
    expect(sceneValid(mat)).toBe(true);
    expect(errors(mat)).toEqual([]);
    expect(sceneValid({ ...mat, operations: { cut: { sketch: false } } })).toBe(false);
  });

  test("takes the goal of the piece that fills the hole and refuses a parameter", () => {
    const scene = (goal: unknown) => ({
      sheet: { rows: 2, cols: 2 },
      operations: {},
      options: [option("a", "A1 A2"), option("b", "A1 B1 B2")],
      goal,
    });
    expect(sceneValid(scene({ shape_fills: {} }))).toBe(true);
    expect(sceneValid(scene({ shape_fills: { flip: false } }))).toBe(false);
  });
});
