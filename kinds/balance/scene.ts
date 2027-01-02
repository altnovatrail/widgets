// A scene of the kind balance: things, each by an ID of its own with how it looks; balances, each
// with the things on its two pans, so many of each, and which pan is lower or that it is level; the
// options a tap chooses the answer among — a thing, "They weigh the same", "It cannot be told" —, or
// the moves a learner makes on level balances in their place, where a pan may hold numbers too,
// each a weight of its own, as a row of shapes "= 14" reads; and the goal: which thing is the
// heaviest or the lightest, which ball of like ones is heavier or lighter than the rest, how many
// of one thing weigh as much as some things, or which number some things stand for, with numbers
// beside them, as "a star + 5", or the row of the chain the balances tell, heaviest first. Beside
// the options, the words of those that are no thing, in the lesson's language; the row of the
// chain a tap fills; and whether a tap supposes a thing the heaviest or the lightest, as a fork
// plays it. In place of options and moves, the row of options of numbers beside rows of shapes, each a level
// balance: a tap on a number answers which number some shapes stand for, or writes it in a shape,
// and the goal of the shapes' numbers asks them written; a supposition there takes a shape or a
// number off one side of a row. Beside a goal of a count the balances stay balances of things: the
// numbers are the answers a tap chooses among, where the scene gives no moves, or stand beside the
// balances a learner moves, who may then suppose things taken off one pan or put on it, as a fork
// plays it; and a scene may fix its balances as they are laid, so that a swap changes the "?" alone.
// Beside a box, a scene may lay the place of a new row, join: the learner adds rows into it, takes
// half of it and takes a row off it, and a goal may ask which shapes it holds; or, "less", takes a
// row off another in it, with no half, and shares the one shape left among its copies; or, "share",
// adds rows into it, shares it by how often each shape stands there, and takes a row off the share.
// Where every shape stands on the rows equally often, a goal may ask one of each together, and a
// supposition what they come to. A thing of such rows may be a small letter, as "x + y = 14" reads.
// In place of all of it, a scene may lay things alike that the learner weighs, alike, read by alike.ts,
// or two groups on a beam whose pivot is at the mean of all, lever, read by lever.ts.
// The reading never reaches the core of constraints: that some
// weights fit the balances, and the answer, are the kind's to find.
import { array, integer, isObject, object, pointer, string } from "../../cores/json.js";
import type { Read, SceneError } from "../../cores/kind.js";
import {
  idPattern,
  type Look,
  maxIdLength,
  maxLetter,
  maxWords,
  type Picture,
  pictures,
  readLook,
} from "../line/things.js";
import {
  type Alike,
  type AlikeGoal,
  type Odd,
  odds,
  readAlike,
  readAlikeGoal,
  type Tilt,
  tilts,
} from "./alike.js";
import { type Lever, type LeverGoal, readLever, readLeverGoal } from "./lever.js";

export { type Odd, odds, type Tilt, tilts };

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

/**
 * The fewest and the most places of the row of the chain: three, as the chains of the topic's tasks
 * run, the row's room on a phone, 36 CSS px a place with a ">" of 16 between.
 */
export const minPlaces = 2;
export const maxPlaces = 3;

/** The order the row of the chain is asked in. */
export const orders = ["heaviest-first"] as const;
export type Order = (typeof orders)[number];

/** The most balances a scene lays. */
export const maxBalances = 6;

/** The most items on a pan, each a thing with its count. */
export const maxItems = 4;

/**
 * The most of one thing on a pan of balances, a pan of a state and a share: twenty, as a grade
 * counts on a pan, two melons against twelve pears.
 */
export const maxCount = 20;

/**
 * The most of one thing on a row of shapes and numbers — a scene that lays a number on a pan or the
 * row of options —, each copy drawn on the row: twelve shapes of 28 CSS px wrap to two lines on a
 * phone.
 */
export const maxRowCount = 12;

/**
 * The most a pan's numbers come to together where the learner's moves change the balances, each
 * number a weight of its own.
 */
export const maxNumber = 99;

/**
 * The most a side's numbers come to on a row beside a box, and the greatest number of the box: the
 * rows are read exactly, so a larger number adds no state.
 */
export const maxRowNumber = 10_000;

/**
 * The most a weight is looked for on rows that tell no greater number, where one fits: a shape the
 * rows leave open costs the search its every weight.
 */
export const commonRowNumber = 1000;

/** The most times the new row is halved: the most of a shape it holds, maxRowCount, has 8 in it at most. */
export const maxHalves = 3;

/** The fewest rows a scene lays that joins them. */
export const minJoined = 2;

/** The fewest and the most times the new row is shared by at once: how often each shape stands in it. */
export const minShared = 2;
export const maxShared = 9;

/** The most options a tap chooses among. */
export const maxOptions = 10;

/**
 * The fewest and the most numbers of the row of options: six, the box of the lesson's key, the box's room on
 * a phone, pills of 40 CSS px with gaps of 6.
 */
export const minBox = 2;
export const maxBox = 6;

