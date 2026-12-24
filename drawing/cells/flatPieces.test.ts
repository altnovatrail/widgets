// The pieces of the flat panel of cells: which pieces a scene lays apart and whether a board lies
// over them; their slots at the brief's sizes on a phone's panel and on the test host's; a piece's
// squares, its edge and its turn; what a state and the panel's holding lay — a piece in its slot,
// turned, gone to the board, a figure laid with its letter, a piece laid over with its rings, the
// option chosen —; the parts; the taps that choose, turn, lay and lift; and step 4 of the lesson's
// key played by taps, through the kind's rules, to the state the brief compares.
import { describe, expect, test } from "vitest";
import { cells as kind } from "../../kinds/cells/index.ts";
import type { Move, Scene } from "../../kinds/cells/kind.ts";
import type { LayOn } from "../../kinds/cells/lay.ts";
import type { Square } from "../../kinds/cells/polyomino.ts";
import { cellName, type State } from "../../kinds/cells/sheet.ts";
import { PAGE_WIDTH } from "../../template/host.ts";
import {
  flatVectors,
  laidByTaps,
  named,
  PANEL,
  read,
  stateAfter,
  within,
  written,
} from "./flat.fixture.ts";
import { type FlatLayout, flatLayout, flatParts, flatShown } from "./flat.ts";
import {
  boardLaid,
  cellsAt,
  chosenRing,
  coveredBy,
  edgeFigure,
  HELD_NONE,
  type Held,
  LEFT,
  layTaps,
  leastSide,
  onBoard,
  PIECE_SIZES,
  type Pieces,
  type PiecesAt,
  type PiecesLaid,
  piecesFigures,
  piecesOf,
  piecesParts,
  piecesShown,
  pieceTapped,
  placeTapped,
  SLOT_GAP,
  SLOT_PAD,
  shapePart,
  span,
  squaresFigures,
  turnOf,
  turnSaid,
} from "./flatPieces.ts";

const key = named("pieces-key");
const riddle = named("pieces-riddle");
const fork = named("pieces-fork");
const rug = named("pieces-corner-tiles-rug");
const lid = named("pieces-box-lid-pair");

/** The pieces a scene's panel lays, which the scene has. */
function laidOf(scene: Scene, width: number): { l: FlatLayout; laid: PiecesLaid } {
  const l = flatLayout(scene, width);
  if (l.pieces === null) throw new Error("the scene lays no pieces");
  return { l, laid: l.pieces };
}

const at = (scene: Scene, state: State, laid: PiecesLaid, held: Held = HELD_NONE): PiecesAt => ({
  scene,
  state,
  laid,
  held,
});

const cell = (scene: Scene, name: string): number =>
  (name.charCodeAt(0) - 65) * scene.sheet.cols + Number(name.slice(1)) - 1;

const lay = (...cells: string[]): Move => ({ polyomino: { lay: { cells } } });

const looks = (figures: readonly { readonly look: string }[]): string[] =>
  figures.map((figure) => figure.look);

describe("the pieces of a scene", () => {
  test("are the figures of its set, each under its letter, laid by taps", () => {
    const pieces = piecesOf(key);
    expect(pieces?.lays).toBe(true);
    expect(pieces?.pieces.map((p) => [p.part, p.id, p.letter, p.ways.length])).toEqual([
      ["figure-a", "a", "A", 2],
      ["figure-b", "b", "B", 4],
      ["figure-c", "c", "C", 4],
      ["figure-d", "d", "D", 4],
    ]);
    // The first way is the scene's own: C a long arm of three with one more at the bottom left.
    expect(pieces?.pieces[2]?.ways[0]).toEqual([
      [0, 1],
      [1, 1],
      [2, 0],
      [2, 1],
    ]);
  });

  test("are the shapes of a polyomino with no set, with no letter and no ID", () => {
    expect(piecesOf(rug)).toMatchObject({
      lays: true,
      pieces: [{ part: shapePart(1), letter: "" }],
    });
    expect(piecesOf(rug)?.pieces[0]?.ways).toHaveLength(4);
    expect(piecesOf(rug)?.pieces[0]?.id).toBeUndefined();
    // Two shapes that do not turn into each other are two pieces; every way of one is its own.
    const two = read({
      sheet: { rows: 3, cols: 3 },
      view: "flat",
      operations: {
        polyomino: {
          shapes: [
            ["A1", "A2"],
            ["A1", "A2", "B2", "B3"],
          ],
        },
      },
    });
    expect(piecesOf(two)?.pieces.map((p) => [p.part, p.ways.length])).toEqual([
      ["shape-1", 2],
      ["shape-2", 4],
    ]);
    // Shapes the scene does not turn into one another stay apart, each lying its one way.
    const apart = (turn: boolean, flip: boolean, ...shapes: string[][]) =>
      piecesOf(
        read({
          sheet: { rows: 3, cols: 3 },
          view: "flat",
          operations: { polyomino: { shapes, turn, flip } },
        }),
      )?.pieces.map((p) => p.ways.length);
    expect(apart(false, false, ["A1", "A2"], ["A1", "B1"])).toEqual([1, 1]);
    expect(apart(true, true, ["A1", "A2"], ["A1", "B1"])).toEqual([2]);
    // An S and a Z turned and not turned over are two pieces of two ways.
    const [s, z] = [
      ["A2", "A3", "B1", "B2"],
      ["A1", "A2", "B2", "B3"],
    ];
    expect(apart(true, false, s, z)).toEqual([2, 2]);
    expect(apart(true, true, s, z)).toEqual([4]);
    expect(apart(false, true, s, z)).toEqual([2]);
  });

  test("are the figures of its options where each gives the polyomino one shape, only chosen", () => {
    const pieces = piecesOf(riddle);
    expect(pieces?.lays).toBe(false);
    expect(pieces?.pieces.map((p) => [p.part, p.letter])).toEqual([
      ["option-a", "A"],
      ["option-b", "B"],
      ["option-c", "C"],
      ["option-d", "D"],
    ]);
    expect(piecesOf(fork)?.pieces).toHaveLength(4);
  });

  test("are none where the scene has neither, or an option is no piece", () => {
    expect(piecesOf(named("positions-key"))).toBeUndefined();
    expect(piecesOf(named("paths-riddle"))).toBeUndefined();
  });

  test("lie under a board, but options on a sheet that holds nothing and nothing reads", () => {
    expect(boardLaid(key, piecesOf(key))).toBe(true);
    expect(boardLaid(rug, piecesOf(rug))).toBe(true);
    // The riddle's mat is painted and its goal reads the hole.
    expect(boardLaid(riddle, piecesOf(riddle))).toBe(true);
    expect(boardLaid(fork, piecesOf(fork))).toBe(false);
    expect(boardLaid(named("pieces-four-squares-own-shape"), undefined)).toBe(true);
    const options = [
      { id: "a", operations: { polyomino: { shapes: [["A1", "A2"]] } } },
      { id: "b", operations: { polyomino: { shapes: [["A1", "B1", "B2"]] } } },
      { id: "c", operations: { polyomino: { shapes: [["A1", "A2", "B1", "B2"]] } } },
    ];
    const blank = { sheet: { rows: 2, cols: 2 }, view: "flat", operations: {}, options };
    const seen = (scene: unknown): boolean => {
      const got = read(scene);
      return boardLaid(got, piecesOf(got));
    };
    expect(seen(blank)).toBe(false);
    // A goal that reads the board's cells, a hole, a wall or a thing lays the board.
    expect(seen({ ...blank, goal: { shape_fills: {} } })).toBe(true);
    expect(seen({ ...blank, sheet: { rows: 3, cols: 3, holes: ["C3"] } })).toBe(true);
    expect(seen({ ...blank, sheet: { rows: 2, cols: 2, walls: [["A1", "A2"]] } })).toBe(true);
    expect(
      seen({
        ...blank,
        sheet: { rows: 2, cols: 2, things: { t: { letter: "T" } }, holds: { A1: "t" } },
      }),
    ).toBe(true);
  });
});

