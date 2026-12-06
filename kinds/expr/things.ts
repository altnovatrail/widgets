// The things of a scene of rule cards or of a walk along arrows: each by an ID of its own, with how
// it looks, by the looks of line — a bead, a shape, a card with a number or a picture —; Pip's box
// of things by their IDs and, beside rule cards, strips, the rows a task's picture options draw,
// each a part named by its letter in the order of the box's strips.
import { array, isObject, pointer } from "../../cores/json.js";
import type { Json, SceneError } from "../../cores/kind.js";
import {
  idPattern,
  type Look,
  pictures as linePictures,
  lookForms,
  maxIdLength,
  readLook,
} from "../line/things.js";

/**
 * The pictures a thing may be: line's set, and the things the topic's rule cards and walks draw
 * that it lacks — a sun and a cloud, a log, a clover, a mushroom, a tulip and a sunflower, a piece
 * of cheese and a shoe —, which the drawing adds to line's set as it draws them.
 */
export const pictures = [
  ...linePictures,
  ...["sun", "cloud", "log", "clover", "mushroom", "tulip", "sunflower", "cheese", "shoe"],
] as const;
export type Picture = (typeof pictures)[number];

/** A thing as a scene describes it. */
export type Thing = Look<Picture>;

/** The most things a scene names. */
export const maxThings = 12;

/** The most things in a row of rule cards, at the start, on a card's right side or after a step. */
export const maxStart = 4;
export const maxTo = 3;
export const maxRow = 20;

/** The most items of Pip's box, things and strips together; the most things a learner puts from. */
export const maxBox = 8;
export const maxPut = 6;

/** A strip of Pip's box: the row a task's picture option draws, by its things' IDs. */
export type Strip = readonly string[];

/** An item of Pip's box: a thing by its ID, or a strip. */
export type Item = string | Strip;

/** The letters of the box's strips, in their order: its part "box-a" for the first. */
export const stripLetter = (index: number): string => String.fromCharCode(97 + index);

/** A thing's or a strip's part of Pip's box, by its ID or its letter: "box-blue", "box-a". */
export const boxPart = (name: string): string => `box-${name}`;

/** The things a scene names, by their IDs, or undefined with their errors added. */
export function readThings(
  value: unknown,
  errors: SceneError[],
): ReadonlyMap<string, Thing> | undefined {
  const before = errors.length;
  if (!isObject(value)) {
    errors.push({ path: "/things", message: "an object" });
    return undefined;
  }
  const ids = Object.keys(value);
  if (ids.length === 0 || ids.length > maxThings) {
    errors.push({ path: "/things", message: `1 to ${maxThings} things` });
  }
  const things = new Map<string, Thing>();
  for (const id of ids) {
    const at = pointer("/things", id);
    if (id.search(idPattern) === -1 || id.length > maxIdLength) {
      errors.push({ path: at, message: `an ID in kebab-case, at most ${maxIdLength} characters` });
      continue;
    }
    const was = errors.length;
    const thing = readLook(value[id], at, errors, pictures);
    if (thing === undefined && errors.length === was) {
      errors.push({ path: at, message: "a thing: a bead, a shape, a card or a picture" });
    }
    if (thing !== undefined) things.set(id, thing);
  }
  return errors.length > before ? undefined : things;
}

/** The ID of a thing the scene names, or undefined with its error added. */
export function readId(
  things: ReadonlyMap<string, Thing>,
  value: unknown,
  path: string,
  errors: SceneError[],
): string | undefined {
  if (typeof value !== "string" || !things.has(value)) {
    errors.push({ path, message: "the ID of a thing the scene's things name" });
    return undefined;
  }
  return value;
}

/** A row of things by their IDs, of min to max, or undefined with its errors added. */
export function readRow(
  things: ReadonlyMap<string, Thing>,
  value: unknown,
  path: string,
  errors: SceneError[],
  min: number,
  max: number,
): string[] | undefined {
  const items = array(value, path, errors, min, max);
  if (items === undefined) return undefined;
  const row = items.map((item, i) => readId(things, item, pointer(path, i), errors));
  return row.includes(undefined) ? undefined : (row as string[]);
}