/** What the goal asks: which thing is the heaviest, or the lightest. */
export const extremes = ["heaviest", "lightest"] as const;
export type Extreme = (typeof extremes)[number];

/**
 * The moves a learner may make on the balances, each keeping a level balance level: take one thing
 * off both pans, put in a thing's place what weighs as much as it by another balance, share both
 * pans alike.
 */
export const weighings = ["off", "swap", "share"] as const;
export type Weighing = (typeof weighings)[number];

/**
 * A thing on a pan, so many of it; on a row of the box, taken away where minus, as "square −
 * circle".
 */
export interface Item {
  readonly thing: string;
  readonly count: number;
  readonly minus?: true;
}

/** The sign of an item: 1 added, -1 taken away. */
export const signOf = (item: Item): number => (item.minus === true ? -1 : 1);

/** A thing a row writes as a small letter, "x", in place of a shape: what stands for a number. */
export interface Letter {
  readonly letter: string;
}

/** How a thing of the scene looks: a bead, a shape, a card or a picture; on a row, or a letter. */
export type ThingLook = Look<Picture> | Letter;

/** The letter of a look that is one, undefined for any other. */
export const letterOf = (look: ThingLook | undefined): string | undefined =>
  look !== undefined && "letter" in look && Object.keys(look).length === 1
    ? look.letter
    : undefined;

/** A pan as the scene lays it: its things, and its numbers in the scene's order, none for most. */
interface Pan {
  readonly items: readonly Item[];
  readonly numbers: readonly number[];
}

export interface Balance {
  /** The things on the left pan, its numbers apart. */
  readonly left: readonly Item[];
  readonly right: readonly Item[];
  /**
   * The numbers on each pan, in the scene's order, each a weight of its own, below 0 where it is
   * taken away, as "square − 3".
   */
  readonly numbers: { readonly left: readonly number[]; readonly right: readonly number[] };
  readonly tilt: Tilt;
}

/**
 * What the balances are asked: the heaviest or the lightest thing; the row of the chain, every thing
 * in it heaviest first; the one ball, of like balls, that is heavier or lighter than the rest; how
 * many of one thing, count, weigh as much as the things
 * as, on a pan of their own, or as what is left of them once those of beside stay there as asked, a
 * step on the way; or which number the things of weight stand for together, with the
 * numbers beside them, as "a star + 5", on a pan of their own, together where they are one of each
 * thing of the scene, told by the sum of every row at once; the shapes' numbers written; which
 * shapes the new row holds, so many of each and no other, as "one of each"; or what the learner's own
 * weighing of things alike asks, or a beam at the mean of all.
 */
export type Goal =
  | { readonly which: Extreme }
  | { readonly order: Order }
  | { readonly odd: Odd }
  | { readonly count: string; readonly as: readonly Item[]; readonly beside?: readonly Item[] }
  | {
      readonly weight: readonly Item[];
      readonly numbers: readonly number[];
      readonly together?: true;
    }
  | { readonly values: readonly Item[]; readonly numbers: readonly number[] }
  | { readonly joined: readonly Item[] }
  | AlikeGoal
  | LeverGoal;

/**
 * The things asked, on the pan of the "?", where the goal asks a count or a number, or the shapes'
 * numbers beside a "?".
 */
export function askedOf(goal: Goal | null): readonly Item[] | undefined {
  if (goal !== null && "as" in goal) return goal.as;
  if (goal !== null && "weight" in goal) return goal.weight;
  if (goal !== null && "values" in goal) return goal.values;
  return undefined;
}

/**
 * What a goal of a count weighs by the thing counted: the things asked, less those that stay beside
 * it, where the goal is a step on the way.
 */
export const swappedOf = (goal: {
  readonly as: readonly Item[];
  readonly beside?: readonly Item[];
}): readonly Item[] =>
  goal.as.flatMap((item) => {
    const stays = goal.beside?.find((other) => other.thing === item.thing)?.count ?? 0;
    return item.count > stays ? [{ ...item, count: item.count - stays }] : [];
  });

/** The numbers beside the things asked on the pan of the "?", in the scene's order; none for a count. */
export const askedNumbersOf = (goal: Goal | null): readonly number[] =>
  goal !== null && "numbers" in goal ? goal.numbers : [];