describe("the slots of the pieces", () => {
  test("are squares as many cells across as each piece's longest side", () => {
    expect(piecesOf(key)?.pieces.map(span)).toEqual([3, 3, 3, 3]);
    expect(piecesOf(riddle)?.pieces.map(span)).toEqual([3, 2, 2, 2]);
    expect(span({ part: "x", letter: "", ways: [] })).toBe(1);
  });

  test("lie in two rows of two slots of 96 on a phone's panel, 204 wide, under a floor of 128 by 96", () => {
    const { l, laid } = laidOf(key, PANEL);
    expect(l.side).toBe(PIECE_SIZES.phone.cell);
    expect([l.sheet.width, l.sheet.height]).toEqual([128, 96]);
    expect(laid.slots.map(({ slot }) => [slot.width, slot.height])).toEqual(
      Array.from({ length: 4 }, () => [96, 96]),
    );
    const [a, b, c, d] = laid.slots.map(({ slot }) => slot);
    expect(a?.y).toBe(b?.y);
    expect(c?.y).toBe(d?.y);
    expect(a?.x).toBe(c?.x);
    expect((b?.x ?? 0) - (a?.x ?? 0)).toBe(96 + SLOT_GAP);
    expect((b?.x ?? 0) + 96 - (a?.x ?? 0)).toBe(204);
    // The block is centred, under the board, and the panel ends under the second row's letters.
    expect(a?.x).toBe((PANEL - 204) / 2);
    expect(a?.y).toBeGreaterThan(l.sheet.y + l.sheet.height);
    expect((c?.y ?? 0) - (a?.y ?? 0)).toBe(96 + laid.letter + 3 * SLOT_PAD);
    expect(laid.letter).toBe(PIECE_SIZES.phone.letter);
    expect(l.height).toBeGreaterThan(laid.bottom);
  });

  test("lie in one row of four slots of 144 at the test host's width, 612 wide, cells of 48", () => {
    const { l, laid } = laidOf(key, PAGE_WIDTH);
    expect(l.side).toBe(48);
    const slots = laid.slots.map(({ slot }) => slot);
    expect(new Set(slots.map((slot) => slot.y)).size).toBe(1);
    expect(slots.map((slot) => slot.width)).toEqual([144, 144, 144, 144]);
    const last = slots[3];
    expect((last?.x ?? 0) + 144 - (slots[0]?.x ?? 0)).toBe(612);
  });

  test("are the mat's 96 by 96 over slots of the pieces' own sizes, standing on one level", () => {
    const { l, laid } = laidOf(riddle, PANEL);
    expect([l.sheet.width, l.sheet.height]).toEqual([96, 96]);
    expect(laid.slots.map(({ slot }) => slot.width)).toEqual([96, 64, 64, 64]);
    const [a, b, c, d] = laid.slots.map(({ slot }) => slot);
    // Three fit a line of 280; the slots of a line stand on its bottom.
    expect((a?.y ?? 0) + 96).toBe((b?.y ?? 0) + 64);
    expect(b?.y).toBe(c?.y);
    expect(d?.y).toBeGreaterThan((a?.y ?? 0) + 96);
  });

  test("keep every box within the panel, apart, and its tap's target a finger's size", () => {
    for (const scene of [key, riddle, fork, rug, lid, named("pieces-garden-path-hole")]) {
      for (const width of [PANEL, PAGE_WIDTH]) {
        const { l, laid } = laidOf(scene, width);
        const panel = { x: 0, y: 0, width, height: l.height };
        for (const [i, { slot, box }] of laid.slots.entries()) {
          expect(within(box, panel)).toBe(true);
          expect(within(slot, box)).toBe(true);
          expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(24);
          for (const other of laid.slots.slice(i + 1)) {
            const apart =
              box.x + box.width <= other.box.x ||
              other.box.x + other.box.width <= box.x ||
              box.y + box.height <= other.box.y;
            expect(apart).toBe(true);
          }
        }
      }
    }
  });

  test("shrink the cells where the longest piece would pass the set's room", () => {
    const long = read({
      sheet: { rows: 1, cols: 12 },
      view: "flat",
      operations: {
        polyomino: {
          shapes: [["A1", "A2", "A3", "A4", "A5", "A6", "A7", "A8", "A9", "A10", "A11", "A12"]],
        },
      },
    });
    const { l, laid } = laidOf(long, PANEL);
    // Twelve cells in 280: cells of 16, the board and the piece alike.
    expect(l.side).toBe(16);
    expect(laid.slots[0]?.slot.width).toBe(192);
  });

  const linesOf = (laid: PiecesLaid): number =>
    new Set(laid.slots.map(({ slot }) => slot.y + slot.height)).size;

  test("take smaller cells where the board and its set would stand too tall: six pieces in two rows on a phone", () => {
    const { l, laid } = laidOf(named("pieces-2-key"), PANEL);
    expect(l.side).toBe(26);
    // Two rows of three: 52, 104 and 78, then 104, 52 and 78, each box a target's size.
    expect(laid.slots.map(({ slot }) => slot.width)).toEqual([52, 104, 78, 104, 52, 78]);
    for (const file of [
      ...["pieces-2-key", "pieces-2-fork", "pieces-2-riddle", "pieces-desk-two-of-six"],
      ...["pieces-playroom-floor-open-hole", "pieces-yard-hole-turned-over"],
    ]) {
      for (const width of [PANEL, 330, 374, 390]) {
        const set = laidOf(named(file), width);
        expect(set.l.height, `${file} at ${width}`).toBeLessThanOrEqual(PIECE_SIZES.phone.tall);
        expect(linesOf(set.laid), `${file} at ${width}`).toBe(2);
        expect(set.l.side % 2).toBe(0);
        for (const part of piecesParts(named(file), kind.start(named(file)), set.laid, "en")) {
          expect(Math.min(part.box.width, part.box.height), file).toBeGreaterThanOrEqual(24);
        }
      }
    }
    // Pieces two cells wide, only tapped, take cells under a target's size; one laid on cells never.
    expect(laidOf(named("pieces-yard-hole-turned-over"), PANEL).l.side).toBe(20);
    expect(laidOf(named("pieces-desk-two-of-six"), PANEL).l.side).toBe(24);
    // A board whose cells take taps keeps a target's size beside the same options.
    const yard = named("pieces-yard-hole-turned-over");
    const walked = read({
      ...written("pieces-yard-hole-turned-over"),
      operations: { path: { from: "A1" } },
    });
    expect(leastSide(yard, piecesOf(yard) as Pieces)).toBe(20);
    expect(leastSide(walked, piecesOf(walked) as Pieces)).toBe(24);
    // What stands low enough keeps the device's cell.
    expect(laidOf(key, PANEL).l.side).toBe(PIECE_SIZES.phone.cell);
  });

  test("take a cell up to 4 smaller where the set then lies in a line less, and no smaller", () => {
    // Three pieces of three cells: 32 puts one of them on a second line, 28 none.
    const three = laidOf(named("pieces-3-fork"), PANEL);
    expect([three.l.side, linesOf(three.laid)]).toEqual([28, 1]);
    // Five keys of four cells, only tapped: two lines at 20, three at 22.
    const keys = laidOf(named("pieces-robot-cuts-wrong-key"), PANEL);
    expect([keys.l.side, linesOf(keys.laid)]).toEqual([20, 2]);
    // Grade 1's riddle would lie in one line at 26, 6 smaller; its key, on a wider phone, does at 28.
    expect(laidOf(riddle, PANEL).l.side).toBe(32);
    expect([laidOf(key, 390).l.side, linesOf(laidOf(key, 390).laid)]).toEqual([28, 1]);
  });

  test("take smaller cells on an iPad where a set of five or six would lie in two rows, so it lies in one", () => {
    const sides = (file: string) => {
      const { l, laid } = laidOf(named(file), PAGE_WIDTH);
      expect(l.height, file).toBeLessThanOrEqual(PIECE_SIZES.ipad.tall);
      expect(linesOf(laid), file).toBe(1);
      return l.side;
    };
    expect(sides("pieces-2-key")).toBe(30);
    expect(sides("pieces-desk-two-of-six")).toBe(26);
    expect(sides("pieces-2-riddle")).toBe(34);
    expect(sides("pieces-yard-hole-turned-over")).toBe(28);
    expect(sides("pieces-key")).toBe(PIECE_SIZES.ipad.cell);
    // Grade 1's tasks of five pieces too.
    expect(sides("pieces-box-lid-pair")).toBe(42);
    expect(sides("pieces-garden-path-hole")).toBe(42);
  });

  test("stand as low as they can where no cell keeps the board and its set within the height", () => {
    const tall = read({
      sheet: { rows: 14, cols: 3 },
      view: "flat",
      operations: { polyomino: { shapes: [["A1", "A2", "B1"]] } },
    });
    const { l } = laidOf(tall, PANEL);
    expect(l.side).toBe(24);
    expect(l.height).toBeGreaterThan(PIECE_SIZES.phone.tall);
  });

  test("write each letter under its slot, and none under a shape", () => {
    const { laid } = laidOf(key, PANEL);
    const letters = piecesFigures(laid);
    expect(letters.map((f) => (f.el === "text" ? f.text : ""))).toEqual(["A", "B", "C", "D"]);
    for (const [i, figure] of letters.entries()) {
      const slot = laid.slots[i]?.slot;
      if (figure.el !== "text" || slot === undefined) throw new Error("a letter is a text");
      expect(figure.x).toBe(slot.x + slot.width / 2);
      expect(figure.y).toBeGreaterThan(slot.y + slot.height);
      expect(figure.y).toBeLessThan(slot.y + slot.height + SLOT_PAD + laid.letter);
    }
    const shapes = laidOf(rug, PANEL).laid;
    expect(shapes.letter).toBe(0);
    expect(piecesFigures(shapes)).toEqual([]);
  });

  test("lie at the panel's top where the panel lays no board, with no cell", () => {
    const { l, laid } = laidOf(fork, PANEL);
    expect(l.cells).toEqual([]);
    expect([l.sheet.width, l.sheet.height]).toEqual([0, 0]);
    expect(l.side).toBe(32);
    expect(laid.slots[0]?.box.y).toBe(l.sheet.y);
    expect(flatParts(fork, kind.start(fork), l, "en").map((p) => p.id)).toEqual([
      "option-a",
      "option-b",
      "option-c",
      "option-d",
    ]);
  });
});

