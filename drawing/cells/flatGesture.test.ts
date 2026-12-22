// What a touch and the keys mean on the flat panel of cells: the targets in the order they lie, a
// finger's size on every scene vector seen flat; a tap that chooses a cell, chooses an arrow of the
// strip and puts an arrow among the options on it, does the strip's next arrow, steps the piece to a
// cell and chooses an option's row; the taps of the lesson's key, step 4, played by the kind's
// rules to the brief's state; what takes no tap; the marks; and what the panel says of a tap.
import { describe, expect, test } from "vitest";
import { cells as kind } from "../../kinds/cells/index.ts";
import type { Move, Scene } from "../../kinds/cells/kind.ts";
import type { State } from "../../kinds/cells/sheet.ts";
import { PAGE_WIDTH } from "../../template/host.ts";
import type { Box } from "../frame.ts";
import { flatVectors, middle, named, PANEL, read } from "./flat.fixture.ts";
import { type FlatLayout, flatLayout, flatParts, RING } from "./flat.ts";
import {
  flatMarks,
  hit,
  MARK,
  markBox,
  piecesAt,
  refusesTap,
  type Tap,
  tap,
  targets,
  writes,
} from "./flatGesture.ts";
import { chosenRing, HELD_NONE, refusalOn } from "./flatPieces.ts";
import { colorName, flatPanelSaid, flatTapRefused, flatTapSaid, flatWords } from "./text.ts";

const ids = (scene: Scene, l: FlatLayout) => targets(scene, l).map((t) => t.id);

/** The tap on a part of a scene, by its ID, with an arrow chosen or none. */
function tapAt(scene: Scene, l: FlatLayout, id: string, arrow: number | null): Tap | undefined {
  const box = flatParts(scene, kind.start(scene), l, "en").find((p) => p.id === id)?.box;
  if (box === undefined) throw new Error(`the panel has no part ${id}`);
  return tap(scene, l, middle(box), middle(box), arrow);
}

