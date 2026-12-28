// Where the panel of moves lays a board of numbers, in CSS pixels, from the scene and the width: a
// tile for each number at first, all in one line on the board, each of which keeps its place
// whatever is wiped.
import type { BoardScene } from "../../kinds/moves/scene.js";
import type { Box } from "../frame.js";

/** The sizes of a board, in CSS px. */
export interface BoardSizes {
  /** The largest tile, the room between two and the board's edge round them. */
  readonly tile: number;
  readonly gap: number;
  readonly pad: number;
  /** The type of a number. */
  readonly size: number;
}

export interface LaidBoard {
  readonly box: Box;
  readonly tiles: readonly Box[];
}

/** The board from a top, in the middle of the width. */
export function layBoard(
  { numbers }: BoardScene,
  width: number,
  top: number,
  edge: number,
  s: BoardSizes,
): { laid: LaidBoard; bottom: number } {
  const between = (numbers.length - 1) * s.gap;
  const room = width - 2 * edge - 2 * s.pad - 2;
  const side = Math.min(s.tile, (room - between) / numbers.length);
  const all = numbers.length * side + between;
  const left = (width - all) / 2;
  const box = { x: left - s.pad, y: top, width: all + 2 * s.pad, height: side + 2 * s.pad };
  const tiles = numbers.map((_, i) => ({
    x: left + i * (side + s.gap),
    y: top + s.pad,
    width: side,
    height: side,
  }));
  return { laid: { box, tiles }, bottom: top + box.height };
}