describe("a piece's squares", () => {
  const corner = { x: 10, y: 20 };
  const el: Square[] = [
    [0, 0],
    [1, 0],
    [1, 1],
  ];

  test("are each a square of the look, under one edge round them all", () => {
    const figures = squaresFigures("flat-piece", el, corner, 32);
    expect(looks(figures)).toEqual(["flat-piece", "flat-piece", "flat-piece", "flat-piece-edge"]);
    expect(figures[2]).toMatchObject({ el: "rect", x: 42, y: 52, width: 32, height: 32 });
  });

  test("have an edge of each side no other square lies across", () => {
    const edge = edgeFigure("edge", el, corner, 32);
    if (edge.el !== "path") throw new Error("an edge is a path");
    // Eight sides of an L of three: twelve less the two pairs its squares share.
    expect(edge.d.match(/M/g)).toHaveLength(8);
    expect(edge.d).toContain("M10 20H42");
    expect(edge.d).not.toContain("M10 52H42");
    expect(edgeFigure("edge", [[0, 0]], corner, 8)).toMatchObject({
      d: "M10 20H18M10 28H18M10 20V28M18 20V28",
    });
  });

  test("turn a quarter the way clock hands go from way to way, and say so", () => {
    const pieces = piecesOf(key)?.pieces ?? [];
    const c = pieces[2];
    if (c === undefined) throw new Error("the key has a piece C");
    expect([0, 1, 2, 3, 4].map((way) => turnOf(c, way))).toEqual([
      { quarters: 0, over: false },
      { quarters: 1, over: false },
      { quarters: 2, over: false },
      { quarters: 3, over: false },
      { quarters: 0, over: false },
    ]);
    // A quarter the way clock hands go lays the long arm along the bottom, the one more above its left.
    expect(c.ways[1]).toEqual([
      [0, 0],
      [1, 0],
      [1, 1],
      [1, 2],
    ]);
    expect(turnSaid(c, 0, "en")).toEqual([]);
    expect(turnSaid(c, 1, "en")).toEqual(["turned a quarter"]);
    expect(turnSaid(c, 2, "ru")).toEqual(["повёрнута на пол-оборота"]);
    expect(turnSaid(c, 3, "en")).toEqual(["turned three quarters"]);
  });

  test("turn over too where the scene turns the piece over", () => {
    const flipped = read({
      sheet: { rows: 3, cols: 3 },
      view: "flat",
      operations: { polyomino: { shapes: [["A1", "B1", "C1", "C2"]] } },
    });
    const [piece] = piecesOf(flipped)?.pieces ?? [];
    if (piece === undefined) throw new Error("the scene has a piece");
    expect(piece.ways).toHaveLength(8);
    expect(turnOf(piece, 3)).toEqual({ quarters: 3, over: false });
    expect(turnOf(piece, 4)).toEqual({ quarters: 0, over: true });
    expect(turnSaid(piece, 5, "en")).toEqual(["turned over", "turned a quarter"]);
    expect(turnSaid(piece, 4, "ru")).toEqual(["перевёрнута"]);
  });
});

