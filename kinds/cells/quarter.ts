// The quarters of a cell: the four triangles its two diagonals cut it into, each with a side of the
// cell and the cell's centre for its corners, named by the side it stands on — top, right, bottom,
// left. A sheet gives a colour to a quarter, or cuts one out, as a statement draws a square card of
// triangles or a figure of tangram pieces against the table; a piece of a tangram is quarters
// joined, so that it lies along the cell's lines and diagonals. Inside, a quarter is its cell's
// index times four and its side's place in that order, so the quarters keep the cells' reading order.
import { array, map, pointer, string } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import type { Schema } from "./operation.js";
import type { Color, Sheet } from "./sheet.js";

/** The sides of a cell a quarter stands on, in the order of its index: clockwise from the top. */
export const quarterSides = ["top", "right", "bottom", "left"] as const;

/** A quarter's name: its cell's, a colon, and the side it stands on, as B3:top. */
export const quarterPattern = /^[A-Z]([1-9]|1[0-9]|2[0-6]):(top|right|bottom|left)$/;

const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

/** A quarter on a grid: its row, its column and its side's index, counted from 0. */
export type Quarter = readonly [number, number, number];

/** A quarter's name read as its row, column and side, on any grid; undefined where it is none. */
export function quarterOf(name: string): Quarter | undefined {
  if (!quarterPattern.test(name)) return undefined;
  const [cell, side] = name.split(":") as [string, string];
  return [
    letters.indexOf(cell[0] as string),
    Number(cell.slice(1)) - 1,
    quarterSides.indexOf(side as (typeof quarterSides)[number]),
  ];
}

/** The index of a quarter of the sheet by its name, or undefined where it is none of the sheet's. */
export function quarterAt(sheet: Sheet, name: string): number | undefined {
  const quarter = quarterOf(name);
  if (quarter === undefined) return undefined;
  const [r, c, side] = quarter;
  return r < sheet.rows && c < sheet.cols ? (r * sheet.cols + c) * 4 + side : undefined;
}

/** The name of a quarter of the sheet by its index. */
export function quarterName(sheet: Sheet, index: number): string {
  const cell = Math.floor(index / 4);
  const r = Math.floor(cell / sheet.cols);
  return `${letters[r]}${(cell % sheet.cols) + 1}:${quarterSides[index % 4]}`;
}

/**
 * The quarters next to one across a side: the two of its own cell beside it, and the one of the
 * next cell across the cell's side it stands on, on any grid.
 */
export function quarterNeighbours([r, c, side]: Quarter): Quarter[] {
  const across: Quarter = [
    [r - 1, c, 2],
    [r, c + 1, 3],
    [r + 1, c, 0],
    [r, c - 1, 1],
  ][side] as unknown as Quarter;
  return [[r, c, (side + 1) % 4], [r, c, (side + 3) % 4], across];
}

/** The colour a quarter carries: its own, or its cell's; none where it carries none or is cut out. */
export function quarterColor(sheet: Sheet, quarter: number): Color | undefined {
  if (sheet.quarterHoles?.has(quarter) === true) return undefined;
  return sheet.quarterColors?.get(quarter) ?? sheet.marks.get(Math.floor(quarter / 4))?.color;
}

/** Whether a quarter is no paper: its cell is a hole, or the quarter is cut out. */
export const isQuarterHole = (sheet: Sheet, quarter: number): boolean =>
  sheet.holes.has(Math.floor(quarter / 4)) || sheet.quarterHoles?.has(quarter) === true;

/** The quarters' colours and the quarters cut out, as the sheet reads them. */
export interface SheetQuarters {
  readonly colors: ReadonlyMap<number, Color>;
  readonly holes: ReadonlySet<number>;
}

/**
 * The sheet's quarter_colors and quarter_holes: each a quarter of a cell of the sheet that is no
 * hole, named once; a coloured quarter on no cell that carries a colour of its own, which covers
 * its quarters already, and never cut out; a quarter cut out on no cell with a colour, and never
 * every quarter of a cell, which is a hole.
 */
export function readQuarters(
  bare: Sheet,
  colorsValue: unknown,
  holesValue: unknown,
  path: string,
  errors: SceneError[],
  colors: readonly string[],
): SheetQuarters {
  const own = (name: string, at: string): number | undefined => {
    const read = string(name, at, errors, quarterPattern, "a quarter's name, as B3:top");
    if (read === undefined) return undefined;
    const quarter = quarterAt(bare, read);
    const cell = quarter === undefined ? undefined : Math.floor(quarter / 4);
    if (quarter === undefined) {
      errors.push({
        path: at,
        message: `no quarter ${read} on a sheet of ${bare.rows} × ${bare.cols}`,
      });
    } else if (bare.holes.has(cell as number)) {
      errors.push({ path: at, message: "a quarter of a hole" });
    } else if (bare.marks.get(cell as number)?.color !== undefined) {
      errors.push({
        path: at,
        message:
          "a quarter of a cell that carries a colour: give the cell's colour by its quarters",
      });
    } else return quarter;
    return undefined;
  };

  const holes = new Set<number>();
  const holesPath = pointer(path, "quarter_holes");
  (holesValue === undefined ? [] : array(holesValue, holesPath, errors))?.forEach((item, i) => {
    const at = pointer(holesPath, i);
    const quarter = own(item as string, at);
    if (quarter === undefined) return;
    if (holes.has(quarter)) errors.push({ path: at, message: "a quarter cut out twice" });
    holes.add(quarter);
    const cell = quarter - (quarter % 4);
    if ([0, 1, 2, 3].every((side) => holes.has(cell + side))) {
      errors.push({ path: at, message: "every quarter of the cell cut out: the cell is a hole" });
    }
  });

  const colored = new Map<number, Color>();
  const colorsPath = pointer(path, "quarter_colors");
  const members = colorsValue === undefined ? {} : (map(colorsValue, colorsPath, errors) ?? {});
  for (const [name, item] of Object.entries(members)) {
    const at = pointer(colorsPath, name);
    const color = string(item, at, errors, colors, `one of ${colors.join(", ")}`);
    const quarter = own(name, at);
    if (quarter !== undefined && holes.has(quarter)) {
      errors.push({ path: at, message: "a colour on a quarter cut out" });
    } else if (quarter !== undefined && color !== undefined) colored.set(quarter, color as Color);
  }
  return { colors: colored, holes };
}

/** The sheet's members of quarters, and the definition of a quarter's name, for the kind's schema. */
export function quartersSchema(colors: readonly string[]): {
  readonly members: Readonly<Record<string, Schema>>;
  readonly defs: Readonly<Record<string, Schema>>;
} {
  return {
    members: {
      quarter_colors: {
        description:
          "The colours of quarters of cells, each by the quarter's name: a quarter of a cell that is no hole and carries no colour of its own, never one cut out; no move changes them.",
        type: "object",
        propertyNames: { $ref: "#/$defs/quarter" },
        additionalProperties: { description: "The quarter's colour.", enum: [...colors] },
      },
      quarter_holes: {
        description:
          "The quarters cut out, each a quarter of a cell that is no hole and carries no colour, never every quarter of a cell: no figure of quarters lies on one, and no colour.",
        type: "array",
        items: { description: "A quarter cut out.", $ref: "#/$defs/quarter" },
        uniqueItems: true,
      },
    },
    defs: {
      quarter: {
        description:
          "A quarter of a cell, one of the four triangles its diagonals cut it into, by the cell's name and the side of the cell it stands on, as B3:top.",
        type: "string",
        pattern: quarterPattern.source,
      },
    },
  };
}