export interface Scene {
  /** Every thing the scene names, by its ID, in the scene's order. */
  readonly things: ReadonlyMap<string, ThingLook>;
  readonly balances: readonly Balance[];
  /** The options a tap chooses among, things by their IDs and the words, in the order shown. */
  readonly options: readonly string[];
  /** The moves a learner may make on the balances, in the order of weighings; none with options. */
  readonly moves: readonly Weighing[];
  /**
   * Whether the balances stay as laid, so that a swap lays only on the pan of the "?", as a solution
   * that reads the balances and writes the "?" anew does.
   */
  readonly fixed: boolean;
  /**
   * The row of options of numbers, in the order shown, in place of options, and of moves but where
   * the goal asks a count; none for most.
   */
  readonly box: readonly number[];
  readonly goal: Goal | null;
  /** The words of the options that are no thing, in the lesson's language; none where not given. */
  readonly words: Readonly<Partial<Record<Word, string>>>;
  /** The places of the row of the chain, counted from 1; 0 where the scene lays no row. */
  readonly places: number;
  /**
   * Whether a tap on a thing's option supposes it the heaviest, or the lightest, by the goal; beside
   * a box, whether a fork's option supposes a shape or a number off one side of a row, or a shape's
   * number; beside moves, whether it supposes things taken off one pan of a balance or put on it.
   */
  readonly suppose: boolean;
  /** Beside a box, whether what is supposed is a shape's number, "suppose": "number". */
  readonly supposeNumber: boolean;
  /**
   * Whether a fork's option supposes, beside the place of a new row, what one of each thing comes to
   * together, "suppose": "together"; suppose is then false, for what it says.
   */
  readonly supposeTogether: boolean;
  /** Whether the scene lays the place of a new row, into which its rows are joined. */
  readonly join: boolean;
  /** Whether the new row is one row less others, "join": "less", with no half taken. */
  readonly joinLess: boolean;
  /**
   * Whether the rows added into the new row are shared, "join": "share", by how often each thing
   * stands in it, in place of its half.
   */
  readonly joinShare: boolean;
  /** The things alike the learner weighs, in place of things and balances; null for most scenes. */
  readonly alike: Alike | null;
  /** The two groups on a beam at the mean of all, in place of it all; null for most scenes. */
  readonly lever: Lever | null;
}

/** Whether the goal asks how many of one thing weigh as much as some things. */
export const asksCount = (goal: Goal | null): boolean => goal !== null && "count" in goal;

/** Whether the goal asks what one of each thing comes to, all together. */
export const asksTogether = (goal: Goal | null): boolean => goal !== null && "together" in goal;

/**
 * How often each thing of the scene stands on the rows' left sides together, where each stands there
 * as often as the others and often enough to share by; undefined for any other rows.
 */
export function timesEach(
  things: ReadonlyMap<string, unknown>,
  balances: readonly Pick<Balance, "left">[],
): number | undefined {
  const items = balances.flatMap((b) => b.left);
  const counts = [...things.keys()].map((id) =>
    items.filter((item) => item.thing === id).reduce((sum, item) => sum + item.count, 0),
  );
  const [times = 0] = counts;
  return times >= minShared && times <= maxShared && counts.every((n) => n === times)
    ? times
    : undefined;
}

/**
 * Whether the scene is drawn as rows of shapes and numbers: it lays a number on a pan, as every row
 * of the topic of shape sums does, or the row of options beside its rows. Balances of things alone
 * stay balances, and so do those of a count with its numbers beside them.
 */
export const isRows = (scene: Pick<Scene, "box" | "balances" | "goal">): boolean =>
  boxAnswers(scene) ||
  scene.balances.some((b) => b.numbers.left.length > 0 || b.numbers.right.length > 0);

/** The most of one thing on a pan of a scene: on rows of shapes and numbers maxRowCount, else maxCount. */
export const countMostOf = (scene: Pick<Scene, "box" | "balances" | "goal">): number =>
  isRows(scene) ? maxRowCount : maxCount;

/** Whether the scene is of rows beside a box whose numbers answer them, not a count of things. */
export const boxAnswers = (scene: Pick<Scene, "box" | "goal">): boolean =>
  scene.box.length > 0 && !asksCount(scene.goal);

/** The most a scene's numbers come to on a side: on rows beside a box maxRowNumber, else maxNumber. */
export const numberMostOf = (scene: Pick<Scene, "box" | "goal">): number =>
  boxAnswers(scene) ? maxRowNumber : maxNumber;

/** The part of an option on the widget, which a key of the kind names. */
export const optionPart = (option: string): string => `option-${option}`;

/** The part of a number among the options on the widget. */
export const numberPart = (n: number): string => `number-${n}`;

/** A thing's look; on a row beside a box also a letter alone, {"letter": "x"}. */
function readThing(
  value: unknown,
  at: string,
  errors: SceneError[],
  letters: boolean,
): ThingLook | undefined {
  if (!isObject(value) || Object.keys(value).length !== 1 || !Object.hasOwn(value, "letter")) {
    return readLook(value, at, errors, pictures);
  }
  const path = pointer(at, "letter");
  const letter = value.letter;
  if (!letters) {
    errors.push({ path, message: 'the member "box" beside rows: a letter stands on a row alone' });
  } else if (typeof letter !== "string" || !/\S/.test(letter) || [...letter].length > maxLetter) {
    errors.push({ path, message: `a letter of 1 to ${maxLetter} characters, not only spaces` });
  } else {
    return { letter };
  }
  return undefined;
}