describe("what a state lays of the pieces", () => {
  test("is each piece in the middle of its slot as the scene draws it", () => {
    const { l, laid } = laidOf(key, PANEL);
    const shown = piecesShown(key, kind.start(key), laid, l.cells);
    // A three squares, B, C four, D five, each with its edge.
    expect(shown).toHaveLength(3 + 4 + 4 + 5 + 4);
    expect(new Set(looks(shown))).toEqual(new Set(["flat-piece", "flat-piece-edge"]));
    const a = laid.slots[0]?.slot;
    // A line of three lying fills its slot's width in the middle row.
    expect(shown[0]).toMatchObject({ x: a?.x, y: (a?.y ?? 0) + 32, width: 32 });
    expect(flatShown(key, kind.start(key), l).figures).toEqual(shown);
  });

  test("turns the piece held another way within its slot", () => {
    const { l, laid } = laidOf(key, PANEL);
    const held: Held = { piece: 2, ways: [0, 0, 1, 0] };
    const parts = piecesParts(key, kind.start(key), laid, "en", held);
    const slot = laid.slots[2]?.slot;
    if (slot === undefined) throw new Error("the key has a slot for C");
    // Upright C is 64 by 96; a quarter on, 96 by 64, in the slot's middle.
    expect(piecesParts(key, kind.start(key), laid, "en")[2]?.box).toEqual({
      x: slot.x + 16,
      y: slot.y,
      width: 64,
      height: 96,
    });
    expect(parts[2]).toEqual({
      id: "figure-c",
      label: "C, 4 squares",
      look: "chosen, turned a quarter",
      box: { x: slot.x, y: slot.y + 16, width: 96, height: 64 },
    });
    expect(within(parts[2]?.box ?? slot, slot)).toBe(true);
    const turned = piecesShown(key, kind.start(key), laid, l.cells, held);
    expect(turned).not.toEqual(piecesShown(key, kind.start(key), laid, l.cells));
    expect(flatParts(key, kind.start(key), l, "en", held).at(-2)).toEqual(parts[2]);
  });

  test("lays a figure on the board with its letter, and leaves its slot an outline", () => {
    const { l, laid } = laidOf(key, PANEL);
    const state = stateAfter(key, lay("B2", "C2", "C3", "C4"));
    expect(onBoard(key, state, piecesOf(key) ?? { lays: true, pieces: [] })).toEqual([
      { piece: 2, way: 1, cells: [5, 9, 10, 11] },
    ]);
    const shown = piecesShown(key, state, laid, l.cells);
    expect(looks(shown).filter((look) => look === "flat-piece-gone")).toHaveLength(1);
    const letter = shown.find((figure) => figure.look === "flat-piece-letter");
    if (letter?.el !== "text") throw new Error("the figure laid has a letter");
    expect(letter.text).toBe("C");
    // The letter stands in the middle of a cell the figure covers.
    const covered = [5, 9, 10, 11].map((i) => l.cells[i]);
    expect(
      covered.some(
        (box) => box !== undefined && letter.x === box.x + box.width / 2 && letter.y === box.y + 16,
      ),
    ).toBe(true);
    const b2 = l.cells[5];
    expect(shown).toContainEqual({
      el: "rect",
      look: "flat-piece",
      x: b2?.x,
      y: b2?.y,
      width: 32,
      height: 32,
      rx: 0,
    });
    expect(coveredBy(key, state, laid)).toEqual(
      new Map([
        [5, "C"],
        [9, "C"],
        [10, "C"],
        [11, "C"],
      ]),
    );
    expect(coveredBy(key, state, null).size).toBe(0);
    const parts = flatParts(key, state, l, "en");
    expect(parts.find((p) => p.id === "B2")).toMatchObject({
      label: "empty",
      look: "under the piece C",
    });
    expect(parts.find((p) => p.id === "A1")).toMatchObject({ label: "yellow tile", look: "" });
    // Its slot shows it as it lies on the board, whatever the panel held of it.
    expect(parts.find((p) => p.id === "figure-c")?.look).toBe("turned a quarter, on the board");
    expect(flatParts(key, state, l, "ru").find((p) => p.id === "B2")?.look).toBe("под фигурой C");
    expect(flatParts(key, state, l, "ru").find((p) => p.id === "A1")?.label).toBe("жёлтая плитка");
  });

  test("keeps a shape in its slot however many of it lie, each with no letter", () => {
    const { l, laid } = laidOf(rug, PANEL);
    const state = stateAfter(rug, lay("A1", "A2", "B1"), lay("B2", "B3", "C2"));
    const shown = piecesShown(rug, state, laid, l.cells);
    expect(looks(shown)).not.toContain("flat-piece-gone");
    expect(looks(shown)).not.toContain("flat-piece-letter");
    expect(looks(shown).filter((look) => look === "flat-piece-edge")).toHaveLength(3);
    expect(flatParts(rug, state, l, "en").find((p) => p.id === "A1")?.look).toBe("under a piece");
    expect(piecesParts(rug, state, laid, "ru")[0]).toMatchObject({
      label: "фигура, 3 клетки",
      look: "",
    });
  });

  test("lays nothing of a state whose figures the rules never make", () => {
    const { l, laid } = laidOf(key, PANEL);
    const odd: State = { marks: {}, polyomino: [["A1"]] };
    expect(piecesShown(key, odd, laid, l.cells)).toEqual(
      piecesShown(key, kind.start(key), laid, l.cells),
    );
    expect(
      onBoard(riddle, kind.start(riddle), piecesOf(riddle) ?? { lays: false, pieces: [] }),
    ).toEqual([]);
  });

  test("rings the option chosen round its slot and its letter", () => {
    const { l, laid } = laidOf(riddle, PANEL);
    const state = stateAfter(riddle, { option: "b" });
    const ring = piecesShown(riddle, state, laid, l.cells).filter((f) => f.look === "flat-chosen");
    const box = laid.slots[1]?.box;
    if (box === undefined) throw new Error("the riddle has a slot for B");
    expect(ring).toEqual(
      [{ el: "rect", look: "flat-chosen", ...chosenRing(box), rx: 8 }].map(
        ({ r: _, ...rest }) => rest,
      ),
    );
    expect(within(chosenRing(box), box)).toBe(true);
    expect(looks(piecesShown(riddle, kind.start(riddle), laid, l.cells))).not.toContain(
      "flat-chosen",
    );
    expect(piecesParts(riddle, state, laid, "en").map((p) => p.look)).toEqual([
      "",
      "chosen",
      "",
      "",
    ]);
  });

  test("lays a piece over another faded on that piece's own squares, the squares left over and bare ringed", () => {
    const { l, laid } = laidOf(fork, PANEL);
    const over = (piece: string): State => stateAfter(fork, { lay_on: { piece, on: "a" } });
    const drawn = (piece: string) => piecesShown(fork, over(piece), laid, l.cells);
    // B turned covers A: four faded squares and their edge, no ring.
    const covers = drawn("b");
    expect(looks(covers).filter((look) => look === "flat-over")).toHaveLength(4);
    expect(looks(covers).filter((look) => look === "flat-over-edge")).toHaveLength(1);
    expect(looks(covers)).not.toContain("flat-left");
    // The faded squares lie on A's own, in its slot.
    const a = piecesParts(fork, over("b"), laid, "en")[0]?.box;
    for (const figure of covers.filter((f) => f.look === "flat-over")) {
      if (figure.el !== "rect" || a === undefined) throw new Error("a square is a rectangle");
      expect(within(figure, a)).toBe(true);
    }
    // D never covers A: a square left over and a square left bare, each ringed inside its square.
    const odd = drawn("d");
    const rings = odd.filter((f) => f.look === "flat-left");
    expect(rings).toHaveLength(2);
    expect(rings[0]).toMatchObject({ width: 32 - 2 * LEFT.inset, rx: LEFT.r });
    expect(piecesParts(fork, over("d"), laid, "en").map((p) => p.look)).toEqual([
      "",
      "",
      "",
      "laid over A",
    ]);
    expect(piecesParts(fork, over("d"), laid, "ru")[3]?.look).toBe("наложена на A");
    expect(looks(piecesShown(fork, kind.start(fork), laid, l.cells))).not.toContain("flat-over");
  });

  test("lays a set's piece over the hole on the board, and draws the piece under another as the scene does", () => {
    const cases = named("lay-on-cases");
    const { l, laid } = laidOf(cases, PANEL);
    const hole = stateAfter(cases, { lay_on: { piece: "c" } });
    const over = piecesShown(cases, hole, laid, l.cells).filter((f) => f.look === "flat-over");
    expect(over).toHaveLength(4);
    // C turned fills the hole B2, C2, C3, C4.
    expect(over.map((f) => (f.el === "rect" ? [f.x, f.y] : []))).toEqual(
      [5, 9, 10, 11].map((i) => [l.cells[i]?.x, l.cells[i]?.y]),
    );
    expect(piecesParts(cases, hole, laid, "en")[2]?.look).toBe("laid over the hole");
    // A piece another is laid over lies as the scene draws it, whatever the panel holds.
    const onC = stateAfter(cases, { lay_on: { piece: "b", on: "c" } });
    const held: Held = { piece: null, ways: [0, 0, 1, 0] };
    expect(piecesParts(cases, onC, laid, "en", held)[2]).toEqual(
      piecesParts(cases, onC, laid, "en")[2],
    );
    expect(piecesParts(cases, hole, laid, "en", held)[2]?.look).toBe(
      "turned a quarter, laid over the hole",
    );
  });

  test("keeps a piece laid over another within that piece's slot and the panel, at 298, 390 and 640", {
    timeout: 60_000,
  }, () => {
    // The fork's T over A lies with its foot in A's notch, so the slots keep their sizes.
    expect(piecesOf(fork)?.pieces.map((piece) => piece.around)).toEqual([
      undefined,
      undefined,
      undefined,
      undefined,
    ]);
    const option = (id: string, cells: string[]) => ({
      id,
      operations: { polyomino: { shapes: [cells], flip: false } },
    });
    // However a line of four lies over a square of four, two squares stick out: the square's slot
    // is four cells across, the square in its middle, and the line's two.
    const square = read({
      sheet: { rows: 4, cols: 4 },
      view: "flat",
      operations: { lay_on: {} },
      options: [option("a", ["A1", "A2", "B1", "B2"]), option("b", ["A1", "A2", "A3", "A4"])],
    });
    expect(piecesOf(square)?.pieces.map(span)).toEqual([4, 4]);
    // The square lies in its slot where the line laid over it fits beside it; the line, whose slot
    // a square laid over it never passes, in the slot's middle.
    expect(piecesOf(square)?.pieces.map((piece) => piece.around !== undefined)).toEqual([
      true,
      false,
    ]);
    const scenes = [...flatVectors, { file: "a line over a square", scene: square }];
    for (const { file, scene } of scenes) {
      const ids = [...(piecesOf(scene)?.pieces ?? [])].flatMap(({ id }) => id ?? []);
      const lay = scene.operations.find(({ op }) => op.name === "lay_on")?.options as LayOn;
      if (lay === undefined || lay.holeOnly === true || ids.length < 2) continue;
      for (const width of [PANEL, 390, PAGE_WIDTH]) {
        const { l, laid } = laidOf(scene, width);
        const panel = { x: 0, y: 0, width, height: l.height };
        const start = piecesParts(scene, kind.start(scene), laid, "en");
        for (const { piece: below, slot } of laid.slots) {
          const on = below.id;
          if (on === undefined) continue;
          for (const piece of ids.filter((id) => id !== on)) {
            const state = stateAfter(scene, { lay_on: { piece, on } });
            const drawn = piecesShown(scene, state, laid, l.cells).filter(
              (f) => f.look === "flat-over" || f.look === "flat-left",
            );
            expect(drawn.length, `${file}: ${piece} over ${on}`).toBeGreaterThan(0);
            for (const figure of drawn) {
              if (figure.el !== "rect") throw new Error("a square is a rectangle");
              expect(within(figure, slot), `${file} at ${width}`).toBe(true);
              expect(within(figure, panel)).toBe(true);
            }
            // A lay moves no piece in its slot, and each lies within its own.
            const boxes = piecesParts(scene, state, laid, "en").map((p) => p.box);
            expect(boxes).toEqual(start.map((p) => p.box));
            for (const [i, box] of boxes.entries()) {
              expect(within(box, laid.slots[i]?.slot ?? panel), `${file} at ${width}`).toBe(true);
            }
          }
        }
      }
    }
  });

  test("lays nothing over a hole where the panel lays no board, nor of a state that names no piece", () => {
    const { l, laid } = laidOf(fork, PANEL);
    const whole = stateAfter(fork, { lay_on: { piece: "b" } });
    expect(looks(piecesShown(fork, whole, laid, l.cells))).not.toContain("flat-over");
    const none: State = { ...kind.start(fork), laid_on: { piece: "z", on: "a" } };
    expect(piecesShown(fork, none, laid, l.cells)).toEqual(
      piecesShown(fork, kind.start(fork), laid, l.cells),
    );
  });
});

