// The things in the cells of the flat panel of cells, worked out with no DOM: a thing's figures in
// the square of 100 by 100 a line's thing is drawn in — a line's own where its set draws the look,
// a letter as the letter, and a picture the set has no figure for yet as a blank tile —, the side a
// thing is drawn at, the square it takes in its cell, and its part, whose box is its cell's. The
// drawing lays each stamp scaled to its box.
import type { Sheet } from "../../kinds/cells/sheet.js";
import { type CellThing, thingPart } from "../../kinds/cells/things.js";
import { pictures, type Thing } from "../../kinds/line/things.js";
import { type Box, boxAround, type Point } from "../frame.js";
import { type Drawn, rect, words } from "../line/shapes.js";
import { MOST_THING, thingFigures } from "../line/thing.js";

/** Figures of a square of 100 by 100 that the drawing scales to a box, in a group of a look. */
export interface Stamp {
  /** The class of the look of the group. */
  readonly look: string;
  /** The square the figures are scaled to, on the stage. */
  readonly box: Box;
  readonly figures: readonly Drawn[];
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

const drawn: ReadonlySet<string> = new Set(pictures);

/**
 * A thing in a cell as a thing of a line, where a line draws its look: every look but a letter and
 * a picture a line's set has no figure for.
 */
export function asLineThing(thing: CellThing): Thing | undefined {
  if ("letter" in thing) return undefined;
  if ("picture" in thing && !drawn.has(thing.picture)) return undefined;
  return thing as Thing;
}

/**
 * The figures of a thing in a cell: a line's, the letter in the ink, or, for a picture with no
 * figure yet, a blank tile, so that the cell is seen to hold a thing.
 */
export function cellThingFigures(thing: CellThing): readonly Drawn[] {
  if ("letter" in thing) return [words("letter", 50, 53, 64, thing.letter)];
  const known = asLineThing(thing);
  return known === undefined ? [rect("undrawn", 14, 14, 72, 72, 16)] : thingFigures(known);
}

/** The stamp of each thing a cell holds, in reading order, at a side in the middle of its cell. */
export function thingStamps(sheet: Sheet, cells: readonly Box[], side: number): readonly Stamp[] {
  return [...(sheet.holds ?? [])]
    .sort(([a], [b]) => a - b)
    .flatMap(([cell, id]) => {
      const thing = sheet.things?.get(id);
      const box = cells[cell];
      return thing === undefined || box === undefined
        ? []
        : [{ look: "thing", box: inMiddle(box, side), figures: cellThingFigures(thing) }];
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
