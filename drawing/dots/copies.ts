// The line of copies of the panel of dots, worked out with no DOM from the layout and the copies a
// state keeps: the empty copy first, a tap on which keeps, then each copy kept, the small ones
// first — by how many pieces, then by their pieces from the left —, whatever order they were kept
// in, so that the line reads as the count in order. A copy is the drawing again, small, with its
// pieces shaded; it keeps its size however many are kept, and a line that is full goes on under
// itself, so the panel grows by a line and moves nothing above it.

import { byPieces, type Copy, copyPart, newCopyPart } from "../../kinds/dots/copies.js";
import type { Box, Point } from "../frame.js";
import { type Drawn, path, rect } from "../line/shapes.js";
import { type CopiesRoom, type Layout, pathOf } from "./layout.js";

/** How far the drawing of a copy keeps from the copy's sides, and the corners of a copy. */
export const COPY_INSET = 4;
export const COPY_CORNER = 4;

/** The order of the copies along their line: the fewer pieces first, then by their pieces. */
export const bySize = (a: Copy, b: Copy): number => a.length - b.length || byPieces(a, b);

/** A place of the line: the empty copy, whose pieces are null, or a copy kept. */
export interface LaidCopy {
  readonly id: string;
  readonly copy: Copy | null;
  readonly box: Box;
}

export interface CopiesLaid {
  /** The places in their order along the line, the empty copy first. */
  readonly places: readonly LaidCopy[];
  /** How many lines they take, one at least, and how much the lines past the first add to the panel's height. */
  readonly lines: number;
  readonly grows: number;
  /** The box round the lines, as wide as a full line. */
  readonly box: Box;
  /** Each place's frame, the pieces a copy shades and the drawing's lines, a place after another. */
  readonly figures: readonly Drawn[];
}

/** The box of a place of the line, by its index from the first. */
const placeBox = (room: CopiesRoom, index: number): Box => ({
  x: room.x + (index % room.across) * room.pitch,
  y: room.y + Math.floor(index / room.across) * room.line,
  ...room.size,
});

/**
 * The line of copies a state keeps, laid in the room the layout gives it; null where the scene
 * keeps none. A piece the drawing lacks shades nothing.
 */
export function copiesLaid(l: Layout, kept: readonly Copy[]): CopiesLaid | null {
  return l.copies === null ? null : placesLaid(l, l.copies, [null, ...[...kept].sort(bySize)]);
}

/**
 * Copies laid along a line in a room, in the order given, the empty copy as null; null where the
 * scene draws no point. A look beside a copy's own names the solver's copies, `shown`.
 */
export function placesLaid(
  l: Layout,
  room: CopiesRoom,
  copies: readonly (Copy | null)[],
  look = "",
): CopiesLaid | null {
  const { drawn } = l;
  if (drawn === null) return null;
  const own = look === "" ? "" : ` ${look}`;
  const places: LaidCopy[] = copies.map((copy, index) => ({
    id: copy === null ? newCopyPart : copyPart(copy),
    copy,
    box: placeBox(room, index),
  }));
  const lines = Math.ceil(places.length / room.across);
  const inner = {
    width: room.size.width - 2 * COPY_INSET,
    height: room.size.height - 2 * COPY_INSET,
  };
  // A drawing of one line across or down has no height or no width, and is scaled by the other.
  const scale = Math.min(
    drawn.width === 0 ? Number.POSITIVE_INFINITY : inner.width / drawn.width,
    drawn.height === 0 ? Number.POSITIVE_INFINITY : inner.height / drawn.height,
  );
  const figures = places.flatMap(({ copy, box }): Drawn[] => {
    const left = box.x + (box.width - drawn.width * scale) / 2;
    const top = box.y + (box.height - drawn.height * scale) / 2;
    const small = (p: Point): Point => ({
      x: left + (p.x - drawn.x) * scale,
      y: top + (p.y - drawn.y) * scale,
    });
    const shaded = l.pieces.filter((piece) => copy?.includes(piece.number));
    return [
      rect(
        copy === null ? "copy empty" : `copy${own}`,
        box.x,
        box.y,
        box.width,
        box.height,
        COPY_CORNER,
      ),
      ...(shaded.length === 0
        ? []
        : [
            path(
              `copy-shade${own}`,
              shaded.map((piece) => pathOf(piece.shape.map(small), true)).join(" "),
            ),
          ]),
      path("copy-line", l.lines.map((line) => pathOf(line.map(small), false)).join(" ")),
    ];
  });
  return {
    places,
    lines,
    grows: (lines - 1) * room.line,
    box: {
      x: room.x,
      y: room.y,
      width: (room.across - 1) * room.pitch + room.size.width,
      height: (lines - 1) * room.line + room.size.height,
    },
    figures,
  };
}