function readThings(
  value: unknown,
  errors: SceneError[],
  letters: boolean,
): Map<string, ThingLook> {
  const things = new Map<string, ThingLook>();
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
    // The panel names the copies of a thing on a pan by its ID and their number, "basketball-2".
    if (
      ids.some((other) => id.startsWith(`${other}-`) && /^\d+$/.test(id.slice(other.length + 1)))
    ) {
      errors.push({ path: at, message: "an ID other than another thing's and a number" });
      continue;
    }
    const before = errors.length;
    const thing = readThing(value[id], at, errors, letters);
    if (thing === undefined && errors.length === before) {
      errors.push({ path: at, message: "a thing: a bead, a shape, a card or a picture" });
    }
    const letter = letterOf(thing);
    if (letter !== undefined && [...things.values()].some((other) => letterOf(other) === letter)) {
      errors.push({ path: pointer(at, "letter"), message: "each thing's letter once" });
    }
    if (thing !== undefined) things.set(id, thing);
  }
  return things;
}

/** How a pan is read: the most of one thing and of its numbers, and why it may hold no number or no minus. */
interface PanRules {
  readonly most: number;
  /** The most the pan's numbers come to. */
  readonly numbersTo: number;
  readonly numbersRefused?: string;
  readonly minusRefused?: string;
}

/** Whether an item is taken away, {"minus": true}, where the rules allow it. */
function minusOf(
  o: Readonly<Record<string, unknown>>,
  at: string,
  errors: SceneError[],
  rules: PanRules,
): boolean {
  if (o.minus === undefined) return false;
  if (o.minus !== true) {
    errors.push({ path: pointer(at, "minus"), message: "true: the term is taken away" });
    return false;
  }
  if (rules.minusRefused !== undefined) {
    errors.push({ path: pointer(at, "minus"), message: rules.minusRefused });
    return false;
  }
  return true;
}

/**
 * A pan's things, and its numbers, each {"number": 14}, a weight of its own, as many as the scene
 * lays, whose added ones come to at most what the rules say together; or, where the rules say why, things
 * alone. Beside a box an item may be taken away, {"minus": true}, a number then kept below 0, so
 * long as the pan adds a term.
 */
function readPan(
  value: unknown,
  path: string,
  errors: SceneError[],
  things: ReadonlyMap<string, unknown>,
  rules: PanRules,
): Pan {
  const items: Item[] = [];
  const numbers: number[] = [];
  array(value, path, errors, 1, maxItems)?.forEach((item, i) => {
    const at = pointer(path, i);
    if (isObject(item) && Object.hasOwn(item, "number")) {
      if (rules.numbersRefused !== undefined) {
        errors.push({ path: at, message: rules.numbersRefused });
        return;
      }
      const o = object(item, at, errors, ["number"], ["minus"]);
      if (o === undefined) return;
      const minus = minusOf(o, at, errors, rules);
      const n = integer(o.number, pointer(at, "number"), errors, 1, rules.numbersTo);
      if (n !== undefined) numbers.push(minus ? -n : n);
      return;
    }
    const o = object(item, at, errors, ["thing"], ["count", "minus"]);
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
    const minus = minusOf(o, at, errors, rules);
    const count =
      o.count === undefined ? 1 : integer(o.count, pointer(at, "count"), errors, 1, rules.most);
    if (count !== undefined) items.push(minus ? { thing, count, minus } : { thing, count });
  });
  if (numbers.reduce((sum, n) => sum + Math.max(n, 0), 0) > rules.numbersTo) {
    errors.push({ path, message: `numbers that come to at most ${rules.numbersTo} on a pan` });
  }
  const taken = items.some((item) => item.minus) || numbers.some((n) => n < 0);
  if (taken && !items.some((item) => !item.minus) && !numbers.some((n) => n > 0)) {
    errors.push({ path, message: "a term added: a pan takes away from what it holds" });
  }
  return { items, numbers };
}

