// The goals of one part of a sheet that walls or holes part: the largest part, and how many parts
// touch the part a thing lies in. A part is what the cut reads it to be, the cells joined across
// sides that no cut, wall or hole parts, so a sheet whose walls are a statement's thick lines has
// its parts as the statement draws them. No move changes the walls, so the parts are read once,
// off the scene; a scene that cuts is refused, since a cut only parts more and the key would be
// the sheet uncut or cut all over, whatever the statement asks; a cut that is a sketch stands
// beside them, since no goal reads it. A part's letter is a thing in one of its cells.
import { object, pointer } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import { cutSketched, type Parts, partsOf } from "./cut.js";
import type { Goal } from "./operation.js";
import { placeOf, thingId } from "./position.js";
import type { Sheet } from "./sheet.js";

/**
 * Adds an error where the scene allows a cut, which would change the parts the goal reads; a
 * sketch changes none of them.
 */
function noCut(operations: ReadonlyMap<string, unknown>, path: string, errors: SceneError[]): void {
  if (operations.has("cut") && !cutSketched(operations)) {
    errors.push({
      path,
      message:
        "the scene allows the operation cut: the goal reads the parts the sheet's walls and holes make, which no move changes",
    });
  }
}

/** The parts of the sheet with no cut. */
const sheetParts = (sheet: Sheet): Parts => partsOf(sheet, new Set());

export interface LargestOptions {
  /** The cells of the largest part. */
  readonly cells: number;
}

/** The largest part; the key is the cells it has. */
export const largestPart: Goal<LargestOptions> = {
  name: "largest_part",
  schema: {
    description:
      "Met by every state; the key is the cells of the largest part, a part the cells joined across sides that no wall and no hole parts. The scene allows no operation cut.",
    type: "object",
    unevaluatedProperties: false,
  },
  read(value, sheet, path, errors, operations) {
    const before = errors.length;
    object(value, path, errors, []);
    noCut(operations, path, errors);
    return errors.length > before ? undefined : { cells: Math.max(...sheetParts(sheet).sizes) };
  },
  meets: () => true,
  asks: (_sheet, goal) => ({ key: "max", measure: () => goal.cells }),
};

export interface BesideOptions {
  /** How many other parts share a side with the part of the thing. */
  readonly count: number;
}

/**
 * How many other parts share a whole side with the part that holds the cell: a side between two
 * cells of two parts is a wall, so the parts across those sides are counted, each once;
 * parts that meet at a corner alone are not, nor is a hole.
 */
export function partsBesideCount(sheet: Sheet, parts: Parts, at: number): number {
  const { of } = parts;
  const part = of[at] as number;
  const beside = new Set<number>();
  of.forEach((p, cell) => {
    if (p !== part) return;
    const [row, col] = [Math.floor(cell / sheet.cols), cell % sheet.cols];
    const next = [
      col > 0 ? cell - 1 : -1,
      col < sheet.cols - 1 ? cell + 1 : -1,
      row > 0 ? cell - sheet.cols : -1,
      row < sheet.rows - 1 ? cell + sheet.cols : -1,
    ];
    for (const other of next) {
      const q = other < 0 ? -1 : (of[other] as number);
      if (q !== -1 && q !== part) beside.add(q);
    }
  });
  return beside.size;
}

/** The parts beside the part a thing lies in; the key is how many. */
export const partsBeside: Goal<BesideOptions> = {
  name: "parts_beside",
  schema: {
    description:
      "Met by every state; the key is how many other parts share a whole side with the part that holds the thing, each part counted once: parts that meet at a corner alone are not, and a hole is no part. The scene allows no operation cut.",
    type: "object",
    properties: {
      thing: thingId("The thing, a part's letter as a rule, which one cell holds."),
    },
    required: ["thing"],
    unevaluatedProperties: false,
  },
  read(value, sheet, path, errors, operations) {
    const before = errors.length;
    const o = object(value, path, errors, ["thing"]);
    const at =
      o === undefined ? undefined : placeOf(sheet, o.thing, pointer(path, "thing"), errors);
    noCut(operations, path, errors);
    return errors.length > before || at === undefined
      ? undefined
      : { count: partsBesideCount(sheet, sheetParts(sheet), at) };
  },
  meets: () => true,
  asks: (_sheet, goal) => ({ key: "max", measure: () => goal.count }),
};
