// Where the panel of games lays a scene, in CSS pixels, from the scene and the width, top to bottom:
// the line that says whose turn it is and how many are left; the heap in rows of ten, or two so, one
// under the other from one left end, each under a line of its own, or the strip with its counter
// over the cells; the buttons of the takes, or beside two heaps the one that takes the things
// chosen, the undo and reset beside them where they leave room; the table of numbers; and the log, a column for each round. The room
// is the scene's alone, so nothing moves as a game goes; a section a lesson's step hides keeps its
// room while something shown lies under it, and a button always. What a state lays on it is shown.ts's.
import type { Heap } from "../../kinds/games/game.js";
import { ANSWER, entries, GO, LOG, TABLE, takePart } from "../../kinds/games/parts.js";
import { buttonTakes, playsGame, rounds, type Scene } from "../../kinds/games/scene.js";
import { type Device, device } from "../cards/picture.js";
import type { Box, Point } from "../frame.js";

/** The sizes of the panel on a phone and on an iPad, in CSS px. */
export interface Sizes {
  readonly edge: number;
  readonly top: number;
  /** The room between two sections. */
  readonly gap: number;
  /** The line of the turn: its height, its type, the widest it is laid and the room of the count. */
  readonly turn: {
    readonly height: number;
    readonly size: number;
    readonly widest: number;
    readonly left: number;
  };
  /**
   * A heap: how many in a row, the room of a thing at most, and its side; of two, the height of the
   * line over each, its type, and the room between them.
   */
  readonly heap: {
    readonly row: number;
    readonly pitch: number;
    readonly side: number;
    readonly name: number;
    readonly size: number;
    readonly between: number;
  };
  /** The strip: a cell's width at most and height, the band of the counter, its side, the dots' line. */
  readonly strip: {
    readonly cell: number;
    readonly height: number;
    readonly band: number;
    readonly side: number;
    readonly dots: number;
    readonly size: number;
  };
  /**
   * The buttons: their height, a button's width at least and at most, the opponent's at least and at
   * most, the room between two, the type, and the room of the undo and reset with that before them.
   */
  readonly button: {
    readonly height: number;
    readonly least: number;
    readonly most: number;
    readonly otherLeast: number;
    readonly otherMost: number;
    readonly gap: number;
    readonly size: number;
    readonly undo: number;
  };
  /**
   * The table: how many it lays in one row at most, how many in each of several where they are wide
   * enough for a finger, ten where not, the room of a number at most, its box's side and its type.
   */
  readonly table: {
    readonly one: number;
    readonly row: number;
    readonly pitch: number;
    readonly side: number;
    readonly size: number;
  };
  /** The log: a line's height, the names' width, a round's at most, and the types. */
  readonly log: {
    readonly row: number;
    readonly names: number;
    readonly round: number;
    readonly size: number;
    readonly small: number;
  };
}

export const SIZES: Readonly<Record<Device, Sizes>> = {
  phone: {
    edge: 1,
    top: 4,
    gap: 7,
    turn: { height: 22, size: 14, widest: 480, left: 88 },
    heap: { row: 10, pitch: 29, side: 27, name: 17, size: 14, between: 2 },
    strip: { cell: 40, height: 32, band: 30, side: 28, dots: 9, size: 15 },
    button: {
      ...{ height: 36, least: 84, most: 130, otherLeast: 150, otherMost: 220 },
      ...{ gap: 8, size: 14, undo: 188 },
    },
    table: { one: 11, row: 10, pitch: 29, side: 26, size: 14 },
    log: { row: 19, names: 78, round: 34, size: 14, small: 13 },
  },
  ipad: {
    edge: 8,
    top: 10,
    gap: 14,
    turn: { height: 28, size: 18, widest: 560, left: 120 },
    heap: { row: 10, pitch: 41, side: 38, name: 24, size: 17, between: 6 },
    strip: { cell: 52, height: 42, band: 44, side: 42, dots: 12, size: 19 },
    button: {
      ...{ height: 44, least: 80, most: 150, otherLeast: 180, otherMost: 260 },
      ...{ gap: 10, size: 17, undo: 212 },
    },
    table: { one: 16, row: 20, pitch: 38, side: 34, size: 17 },
    log: { row: 26, names: 110, round: 46, size: 18, small: 16 },
  },
};

/** The room between two numbers of the table. */
const APART = 2.5;

/** The least side of what a tap acts on. */
const TARGET = 24;

