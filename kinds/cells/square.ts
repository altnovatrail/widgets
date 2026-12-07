// What a square to fill adds to the sheet: the cell asked, the "?" of "what goes here?", an empty
// cell that a statement asks about; and frames of a sum, each a run of cells in one row or one
// column that a dashed line goes round, with what their numbers add up to, on a sheet whose things
// are cards of numbers. No move changes either: the box's fills fill the cells the sheet leaves
// empty, the "?" among them, and the goal of a latin square reads both.
import { array, integer, object, pointer, string } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import { idPattern, maxIdLength } from "../line/things.js";
import type { Schema } from "./operation.js";
import type { CellThing } from "./things.js";

/** A frame of a sum: its ID, its cells by index in reading order, and what they add up to. */
export interface Frame {
  readonly id: string;
  readonly cells: readonly number[];
  readonly sum: number;
}

/** The greatest sum of a frame: three figures, which the frame's corner writes small. */
export const maxSum = 999;

/** The part of a frame on the widget, which a step of a derivation names the frame by. */
export const framePart = (id: string): string => `frame-${id}`;

/** The number a thing shows where it is a card of a number; undefined for any other look. */
export const cardOf = (thing: CellThing | undefined): number | undefined =>
  thing !== undefined && "card" in thing ? thing.card : undefined;

const isNoCard = (thing: CellThing): boolean => cardOf(thing) === undefined;

/** What the reading of a square's members takes of the sheet read so far. */
export interface SquareSheet {
  readonly cols: number;
  readonly holes: ReadonlySet<number>;
  /** The things and the cells that hold them, or undefined where they did not read. */
  readonly things?: ReadonlyMap<string, CellThing> | undefined;
  readonly holds?: ReadonlyMap<number, string> | undefined;
  /** A cell of the sheet by its name, as the sheet reads one, its error added. */
  cellOf(value: unknown, path: string): number | undefined;
}

/** The cell asked, the "?": an empty cell, no hole; undefined with its error added. */
function readAsked(
  sheet: SquareSheet,
  value: unknown,
  path: string,
  errors: SceneError[],
): number | undefined {
  const cell = sheet.cellOf(value, path);
  if (cell === undefined) return undefined;
  if (sheet.holes.has(cell) || sheet.holds?.has(cell) === true) {
    errors.push({ path, message: 'the "?" stands on an empty cell: no hole, and no thing there' });
    return undefined;
  }
  return cell;
}

/** Whether cells in ascending order are a run in one row or one column, each beside the next. */
function isRun(cells: readonly number[], cols: number): boolean {
  const [first, second] = cells as [number, number];
  const step = second - first;
  const last = cells[cells.length - 1] as number;
  const across = step === 1 && Math.floor(first / cols) === Math.floor(last / cols);
  return (across || step === cols) && cells.every((cell, i) => cell === first + i * step);
}

/** A frame's cells, in reading order, or undefined with their errors added. */
function readFrameCells(
  sheet: SquareSheet,
  value: unknown,
  path: string,
  errors: SceneError[],
  framed: ReadonlySet<number>,
): number[] | undefined {
  const before = errors.length;
  const cells: number[] = [];
  array(value, path, errors, 2)?.forEach((item, i) => {
    const at = pointer(path, i);
    const cell = sheet.cellOf(item, at);
    if (cell === undefined) return;
    if (sheet.holes.has(cell)) errors.push({ path: at, message: "a frame over a hole" });
    else if (cells.includes(cell)) errors.push({ path: at, message: "a cell named twice" });
    else if (framed.has(cell)) errors.push({ path: at, message: "a cell in two frames" });
    cells.push(cell);
  });
  if (errors.length > before || cells.length < 2) return undefined;
  cells.sort((a, b) => a - b);
  if (!isRun(cells, sheet.cols)) {
    errors.push({ path, message: "cells in one row or one column, each beside the next" });
    return undefined;
  }
  return cells;
}

/** The frames of a sum, or undefined with their errors added. */
function readFrames(
  sheet: SquareSheet,
  value: unknown,
  path: string,
  errors: SceneError[],
): Frame[] | undefined {
  const before = errors.length;
  const frames: Frame[] = [];
  const framed = new Set<number>();
  array(value, path, errors, 1)?.forEach((item, i) => {
    const at = pointer(path, i);
    const o = object(item, at, errors, ["id", "cells", "sum"]);
    if (o === undefined) return;
    const idPath = pointer(at, "id");
    const id = string(o.id, idPath, errors, idPattern, "an ID, kebab-case");
    if (id !== undefined && id.length > maxIdLength) {
      errors.push({ path: idPath, message: `an ID of at most ${maxIdLength} characters` });
    } else if (id !== undefined && frames.some((frame) => frame.id === id)) {
      errors.push({ path: idPath, message: "a frame named twice" });
    }
    const cells = readFrameCells(sheet, o.cells, pointer(at, "cells"), errors, framed);
    const sum = integer(o.sum, pointer(at, "sum"), errors, 1, maxSum);
    if (id === undefined || cells === undefined || sum === undefined) return;
    for (const cell of cells) framed.add(cell);
    frames.push({ id, cells, sum });
  });
  // A frame adds numbers up: where the things read, each is a card of one.
  const things = sheet.things;
  if (things !== undefined && (things.size === 0 || [...things.values()].some(isNoCard))) {
    errors.push({ path, message: "frames on a sheet whose things are all cards of numbers" });
  }
  return errors.length > before ? undefined : frames;
}

/**
 * The cell asked and the frames of a sheet, each left out where the scene names none, or undefined
 * with their errors added.
 */
export function readSquare(
  sheet: SquareSheet,
  asked: unknown,
  frames: unknown,
  path: string,
  errors: SceneError[],
): { readonly asked?: number; readonly frames?: readonly Frame[] } | undefined {
  const before = errors.length;
  const cell =
    asked === undefined ? undefined : readAsked(sheet, asked, pointer(path, "asked"), errors);
  const read =
    frames === undefined ? undefined : readFrames(sheet, frames, pointer(path, "frames"), errors);
  if (errors.length > before) return undefined;
  return {
    ...(cell === undefined ? {} : { asked: cell }),
    ...(read === undefined ? {} : { frames: read }),
  };
}

/** The members of the sheet that a square to fill makes, as parts of the kind's schema. */
export function squareSchema(): Readonly<Record<string, Schema>> {
  return {
    asked: {
      description:
        'The cell asked, the "?" of "what goes here?": an empty cell, no hole, which holds no thing. No move changes it.',
      $ref: "#/$defs/cell",
    },
    frames: {
      description:
        "Frames of a sum, on a sheet whose things are all cards of numbers: each a dashed line round a run of cells whose numbers add up to its sum; no cell in two frames. No move changes them.",
      type: "array",
      items: {
        description: 'A frame, its part "frame-<id>".',
        type: "object",
        properties: {
          id: {
            description: `The frame's ID, kebab-case, at most ${maxIdLength} characters, each once on the sheet.`,
            type: "string",
            pattern: idPattern.source,
            maxLength: maxIdLength,
          },
          cells: {
            description:
              "The frame's cells, two or more in one row or one column, each beside the next, none a hole.",
            type: "array",
            items: { description: "A cell of the frame.", $ref: "#/$defs/cell" },
            minItems: 2,
            uniqueItems: true,
          },
          sum: {
            description: "What the numbers in the frame's cells add up to.",
            type: "integer",
            minimum: 1,
            maximum: maxSum,
          },
        },
        required: ["id", "cells", "sum"],
        unevaluatedProperties: false,
      },
      minItems: 1,
    },
  };
}