describe("the taps of a board of pieces", () => {
  const key = named("pieces-key");
  const l = flatLayout(key, PANEL);
  const start = kind.start(key);
  const piece = (id: string) => {
    const slot = l.pieces?.slots.find((s) => s.piece.part === id)?.slot;
    if (slot === undefined) throw new Error(`the panel has no piece ${id}`);
    return middle(slot);
  };
  const cellAt = (id: string) => middle(l.cells[ids(key, l).indexOf(id)] as Box);

  test("land on every cell but a hole, then on each piece by its slot and its letter", () => {
    expect(ids(key, l)).toEqual([
      ...["A1", "A2", "A3", "A4", "B1", "B2", "B3", "B4", "C1", "C2", "C3", "C4"],
      ...["figure-a", "figure-b", "figure-c", "figure-d"],
    ]);
    const rug = named("pieces-corner-tiles-rug");
    expect(ids(rug, flatLayout(rug, PANEL))).toEqual([
      ...["A1", "A2", "B1", "B2", "B3", "B4", "C2", "C3", "C4"],
      "shape-1",
    ]);
    // A riddle's pieces are tapped and nothing is laid: no cell takes a tap.
    const riddle = named("pieces-riddle");
    expect(ids(riddle, flatLayout(riddle, PANEL))).toEqual([
      "option-a",
      "option-b",
      "option-c",
      "option-d",
    ]);
    const box = l.pieces?.slots[2]?.box;
    expect(
      hit(key, l, { x: (box?.x ?? 0) + 1, y: (box?.y ?? 0) + (box?.height ?? 0) - 1 })?.id,
    ).toBe("figure-c");
  });

  test("choose a piece, turn it and lay it by the state and what the panel holds", () => {
    const at = piece("figure-c");
    const chosen = tap(key, l, at, at, null, { state: start, held: HELD_NONE });
    expect(chosen).toEqual({
      held: { piece: 2, ways: [] },
      said: "piece",
      about: "figure-c",
      arrow: null,
    });
    const turned = tap(key, l, at, at, null, { state: start, held: { piece: 2, ways: [] } });
    expect(turned?.said).toBe("turned");
    const laid = tap(key, l, cellAt("B2"), cellAt("B2"), null, {
      state: start,
      held: turned?.held ?? HELD_NONE,
    });
    expect(laid?.move).toEqual({ polyomino: { lay: { cells: ["B2", "C2", "C3", "C4"] } } });
    expect(
      tap(key, l, cellAt("B2"), cellAt("B2"), null, { state: start, held: HELD_NONE }),
    ).toEqual({ held: HELD_NONE, said: "piece-first", arrow: null });
    // A riddle's piece is the kind's tap on its option.
    const riddle = named("pieces-riddle");
    const rl = flatLayout(riddle, PANEL);
    const b = middle(rl.pieces?.slots[1]?.slot as Box);
    expect(
      tap(riddle, rl, b, b, null, { state: kind.start(riddle), held: HELD_NONE })?.move,
    ).toEqual({ option: "b" });
  });

  test("do nothing where the tap is read with no state, and keep the arrow chosen", () => {
    const at = piece("figure-c");
    expect(tap(key, l, at, at, 3)).toEqual({ arrow: 3 });
    expect(tap(key, l, cellAt("B2"), cellAt("B2"), null)).toEqual({ arrow: null });
    expect(piecesAt(key, l, undefined)).toBeUndefined();
    const plain = named("positions-key");
    expect(
      piecesAt(plain, flatLayout(plain, PANEL), { state: kind.start(plain), held: HELD_NONE }),
    ).toBeUndefined();
  });

  test("mark the piece chosen round its slot and its letter, and the cursor round that", () => {
    expect(flatMarks(null, "figure-b", "figure-c")).toEqual([
      { id: "figure-c", kind: "picked" },
      { id: "figure-b", kind: "cursor" },
    ]);
    const box = l.pieces?.slots[2]?.box as Box;
    const part = flatParts(key, start, l, "en").find((p) => p.id === "figure-c")?.box as Box;
    expect(markBox({ id: "figure-c", kind: "picked" }, part, l)).toEqual(chosenRing(box));
    expect(markBox({ id: "figure-c", kind: "cursor" }, part, l)).toEqual({
      x: box.x - MARK.out,
      y: box.y - MARK.out,
      width: box.width + 2 * MARK.out,
      height: box.height + 2 * MARK.out,
      r: MARK.r,
    });
  });

  test("say how to go on, how the piece lies, what to tap first and why a lay is refused", () => {
    const said = (tapped: Parameters<typeof flatTapSaid>[0], refused?: string, turns = true) =>
      flatTapSaid(tapped, "C, 4 squares, chosen", refused, "en", turns);
    expect(said({ said: "piece" })).toBe(
      "C, 4 squares, chosen: tap it again to turn it, tap a cell to lay it there.",
    );
    expect(said({ said: "piece" }, undefined, false)).toBe(
      "C, 4 squares, chosen: tap a cell to lay it there.",
    );
    expect(said({ said: "turned" })).toBe("C, 4 squares, chosen");
    expect(said({ said: "piece-first" })).toBe("Tap a piece first.");
    expect(said({ said: "off" })).toBe("The piece does not fit on the board there.");
    const lay = { move: { polyomino: { lay: { cells: ["A2"] } } } };
    expect(said(lay, "tile")).toBe("It covers a tile. Turn it and try again.");
    expect(said(lay, "all-laid")).toBe("Every figure is on the sheet already.");
    expect(flatTapSaid(lay, "", "tile", "ru")).toBe(
      "Она накрывает плитку. Поверни её и попробуй ещё раз.",
    );
    expect(flatTapSaid({ said: "piece" }, "C", undefined, "ru")).toContain("коснитесь клетки");
    expect(flatTapSaid({ said: "piece-first" }, "", undefined, "ru")).toBe(
      "Сначала коснитесь фигуры.",
    );
    expect(flatTapSaid({ said: "off" }, "", undefined, "ru")).toBe(
      "Там фигура не помещается на доске.",
    );
  });

  test("say that a piece passes the board where it lies over a corner cut off, and a hole within it a hole", () => {
    const laid = (...cells: string[]): Move => ({ polyomino: { lay: { cells } } });
    // The boat's corners C1 and C4 are cut off: the child sees the board's edge there.
    const boat = named("pieces-2-key");
    expect(refusalOn(boat, "hole", laid("B1", "B2", "B3", "C1", "C2"))).toBe("off-board");
    expect(refusalOn(boat, "hole")).toBe("hole");
    // A frame of 5 by 5 with a hole in its middle, C3, and a bay from its side: D5 and D4.
    const framed = read({
      sheet: { rows: 5, cols: 5, holes: ["C3", "D4", "D5"] },
      view: "flat",
      operations: { polyomino: { shapes: [["A1", "A2"]] } },
    });
    expect(refusalOn(framed, "hole", laid("C2", "C3"))).toBe("hole");
    expect(refusalOn(framed, "hole", laid("D3", "D4"))).toBe("off-board");
    expect(refusalOn(framed, "hole", laid("D5", "E5"))).toBe("off-board");
    expect(refusalOn(framed, "hole", { step: { to: "C3" } })).toBe("hole");
    const lay = { move: laid("D3", "D4") };
    expect(flatTapSaid(lay, "", "off-board", "en")).toBe(
      "The piece does not fit on the board there.",
    );
    expect(flatTapSaid(lay, "", "off-board", "ru")).toBe("Там фигура не помещается на доске.");
    expect(flatTapSaid(lay, "", "hole", "en")).toBe("Nothing lies on a hole.");
  });

  test("show a refusal on the line under the panel, and say a second piece lies while one does", () => {
    expect(refusesTap(key, l)).toBe(true);
    for (const said of ["piece-first", "off", "first", "fill-first"] as const) {
      expect(flatTapRefused({ said }, undefined), said).toBe(true);
    }
    for (const said of ["piece", "turned", "picked", "fill-picked"] as const) {
      expect(flatTapRefused({ said }, undefined), said).toBe(false);
    }
    expect(flatTapRefused({}, "tile")).toBe(true);
    expect(flatTapRefused({}, undefined)).toBe(false);
    // The key lays one piece of four at a time: a second is lifted first, not every one laid.
    expect(refusalOn(key, "all-laid")).toBe("one-laid");
    expect(refusalOn(key, "tile")).toBe("tile");
    // A pair of five or six is lifted from too; a set laid whole has every figure on the sheet.
    expect(refusalOn(named("pieces-box-lid-pair"), "all-laid")).toBe("most-laid");
    expect(refusalOn(named("pieces-corner-tiles-rug"), "all-laid")).toBe("all-laid");
    expect(refusalOn(named("positions-key"), "all-laid")).toBe("all-laid");
    const lay = { move: { polyomino: { lay: { cells: ["A2"] } } } };
    expect(flatTapSaid(lay, "", "one-laid", "en")).toBe(
      "One figure is on the board already: lift it to lay another.",
    );
    expect(flatTapSaid(lay, "", "one-laid", "ru")).toBe(
      "Одна фигура уже на доске: подними её, чтобы положить другую.",
    );
    expect(flatTapSaid(lay, "", "most-laid", "en")).toBe(
      "No more figures go on the board: lift one to lay another.",
    );
    expect(flatTapSaid(lay, "", "most-laid", "ru")).toBe(
      "Больше фигур на доску нельзя: подними одну, чтобы положить другую.",
    );
    // No line where no tap is refused: things to choose, a riddle's pieces, a strip only shown.
    for (const name of ["positions-riddle", "pieces-riddle", "positions-fork"]) {
      const scene = named(name);
      expect(refusesTap(scene, flatLayout(scene, PANEL)), name).toBe(false);
    }
    for (const name of ["positions-key", "paths-fork"]) {
      const scene = named(name);
      expect(refusesTap(scene, flatLayout(scene, PANEL)), name).toBe(true);
    }
  });

  test("name the panel by its sheet and its pieces, and the keys by the piece to let go", () => {
    expect(flatPanelSaid({ rows: 3, cols: 4 }, 4, "en")).toBe(
      "A sheet of 3 by 4 cells, seen from above. 4 pieces under it.",
    );
    expect(flatPanelSaid(null, 4, "en")).toBe("4 pieces, each drawn apart.");
    expect(flatPanelSaid({ rows: 3, cols: 4 }, 1, "en")).toBe(
      "A sheet of 3 by 4 cells, seen from above. 1 piece under it.",
    );
    expect(flatPanelSaid({ rows: 1, cols: 6 }, 0, "ru")).toBe("Лист клеток 1 на 6, вид сверху.");
    expect(flatPanelSaid(null, 5, "ru")).toBe("5 фигур, каждая отдельно.");
    expect(flatPanelSaid({ rows: 3, cols: 4 }, 4, "ru")).toContain("4 фигуры под ним.");
    expect(flatPanelSaid(null, 21, "ru")).toContain("21 фигура");
    expect(flatPanelSaid(null, 12, "ru")).toContain("12 фигур,");
    for (const lang of ["en", "ru"] as const) {
      const w = flatWords(lang);
      expect(w.keys(false, true)).toContain("Escape");
      expect(w.keys(true, true).split("Escape")).toHaveLength(2);
      expect(w.keys(true, true)).not.toBe(w.keys(true, false));
      expect(w.piece("", 1)).not.toBe(w.piece("", 2));
      expect(w.under("")).not.toBe(w.under("C"));
      expect(w.laidOn("")).not.toBe(w.laidOn("A"));
      expect(colorName("yellow", lang)).not.toBe("");
    }
    expect(colorName("mauve", "en")).toBe("mauve");
    expect(flatWords("ru").piece("C", 5)).toBe("C, 5 клеток");
    expect(flatWords("en").piece("", 1)).toBe("piece, 1 square");
  });
});

