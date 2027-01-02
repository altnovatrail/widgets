// Where a log of moves lies, in CSS pixels, with no DOM: its title where it is a way's, its head,
// the room of its lines one under another, and its columns — the line's number, on jugs the move,
// and a number for each jug, or for each mover and the gap; on a river those on each bank and those
// aboard between them, of things the row and how many stand up, of a train how far its front has
// gone and how much of it is not off yet, or beside another how far each has and how much of the two
// is past the other, of a board the two wiped, the numbers left and their sum, of beads those changed
// and how many of each colour are left, and of riders told by their minutes who was aboard, for how
// long, and the minutes of all so far. Its room is the
// scene's alone, whatever is written in it, so that nothing under a finger moves as the log fills.
import { inMinutes } from "../../kinds/moves/boat.js";
import { columns, ridersOf } from "../../kinds/moves/parts.js";
import type { Told } from "../../kinds/moves/reading.js";
import type { Scene } from "../../kinds/moves/scene.js";
import { wrap } from "../cards/picture.js";
import type { Box } from "../frame.js";

export interface LogSizes {
  /** The height of the head and of a line. */
  readonly head: number;
  readonly row: number;
  /** The type of a number and of a line's own number. */
  readonly size: number;
  readonly small: number;
  /**
   * The width of the column of the lines' numbers, of the minutes', whose head is a word, and of the
   * times of a clock.
   */
  readonly index: number;
  readonly minutes: number;
  readonly clock: number;
  /** A jug's sign, and the arrow between the two of a move. */
  readonly sign: number;
  readonly arrow: number;
  /** A mover's picture in the head. */
  readonly picture: number;
  /** The widest the log is laid, and the room between two. */
  readonly widest: number;
  readonly between: number;
  /** A title's line and its type. */
  readonly title: number;
  readonly titleSize: number;
}

export interface LaidColumn {
  /** The column, as the kind's parts name it. */
  readonly id: string;
  /** Its middle and its width. */
  readonly x: number;
  readonly width: number;
}

export interface LaidLog {
  /** The way's ID whose log it is; none for the scene's own. */
  readonly way: string | null;
  readonly box: Box;
  /** The title's lines, each at its middle height. */
  readonly title: readonly { readonly text: string; readonly y: number }[];
  /** The table under the title. */
  readonly table: Box;
  readonly head: Box;
  readonly rows: readonly Box[];
  /** The column of the lines' numbers: its middle and its width. */
  readonly index: Omit<LaidColumn, "id">;
  /** The middle of the column of the moves; none on a road. */
  readonly move: number | null;
  readonly columns: readonly LaidColumn[];
}

/** The most lines a way's title takes. */
const TITLE_LINES = 2;

/** The title of a way in at most two lines, the last as long as what is left. */
function titleLines(label: string, width: number, size: number): string[] {
  const lines = wrap(label, width, size);
  if (lines.length <= TITLE_LINES) return lines;
  return [lines[0] as string, lines.slice(1).join(" ")];
}

/** How wide the column of the moves is: two signs and the arrow between them. */
const moveWidth = (s: LogSizes): number => 2 * s.sign + s.arrow + 4;

/** A width shared out. */
function shared(shares: readonly number[], width: number): number[] {
  const all = shares.reduce((sum, n) => sum + n, 0);
  return shares.map((share) => (width * share) / all);
}

/**
 * How wide each column is within a width: as wide as any other, but on a river by the riders it may
 * have to hold, the arrow beside those aboard, of things all but the number to the row, of a board
 * the most to the numbers left, or to two and their sum where so many more are added to it, on a
 * road that draws the gap more to it, and of beads to those changed.
 */
function columnWidths(scene: Scene, ids: readonly string[], width: number, s: LogSizes): number[] {
  if (scene.mode === "things") {
    const number = s.sign + 10;
    return [width - number, number];
  }
  if (scene.mode === "road" && scene.gap) return shared([1, 1, 1.6], width);
  if (scene.mode === "board") {
    if (scene.sum !== null) return shared(ids.length === 2 ? [2.7, 1] : [3, 2.8, 1], width);
    return shared(ids.length === 2 ? [2, 1] : [2, 3.2, 1.2], width);
  }
  // The two that went and those that came, over two small ones alone where two ways stand together.
  if (scene.mode === "counters") {
    return shared([scene.ways === null ? 2.4 : 1.5, 1, 1, 1], width);
  }
  if (scene.mode === "boat" && inMinutes(scene.boat)) {
    return shared([1.3 + 0.5 * scene.boat.seats, 1, 1.2], width);
  }
  if (scene.mode !== "boat" || ids.length === 1) return ids.map(() => width / ids.length);
  const riders = Math.max(2, ridersOf(scene).length);
  return shared([riders, Math.max(2, scene.boat.seats) + 1, riders], width);
}

/** The column of the lines' numbers: wider where they are told in time, and for times of day. */
function indexWidth(scene: Scene, s: LogSizes): number {
  if (scene.mode === "road" && scene.clock !== null) return s.clock;
  return scene.mode === "road" || scene.mode === "train" ? s.minutes : s.index;
}

/** A log laid from a top left within a width, with room for as many lines. */
export function layLog(
  scene: Scene,
  way: Pick<Told<unknown, unknown>, "id" | "label"> | null,
  at: { readonly x: number; readonly y: number; readonly width: number },
  lines: number,
  s: LogSizes,
): LaidLog {
  const texts = way === null ? [] : titleLines(way.label, at.width - 4, s.titleSize);
  const titleHeight = way === null ? 0 : TITLE_LINES * s.title + 4;
  const top = at.y + titleHeight;
  const jugs = scene.mode === "jugs";
  const index = indexWidth(scene, s);
  const left = at.x + index + (jugs ? moveWidth(s) : 0);
  const ids = columns(scene);
  const widths = columnWidths(scene, ids, at.x + at.width - left, s);
  let x = left;
  const table: Box = { x: at.x, y: top, width: at.width, height: s.head + lines * s.row };
  return {
    way: way?.id ?? null,
    box: { x: at.x, y: at.y, width: at.width, height: titleHeight + table.height },
    title: texts.map((text, i) => ({
      text,
      y: at.y + (TITLE_LINES - texts.length) * s.title + (i + 0.5) * s.title,
    })),
    table,
    head: { x: at.x, y: top, width: at.width, height: s.head },
    rows: Array.from(
      { length: lines },
      (_, i): Box => ({
        x: at.x,
        y: top + s.head + i * s.row,
        width: at.width,
        height: s.row,
      }),
    ),
    index: { x: at.x + index / 2, width: index },
    move: jugs ? at.x + index + moveWidth(s) / 2 : null,
    columns: ids.map((id, i) => {
      const width = widths[i] as number;
      x += width;
      return { id, x: x - width / 2, width };
    }),
  };
}

/** The box of a number of a line: its column's width in the line. */
export const cellBox = (row: Box, column: LaidColumn): Box => ({
  x: column.x - column.width / 2,
  y: row.y,
  width: column.width,
  height: row.height,
});

/** The boxes of the two signs of a move in a line, the one it goes from first. */
export function signBoxes(row: Box, middle: number, s: LogSizes): readonly [Box, Box] {
  const y = row.y + (row.height - s.sign) / 2;
  const box = (x: number): Box => ({ x, y, width: s.sign, height: s.sign });
  return [box(middle - s.arrow / 2 - s.sign), box(middle + s.arrow / 2)];
}
