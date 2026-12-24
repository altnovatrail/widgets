// Gears in a chain: each place of the line a gear, each touching the next but where the statement
// leaves a gap, one of them the driver, which turns, its way given or not — the first gear turns
// clockwise; Mo turns gear D. Gears that touch turn opposite ways, so along the chain the gears turn
// with the driver and against it by turns, up to a gap; a gear that nothing turns stands still.
// The gears are a member of the line, read here; turn.ts holds the operation that marks each gear's
// way on the sheet and the goal that asks of the gears, ways.ts the supposition of every gear's way.
// What is read here is the line's alone and reaches no solver: a module of show handles reads the
// line.
import { array, integer, isObject, object, pointer, string } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import type { Schema } from "./operation.js";
import { type Color, colors, maxLetter } from "./things.js";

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
  /** How each gear looks, from the line's first place on; null where the scene gives no looks. */
  readonly looks: readonly Look[] | null;
}

/**
 * How a gear looks: its colour and the letter the statement names it by, in the lesson's language,
 * each where the scene gives it. The widget writes no letter of its own, so a gear with none is
 * named by its place's number.
 */
export interface Look {
  readonly color?: Color;
  readonly letter?: string;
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
  const o = object(value, path, errors, ["driver"], ["way", "apart", "looks"]);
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
  const looks =
    o.looks === undefined ? null : readLooks(o.looks, row, pointer(path, "looks"), errors);
  return driver === undefined || way === undefined || errors.length > before
    ? undefined
    : { driver, way, apart: apart.sort((a, b) => a - b), looks };
}

const isLetter = (value: unknown): value is string =>
  typeof value === "string" && /\S/.test(value) && [...value].length <= maxLetter;

/** The look of one gear, with its errors added. */
function readLook(value: unknown, path: string, errors: SceneError[]): Look {
  const o = object(value, path, errors, [], ["color", "letter"]);
  if (o === undefined) return {};
  if (o.color === undefined && o.letter === undefined) {
    errors.push({ path, message: "a colour, a letter or both" });
  }
  const color =
    o.color === undefined
      ? undefined
      : (string(o.color, pointer(path, "color"), errors, colors, `one of ${colors.join(", ")}`) as
          | Color
          | undefined);
  if (o.letter !== undefined && !isLetter(o.letter)) {
    errors.push({
      path: pointer(path, "letter"),
      message: `a letter of 1 to ${maxLetter} characters, not only spaces`,
    });
  }
  return {
    ...(color === undefined ? {} : { color }),
    ...(isLetter(o.letter) ? { letter: o.letter } : {}),
  };
}

/**
 * The looks of the gears, one for each place in order, or null with their errors added. Letters
 * stand on every gear or on none, each once: a gear with none is named by its place's number, and
 * a row of both, or a letter twice, would name two gears alike.
 */
function readLooks(
  value: unknown,
  row: Row,
  path: string,
  errors: SceneError[],
): readonly Look[] | null {
  const before = errors.length;
  const items = array(value, path, errors, 1);
  if (items === undefined) return null;
  if (items.length !== row.places) {
    errors.push({ path, message: `a look for each of the line's ${row.places} gears` });
  }
  const looks = items.map((item, i) => readLook(item, pointer(path, i), errors));
  const lettered = items.filter((item) => isObject(item) && item.letter !== undefined).length;
  if (lettered > 0 && lettered < items.length) {
    errors.push({ path, message: "a letter on every gear, or on none" });
  }
  const letters = looks.flatMap((look) => (look.letter === undefined ? [] : [look.letter.trim()]));
  if (new Set(letters).size < letters.length) {
    errors.push({ path, message: "each gear's letter once" });
  }
  return errors.length > before ? null : looks;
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
        looks: {
          description:
            "How each gear looks, one for each of the line's places, from its first place on, as the statement draws them; letters on every gear or on none, each letter once. Where left out, or where a gear has no letter, the widget names the gears by their places' numbers.",
          type: "array",
          items: {
            description: "How a gear looks: its colour, its letter, or both.",
            type: "object",
            properties: {
              color: { description: "The gear's colour.", enum: [...colors] },
              letter: {
                description: `The letter the statement names the gear by, in the lesson's language, as "A": 1 to ${maxLetter} characters, not only spaces; the widget lays it on the gear's hub.`,
                type: "string",
                minLength: 1,
                maxLength: maxLetter,
                pattern: "\\S",
              },
            },
            minProperties: 1,
            unevaluatedProperties: false,
          },
          minItems: 1,
          maxItems: maxPlaces,
          anyOf: [
            {
              description: "A letter on every gear.",
              items: {
                description: "A gear with its letter.",
                properties: {
                  color: { description: "Its colour." },
                  letter: { description: "Its letter." },
                },
                required: ["letter"],
                unevaluatedProperties: false,
              },
            },
            {
              description: "A letter on no gear.",
              items: {
                description: "A gear with no letter.",
                not: {
                  description: "One with a letter.",
                  properties: { letter: { description: "Its letter." } },
                  required: ["letter"],
                },
              },
            },
          ],
        },
      },
      required: ["driver"],
      unevaluatedProperties: false,
    },
    keys: [
      {
        description:
          "The places of the other gears that turn the same way as the one asked, each by its number, its part on the widget; none where none does. Or, of a goal of patterns on a line with no row of options, the first place that gives the thing asked, alone.",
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