describe("the targets of the flat panel", () => {
  test("are the cells that hold a thing, in reading order, where the scene plays choose", () => {
    const scene = named("positions-riddle");
    expect(ids(scene, flatLayout(scene, PANEL))).toEqual(["A1", "A2", "A3", "A4", "A5", "A6"]);
    const gaps = read({
      sheet: {
        rows: 2,
        cols: 2,
        holes: ["B2"],
        things: { a: { letter: "A" }, b: { letter: "B" } },
        holds: { B1: "b", A2: "a" },
      },
      view: "flat",
      operations: { choose: {} },
    });
    expect(ids(gaps, flatLayout(gaps, PANEL))).toEqual(["A2", "B1"]);
  });

  test("are the arrows the learner writes, ▶ and the arrows among the options on a strip to fill, and no cell", () => {
    const scene = named("positions-key");
    expect(ids(scene, flatLayout(scene, PANEL))).toEqual([
      "arrow-1",
      "arrow-2",
      "strip-play",
      "box-up",
      "box-down",
      "box-left",
      "box-right",
    ]);
  });

  test("are ▶ alone on a strip the scene gives: a given arrow and a frame take no tap", () => {
    const scene = named("paths-key-strip");
    expect(ids(scene, flatLayout(scene, PANEL))).toEqual(["strip-play"]);
    // A strip only shown is the pen's alone: no ▶, and no tap.
    const shown = named("paths-key-strip-shown");
    expect(ids(shown, flatLayout(shown, PANEL))).toEqual([]);
    const framed = read({
      sheet: { rows: 3, cols: 3 },
      view: "flat",
      operations: {
        strip: {
          from: "A1",
          arrows: ["right", null, { repeat: 2, arrows: ["down"] }],
          box: ["left", "right"],
        },
      },
    });
    expect(ids(framed, flatLayout(framed, PAGE_WIDTH))).toEqual([
      "arrow-2",
      "strip-play",
      "box-left",
      "box-right",
    ]);
  });

  test("are every cell but a hole where the scene steps a piece, a rock's too", () => {
    const fork = named("paths-fork");
    expect(ids(fork, flatLayout(fork, PANEL))).toEqual([
      ...["A1", "A2", "A3", "B1", "B2", "B3", "C1", "C2", "C3"],
    ]);
    const holed = read({
      sheet: { rows: 1, cols: 3, holes: ["A2"] },
      view: "flat",
      operations: { step: { cell: "A1" } },
    });
    expect(ids(holed, flatLayout(holed, PANEL))).toEqual(["A1", "A3"]);
  });

  test("are the cells of things alone where the scene plays choose beside its step", () => {
    const both = read({
      sheet: { rows: 1, cols: 3, things: { a: { letter: "A" } }, holds: { A3: "a" } },
      view: "flat",
      operations: { step: { cell: "A1" }, choose: {} },
    });
    const l = flatLayout(both, PANEL);
    expect(ids(both, l)).toEqual(["A3"]);
    expect(tapAt(both, l, "A3", null)?.move).toEqual({ choose: { cell: "A3" } });
    expect(tapAt(both, l, "A2", null)).toBeUndefined();
  });

  test("are the options' rows, after the strip's where the scene plays one", () => {
    const riddle = named("paths-riddle");
    expect(ids(riddle, flatLayout(riddle, PANEL))).toEqual(["option-a", "option-b", "option-c"]);
    const strip = { from: "A1", arrows: ["right"] };
    const both = read({
      sheet: { rows: 2, cols: 2 },
      view: "flat",
      operations: { strip },
      options: ["a", "b"].map((id) => ({ id, operations: { strip } })),
    });
    expect(ids(both, flatLayout(both, PANEL))).toEqual(["strip-play", "option-a", "option-b"]);
  });

  test("are none on a sheet with a count alone", () => {
    const scene = named("positions-fork");
    expect(targets(scene, flatLayout(scene, PANEL))).toEqual([]);
  });

  test("lie where their parts do", () => {
    const scene = named("positions-key");
    const l = flatLayout(scene, PANEL);
    const parts = new Map(flatParts(scene, kind.start(scene), l, "en").map((p) => [p.id, p.box]));
    for (const t of targets(scene, l)) expect(t.box, t.id).toEqual(parts.get(t.id));
  });

  test("are 24 by 24 or more on every scene vector seen flat, on a phone's panel and at the test host's width", {
    timeout: 60_000,
  }, () => {
    expect(flatVectors.length).toBeGreaterThan(5);
    for (const { file, scene } of flatVectors) {
      for (const width of [PANEL, PAGE_WIDTH]) {
        for (const t of targets(scene, flatLayout(scene, width))) {
          expect(t.box.width, `${file} at ${width}: ${t.id}`).toBeGreaterThanOrEqual(24);
          expect(t.box.height, `${file} at ${width}: ${t.id}`).toBeGreaterThanOrEqual(24);
        }
      }
    }
  });
});