/** How many numbers of a table lie in a row: all while they fit, else twenty or ten. */
function rowOf(count: number, room: number, { one, row }: Sizes["table"]): number {
  const fits = (n: number): boolean => room / n - APART >= TARGET;
  if (count > 0 && count <= one && fits(count)) return count;
  return fits(row) ? row : 10;
}

export interface LaidStrip {
  /** The cells from the first, one against the next. */
  readonly cells: readonly Box[];
  /** The middle height of the counter over the cells, and its side. */
  readonly counter: number;
  readonly side: number;
  /** The middle height of the points under the cells where the counter stood. */
  readonly dots: number;
}

export interface LaidLog {
  readonly box: Box;
  /**
   * The lines: what the learner took, what it left, what the opponent took, what that left; of two
   * heaps a line for what is left in each.
   */
  readonly rows: readonly Box[];
  /** The columns of the rounds: each its left end; and their width. */
  readonly rounds: readonly number[];
  readonly width: number;
  /** The width of the lines' names. */
  readonly names: number;
}

export interface LaidButton {
  readonly take: number;
  readonly box: Box;
}

/** A heap: its things from the first, each its room, and the line over one of two. */
export interface LaidHeap {
  readonly heap: Heap;
  readonly name: Box | null;
  readonly things: readonly Box[];
}

export interface Layout {
  readonly device: Device;
  readonly width: number;
  readonly height: number;
  /** The line of the turn, and at its end how many are left; none where the scene plays no game. */
  readonly turn: Box | null;
  readonly left: Box | null;
  /** The heap, or each of two; none beside a strip. */
  readonly heaps: readonly LaidHeap[];
  readonly strip: LaidStrip | null;
  /** The button of each take, and in their room the one of the opponent's turn. */
  readonly buttons: readonly LaidButton[];
  readonly answer: Box | null;
  /** Beside two heaps the button that takes the things chosen, in the room of the opponent's. */
  readonly go: Box | null;
  /** The right end of the undo and reset beside the buttons, at their middle; null for a bar over the panel. */
  readonly undo: Point | null;
  /** The numbers of the table from 0, each its box. */
  readonly table: readonly Box[];
  readonly log: LaidLog | null;
}

/**
 * Rooms in rows of so many from the left, the rows centred together in the width as if the longest
 * held so many as `widest`, each as wide as tall at most.
 */
function inRows(
  count: number,
  width: number,
  edge: number,
  top: number,
  { row, pitch }: { readonly row: number; readonly pitch: number },
  widest = count,
): Box[] {
  const across = Math.min(pitch, (width - 2 * edge) / row);
  const left = (width - Math.min(widest, row) * across) / 2;
  return Array.from({ length: count }, (_, i) => ({
    x: left + (i % row) * across,
    y: top + Math.floor(i / row) * pitch,
    width: across,
    height: pitch,
  }));
}

/** The foot of boxes, a top where there is none. */
const foot = (boxes: readonly Box[], top: number): number =>
  Math.max(top, ...boxes.map(({ y, height }) => y + height));

/** The heap from a top, or two, one under the other, from one left end so that the eye compares them. */
function layHeaps({ board }: Scene, width: number, top: number, s: Sizes): readonly LaidHeap[] {
  if (board.of === "strip") return [];
  if (board.of === "heap") {
    return [{ heap: 1, name: null, things: inRows(board.count, width, s.edge, top, s.heap) }];
  }
  const { counts } = board;
  const { name, between } = s.heap;
  const laid = (heap: Heap, count: number, from: number): LaidHeap => ({
    heap,
    name: { x: s.edge, y: from, width: width - 2 * s.edge, height: name },
    things: inRows(count, width, s.edge, from + name, s.heap, Math.max(...counts)),
  });
  const first = laid(1, counts[0], top);
  return [first, laid(2, counts[1], foot(first.things, top) + between)];
}

function layStrip(cells: number, width: number, top: number, s: Sizes): LaidStrip {
  const across = Math.min(s.strip.cell, (width - 2 * s.edge) / cells);
  const left = (width - cells * across) / 2;
  const y = top + s.strip.band;
  const { height, dots } = s.strip;
  return {
    cells: Array.from({ length: cells }, (_, i) => ({
      x: left + i * across,
      y,
      width: across,
      height,
    })),
    counter: top + s.strip.band / 2,
    side: Math.min(s.strip.side, across),
    dots: y + height + dots / 2,
  };
}

/**
 * The buttons of the takes in one row from a top, centred, or moved to the left for the undo and
 * reset beside them where each keeps its least width; the opponent's button in their middle, and
 * beside two heaps the one that takes the things chosen in its room.
 */
