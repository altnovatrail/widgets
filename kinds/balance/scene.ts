// A scene of the kind balance: things, each by an ID of its own with how it looks; balances, each
// with the things on its two pans, so many of each, and which pan is lower or that it is level; the
// options a tap chooses the answer among — a thing, "They weigh the same", "It cannot be told" —, or
// the moves a learner makes on level balances in their place, where a pan may hold numbers too,
// each a weight of its own, as a row of shapes "= 14" reads; and the goal: which thing is the
// heaviest or the lightest, which ball of like ones is heavier or lighter than the rest, how many
// of one thing weigh as much as some things, or which number some things stand for, with numbers
// beside them, as "a star + 5". The reading never reaches the core of constraints: that some
// weights fit the balances, and the answer, are the kind's to find.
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
  ...["carrot", "pineapple", "teapot", "cup", "spoon", "basket", "melon", "potato"],
  ...["cucumber", "onion", "book", "notebook"],
] as const;
export type BalancePicture = (typeof balancePictures)[number];

/** The options that are no thing: "They weigh the same" and "It cannot be told". */
export const words = ["same", "untold"] as const;
export type Word = (typeof words)[number];

/**
 * The fewest and the most things a scene names: one, as a row of one shape against a number, and
 * two at least where a tap chooses the answer.
 */
export const minThings = 1;
export const minThingsChosen = 2;
export const maxThings = 8;

/** The most balances a scene lays. */
export const maxBalances = 6;

/** The most items on a pan, each a thing with its count. */
export const maxItems = 4;

/** The most of one thing on a pan. */
export const maxCount = 9;

/** The most a pan's numbers come to together, each number a weight of its own. */
export const maxNumber = 99;

/** The most options a tap chooses among. */
export const maxOptions = 10;

/** Which pan is lower, or that the balance is level. */
export const tilts = ["left", "right", "level"] as const;
export type Tilt = (typeof tilts)[number];

/** What the goal asks: which thing is the heaviest, or the lightest. */
export const extremes = ["heaviest", "lightest"] as const;
export type Extreme = (typeof extremes)[number];

/** Which way the one ball of like balls differs from the rest. */
export const odds = ["heavier", "lighter"] as const;
export type Odd = (typeof odds)[number];

/**
 * The moves a learner may make on the balances, each keeping a level balance level: take one thing
 * off both pans, put in a thing's place what weighs as much as it by another balance, share both
 * pans alike.
 */
export const weighings = ["off", "swap", "share"] as const;
export type Weighing = (typeof weighings)[number];

/** A thing on a pan, so many of it. */
export interface Item {
  readonly thing: string;
  readonly count: number;
}

/** A pan as the scene lays it: its things, and its numbers in the scene's order, none for most. */
interface Pan {
  readonly items: readonly Item[];
  readonly numbers: readonly number[];
}

export interface Balance {
  /** The things on the left pan, its numbers apart. */
  readonly left: readonly Item[];
  readonly right: readonly Item[];
  /** The numbers on each pan, in the scene's order, each a weight of its own. */
  readonly numbers: { readonly left: readonly number[]; readonly right: readonly number[] };
  readonly tilt: Tilt;
}

/**
 * What the balances are asked: the heaviest or the lightest thing; the one ball, of like balls, that
 * is heavier or lighter than the rest; how many of one thing, count, weigh as much as the things
 * as, on a pan of their own; or which number the things of weight stand for together, with the
 * numbers beside them, as "a star + 5", on a pan of their own.
 */
export type Goal =
  | { readonly which: Extreme }
  | { readonly odd: Odd }
  | { readonly count: string; readonly as: readonly Item[] }
  | { readonly weight: readonly Item[]; readonly numbers: readonly number[] };

/** The things asked, on the pan of the "?", where the goal asks a count or a number. */
export function askedOf(goal: Goal | null): readonly Item[] | undefined {
  if (goal !== null && "as" in goal) return goal.as;
  if (goal !== null && "weight" in goal) return goal.weight;
  return undefined;
}

/** The numbers beside the things asked on the pan of the "?", in the scene's order; none for a count. */
export const askedNumbersOf = (goal: Goal | null): readonly number[] =>
  goal !== null && "numbers" in goal ? goal.numbers : [];