describe("a tap on a piece", () => {
  test("chooses it, and on the one chosen turns it to its next way", () => {
    const { laid } = laidOf(key, PANEL);
    const start = kind.start(key);
    const chosen = pieceTapped(at(key, start, laid), 2);
    expect(chosen).toEqual({
      held: { piece: 2, ways: [] },
      said: "piece",
      about: "figure-c",
    });
    const turned = pieceTapped(at(key, start, laid, chosen.held), 2);
    expect(turned).toEqual({
      held: { piece: 2, ways: [0, 0, 1, 0] },
      said: "turned",
      about: "figure-c",
    });
    // Another piece tapped is chosen in its place, each keeping its way; a turn goes round.
    const other = pieceTapped(at(key, start, laid, turned.held), 0);
    expect(other.held).toEqual({ piece: 0, ways: [0, 0, 1, 0] });
    const twice = pieceTapped(at(key, start, laid, { piece: 0, ways: [1] }), 0);
    expect(twice.held.ways).toEqual([0, 0, 0, 0]);
    expect(pieceTapped(at(key, start, laid), 9)).toEqual({ held: HELD_NONE });
  });

  test("turns no piece that lies one way: tapped again it stays chosen as it lies", () => {
    const block = read({
      sheet: { rows: 3, cols: 3 },
      view: "flat",
      operations: { polyomino: { shapes: [["A1", "A2", "B1", "B2"]] } },
    });
    const { laid } = laidOf(block, PANEL);
    const held = { piece: 0, ways: [] };
    expect(pieceTapped(at(block, kind.start(block), laid, held), 0)).toEqual({
      held,
      said: "piece",
      about: "shape-1",
    });
  });

  test("draws a set's piece on the board in its slot as it lies there, whatever the panel held", () => {
    const { l, laid } = laidOf(key, PANEL);
    const state = stateAfter(key, lay("B2", "C2", "C3", "C4"));
    // An undo or the tutor's lay brings the figure in a way the panel did not turn the piece to.
    const [asHeld, other] = [
      { piece: null, ways: [0, 0, 1, 0] },
      { piece: null, ways: [0, 0, 3, 0] },
    ];
    expect(piecesShown(key, state, laid, l.cells, other)).toEqual(
      piecesShown(key, state, laid, l.cells, asHeld),
    );
    expect(piecesParts(key, state, laid, "en", other)).toEqual(
      piecesParts(key, state, laid, "en", asHeld),
    );
    expect(piecesParts(key, state, laid, "en")[2]?.look).toBe("turned a quarter, on the board");
    // Lifted, it lies as the panel holds it.
    expect(piecesParts(key, kind.start(key), laid, "en", other)[2]?.look).toBe(
      "turned three quarters",
    );
  });

  test("is the kind's tap on an option where the pieces are a task's options", () => {
    const { laid } = laidOf(riddle, PANEL);
    expect(pieceTapped(at(riddle, kind.start(riddle), laid), 1)).toEqual({
      move: { option: "b" },
      held: HELD_NONE,
    });
  });

  test("lifts a set's piece that lies on the board back into its slot", () => {
    const { laid } = laidOf(key, PANEL);
    const state = stateAfter(key, lay("C2", "C3", "C4"));
    expect(pieceTapped(at(key, state, laid, { piece: 1, ways: [] }), 0)).toEqual({
      move: { polyomino: { lift: { cell: "C2" } } },
      held: { piece: null, ways: [] },
    });
    // A shape lies as often as the scene lets it, and is chosen again.
    const rugLaid = laidOf(rug, PANEL).laid;
    const covered = stateAfter(rug, lay("A1", "A2", "B1"));
    expect(pieceTapped(at(rug, covered, rugLaid), 0).said).toBe("piece");
  });
});

