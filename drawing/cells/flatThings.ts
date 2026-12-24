// The things in the cells of the flat panel of cells, worked out with no DOM: a thing's figures in
// the square of 100 by 100 a line's thing is drawn in — a line's own, or a letter as the letter —,
// the side a thing is drawn at, the square it takes in its cell, and its part, whose box is its
// cell's. The drawing lays each stamp scaled to its box.
import type { Sheet } from "../../kinds/cells/sheet.js";
import { type CellThing, thingPart } from "../../kinds/cells/things.js";
import { type Box, boxAround, type Point } from "../frame.js";
import { type Drawn, words } from "../line/shapes.js";
import { MOST_THING, thingFigures } from "../line/thing.js";

/** Figures of a square of 100 by 100 that the drawing scales to a box, in a group of a look. */
export interface Stamp {
  /** The class of the look of the group. */
  readonly look: string;
  /** The square the figures are scaled to, on the stage. */
  readonly box: Box;
  readonly figures: readonly Drawn[];
  /**
   * A transform of the square of 100 by 100 within the box, for figures whose points cannot be
   * turned one by one: a letter, a text, mirrored and turned so.
   */
  readonly within?: string;
}

/** How far a thing keeps from each side of its cell, in CSS px. */
export const THING_INSET = 4;

/** The side a thing is drawn at in a cell of a side: 8 CSS px less, at most a line's largest. */
export const thingSide = (side: number): number =>
  Math.max(0, Math.min(MOST_THING, side - 2 * THING_INSET));

/** The square of a side in the middle of a box. */
export function inMiddle(box: Box, side: number): Box {
  return {
    x: box.x + (box.width - side) / 2,
    y: box.y + (box.height - side) / 2,
    width: side,
    height: side,
  };
}

/** The figures of a thing in a cell: a line's, or the letter in the ink. */
export function cellThingFigures(thing: CellThing): readonly Drawn[] {
  if ("letter" in thing) return [words("letter", 50, 53, 64, thing.letter)];
  return thingFigures(thing);
}

/**
 * What a thing takes of its cell once a walker that faces a way stands there: how far it lies in
 * from the cell's upper left corner, in CSS px, and the share of the cell's side it is drawn at.
 */
export const CORNERED = { inset: 2, share: 0.46 } as const;

/** The square of a thing in its cell's upper left corner, across from the walker's own. */
function cornered(cell: Box): Box {
  const side = Math.round(cell.width * CORNERED.share);
  return { x: cell.x + CORNERED.inset, y: cell.y + CORNERED.inset, width: side, height: side };
}

/** The box a share of the way from one to another. */
export const between = (from: Box, to: Box, share: number): Box => ({
  x: from.x + (to.x - from.x) * share,
  y: from.y + (to.y - from.y) * share,
  width: from.width + (to.width - from.width) * share,
  height: from.height + (to.height - from.height) * share,
});

/**
 * The stamp of each thing a cell holds, in reading order, at a side in the middle of its cell. A
 * cell a walker shares with its thing, `under` by the cell's index, has the thing so far on its way
 * from there to the cell's corner, 1 in the corner.
 */
export function thingStamps(
  sheet: Sheet,
  cells: readonly Box[],
  side: number,
  under: ReadonlyMap<number, number> = new Map(),
): readonly Stamp[] {
  return [...(sheet.holds ?? [])]
    .sort(([a], [b]) => a - b)
    .flatMap(([cell, id]) => {
      const thing = sheet.things?.get(id);
      const box = cells[cell];
      return thing === undefined || box === undefined
        ? []
        : [
            {
              look: "thing",
              box: between(inMiddle(box, side), cornered(box), under.get(cell) ?? 0),
              figures: cellThingFigures(thing),
            },
          ];
    });
}

/** The corners of a box, round from its top left. */
const corners = (b: Box): readonly Point[] => [
  { x: b.x, y: b.y },
  { x: b.x + b.width, y: b.y },
  { x: b.x + b.width, y: b.y + b.height },
  { x: b.x, y: b.y + b.height },
];

/** A thing of the sheet where it lies: its ID, how it looks, and the cells that hold it, in reading order. */
export interface LaidThing {
  readonly id: string;
  readonly part: string;
  readonly thing: CellThing;
  readonly cells: readonly number[];
  /** The box round its cells: its one cell's, as a rule. */
  readonly box: Box;
  /** Its cells' squares, where it lies on more than one: the shape a mark is read against. */
  readonly outline?: readonly (readonly Point[])[];
}

/**
 * The things the sheet's cells hold, each once, in the order of the first cell that holds it: a
 * thing and its cell are one place, so its box is its cell's; one that lies on several cells takes
 * the box round them and their squares as its outline.
 */
export function laidThings(sheet: Sheet, cells: readonly Box[]): readonly LaidThing[] {
  const by = new Map<string, number[]>();
  for (const [cell, id] of [...(sheet.holds ?? [])].sort(([a], [b]) => a - b)) {
    by.set(id, [...(by.get(id) ?? []), cell]);
  }
  return [...by].flatMap(([id, at]) => {
    const thing = sheet.things?.get(id);
    const boxes = at.flatMap((cell) => (cells[cell] === undefined ? [] : [cells[cell]]));
    if (thing === undefined || boxes.length === 0) return [];
    const laid = { id, part: thingPart(id), thing, cells: at };
    return boxes.length === 1
      ? [{ ...laid, box: boxes[0] as Box }]
      : [{ ...laid, box: boxAround(boxes.flatMap(corners), 0), outline: boxes.map(corners) }];
  });
}