function layButtons(
  scene: Scene,
  width: number,
  top: number,
  s: Sizes,
): Pick<Layout, "buttons" | "answer" | "go" | "undo"> {
  const b = s.button;
  const takes = buttonTakes(scene);
  const count = Math.max(1, takes.length);
  const between = (count - 1) * b.gap;
  const room = width - 2 * s.edge;
  const each = (free: number): number => Math.min(b.most, (free - between) / count);
  const beside =
    each(room - b.undo) >= b.least && room - b.undo >= b.otherLeast ? room - b.undo : room;
  const own = each(beside);
  const all = count * own + between;
  const start = Math.min((width - all) / 2, s.edge + beside - all);
  const other = Math.min(b.otherMost, beside, Math.max(b.otherLeast, all));
  const from = Math.min((width - other) / 2, s.edge + beside - other);
  const answer = { x: from, y: top, width: other, height: b.height };
  return {
    buttons: takes.map((take, i) => ({
      take,
      box: { x: start + i * (own + b.gap), y: top, width: own, height: b.height },
    })),
    answer,
    go: scene.board.of === "heaps" ? answer : null,
    undo: beside < room ? { x: width - s.edge, y: top + b.height / 2 } : null,
  };
}

function layLog(scene: Scene, width: number, top: number, s: Sizes): LaidLog {
  const g = s.log;
  const count = rounds(scene);
  const own = Math.min(g.round, (width - 2 * s.edge - g.names) / count);
  const all = g.names + count * own;
  const x = (width - all) / 2;
  const lines = 2 * entries(scene.board).length;
  const row = (i: number): Box => ({ x, y: top + i * g.row, width: all, height: g.row });
  return {
    box: { x, y: top, width: all, height: lines * g.row },
    rows: Array.from({ length: lines }, (_, i) => row(i)),
    rounds: Array.from({ length: count }, (_, i) => x + g.names + i * own),
    width: own,
    names: g.names,
  };
}

/**
 * The panel laid for a scene at a width, without the parts a step hides and, `hosted`, on a child's
 * task whose touches the host takes, without the buttons and their room.
 */
export function layout(
  scene: Scene,
  width: number,
  hidden: readonly string[] = [],
  hosted = false,
): Layout {
  const on = device(width);
  const s = SIZES[on];
  const { board } = scene;
  const game = playsGame(scene);
  let top = s.top;
  let turn: Box | null = null;
  let left: Box | null = null;
  if (game) {
    const own = Math.min(s.turn.widest, width - 2 * s.edge);
    const x = (width - own) / 2;
    const count = board.of === "heap" ? s.turn.left : 0;
    turn = { x, y: top, width: own - count, height: s.turn.height };
    if (count > 0) left = { ...turn, x: x + own - count, width: count };
    top += s.turn.height + s.gap / 2;
  }
  const heaps = layHeaps(scene, width, top, s);
  const strip = board.of === "strip" ? layStrip(board.cells, width, top, s) : null;
  let bottom =
    strip === null ? foot(heaps.at(-1)?.things ?? [], top) : strip.dots + s.strip.dots / 2;
  let buttons: Pick<Layout, "buttons" | "answer" | "go" | "undo"> = {
    buttons: [],
    answer: null,
    go: null,
    undo: null,
  };
  if (scene.plays.has("take") && !hosted) {
    const all = layButtons(scene, width, bottom + s.gap, s);
    buttons = {
      ...all,
      buttons: all.buttons.filter(({ take }) => !hidden.includes(takePart(take))),
      answer: hidden.includes(ANSWER) ? null : all.answer,
      go: hidden.includes(GO) ? null : all.go,
    };
    bottom += s.gap + s.button.height;
  }
  const count = board.of === "heap" && board.table !== null ? board.table + 1 : 0;
  const row = { ...s.table, row: rowOf(count, width - 2 * s.edge, s.table) };
  const numbers = inRows(count, width, s.edge, bottom + s.gap, row);
  const under = foot(numbers, bottom);
  const log = game && !hidden.includes(LOG) ? layLog(scene, width, under + s.gap, s) : null;
  const table = hidden.includes(TABLE) ? [] : numbers;
  const last = log === null ? foot(table, bottom) : log.box.y + log.box.height;
  return {
    device: on,
    width,
    height: last + s.top,
    turn,
    left,
    heaps,
    strip,
    ...buttons,
    table: table.map((box) => {
      const { side } = s.table;
      const own = Math.min(side, box.width - APART);
      return {
        x: box.x + (box.width - own) / 2,
        y: box.y + (box.height - side) / 2,
        width: own,
        height: side,
      };
    }),
    log,
  };
}