function readBalances(
  value: unknown,
  errors: SceneError[],
  things: ReadonlyMap<string, unknown>,
  rules: PanRules,
): Balance[] {
  const balances: Balance[] = [];
  array(value, "/balances", errors, 1, maxBalances)?.forEach((item, i) => {
    const at = pointer("/balances", i);
    const o = object(item, at, errors, ["left", "right", "tilt"]);
    if (o === undefined) return;
    const left = readPan(o.left, pointer(at, "left"), errors, things, rules);
    const right = readPan(o.right, pointer(at, "right"), errors, things, rules);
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
  rules: PanRules,
): Scene["goal"] {
  const o = object(value, "/goal", errors, ["count", "as"], ["beside"]);
  if (o === undefined) return null;
  const before = errors.length;
  const alone = { ...rules, numbersRefused: asked };
  const as = readPan(o.as, "/goal/as", errors, things, alone).items;
  const beside =
    o.beside === undefined
      ? undefined
      : readPan(o.beside, "/goal/beside", errors, things, alone).items;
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
  if (beside === undefined) return { count, as };
  const most = (thing: string) => as.find((item) => item.thing === thing)?.count ?? 0;
  if (beside.some((item) => item.thing === count || item.count > most(item.thing))) {
    errors.push({
      path: "/goal/beside",
      message: "some of the things asked, none of them the thing counted",
    });
    return null;
  }
  if (swappedOf({ as, beside }).every((item) => item.thing === count)) {
    errors.push({
      path: "/goal/beside",
      message: "fewer than the things asked: one at least is left to weigh by the thing counted",
    });
    return null;
  }
  return { count, as, beside };
}

function readGoal(
  value: unknown,
  errors: SceneError[],
  things: ReadonlyMap<string, unknown>,
  rules: PanRules,
): Scene["goal"] {
  if (value === undefined) return null;
  if (isObject(value) && Object.hasOwn(value, "count")) {
    return readCount(value, errors, things, rules);
  }
  for (const member of ["weight", "values"] as const) {
    if (!isObject(value) || !Object.hasOwn(value, member)) continue;
    const o = object(value, "/goal", errors, [member]);
    if (o === undefined) return null;
    const before = errors.length;
    const at = `/goal/${member}`;
    // The shapes' numbers are written in the shapes, so no number stands beside them.
    const refused =
      member === "values" ? "a thing: the shapes' numbers ask none beside them" : undefined;
    const { items, numbers } = readPan(o[member], at, errors, things, {
      ...rules,
      numbersRefused: refused,
    });
    if (errors.length > before) return null;
    if (items.length === 0) {
      errors.push({ path: at, message: "a thing at least: numbers alone ask nothing" });
      return null;
    }
    return member === "weight" ? { weight: items, numbers } : { values: items, numbers };
  }
  if (isObject(value) && Object.hasOwn(value, "together")) {
    const o = object(value, "/goal", errors, ["together"]);
    if (o === undefined) return null;
    if (o.together !== true) {
      errors.push({ path: "/goal/together", message: "true" });
      return null;
    }
    const weight = [...things.keys()].map((thing) => ({ thing, count: 1 }));
    return { weight, numbers: [], together: true };
  }
  if (isObject(value) && Object.hasOwn(value, "joined")) {
    const o = object(value, "/goal", errors, ["joined"]);
    if (o === undefined) return null;
    const before = errors.length;
    const { items } = readPan(o.joined, "/goal/joined", errors, things, {
      ...rules,
      numbersRefused: "a thing: the new row's number follows from its shapes",
      minusRefused: "no minus: the new row adds shapes",
    });
    return errors.length > before ? null : { joined: items };
  }
  if (isObject(value) && Object.hasOwn(value, "odd")) {
    const o = object(value, "/goal", errors, ["odd"]);
    if (o === undefined) return null;
    const odd = string(o.odd, "/goal/odd", errors, odds, "heavier or lighter");
    return odd === undefined ? null : { odd: odd as Odd };
  }
  if (isObject(value) && Object.hasOwn(value, "order")) {
    const o = object(value, "/goal", errors, ["order"]);
    if (o === undefined) return null;
    const order = string(o.order, "/goal/order", errors, orders, "heaviest-first, the order asked");
    return order === undefined ? null : { order: order as Order };
  }
  const o = object(value, "/goal", errors, ["which"]);
  if (o === undefined) return null;
  const which = string(o.which, "/goal/which", errors, extremes, "heaviest or lightest");
  return which === undefined ? null : { which: which as Extreme };
}

/**
 * The words of the options that are no thing, each of 1 to maxWords characters, not only spaces:
 * one for each such option the scene lays, and none for an option it does not.
 */
function readWords(
  value: unknown,
  errors: SceneError[],
  options: readonly string[],
): Partial<Record<Word, string>> {
  const given: Partial<Record<Word, string>> = {};
  if (value === undefined) return given;
  const o = object(value, "/words", errors, [], words);
  if (o === undefined) return given;
  if (Object.keys(o).length === 0) {
    errors.push({ path: "/words", message: "the words of an option at least" });
  }
  for (const word of words) {
    const text = o[word];
    if (text === undefined) {
      if (options.includes(word)) {
        errors.push({ path: "/words", message: `the words of the option ${word}` });
      }
      continue;
    }
    const at = pointer("/words", word);
    if (typeof text !== "string" || !/\S/.test(text) || [...text].length > maxWords) {
      errors.push({ path: at, message: `words of 1 to ${maxWords} characters, not only spaces` });
    } else if (options.includes(word)) {
      given[word] = text;
    } else {
      errors.push({ path: at, message: "words only of an option the scene lays" });
    }
  }
  return given;
}

/** The places of the row of the chain, {"places": 3}, at most one for each thing; 0 for no row. */
function readRow(value: unknown, errors: SceneError[], things: number): number {
  if (value === undefined) return 0;
  const o = object(value, "/order", errors, ["places"]);
  if (o === undefined) return 0;
  const places = integer(o.places, "/order/places", errors, minPlaces, maxPlaces);
  if (places === undefined) return 0;
  if (places > things) {
    errors.push({ path: "/order/places", message: "at most one place for each thing" });
  }
  return places;
}

/**
 * The members beside the options — their words, the row of the chain and the supposition —, which
 * need options; the goal of the chain needs the row, a place for each thing, and a supposition the
 * goal of the heaviest or the lightest, by which a thing is supposed so.
 */
function readBeside(
  o: Readonly<Record<string, unknown>>,
  errors: SceneError[],
  options: readonly string[],
  named: number,
  goal: Goal | null,
): Pick<Scene, "words" | "places" | "suppose" | "supposeNumber" | "supposeTogether"> {
  for (const member of ["words", "order"]) {
    if (o[member] !== undefined && o.options === undefined) {
      errors.push({
        path: `/${member}`,
        message: 'the member "options": it stands beside the options a tap chooses among',
      });
    }
  }
  if (o.suppose !== undefined && o.options === undefined && o.box === undefined) {
    errors.push({
      path: "/suppose",
      message: 'the member "options" or "box": a supposition stands beside them',
    });
  }
  const given = readWords(o.words, errors, options);
  const places = readRow(o.order, errors, named);
  if (goal !== null && "order" in goal && places === 0 && o.order === undefined) {
    errors.push({ path: "", message: 'the member "order": the row of the chain the goal asks' });
  }
  if (goal !== null && "order" in goal && places > 0 && places < named) {
    errors.push({
      path: "/order/places",
      message: "a place for each thing, the chain of them all",
    });
  }
  const number = o.suppose === "number";
  const together = o.suppose === "together";
  if (o.suppose !== undefined && typeof o.suppose !== "boolean" && !number && !together) {
    errors.push({ path: "/suppose", message: 'true, false, "number" or "together"' });
  }
  const joins = o.join === true || o.join === "share";
  if (together && !(joins && isObject(o.goal) && Object.hasOwn(o.goal, "together"))) {
    errors.push({
      path: "/suppose",
      message: "the goal together beside the place of a new row its rows are added into",
    });
  }
  if (number && o.box === undefined) {
    errors.push({
      path: "/suppose",
      message: 'the member "box": a shape\'s number is supposed from it',
    });
  }
  const counts = isObject(o.goal) && Object.hasOwn(o.goal, "count");
  if (number && counts) {
    errors.push({ path: "/suppose", message: "true or false: a count asks no shape's number" });
  }
  const suppose = o.suppose === true || number;
  if (suppose && counts && o.box !== undefined && o.moves === undefined) {
    errors.push({
      path: "/suppose",
      message: 'the member "moves": things are supposed off or on balances that move',
    });
  }
  // A goal given that failed to read has its own error, and may still be a goal which.
  const which = isObject(o.goal) && Object.hasOwn(o.goal, "which");
  if (suppose && o.options !== undefined && !which && (goal !== null || o.goal === undefined)) {
    errors.push({
      path: "/suppose",
      message: "the goal which, by which a thing is supposed the heaviest or the lightest",
    });
  }
  return { words: given, places, suppose, supposeNumber: number, supposeTogether: together };
}

/** Whether the balances stay as laid: a member of a scene whose only move is the swap, on the "?". */
function readFixed(o: Readonly<Record<string, unknown>>, errors: SceneError[]): boolean {
  if (o.fixed === undefined) return false;
  if (typeof o.fixed !== "boolean") {
    errors.push({ path: "/fixed", message: "true or false" });
    return false;
  }
  const swaps = Array.isArray(o.moves) && o.moves.length === 1 && o.moves[0] === "swap";
  if (o.fixed && !(swaps && isObject(o.goal) && Object.hasOwn(o.goal, "count"))) {
    errors.push({
      path: "/fixed",
      message: 'a goal of a count and the swap alone: the only move that changes the "?"',
    });
  }
  return o.fixed;
}

/** The row of options: minBox to maxBox numbers from 1 to maxRowNumber, each once, in the order shown. */
function readBox(value: unknown, errors: SceneError[]): number[] {
  const box: number[] = [];
  if (value === undefined) return box;
  array(value, "/box", errors, minBox, maxBox)?.forEach((item, i) => {
    const at = pointer("/box", i);
    const n = integer(item, at, errors, 1, maxRowNumber);
    if (n === undefined) return;
    if (box.includes(n)) {
      errors.push({ path: at, message: "a number once in the box" });
    } else {
      box.push(n);
    }
  });
  return box;
}

/** What a row to be joined reads: shapes added on its left and numbers added on its right. */
function shapesAlone(balances: readonly Balance[], errors: SceneError[]): void {
  balances.forEach((b, i) => {
    const shapes = b.numbers.left.length === 0 && b.left.every((item) => item.minus !== true);
    if (!shapes || b.right.length > 0 || b.numbers.right.some((n) => n < 0)) {
      errors.push({
        path: pointer("/balances", i),
        message: "shapes added on the left and numbers added on the right: a row to be joined",
      });
    }
  });
}

/** Every thing on the rows equally often, by which their sum is shared at once. */
function sharedAlike(
  things: ReadonlyMap<string, unknown>,
  balances: readonly Balance[],
  errors: SceneError[],
): void {
  if (timesEach(things, balances) !== undefined) return;
  errors.push({
    path: "/balances",
    message: `rows on which each thing stands as often as the others, ${minShared} to ${maxShared} times in all`,
  });
}

/**
 * The goal of one of each thing together, beside a box of rows: where the scene lays no place of a
 * new row, which checks its rows itself, rows that add up to as many of each.
 */
function readTogether(
  errors: SceneError[],
  things: ReadonlyMap<string, unknown>,
  balances: readonly Balance[],
  rows: boolean,
  join: Pick<Scene, "join" | "joinShare">,
): void {
  if (!rows) {
    errors.push({ path: "/goal", message: 'the member "box" beside rows: a number of it answers' });
  }
  if (errors.length > 0) return;
  if (!join.join) shapesAlone(balances, errors);
  if (errors.length === 0 && !join.joinShare) sharedAlike(things, balances, errors);
}

/**
 * Whether the scene lays the place of a new row, {"join": true}: beside a box of rows alone, with no
 * supposition but of the goal of one of each together, and no numbers written, each row shapes added on its left and numbers added on its
 * right, so that any rows joined read "shapes = number"; two rows at least, and what all of them
 * hold together within a row's bounds, since the place is laid as wide as that. Where a row comes off a
 * row, {"join": "less"}, the new row holds one row at most, so the bounds are the rows' own; where
 * the rows added are shared, {"join": "share"}, each thing stands on them as often as the others.
 */
function readJoin(
  o: Readonly<Record<string, unknown>>,
  errors: SceneError[],
  things: ReadonlyMap<string, unknown>,
  balances: readonly Balance[],
  rows: boolean,
): boolean {
  const goal = (member: string) => isObject(o.goal) && Object.hasOwn(o.goal, member);
  const less = o.join === "less";
  const share = o.join === "share";
  if (o.join !== undefined && typeof o.join !== "boolean" && !less && !share) {
    errors.push({ path: "/join", message: 'true, false, "less" or "share"' });
    return false;
  }
  const lays = o.join === true || less || share;
  if (goal("joined") && !lays) {
    errors.push({ path: "", message: 'the member "join": the new row the goal asks' });
  }
  if (!lays) return false;
  if (!rows) {
    errors.push({ path: "/join", message: 'the member "box" beside rows: they are joined there' });
    return true;
  }
  if (goal("values")) {
    errors.push({
      path: "/join",
      message: "a goal of a number or of the new row: no number is written where rows are joined",
    });
  }
  if (o.suppose !== undefined && o.suppose !== false && o.suppose !== "together") {
    errors.push({ path: "/suppose", message: "false: where rows are joined nothing is supposed" });
  }
  // Rows that failed to read have their own errors.
  if (errors.length > 0) return true;
  if (balances.length < minJoined) {
    errors.push({ path: "/balances", message: `${minJoined} rows at least, to be joined` });
  }
  shapesAlone(balances, errors);
  if (less) return true;
  const counts = new Map<string, number>();
  for (const item of balances.flatMap((b) => b.left)) {
    counts.set(item.thing, (counts.get(item.thing) ?? 0) + item.count);
  }
  const total = balances.flatMap((b) => b.numbers.right).reduce((sum, n) => sum + n, 0);
  if (
    counts.size > maxItems ||
    [...counts.values()].some((n) => n > maxRowCount) ||
    total > maxRowNumber
  ) {
    errors.push({
      path: "/balances",
      message: `rows that hold together at most ${maxItems} shapes, ${maxRowCount} of each and ${maxRowNumber}`,
    });
  } else if (share && errors.length === 0) {
    sharedAlike(things, balances, errors);
  }
  return true;
}

/**
 * What the goal's answer needs: moves, or a tap on the box, a count or a number; the shapes'
 * numbers are written from the box; any other goal's answer is a tap on an option.
 */
function needsOf(o: Readonly<Record<string, unknown>>, errors: SceneError[]): void {
  const goal = o.goal;
  if (goal === undefined) return;
  const has = (member: string) => isObject(goal) && Object.hasOwn(goal, member);
  if (has("values")) {
    if (o.box === undefined) {
      errors.push({
        path: "",
        message: 'the member "box" is missing: its numbers are written in the shapes',
      });
    }
  } else if (has("count") || has("weight") || has("together")) {
    if (o.moves === undefined && o.box === undefined) {
      errors.push({
        path: "",
        message: 'the member "moves" or "box" is missing: they reach a count or a number',
      });
    }
    if (isObject(goal) && goal.beside !== undefined && o.moves === undefined) {
      errors.push({
        path: "/goal/beside",
        message: 'the member "moves": a step on the way is a state that moves reach',
      });
    }
  } else if (o.options === undefined && !has("joined")) {
    errors.push({ path: "", message: 'the member "options" is missing: a goal\'s answer is one' });
  }
}

/** Whether the balances as given lay a number on a pan, before they are read. */
function laysNumbers(value: unknown): boolean {
  if (!Array.isArray(value)) return false;
  return value.some(
    (b) =>
      isObject(b) &&
      [b.left, b.right].some(
        (pan) =>
          Array.isArray(pan) && pan.some((item) => isObject(item) && Object.hasOwn(item, "number")),
      ),
  );
}

/** What a scene lays that stands in place of things and balances: none of their members. */
const alone = {
  things: new Map(),
  balances: [],
  options: [],
  moves: [],
  fixed: false,
  box: [],
  words: {},
  places: 0,
  suppose: false,
  supposeNumber: false,
  supposeTogether: false,
  join: false,
  joinLess: false,
  joinShare: false,
  alike: null,
  lever: null,
} as const;

/** A scene of two groups on a beam at the mean of all: nothing beside them but what it asks. */
function readBeam(input: unknown): Read<Scene> {
  const errors: SceneError[] = [];
  const o = object(input, "", errors, ["lever"], ["goal"]) as Readonly<Record<string, unknown>>;
  const lever = readLever(o.lever, errors);
  const goal = readLeverGoal(o.goal, errors, lever);
  if (lever === undefined || errors.length > 0) return { ok: false, errors };
  return { ok: true, scene: { ...alone, goal, lever } };
}

/** A scene of things alike that the learner weighs: nothing beside them but what it asks. */
function readTrial(input: unknown): Read<Scene> {
  const errors: SceneError[] = [];
  const o = object(input, "", errors, ["alike"], ["goal"]) as Readonly<Record<string, unknown>>;
  const alike = readAlike(o.alike, errors);
  const goal = readAlikeGoal(o.goal, errors, alike);
  if (alike === undefined || errors.length > 0) return { ok: false, errors };
  return { ok: true, scene: { ...alone, goal, alike } };
}

/**
 * A scene of the kind, or every error it names. Options, moves and a box are one of the three: a
 * tap chooses the answer, the learner changes the balances, or a tap on the box answers rows of
 * shapes or writes their numbers; the pans of the last two may hold numbers, as may the things a
 * number asks, and nothing else. Beside a goal of a count a box may stand with moves too, and its
 * balances hold things alone. A goal of a count or a number needs moves or a box, of the shapes'
 * numbers a box, and any other goal options; a row beside a box is level. Rows beside a box may be
 * joined into a new one, or one taken off another there, which a goal may ask, and then no number is
 * written, and nothing supposed but what one of each comes to. Things alike that the learner weighs, or
 * two groups on a beam, stand in place of it all.
 */
export function readScene(input: unknown): Read<Scene> {
  if (isObject(input) && Object.hasOwn(input, "alike")) return readTrial(input);
  if (isObject(input) && Object.hasOwn(input, "lever")) return readBeam(input);
  const errors: SceneError[] = [];
  const o = object(
    input,
    "",
    errors,
    ["things", "balances"],
    ["options", "moves", "fixed", "box", "goal", "words", "order", "suppose", "join"],
  );
  if (o === undefined) return { ok: false, errors };
  const counts = isObject(o.goal) && Object.hasOwn(o.goal, "count");
  const counted = o.box !== undefined && counts;
  const rows = o.box !== undefined && !counts;
  const things = readThings(o.things, errors, rows);
  const refusedNumbers = (): string | undefined => {
    if (counted) return "a thing: the box answers a count of things";
    return o.moves === undefined && !rows
      ? "a thing: a number lies only on a balance of moves or beside a box"
      : undefined;
  };
  const rules: PanRules = {
    // Each copy of a thing on a row is drawn, so a row holds fewer than a pan.
    most: rows || laysNumbers(o.balances) ? maxRowCount : maxCount,
    numbersTo: rows ? maxRowNumber : maxNumber,
    numbersRefused: refusedNumbers(),
    minusRefused: rows ? undefined : "no minus: a term is taken away only on a row beside the box",
  };
  const balances = readBalances(o.balances, errors, things, rules);
  const options = readOptions(o.options, errors, things);
  const moves = readMoves(o.moves, errors);
  const fixed = readFixed(o, errors);
  const box = readBox(o.box, errors);
  const goal = readGoal(o.goal, errors, things, rules);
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
  if (o.box !== undefined && (o.options !== undefined || (o.moves !== undefined && !counts))) {
    errors.push({
      path: "/box",
      message:
        "a box beside no options, and beside moves only where the goal asks a count: a tap on its numbers answers the rows",
    });
  }
  needsOf(o, errors);
  if (rows) {
    // A row beside the box is "… = …", a level balance.
    balances.forEach((b, i) => {
      if (b.tilt !== "level") {
        errors.push({
          path: pointer(pointer("/balances", i), "tilt"),
          message: "level: a row of the box",
        });
      }
    });
  }
  const beside = readBeside(o, errors, options, named, goal);
  const join = readJoin(o, errors, things, balances, rows);
  const joinShare = join && o.join === "share";
  if (asksTogether(goal)) readTogether(errors, things, balances, rows, { join, joinShare });
  if (errors.length > 0) return { ok: false, errors };
  return {
    ok: true,
    scene: {
      things,
      balances,
      options,
      moves,
      fixed,
      box,
      goal,
      ...beside,
      join,
      joinLess: join && o.join === "less",
      joinShare,
      alike: null,
      lever: null,
    },
  };
}