describe("a tap on the flat panel", () => {
  test("chooses the cell of a thing, and takes nothing where it began on another target or ends off one", () => {
    const scene = named("positions-riddle");
    const l = flatLayout(scene, PANEL);
    expect(tapAt(scene, l, "A4", null)).toEqual({ move: { choose: { cell: "A4" } }, arrow: null });
    // A cell's move lets an arrow of the strip chosen go, as every new state does.
    expect(tapAt(scene, l, "A4", 1)).toEqual({ move: { choose: { cell: "A4" } }, arrow: null });
    const [a, b] = [middle(l.cells[0] as Box), middle(l.cells[1] as Box)];
    expect(tap(scene, l, a, b, null)).toBeUndefined();
    expect(tap(scene, l, { x: 1, y: 1 }, { x: 1, y: 1 }, null)).toBeUndefined();
    expect(hit(scene, l, { x: 1, y: 1 })).toBeUndefined();
    expect(hit(scene, l, b)?.id).toBe("A2");
  });

  test("chooses an arrow of the strip, lets the one chosen go, and takes another in its place", () => {
    const scene = named("positions-key");
    const l = flatLayout(scene, PANEL);
    expect(tapAt(scene, l, "arrow-1", null)).toEqual({ arrow: 1, said: "picked" });
    expect(tapAt(scene, l, "arrow-1", 1)).toEqual({ arrow: null });
    expect(tapAt(scene, l, "arrow-2", 1)).toEqual({ arrow: 2, said: "picked" });
  });

  test("puts an arrow among the options on the arrow chosen, and with none chosen says what to tap first", () => {
    const scene = named("positions-key");
    const l = flatLayout(scene, PANEL);
    expect(tapAt(scene, l, "box-down", 1)).toEqual({
      move: { strip: { fill: { at: 1, arrow: "down" } } },
      arrow: null,
    });
    expect(tapAt(scene, l, "box-left", null)).toEqual({ arrow: null, said: "first" });
  });

  test("does the strip's next arrow at ▶, and lets the arrow chosen go", () => {
    const scene = named("positions-key");
    const l = flatLayout(scene, PANEL);
    expect(tapAt(scene, l, "strip-play", 2)).toEqual({ move: { strip: {} }, arrow: null });
  });

  test("steps the piece to the cell tapped, which the rules may refuse", () => {
    const fork = named("paths-fork");
    const l = flatLayout(fork, PANEL);
    expect(tapAt(fork, l, "C1", null)).toEqual({ move: { step: { to: "C1" } }, arrow: null });
    // A rock takes the tap, and the rules say why the piece does not step there.
    const onRock = tapAt(fork, l, "B2", null) as Tap;
    expect(onRock.move).toEqual({ step: { to: "B2" } });
    const played = kind.play(fork, kind.start(fork), onRock.move as Move, {
      version: 0,
      seed: "0",
    });
    expect(played).toMatchObject({ ok: false, reason: "stone" });
  });

  test("chooses the option whose row is tapped, anywhere on its row", () => {
    const riddle = named("paths-riddle");
    const l = flatLayout(riddle, PANEL);
    expect(tapAt(riddle, l, "option-b", null)).toEqual({ move: { option: "b" }, arrow: null });
    const row = l.options?.rows[2];
    if (row === undefined) throw new Error("the riddle has three options");
    const [letter, last] = [middle(row.mark), middle(row.items[3]?.box as Box)];
    expect(tap(riddle, l, letter, last, null)?.move).toEqual({ option: "c" });
    // Between two rows a touch is on neither.
    expect(hit(riddle, l, { x: row.box.x + 4, y: row.box.y - 1 })).toBeUndefined();
  });

  test("takes nothing on a cell where the scene plays no choose, on the figure or on the row of options between its arrows", () => {
    const scene = named("positions-key");
    const l = flatLayout(scene, PANEL);
    for (const id of ["A1", "thing-football"])
      expect(tapAt(scene, l, id, null), id).toBeUndefined();
    const box = l.strip?.box;
    if (box === undefined || box === null) throw new Error("the key's strip has a box");
    expect(hit(scene, l, { x: box.box.x - 4, y: box.box.y + box.box.height / 2 })).toBeUndefined();
  });

  test("plays step 4 of the lesson's key by taps to the brief's state, at a phone's panel and at the test host's width", () => {
    const scene = named("positions-key");
    for (const width of [PANEL, PAGE_WIDTH]) {
      const l = flatLayout(scene, width);
      let state: State = kind.start(scene);
      let arrow: number | null = null;
      const refusals: string[] = [];
      const taps = ["arrow-1", "box-down", "arrow-2", "box-left", ...Array(3).fill("strip-play")];
      for (const id of taps) {
        const next = tapAt(scene, l, id, arrow) as Tap;
        arrow = next.arrow;
        if (next.move === undefined) continue;
        const played = kind.play(scene, state, next.move as Move, { version: 0, seed: "0" });
        if (played.ok) state = played.state;
        else refusals.push(played.reason);
      }
      expect(state).toEqual({
        marks: {},
        strip_at: 2,
        strip_filled: { "1": "down", "2": "left" },
      });
      // The third ▶ has no arrow left.
      expect(refusals).toEqual(["done"]);
    }
  });
});