/** Pip's box of a scene of things: its things and, where strips are allowed, its strips. */
export interface Box {
  /** The box's items, in the order it shows them. */
  readonly items: readonly Item[];
  /** The things, by their IDs, in their order. */
  readonly things: readonly string[];
  /** The strips, in their order, each named by its letter. */
  readonly strips: readonly Strip[];
  /** The name of each item, a thing's ID or a strip's letter, in the box's order. */
  readonly names: readonly string[];
}

/**
 * Pip's box as a scene of things gives it, or undefined with its errors added: things by their IDs
 * and, where strips are allowed, strips of 1 to 20 things, each item once, at most six things to
 * put; a thing whose ID is a strip's letter is refused, as two parts of one name.
 */
export function readBox(
  things: ReadonlyMap<string, Thing>,
  value: unknown,
  errors: SceneError[],
  strips: boolean,
): Box | undefined {
  const before = errors.length;
  const items = array(value, "/box", errors, 1, maxBox);
  if (items === undefined) return undefined;
  const read: Item[] = [];
  for (const [i, item] of items.entries()) {
    const at = pointer("/box", i);
    const one =
      strips && Array.isArray(item)
        ? readRow(things, item, at, errors, 1, maxRow)
        : readId(things, item, at, errors);
    if (one === undefined) continue;
    if (read.some((other) => JSON.stringify(other) === JSON.stringify(one))) {
      errors.push({ path: at, message: "an item the box holds once" });
      continue;
    }
    read.push(one);
  }
  if (errors.length > before) return undefined;
  const ids = read.filter((item): item is string => typeof item === "string");
  const rows = read.filter((item): item is Strip => typeof item !== "string");
  if (ids.length > maxPut) {
    errors.push({ path: "/box", message: `at most ${maxPut} things to put` });
    return undefined;
  }
  const letters = rows.map((_, i) => stripLetter(i));
  const clash = read.findIndex((item) => typeof item === "string" && letters.includes(item));
  if (clash >= 0) {
    errors.push({ path: pointer("/box", clash), message: "a thing whose ID is no strip's letter" });
    return undefined;
  }
  let strip = 0;
  const names = read.map((item) => (typeof item === "string" ? item : stripLetter(strip++)));
  return { items: read, things: ids, strips: rows, names };
}

type Schema = { readonly [keyword: string]: Json };

const id = (description: string): Schema => ({ description, $ref: "#/$defs/thing-id" });

/** The parts of the kind's schema that things make: under $defs, and the scene's members. */
export function thingsSchema(): {
  readonly defs: Readonly<Record<string, Schema>>;
  readonly things: Schema;
} {
  return {
    defs: {
      "thing-id": {
        description: `The ID of a thing the scene's things name: kebab-case, at most ${maxIdLength} characters; its part in Pip's box is "box-<id>".`,
        type: "string",
        pattern: idPattern.source,
        maxLength: maxIdLength,
      },
      thing: {
        description:
          "How a thing looks: a bead, a shape, a card with a number or a picture, as line's things look.",
        oneOf: lookForms(pictures),
      },
      row: {
        description: `A row of things by their IDs, the first from the left first: 1 to ${maxRow}.`,
        type: "array",
        items: id("A thing."),
        minItems: 1,
        maxItems: maxRow,
      },
    },
    things: {
      description:
        "The things of rule cards or of a walk, each by an ID of its own, with how it looks; two things alike are one thing for a goal only where they are one ID.",
      type: "object",
      propertyNames: id("A thing's ID."),
      additionalProperties: {
        description: "How the thing looks.",
        $ref: "#/$defs/thing",
        unevaluatedProperties: false,
      },
      minProperties: 1,
      maxProperties: maxThings,
    },
  };
}
