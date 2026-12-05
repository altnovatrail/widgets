// A scene of the kind balance: things, each by an ID of its own with how it looks; balances, each
// with the things on its two pans, so many of each, and which pan is lower or that it is level; the
// options a tap chooses the answer among — a thing, "They weigh the same", "It cannot be told" —;
// and the goal, which thing is the heaviest or the lightest. The reading never reaches the core of
// constraints: that some weights fit the balances, and the answer, are the kind's to find.
import { array, integer, isObject, object, pointer, string } from "../../cores/json.js";
import type { Read, SceneError } from "../../cores/kind.js";
import { idPattern, type Look, maxIdLength, pictures, readLook } from "../line/things.js";

/**
 * The pictures a thing of balance may be: the line's set, and the things the tasks of the topic
 * balance weigh — food, clothes, toys, animals and the things of a desk.
 */
export const balancePictures = [
  ...pictures,
  ...["egg", "cake", "pie", "apple", "banana", "peach", "strawberry", "hat", "boot", "scarf"],
  ...["rocket", "nesting-doll", "guitar", "basketball", "brick", "cat", "mouse"],
  ...["alarm-clock", "paperclip", "key", "pencil", "crayon", "ruler"],
] as const;
export type BalancePicture = (typeof balancePictures)[number];

/** The options that are no thing: "They weigh the same" and "It cannot be told". */
export const words = ["same", "untold"] as const;
export type Word = (typeof words)[number];

/** The fewest and the most things a scene names. */
export const minThings = 2;
export const maxThings = 8;

/** The most balances a scene lays. */
export const maxBalances = 6;

/** The most items on a pan, each a thing with its count. */
export const maxItems = 4;

/** The most of one thing on a pan. */
export const maxCount = 9;

/** The most options a tap chooses among. */
export const maxOptions = 10;

/** Which pan is lower, or that the balance is level. */
export const tilts = ["left", "right", "level"] as const;
export type Tilt = (typeof tilts)[number];

/** What the goal asks: which thing is the heaviest, or the lightest. */
export const extremes = ["heaviest", "lightest"] as const;
export type Extreme = (typeof extremes)[number];

/** A thing on a pan, so many of it. */
export interface Item {
  readonly thing: string;
  readonly count: number;
}

export interface Balance {
  readonly left: readonly Item[];
  readonly right: readonly Item[];
  readonly tilt: Tilt;
}

export interface Scene {
  /** Every thing the scene names, by its ID, in the scene's order. */
  readonly things: ReadonlyMap<string, Look<BalancePicture>>;
  readonly balances: readonly Balance[];
  /** The options a tap chooses among, things by their IDs and the words, in the order shown. */
  readonly options: readonly string[];
  readonly goal: { readonly which: Extreme } | null;
}

/** The part of an option on the widget, which a key of the kind names. */
export const optionPart = (option: string): string => `option-${option}`;

function readThings(value: unknown, errors: SceneError[]): Map<string, Look<BalancePicture>> {
  const things = new Map<string, Look<BalancePicture>>();
  if (!isObject(value)) {
    errors.push({ path: "/things", message: "an object" });
    return things;
  }
  const ids = Object.keys(value);
  if (ids.length < minThings || ids.length > maxThings) {
    errors.push({ path: "/things", message: `${minThings} to ${maxThings} things` });
  }
  for (const id of ids) {
    const at = pointer("/things", id);
    if (id.search(idPattern) === -1 || id.length > maxIdLength) {
      errors.push({ path: at, message: `an ID in kebab-case, at most ${maxIdLength} characters` });
      continue;
    }
    if ((words as readonly string[]).includes(id)) {
      errors.push({ path: at, message: "an ID other than same and untold, the options' words" });
      continue;
    }
    const before = errors.length;
    const thing = readLook(value[id], at, errors, balancePictures);
    if (thing === undefined && errors.length === before) {
      errors.push({ path: at, message: "a thing: a bead, a shape, a card or a picture" });
    }
    if (thing !== undefined) things.set(id, thing);
  }
  return things;
}

function readPan(
  value: unknown,
  path: string,
  errors: SceneError[],
  things: ReadonlyMap<string, unknown>,
): Item[] {
  const items: Item[] = [];
  array(value, path, errors, 1, maxItems)?.forEach((item, i) => {
    const at = pointer(path, i);
    const o = object(item, at, errors, ["thing"], ["count"]);
    if (o === undefined) return;
    const thing = o.thing;
    if (typeof thing !== "string" || !things.has(thing)) {
      errors.push({ path: pointer(at, "thing"), message: "the ID of a thing of the scene" });
      return;
    }
    if (items.some((other) => other.thing === thing)) {
      errors.push({ path: pointer(at, "thing"), message: "a thing once on a pan" });
      return;
    }
    const count =
      o.count === undefined ? 1 : integer(o.count, pointer(at, "count"), errors, 1, maxCount);
    if (count !== undefined) items.push({ thing, count });
  });
  return items;
}

function readBalances(
  value: unknown,
  errors: SceneError[],
  things: ReadonlyMap<string, unknown>,
): Balance[] {
  const balances: Balance[] = [];
  array(value, "/balances", errors, 1, maxBalances)?.forEach((item, i) => {
    const at = pointer("/balances", i);
    const o = object(item, at, errors, ["left", "right", "tilt"]);
    if (o === undefined) return;
    const left = readPan(o.left, pointer(at, "left"), errors, things);
    const right = readPan(o.right, pointer(at, "right"), errors, things);
    const tilt = string(o.tilt, pointer(at, "tilt"), errors, tilts, "left, right or level");
    if (tilt !== undefined) balances.push({ left, right, tilt: tilt as Tilt });
  });
  return balances;
}

function readOptions(
  value: unknown,
  errors: SceneError[],
  things: ReadonlyMap<string, unknown>,
): string[] {
  const options: string[] = [];
  if (value === undefined) return options;
  array(value, "/options", errors, 2, maxOptions)?.forEach((item, i) => {
    const at = pointer("/options", i);
    if (
      typeof item !== "string" ||
      !(things.has(item) || (words as readonly string[]).includes(item))
    ) {
      errors.push({ path: at, message: "a thing by its ID, same or untold" });
    } else if (options.includes(item)) {
      errors.push({ path: at, message: "an option named twice" });
    } else {
      options.push(item);
    }
  });
  return options;
}

function readGoal(value: unknown, errors: SceneError[]): Scene["goal"] {
  if (value === undefined) return null;
  const o = object(value, "/goal", errors, ["which"]);
  if (o === undefined) return null;
  const which = string(o.which, "/goal/which", errors, extremes, "heaviest or lightest");
  return which === undefined ? null : { which: which as Extreme };
}

/**
 * A scene of the kind, or every error it names. A goal needs options: the answer is a tap on one
 * of them.
 */
export function readScene(input: unknown): Read<Scene> {
  const errors: SceneError[] = [];
  const o = object(input, "", errors, ["things", "balances"], ["options", "goal"]);
  if (o === undefined) return { ok: false, errors };
  const things = readThings(o.things, errors);
  const balances = readBalances(o.balances, errors, things);
  const options = readOptions(o.options, errors, things);
  const goal = readGoal(o.goal, errors);
  if (o.goal !== undefined && o.options === undefined) {
    errors.push({ path: "", message: 'the member "options" is missing: a goal\'s answer is one' });
  }
  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, scene: { things, balances, options, goal } };
}