describe("a tap on a cell of the board", () => {
  test("lays the piece chosen with its first square in reading order there", () => {
    const { laid } = laidOf(key, PANEL);
    const held: Held = { piece: 2, ways: [0, 0, 1, 0] };
    expect(placeTapped(at(key, kind.start(key), laid, held), cell(key, "B2"))).toEqual({
      move: lay("B2", "C2", "C3", "C4"),
      held,
      about: "figure-c",
    });
    // Upright, its first square is its top one: tapped on A2 it would lie on the tiles.
    expect(placeTapped(at(key, kind.start(key), laid, { piece: 2, ways: [] }), 1).move).toEqual(
      lay("A2", "B2", "C1", "C2"),
    );
  });

  test("says so and plays nothing where the piece would pass the board's sides, or none is chosen", () => {
    const { laid } = laidOf(key, PANEL);
    const start = kind.start(key);
    expect(placeTapped(at(key, start, laid, { piece: 2, ways: [] }), cell(key, "B2"))).toEqual({
      held: { piece: 2, ways: [] },
      said: "off",
      about: "figure-c",
    });
    expect(placeTapped(at(key, start, laid), 5)).toEqual({ held: HELD_NONE, said: "piece-first" });
    expect(cellsAt(key.sheet, [], 0)).toBeUndefined();
    expect(cellsAt(key.sheet, [[0, 1]], 0)).toEqual([0]);
    expect(
      cellsAt(
        key.sheet,
        [
          [0, 0],
          [0, 1],
        ],
        3,
      ),
    ).toBeUndefined();
    expect(
      cellsAt(
        key.sheet,
        [
          [0, 0],
          [1, 0],
        ],
        3,
      ),
    ).toEqual([3, 7]);
  });

  test("lifts the figure that covers the cell, a piece chosen or none", () => {
    const { laid } = laidOf(key, PANEL);
    const state = stateAfter(key, lay("B2", "C2", "C3", "C4"));
    for (const held of [HELD_NONE, { piece: 0, ways: [1] }]) {
      expect(placeTapped(at(key, state, laid, held), cell(key, "C3"))).toEqual({
        move: { polyomino: { lift: { cell: "C3" } } },
        held: { ...held, piece: null },
      });
    }
  });

  test("plays step 4 of the lesson's key to the state the brief compares, at either width", () => {
    for (const width of [PANEL, PAGE_WIDTH]) {
      const { laid } = laidOf(key, width);
      let state = kind.start(key);
      let held = HELD_NONE;
      // C tapped, tapped again to turn it a quarter, then the hole's first square.
      for (const tapped of [2, 2]) held = pieceTapped(at(key, state, laid, held), tapped).held;
      const played = placeTapped(at(key, state, laid, held), cell(key, "B2"));
      if (played.move === undefined) throw new Error("the tap lays the piece");
      const next = kind.play(key, state, played.move, { version: 0, seed: "0" });
      if (!next.ok) throw new Error(next.reason);
      state = next.state;
      expect(state.polyomino).toEqual([["B2", "C2", "C3", "C4"]]);
      expect(kind.meets(key, state)).toBe(true);
    }
  });

  test("leaves the rules to refuse a piece over a tile, a hole or another figure", () => {
    const { laid } = laidOf(key, PANEL);
    const upright = placeTapped(at(key, kind.start(key), laid, { piece: 2, ways: [] }), 1);
    const refused = kind.play(key, kind.start(key), upright.move as Move, {
      version: 0,
      seed: "0",
    });
    expect(refused).toEqual({ ok: false, reason: "tile" });
  });
});