describe("the marks of the flat panel", () => {
  test("are the arrow chosen, then the keys' cursor over it", () => {
    expect(flatMarks(null, undefined)).toEqual([]);
    expect(flatMarks(2, undefined)).toEqual([{ id: "arrow-2", kind: "picked" }]);
    expect(flatMarks(1, "box-up")).toEqual([
      { id: "arrow-1", kind: "picked" },
      { id: "box-up", kind: "cursor" },
    ]);
  });

  test("stand a step out of their part for the cursor, never past the panel's sides, and inside it for the arrow chosen", () => {
    const scene = named("positions-key");
    const l = flatLayout(scene, PANEL);
    const cell = l.cells[0] as Box;
    const cursor = { id: "A1", kind: "cursor" };
    expect(markBox(cursor, cell, l)).toEqual({
      x: cell.x - MARK.out,
      y: cell.y - MARK.out,
      width: cell.width + 2 * MARK.out,
      height: cell.height + 2 * MARK.out,
      r: MARK.r,
    });
    const whole = markBox(cursor, { x: 0, y: 0, width: l.width, height: l.height }, l);
    expect(whole).toEqual({ x: 1, y: 1, width: l.width - 2, height: l.height - 2, r: MARK.r });
    // The ring of the arrow chosen is the ring of a cell chosen, clear of the cursor round it.
    const arrow = { x: 100, y: 200, width: 40, height: 40 };
    expect(markBox({ id: "arrow-1", kind: "picked" }, arrow, l)).toEqual({
      x: 100 + RING.inset,
      y: 200 + RING.inset,
      width: 40 - 2 * RING.inset,
      height: 40 - 2 * RING.inset,
      r: RING.r,
    });
  });
});

