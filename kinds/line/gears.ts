// Gears in a chain: each place of the line a gear, each touching the next but where the statement
// leaves a gap, one of them the driver, which turns, its way given or not — the first gear turns
// clockwise; Mo turns gear D. Gears that touch turn opposite ways, so along the chain the gears turn
// with the driver and against it by turns, up to a gap; a gear that nothing turns stands still.
// The gears are a member of the line, read here; turn.ts holds the operation that marks each gear's
// way on the sheet and the goal that asks of the gears. What is read here is the line's alone and
// reaches no solver: a module of show handles reads the line.
import { array, integer, object, pointer, string } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import type { Schema } from "./operation.js";

/** The ways a gear turns, or stands still where nothing turns it. */
export const ways = ["clockwise", "anticlockwise", "still"] as const;
export type Way = (typeof ways)[number];

/** The ways a driver turns. */
const driven = ["clockwise", "anticlockwise"] as const;
export type Driven = (typeof driven)[number];

/** The gears of a line, as its scene gives them. */
export interface Gears {
  /** The place of the gear that turns the others. */
  readonly driver: number;
  /** The way the driver turns, null where the statement does not tell it. */
  readonly way: Driven | null;
  /** The places whose gear does not touch the next, in ascending order. */
  readonly apart: readonly number[];
}

/** What the gears read of their line: its places and whether it is a ring. */
export interface Row {
  readonly places: number;
  readonly first: number;
  readonly closed: boolean;
}

/** The way opposite to a gear's that touches it. */
export const opposite = (way: Driven): Driven =>
  way === "clockwise" ? "anticlockwise" : "clockwise";

/** The gears of a line, or undefined with their errors added: on an open line only. */
export function readGears(
  value: unknown,
  row: Row,
  path: string,
  errors: SceneError[],
): Gears | undefined {
  const before = errors.length;
  const o = object(value, path, errors, ["driver"], ["way", "apart"]);
  if (row.closed) {
    errors.push({ path, message: "gears in a chain on an open line, never a ring" });
  }
  if (o === undefined) return undefined;
  const last = row.first + row.places - 1;
  const driver = integer(o.driver, pointer(path, "driver"), errors, row.first, last);
  const way =
    o.way === undefined
      ? null
      : (string(
          o.way,
          pointer(path, "way"),
          errors,
          driven,
          "clockwise or anticlockwise: the way the driver turns",
        ) as Driven | undefined);
  const apart: number[] = [];
  const items = o.apart === undefined ? [] : array(o.apart, pointer(path, "apart"), errors, 1);
  items?.forEach((item, i) => {
    const at = pointer(pointer(path, "apart"), i);
    const place = integer(item, at, errors, row.first, last - 1);
    if (place !== undefined && apart.includes(place)) {
      errors.push({ path: at, message: "a place named twice" });
    } else if (place !== undefined) {
      apart.push(place);
    }
  });
  return driver === undefined || way === undefined || errors.length > before
    ? undefined
    : { driver, way, apart: apart.sort((a, b) => a - b) };
}

/**
 * How each gear turns, by its place, the places in order: 1 with the driver, -1 against it, 0
 * still. From the driver each gear the next touches turns the other way, up to a gap, past which
 * nothing turns.
 */
export function turnsOf(row: Row, gears: Gears): ReadonlyMap<number, -1 | 0 | 1> {
  const last = row.first + row.places - 1;
  const apart = new Set(gears.apart);
  const turns = new Map<number, -1 | 0 | 1>();
  for (let place = row.first; place <= last; place++) turns.set(place, 0);
  turns.set(gears.driver, 1);
  for (let place = gears.driver + 1; place <= last && !apart.has(place - 1); place++) {
    turns.set(place, turns.get(place - 1) === 1 ? -1 : 1);
  }
  for (let place = gears.driver - 1; place >= row.first && !apart.has(place); place--) {
    turns.set(place, turns.get(place + 1) === 1 ? -1 : 1);
  }
  return turns;
}

/** The part of a way on the widget, the answer to which way a gear turns: "way-still". */
export const wayPart = (way: Way): string => `way-${way}`;

/** The parts of the kind's schema that gears make: the line's member and the forms of a key. */
export function gearsSchema(maxPlaces: number): {
  readonly member: Schema;
  readonly keys: readonly Schema[];
} {
  return {
    member: {
      description:
        "The gears of the line, on an open line: a gear on each place, each touching the next but where the statement leaves a gap, one of them the driver, which turns the others. Gears that touch turn opposite ways, and a gear that nothing turns stands still.",
      type: "object",
      properties: {
        driver: { description: "The place of the gear that turns.", $ref: "#/$defs/place" },
        way: {
          description: "The way the driver turns; not told where left out, as Mo turns gear D.",
          type: "string",
          enum: [...driven],
        },
        apart: {
          description:
            "The places whose gear does not touch the next one, each once, never the last place: a gear in the row with a gap before it, or standing apart.",
          type: "array",
          items: { description: "A place, by its number.", $ref: "#/$defs/place" },
          minItems: 1,
          maxItems: maxPlaces - 1,
          uniqueItems: true,
        },
      },
      required: ["driver"],
      unevaluatedProperties: false,
    },
    keys: [
      {
        description:
          "The places of the other gears that turn the same way as the one asked, each by its number, its part on the widget; none where none does.",
        type: "array",
        items: {
          description: "A place's part, its number.",
          type: "string",
          pattern: "^(0|[1-9][0-9]*)$",
        },
        maxItems: maxPlaces - 1,
        uniqueItems: true,
      },
      {
        description: "The part of the way the gear asked turns, the one ID of the key.",
        type: "array",
        items: {
          description: 'A way\'s part, "way-<way>".',
          type: "string",
          enum: ways.map(wayPart),
        },
        minItems: 1,
        maxItems: 1,
      },
    ],
  };
}
