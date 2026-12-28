// What the panels of things shared out and of heaps lay alike, with no DOM: things alike as discs in
// a grid that fills its box from the bottom, row by row, a box with its cells, a button with the move
// it makes, and a layout of either mode.
import type { HeapsMove } from "../../kinds/boxes/heaps.js";
import type { Option } from "../../kinds/boxes/scene.js";
import type { SpreadMove } from "../../kinds/boxes/spread.js";
import { type Device, reckon } from "../cards/picture.js";
import type { Box } from "../frame.js";
import { circle, type Drawn, rect, words } from "../line/shapes.js";
import type { LaidPill } from "../panel.js";

/** A box laid by its place from 1, with a cell for each thing it may hold, from the bottom left. */
export interface LaidHeap {
  readonly place: number;
  readonly box: Box;
  readonly cells: readonly Box[];
  /** The middle and the type of the number of things written in it; null where none is. */
  readonly count: { readonly x: number; readonly y: number; readonly size: number } | null;
}

/** A button laid, with the words on it and the move a tap makes. */
export interface LaidMove {
  readonly id: string;
  readonly box: Box;
  readonly face: string;
  readonly size: number;
  readonly move: SpreadMove | HeapsMove;
}

/** The panel of either mode. */
export interface UnitsLayout {
  readonly mode: "spread" | "heaps";
  readonly device: Device;
  readonly width: number;
  readonly height: number;
  /** The things not in a box yet, each at its cell from the top left; null where none are given. */
  readonly hand: { readonly box: Box; readonly cells: readonly Box[] } | null;
  /** Where the line stands that says how many things are laid; null beside a hand. */
  readonly line: { readonly box: Box; readonly size: number } | null;
  readonly heaps: readonly LaidHeap[];
  readonly buttons: readonly LaidMove[];
  readonly options: readonly LaidPill<Option>[];
  /** What no state changes: the frames, the names and the pills. */
  readonly figures: readonly Drawn[];
}

/** Half a pixel: what a pitch is rounded down to. */
const half = (n: number): number => Math.floor(n * 2) / 2;

/** A grid of cells: how many in a row, how many rows, and their pitch. */
export interface Grid {
  readonly across: number;
  readonly rows: number;
  readonly pitch: number;
}

/**
 * The grid of the largest cells, at most `most` wide, in which so many lie within a room; with
 * `across` given, so many in each row.
 */
export function gridIn(
  count: number,
  room: { readonly width: number; readonly height: number },
  most: number,
  across?: number,
): Grid {
  const least = 3;
  for (let pitch = half(most); pitch > least; pitch -= 0.5) {
    const fit = Math.floor(room.width / pitch);
    const row = across ?? fit;
    const rows = Math.ceil(count / Math.max(1, row));
    if (row >= 1 && row <= fit && rows * pitch <= room.height) return { across: row, rows, pitch };
  }
  const row = across ?? Math.max(1, Math.floor(room.width / least));
  return { across: row, rows: Math.ceil(count / row), pitch: least };
}

/** The cells of a grid from its left: row by row up from a foot, or down from a top. */
export function cellsOf(
  count: number,
  { across, pitch }: Grid,
  at: { readonly x: number } & ({ readonly foot: number } | { readonly top: number }),
): Box[] {
  return Array.from({ length: count }, (_, i): Box => {
    const row = Math.floor(i / across);
    const y = "foot" in at ? at.foot - (row + 1) * pitch : at.top + row * pitch;
    return { x: at.x + (i % across) * pitch, y, width: pitch, height: pitch };
  });
}

/** A thing in its cell: laid, faded as a showing lays it, gone from the hand, or lacking. */
export type UnitLook = "unit" | "unit faded" | "unit gone" | "unit asked";

export const unit = (look: UnitLook, cell: Box): Drawn => {
  // A disc keeps a gap to its neighbours, of a pixel at least, and its ring inside its cell.
  const r = Math.max(1, cell.width * 0.42);
  return circle(look, cell.x + cell.width / 2, cell.y + cell.height / 2, r);
};

/** A box's frame, and a name in its head where it has one, smaller where it would pass the box. */
export function frameOf(box: Box, name: string | null, head: number, size: number): Drawn[] {
  const frame = rect("tray", box.x, box.y, box.width, box.height, 6);
  if (name === null) return [frame];
  const type = Math.min(size, (box.width - 4) / Math.max(1, reckon(name)));
  return [frame, words("box-name", box.x + box.width / 2, box.y + head / 2 + 2, type, name)];
}

/** Boxes in a line about the panel's middle: where each stands. */
export function inLine(
  count: number,
  width: number,
  box: { readonly width: number; readonly gap: number },
): number[] {
  const all = count * box.width + (count - 1) * box.gap;
  return Array.from({ length: count }, (_, i) => (width - all) / 2 + i * (box.width + box.gap));
}