export interface Scene {
  /** Every thing the scene names, by its ID, in the scene's order. */
  readonly things: ReadonlyMap<string, Look<BalancePicture>>;
  readonly balances: readonly Balance[];
  /** The options a tap chooses among, things by their IDs and the words, in the order shown. */
  readonly options: readonly string[];
  /** The moves a learner may make on the balances, in the order of weighings; none with options. */
  readonly moves: readonly Weighing[];
  readonly goal: Goal | null;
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

/**
 * A pan's things, and its numbers, each {"number": 14}, a weight of its own, as many as the scene
 * lays, which come to at most maxNumber together; or, where numbersRefused says why, things alone.
 */
function readPan(
  value: unknown,
  path: string,
  errors: SceneError[],
  things: ReadonlyMap<string, unknown>,
  numbersRefused?: string,
): Pan {
  const items: Item[] = [];
  const numbers: number[] = [];
  array(value, path, errors, 1, maxItems)?.forEach((item, i) => {
    const at = pointer(path, i);
    if (isObject(item) && Object.hasOwn(item, "number")) {
      if (numbersRefused !== undefined) {
        errors.push({ path: at, message: numbersRefused });
        return;
      }
      const o = object(item, at, errors, ["number"]);
      if (o === undefined) return;
      const n = integer(o.number, pointer(at, "number"), errors, 1, maxNumber);
      if (n !== undefined) numbers.push(n);
      return;
    }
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
  if (numbers.reduce((sum, n) => sum + n, 0) > maxNumber) {
    errors.push({ path, message: `numbers that come to at most ${maxNumber} on a pan` });
  }
  return { items, numbers };
}

function readBalances(
  value: unknown,
  errors: SceneError[],
  things: ReadonlyMap<string, unknown>,
  numbersRefused: string | undefined,
): Balance[] {
  const balances: Balance[] = [];
  array(value, "/balances", errors, 1, maxBalances)?.forEach((item, i) => {
    const at = pointer("/balances", i);
    const o = object(item, at, errors, ["left", "right", "tilt"]);
    if (o === undefined) return;
    const left = readPan(o.left, pointer(at, "left"), errors, things, numbersRefused);
    const right = readPan(o.right, pointer(at, "right"), errors, things, numbersRefused);
    const tilt = string(o.tilt, pointer(at, "tilt"), errors, tilts, "left, right or level");
    if (tilt === undefined) return;
    balances.push({
      left: left.items,
      right: right.items,
      numbers: { left: left.numbers, right: right.numbers },
      tilt: tilt as Tilt,
    });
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

function readMoves(value: unknown, errors: SceneError[]): Weighing[] {
  const moves: Weighing[] = [];
  if (value === undefined) return moves;
  array(value, "/moves", errors, 1, weighings.length)?.forEach((item, i) => {
    const at = pointer("/moves", i);
    const name = string(item, at, errors, weighings, "off, swap or share") as Weighing | undefined;
    if (name === undefined) return;
    if (moves.includes(name)) {
      errors.push({ path: at, message: "a move named twice" });
    } else {
      moves.push(name);
    }
  });
  // In the order of weighings, whatever the scene's, as the solver lists them.
  return weighings.filter((name) => moves.includes(name));
}

const asked = "a thing: the things asked hold no number";

function readCount(
  value: Readonly<Record<string, unknown>>,
  errors: SceneError[],
  things: ReadonlyMap<string, unknown>,
): Scene["goal"] {
  const o = object(value, "/goal", errors, ["count", "as"]);
  if (o === undefined) return null;
  const before = errors.length;
  const as = readPan(o.as, "/goal/as", errors, things, asked).items;
  const count = o.count;
  if (typeof count !== "string" || !things.has(count)) {
    errors.push({ path: "/goal/count", message: "the ID of a thing of the scene" });
    return null;
  }
  if (errors.length > before) return null;
  if (as.every((item) => item.thing === count)) {
    errors.push({ path: "/goal/as", message: "a thing other than the thing counted" });
    return null;
  }
  return { count, as };
}

function readGoal(
  value: unknown,
  errors: SceneError[],
  things: ReadonlyMap<string, unknown>,
): Scene["goal"] {
  if (value === undefined) return null;
  if (isObject(value) && Object.hasOwn(value, "count")) return readCount(value, errors, things);
  if (isObject(value) && Object.hasOwn(value, "weight")) {
    const o = object(value, "/goal", errors, ["weight"]);
    if (o === undefined) return null;
    const before = errors.length;
    const { items, numbers } = readPan(o.weight, "/goal/weight", errors, things);
    if (errors.length > before) return null;
    if (items.length === 0) {
      errors.push({ path: "/goal/weight", message: "a thing at least: numbers alone ask nothing" });
      return null;
    }
    return { weight: items, numbers };
  }
  if (isObject(value) && Object.hasOwn(value, "odd")) {
    const o = object(value, "/goal", errors, ["odd"]);
    if (o === undefined) return null;
    const odd = string(o.odd, "/goal/odd", errors, odds, "heavier or lighter");
    return odd === undefined ? null : { odd: odd as Odd };
  }
  const o = object(value, "/goal", errors, ["which"]);
  if (o === undefined) return null;
  const which = string(o.which, "/goal/which", errors, extremes, "heaviest or lightest");
  return which === undefined ? null : { which: which as Extreme };
}

/**
 * A scene of the kind, or every error it names. Options and moves are one or the other: a tap
 * chooses the answer, or the learner changes the balances, whose pans may then hold numbers, as may
 * the things a number asks, and nothing else.
 * A goal of a count or of a number needs moves, its answer a balance they reach; any other goal
 * needs options, its answer a tap on one of them.
 */
export function readScene(input: unknown): Read<Scene> {
  const errors: SceneError[] = [];
  const o = object(input, "", errors, ["things", "balances"], ["options", "moves", "goal"]);
  if (o === undefined) return { ok: false, errors };
  const things = readThings(o.things, errors);
  const numbers =
    o.moves === undefined ? "a thing: a number lies only on a balance of moves" : undefined;
  const balances = readBalances(o.balances, errors, things, numbers);
  const options = readOptions(o.options, errors, things);
  const moves = readMoves(o.moves, errors);
  const goal = readGoal(o.goal, errors, things);
  const named = isObject(o.things) ? Object.keys(o.things).length : 0;
  if (o.options !== undefined && named >= minThings && named < minThingsChosen) {
    errors.push({
      path: "/things",
      message: `${minThingsChosen} things at least, for a tap to choose`,
    });
  }
  if (o.options !== undefined && o.moves !== undefined) {
    errors.push({ path: "", message: "options or moves, not both: a tap or the balances changed" });
  }
  const measures =
    isObject(o.goal) && (Object.hasOwn(o.goal, "count") || Object.hasOwn(o.goal, "weight"));
  if (o.goal !== undefined && !measures && o.options === undefined) {
    errors.push({ path: "", message: 'the member "options" is missing: a goal\'s answer is one' });
  }
  if (measures && o.moves === undefined) {
    errors.push({
      path: "",
      message: 'the member "moves" is missing: they reach a count or a number',
    });
  }
  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, scene: { things, balances, options, moves, goal } };
}