describe("the taps that lay a figure", () => {
  test("are its piece, the way it lies and its first cell in reading order", () => {
    expect(layTaps(key, ["C4", "B2", "C2", "C3"])).toEqual({
      part: "figure-c",
      piece: 2,
      way: 1,
      cell: "B2",
    });
    expect(layTaps(key, ["C2", "C3", "C4"])).toEqual({
      part: "figure-a",
      piece: 0,
      way: 0,
      cell: "C2",
    });
    expect(layTaps(rug, ["B2", "B3", "C2"])).toMatchObject({ part: "shape-1", cell: "B2" });
  });

  test("are none where the cells are no piece of the scene, or the scene lays none", () => {
    expect(layTaps(key, ["A1", "B2"])).toBeUndefined();
    expect(layTaps(key, [])).toBeUndefined();
    expect(layTaps(riddle, ["B2", "B3", "C3"])).toBeUndefined();
    expect(layTaps(named("positions-key"), ["A1"])).toBeUndefined();
  });

  test("lay every figure a scene vector of the flat panel lays", () => {
    for (const scene of [key, lid, rug, named("pieces-garden-path-hole")]) {
      const { laid } = laidOf(scene, PANEL);
      let state = kind.start(scene);
      for (const move of kind.moves(scene, state).slice(0, 12)) {
        const cells = (move as { polyomino: { lay: { cells: string[] } } }).polyomino.lay.cells;
        const taps = layTaps(scene, cells);
        if (taps === undefined) throw new Error(`no taps lay ${cells}`);
        const ways = Array.from({ length: taps.piece + 1 }, (_, i) =>
          i === taps.piece ? taps.way : 0,
        );
        const tapped = placeTapped(
          at(scene, state, laid, { piece: taps.piece, ways }),
          cell(scene, taps.cell),
        );
        expect(tapped.move).toEqual(move);
      }
      state = kind.start(scene);
    }
  });
});