describe("what the flat panel says of a tap", () => {
  test("names the arrow chosen and how to fill it, and what to tap first, in English and Russian", () => {
    expect(flatTapSaid({ said: "picked" }, "arrow 1", undefined, "en")).toBe(
      "arrow 1: tap an arrow among the options to put it there.",
    );
    expect(flatTapSaid({ said: "picked" }, "стрелка 1", undefined, "ru")).toBe(
      "стрелка 1: коснитесь стрелки среди вариантов, чтобы поставить её сюда.",
    );
    expect(flatTapSaid({ said: "first" }, "", undefined, "en")).toBe(
      "Tap an empty arrow of the strip first.",
    );
    expect(flatTapSaid({ said: "first" }, "", undefined, "ru")).toBe(
      "Сначала коснитесь пустой стрелки полосы.",
    );
  });

  test("says why the rules refuse a move, and nothing of a move taken or an arrow let go", () => {
    expect(flatTapSaid({}, "", "empty", "en")).toBe("An arrow is still empty.");
    expect(flatTapSaid({}, "", "empty", "ru")).toBe("Есть ещё пустая стрелка.");
    expect(flatTapSaid({}, "", "done", "ru")).toBe("Все стрелки пройдены.");
    expect(flatTapSaid({}, "", "stone", "en")).toBe("The next arrow leads onto a stone.");
    expect(flatTapSaid({}, "", "shown", "en")).toBe(
      "The strip is only shown here: nothing plays it.",
    );
    expect(flatTapSaid({}, "", "shown", "ru")).toBe(
      "Полосу здесь только показывают: её ничто не играет.",
    );
    expect(flatTapSaid({}, "", "no-thing", "en")).toBe("That tap is not allowed.");
    expect(flatTapSaid({}, "", "no-thing", "ru")).toBe("Так коснуться нельзя.");
    expect(flatTapSaid({}, "", undefined, "en")).toBe("");
  });

  test("says of a step refused what the table says, and of an option none has", () => {
    const step = { move: { step: { to: "B2" } } };
    expect(flatTapSaid(step, "", "stone", "en")).toBe("Nothing steps on a stone.");
    expect(flatTapSaid(step, "", "wall", "ru")).toBe("Мешает стенка.");
    expect(flatTapSaid(step, "", "not-its-move", "en")).toBe("The piece does not move there.");
    expect(flatTapSaid(step, "", undefined, "en")).toBe("");
    // The strip's ▶ keeps the strip's own words.
    expect(flatTapSaid({ move: { strip: {} } }, "", "wall", "en")).toBe(
      "A wall is in the way of the next arrow.",
    );
    expect(flatTapSaid({ move: { option: "z" } }, "", "not-an-option", "en")).toBe(
      "There is no such option.",
    );
  });

  test("names the panel by its sheet's rows and columns", () => {
    expect(flatWords("en").panel(3, 4)).toBe("A sheet of 3 by 4 cells, seen from above.");
    expect(flatWords("ru").panel(1, 6)).toBe("Лист клеток 1 на 6, вид сверху.");
  });

  test("says of the keys what the scene has: Escape only where an arrow is the learner's to write", () => {
    const key = named("positions-key");
    const riddle = named("positions-riddle");
    const given = named("paths-key-strip");
    expect(writes(key, flatLayout(key, PANEL))).toBe(true);
    expect(writes(riddle, flatLayout(riddle, PANEL))).toBe(false);
    expect(writes(given, flatLayout(given, PANEL))).toBe(false);
    for (const lang of ["en", "ru"] as const) {
      const w = flatWords(lang);
      expect(w.keys(true)).toContain("Escape");
      expect(w.keys(false)).not.toContain("Escape");
      expect(w.keys(false)).toContain("Enter");
    }
  });
});