describe("the lesson of pieces of grade 2", () => {
  const boat = named("pieces-2-key");
  const [C, F] = [
    ["A1", "A2", "B1", "B2", "C2"],
    ["A3", "A4", "B3", "B4", "C3"],
  ] as const;
  const six = ["a", "b", "c", "d", "e", "f"].map((id) => `figure-${id}`);

  const tapped = (width: number, ...figures: readonly (readonly string[])[]): State =>
    laidByTaps(boat, width, figures);

  test("counts the boat with its pieces hidden, each cell where the later steps have it", () => {
    for (const width of [PANEL, PAGE_WIDTH]) {
      const first = flatLayout(boat, width, six);
      const later = flatLayout(boat, width);
      expect(first.cells).toEqual(later.cells);
      expect(first.height).toBeLessThan(later.height);
      const parts = flatParts(boat, kind.start(boat), first, "en").map((p) => p.id);
      expect(parts.filter((id) => id.startsWith("figure-"))).toEqual([]);
      // The cells the step's crosses go on, and the parts the next steps mark.
      expect(parts).toEqual(expect.arrayContaining([...C, ...F]));
      expect(flatParts(boat, kind.start(boat), later, "en").map((p) => p.id)).toEqual(
        expect.arrayContaining(six),
      );
    }
  });

  test("lays the pair by taps in either order to the state step 4 waits for, and its wrong states", () => {
    for (const width of [PANEL, PAGE_WIDTH]) {
      const right = tapped(width, C, F);
      expect(right.polyomino).toEqual([C, F]);
      expect(kind.meets(boat, right)).toBe(true);
      expect(tapped(width, F, C)).toEqual(right);
      // Nothing laid, C alone, F alone, and a lay that is neither.
      expect(kind.start(boat).polyomino).toEqual([]);
      for (const wrong of [C, F, ["A1", "A2", "A3", "A4", "B1", "B2"]]) {
        const state = tapped(width, wrong);
        expect(state.polyomino).toEqual([wrong]);
        expect(kind.meets(boat, state)).toBe(false);
      }
    }
  });

  test("lays B, then D, over the boat in the fork, the squares left bare as its options say", () => {
    const forked = named("pieces-2-fork");
    for (const width of [PANEL, PAGE_WIDTH]) {
      const { l, laid } = laidOf(forked, width);
      // Only the boat is laid over, so the set lies as in the key and no slot keeps more room.
      expect(laid.slots.map(({ slot }) => slot)).toEqual(
        laidOf(boat, width).laid.slots.map(({ slot }) => slot),
      );
      const bare = (piece: string): readonly string[] =>
        piecesShown(forked, stateAfter(forked, { lay_on: { piece } }), laid, l.cells).flatMap(
          (f) => {
            if (f.look !== "flat-left" || f.el !== "rect") return [];
            const i = l.cells.findIndex(
              (c) => c.x + LEFT.inset === f.x && c.y + LEFT.inset === f.y,
            );
            return [cellName(forked.sheet, i)];
          },
        );
      expect(bare("b")).toEqual(["B3", "B4", "C2", "C3"]);
      expect(bare("d")).toEqual(["B1", "B2", "B3", "B4", "C2", "C3"]);
    }
  });
});
