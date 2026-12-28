// A scene of the kind cards, read from its JSON by hand as cards.schema.json has it: the signs the
// scene names with their values, the cards in groups, each giving a value to every sign, the
// options to choose among, how a tap chooses, the table of signs and at most one goal; a card may
// be a thing of the shared set of pictures or a domino tile, a group may stand in a holder or lay
// its tiles in a row, a chain or a ring, an option may name what it answers, lay a count or try a
// tile in the gap, a tap may lay a tile in a gap, and a goal may count the cards or read the tiles'
// dots. The reading refuses what the schema
// cannot say — an ID given twice, a sign or a value the scene does not name, a card that leaves a
// sign out — and never takes what the schema refuses.
import { array, integer, isObject, map, object, pointer, string } from "../../cores/json.js";
import type { Read, SceneError } from "../../cores/kind.js";

/** The ID of a card, a group or an option: a part's ID, as the widget gives it, by itself. */
export const partId = /^[A-Za-z0-9][A-Za-z0-9_.-]{0,23}$/;
/** The ID of a sign, a value, a column or a picture: kebab-case, with no colon. */
export const nameId = /^[a-z0-9][a-z0-9-]{0,23}$/;

export const maxSigns = 10;
export const maxValues = 12;
export const maxGroups = 6;
export const maxCards = 20;
export const maxOptions = 8;
export const maxColumns = 8;
export const maxLabel = 80;
export const maxText = 300;
/** The most conditions an all or an any joins, and the deepest they nest, a literal at depth 1. */
export const maxJoined = 8;
export const maxDepth = 4;
/** The most a goal of parts counts for one value, as the legs of a pig. */
export const maxEach = 10;
/** The greatest number an option names or a goal of a group holds. */
export const maxNumber = 9_999;

/** The most dots a half of a tile shows, as a die lays them. */
export const maxDots = 6;
/** The most tiles a chain or a ring lays, as the topic's longest chain fits a phone's sheet. */
export const maxChain = 6;
/** The fewest tiles a ring lays, the fewest that close round a rectangle. */
export const minRing = 3;

/** How a group lays its tiles: apart in a row, end to end in a chain, or end to end round a ring. */
export const layouts = ["row", "chain", "ring"] as const;
export type Layout = (typeof layouts)[number];

/** A half of a tile: its dots, 0 for a blank one, or hidden, as a "?" or under a cloud. */
export type Half = number | "?" | "cloud";
export const hidden = ["?", "cloud"] as const;

/** The greatest count of a part of the circles, a total of them and a number card. */
export const maxCount = 1000;
/** The most a part not told is looked for where nothing told of the circles passes it. */
export const commonCount = 100;
/** The most numbers the box of numbers holds to fill a part of the circles with. */
export const maxBox = 8;
/** The most cards a part of two circles holds, as many as a phone's part of a circle lays. */
export const maxInRegion = 6;
/** The most cards a part of three circles holds: in one circle alone or in none, and in two or all three. */
export const maxInThree = { alone: 4, shared: 3 } as const;
/** The most totals of parts together a scene of circles tells: each two of three circles, all three and one more. */
export const maxTotals = 5;
/** The most ways a fork supposes the parts of the circles, as many as a lesson's fork offers. */
export const maxWays = 4;
/** The most characters of a circle's label, which the panel writes in lines over half its width. */
export const maxCircleLabel = 32;
/** The most characters of the words before the count outside a circle, which stand beside it in a line. */
export const maxMissLabel = 10;

/**
 * The parts of circles that overlap, by their IDs, each the circles it lies in and no other, line
 * by line as the panel lays them: of two circles those of the first two alone; `out`, outside every
 * circle, inside the box round them.
 */
export const regionIds = [
  "in-1",
  "in-1-2",
  "in-2",
  "in-1-3",
  "in-1-2-3",
  "in-2-3",
  "in-3",
  "out",
] as const;
export type RegionId = (typeof regionIds)[number];
/** The circles, two or three, each with its label and its total, by their IDs. */
export const circleIds = ["circle-1", "circle-2", "circle-3"] as const;
export type CircleId = (typeof circleIds)[number];
/** The part of the total of some parts together, by its place in the scene's list from 0. */
export const totalId = (i: number): `total-${number}` => `total-${i + 1}`;
/** The part of the count outside a circle, by the circle's place from 0. */
export const missId = (i: number): `miss-${number}` => `miss-${i + 1}`;
/** The box of numbers to fill a part with, its part's ID; a number of it is `number-<n>`. */
export const numberBox = "box";
export const numberId = (n: number): string => `number-${n}`;

/** Which of the circles each part lies in: the first's, the second's, the third's. */
export const regionIn: Readonly<Record<RegionId, readonly [boolean, boolean, boolean]>> = {
  "in-1": [true, false, false],
  "in-1-2": [true, true, false],
  "in-2": [false, true, false],
  "in-1-3": [true, false, true],
  "in-1-2-3": [true, true, true],
  "in-2-3": [false, true, true],
  "in-3": [false, false, true],
  out: [false, false, false],
};

/** The parts of so many circles, in their order, the part outside where a box is round them. */
export const regionsOf = (circles: number, boxed: boolean): readonly RegionId[] =>
  regionIds.filter((id) => (id === "out" ? boxed : circles === 3 || !regionIn[id][2]));

/** A circle's total: a whole number, a "?" asked, or none written. */
export type Total = number | "?" | null;

/** One of the circles: its label, its total and the condition a card meets to lie in it. */
export interface CircleSet {
  readonly label: string;
  readonly total: Total;
  /** The condition of signs a card of the circles meets to lie in it; null where they lay no cards. */
  readonly of: Condition | null;
}

/** A way a fork supposes the circles: a count for each part it names, in the order of the parts. */
export type Way = { readonly [at in RegionId]?: number };

/** A total of some parts of the circles together: its words, the parts it adds, its number or a "?" asked. */
export interface PartsTotal {
  readonly label: string;
  /** The parts it adds, one or more, in their order. */
  readonly regions: readonly RegionId[];
  readonly total: number | "?";
}

/**
 * Two or three circles that overlap, each with its label and its total, and a box round them for
 * the outside where the scene names one: the cards of a group laid in the parts their signs put
 * them in, a count or a "?" written in a part, the totals of some parts together, the parts and
 * the circles' totals a tap fills with a number of a box of numbers, and the ways a fork supposes
 * the parts.
 */
export interface Circles {
  /** The circles, two or three. */
  readonly sets: readonly CircleSet[];
  /** The box round the circles, its label and its total; null for none, and no part outside. */
  readonly outside: { readonly label: string | null; readonly total: Total } | null;
  /** The group whose cards the circles lay, by its ID; null for none. */
  readonly cards: string | null;
  /** What a part shows written in it beside its cards: a count or a "?". */
  readonly regions: ReadonlyMap<RegionId, number | "?">;
  /** The totals of some parts together, as in two of three circles or in exactly one; none where empty. */
  readonly totals: readonly PartsTotal[];
  /** The parts and the circles' totals a tap fills, and the numbers of the box; null for none. */
  readonly fill: { readonly at: readonly string[]; readonly numbers: readonly number[] } | null;
  /** The ways a fork supposes the parts, each once, none where the scene names none. */
  readonly suppose: readonly Way[];
  /**
   * The words before the count a tap on a circle's name writes, how many are outside it, as
   * "cannot"; null where no tap writes any. Every circle and the box then have their totals told.
   */
  readonly miss: string | null;
}

/** The parts of the counts outside the circles, in the circles' order; none where no tap writes any. */
export const missIds = (circles: Circles | null): readonly ReturnType<typeof missId>[] =>
  circles === null || circles.miss === null ? [] : circles.sets.map((_, i) => missId(i));

/** What a group of things stands in, drawn behind them; none where the group names none. */
export const holders = ["basket", "box", "bush", "jar", "plate", "pond", "tree"] as const;
export type Holder = (typeof holders)[number];

export interface Value {
  readonly id: string;
  readonly label: string;
}

export interface Sign {
  readonly id: string;
  readonly label: string;
  readonly values: readonly Value[];
}

export interface Card {
  readonly id: string;
  /** A card of a task: the text of its statement, drawn in place of a picture; null for a creature. */
  readonly text: string | null;
  /** A thing: the name of its picture in the shared set, drawn small with no ID; null for none. */
  readonly picture: string | null;
  /** A domino tile: its two halves, left and right, or top and bottom where it stands; null for none. */
  readonly tile: readonly [Half, Half] | null;
  /** A number card of the circles: its whole number, drawn on a small card; null for none. */
  readonly number: number | null;
  /** The value the card gives each sign of the scene, by the sign's ID. */
  readonly signs: ReadonlyMap<string, string>;
}

export interface Group {
  readonly id: string;
  readonly label: string | null;
  readonly holder: Holder | null;
  /** How the group lays its tiles, a row where it names none; null for a group of no tiles. */
  readonly layout: Layout | null;
  /** Whether a row of tiles stands them up, each half over the other. */
  readonly upright: boolean;
  readonly cards: readonly Card[];
}

/** A sign that has a value, or that has any other. */
export type Literal =
  { readonly sign: string; readonly is: string } | { readonly sign: string; readonly not: string };

export type Condition =
  Literal | { readonly all: readonly Condition[] } | { readonly any: readonly Condition[] };

/** What an option names as an answer: a whole number, a set of groups, or a set of a sign's values. */
export type Names =
  | { readonly number: number }
  | { readonly groups: readonly string[] }
  | { readonly sign: string; readonly values: readonly string[] };

/**
 * A count a tap lays on the cards of every group: running numbers on each card that meets a
 * condition, every card where it names none; or on the first card of each value of a sign among
 * them, the others of that value faded.
 */
export type Count =
  | { readonly by: "things"; readonly of: Condition | null }
  | { readonly by: "kinds"; readonly sign: string; readonly of: Condition | null };

export interface Option {
  readonly id: string;
  readonly label: string;
  readonly names: Names | null;
  /** The count a tap on the option lays; null where a tap chooses it, if any does. */
  readonly count: Count | null;
  /** The tile a tap on the option tries in the gap, by its card's ID; null for none. */
  readonly try: string | null;
}

export interface Column {
  readonly id: string;
  readonly label: string;
  readonly literal: Literal;
}

export interface Table {
  /** The groups whose cards are the table's rows, in the order the scene names them. */
  readonly rows: readonly string[];
  readonly columns: readonly Column[];
}

export interface Choose {
  readonly many: boolean;
  /** The groups whose cards a tap chooses, as the scene names them. */
  readonly from: readonly string[];
  /** Whether the panel writes on each card chosen its number in the scene's order. */
  readonly number: boolean;
  /** Whether a tap chooses the options that lay no count as well. */
  readonly options: boolean;
  /** Whether a tap chooses a part of the circles as well. */
  readonly regions: boolean;
}

/**
 * A goal that counts the cards of its range: how many meet a condition; how many values of a sign
 * they give; the sum of a number for each value of a sign, as the legs of hens and pigs; the value
 * of a sign the most or the fewest of them give; or the group with the most, the fewest or exactly
 * so many cards that meet a condition.
 */
export type Counts =
  | { readonly form: "count"; readonly of: Condition }
  | { readonly form: "kinds"; readonly sign: string; readonly of: Condition | null }
  | { readonly form: "parts"; readonly sign: string; readonly each: ReadonlyMap<string, number> }
  | { readonly form: "most" | "fewest"; readonly sign: string; readonly of: Condition | null }
  | { readonly form: "group-most" | "group-fewest"; readonly of: Condition }
  | { readonly form: "group-holds"; readonly of: Condition; readonly number: number };

/** The members that name a goal's form, as the scene's JSON gives them, those of counts last. */
export const countForms = [
  "count",
  "kinds",
  "parts",
  "most",
  "fewest",
  "group-most",
  "group-fewest",
  "group-holds",
] as const;
const goalForms = [
  "signs",
  "like",
  "differs",
  ...countForms,
  "domino",
  "regions",
  "misses",
] as const;

/** What a goal of tiles reads off them, by its member domino. */
export const dominoForms = ["most", "fewest", "odd-total", "half", "fits", "cloud"] as const;

/**
 * A goal of tiles: the tiles with the most or the fewest dots; the tiles whose total no other
 * shares; the dots of the one hidden half of a chain or a ring, by the half it touches; the tiles
 * that fill the gap either way round; or the dots under one cloud, by the total of every tile.
 */
export type Domino =
  | { readonly form: "most" | "fewest" | "odd-total" | "half" | "fits" }
  | { readonly form: "cloud"; readonly total: number; readonly same: boolean };

/**
 * What a state is to hold: the cards of the groups it ranges over that meet a condition of signs;
 * that have every value the cards of a group share; or that differ from every other card of the
 * range by at least one of the signs named; or a count of those cards.
 */
export type Goal =
  | { readonly signs: Condition; readonly among: readonly string[] }
  | { readonly like: string; readonly among: readonly string[] }
  | { readonly differs: readonly string[]; readonly among: readonly string[] }
  | { readonly counts: Counts; readonly among: readonly string[] }
  | { readonly domino: Domino; readonly among: readonly string[] }
  | {
      /** The parts of the circles whose counts the goal adds, in the order of the parts. */
      readonly regions: readonly RegionId[];
      /** The least or the most the parts can hold together, where the givens leave it open. */
      readonly bound: "least" | "most" | null;
      readonly among: readonly string[];
    }
  | {
      /** The circles whose counts outside them the goal adds, in their order. */
      readonly misses: readonly CircleId[];
      readonly among: readonly string[];
    };

/** Where a tap lays a tile in a gap: the tiles of the group it takes them from, the row of options. */
export interface Place {
  readonly box: string;
}

export interface Scene {
  readonly signs: readonly Sign[];
  readonly groups: readonly Group[];
  readonly options: readonly Option[];
  readonly choose: Choose | null;
  readonly table: Table | null;
  readonly goal: Goal | null;
  readonly place: Place | null;
  readonly circles: Circles | null;
}

// A text's length is in characters, as the schema's maxLength counts them, not UTF-16 code units.
const label = (value: unknown, path: string, errors: SceneError[], max = maxLabel) => {
  const length = typeof value === "string" ? [...value].length : 0;
  if (typeof value !== "string" || length < 1 || length > max) {
    errors.push({ path, message: `a text of 1 to ${max} characters` });
    return undefined;
  }
  return value;
};

/** An ID not given before in its set; one given twice is named and not taken again. */
function fresh(
  value: unknown,
  path: string,
  errors: SceneError[],
  pattern: RegExp,
  what: string,
  taken: Set<string>,
): string | undefined {
  const id = string(value, path, errors, pattern, what);
  if (id === undefined) return undefined;
  if (taken.has(id)) {
    errors.push({ path, message: "this ID is given twice" });
    return undefined;
  }
  taken.add(id);
  return id;
}

/** A list of IDs, each once and each one of those known, at least min of them. */
function ids(
  value: unknown,
  path: string,
  errors: SceneError[],
  known: ReadonlySet<string>,
  what: string,
  max: number,
  min = 1,
): string[] | undefined {
  const items = array(value, path, errors, min, max);
  if (items === undefined) return undefined;
  const read: string[] = [];
  let ok = true;
  items.forEach((item, i) => {
    const at = pointer(path, i);
    if (typeof item !== "string" || !known.has(item)) {
      errors.push({ path: at, message: what });
      ok = false;
    } else if (read.includes(item)) {
      errors.push({ path: at, message: "this ID is given twice" });
      ok = false;
    } else {
      read.push(item);
    }
  });
  return ok ? read : undefined;
}

/** The signs a scene names, each with its values, at the path given; or undefined with their errors. */
export function readSigns(
  value: unknown,
  errors: SceneError[],
  path = "/signs",
): Sign[] | undefined {
  const items = array(value, path, errors, 1, maxSigns);
  if (items === undefined) return undefined;
  const taken = new Set<string>();
  const signs: Sign[] = [];
  items.forEach((item, i) => {
    const at = pointer(path, i);
    const o = object(item, at, errors, ["id", "label", "values"]);
    if (o === undefined) return;
    const id = fresh(o.id, pointer(at, "id"), errors, nameId, "a sign's ID", taken);
    const named = label(o.label, pointer(at, "label"), errors);
    const listed = array(o.values, pointer(at, "values"), errors, 1, maxValues);
    const valueIds = new Set<string>();
    const values: Value[] = [];
    listed?.forEach((v, j) => {
      const vat = pointer(pointer(at, "values"), j);
      const vo = object(v, vat, errors, ["id", "label"]);
      if (vo === undefined) return;
      const vid = fresh(vo.id, pointer(vat, "id"), errors, nameId, "a value's ID", valueIds);
      const vlabel = label(vo.label, pointer(vat, "label"), errors);
      if (vid !== undefined && vlabel !== undefined) values.push({ id: vid, label: vlabel });
    });
    if (id !== undefined && named !== undefined && listed !== undefined) {
      signs.push({ id, label: named, values });
    }
  });
  return signs;
}

/** The value a sign has, or that a literal names, read against the scene's signs. */
function signValue(
  value: unknown,
  sign: Sign | undefined,
  path: string,
  errors: SceneError[],
): string | undefined {
  if (sign === undefined) return undefined;
  const id = typeof value === "string" ? value : undefined;
  if (id === undefined || !sign.values.some((v) => v.id === id)) {
    errors.push({ path, message: `a value of the sign "${sign.id}"` });
    return undefined;
  }
  return id;
}

/** A sign of the scene, by its ID. */
function signNamed(
  value: unknown,
  path: string,
  errors: SceneError[],
  signs: readonly Sign[],
): Sign | undefined {
  const sign = signs.find((s) => s.id === value);
  if (sign === undefined) errors.push({ path, message: "a sign of the scene" });
  return sign;
}

function readCard(
  value: unknown,
  path: string,
  errors: SceneError[],
  signs: readonly Sign[] | undefined,
  taken: Set<string>,
): Card | undefined {
  const o = object(value, path, errors, ["id"], ["signs", "text", "picture", "tile", "number"]);
  if (o === undefined) return undefined;
  const id = fresh(o.id, pointer(path, "id"), errors, partId, "a card's ID", taken);
  const text = o.text === undefined ? null : label(o.text, pointer(path, "text"), errors, maxText);
  const picture =
    o.picture === undefined
      ? null
      : string(o.picture, pointer(path, "picture"), errors, nameId, "a picture's name");
  const tile = o.tile === undefined ? null : readTile(o.tile, pointer(path, "tile"), errors);
  const number =
    o.number === undefined ? null : integer(o.number, pointer(path, "number"), errors, 0, maxCount);
  if ([o.text, o.picture, o.tile, o.number].filter((m) => m !== undefined).length > 1) {
    errors.push({
      path,
      message: 'at most one of the members "text", "picture", "tile" and "number"',
    });
  }
  // A card of a scene with no signs may leave its own out.
  const given = o.signs === undefined ? {} : o.signs;
  const values = readSignValues(given, pointer(path, "signs"), errors, signs);
  if (
    id === undefined ||
    text === undefined ||
    picture === undefined ||
    tile === undefined ||
    number === undefined ||
    values === undefined
  ) {
    return undefined;
  }
  return { id, text, picture, tile, number, signs: values };
}

/**
 * The value a card gives each sign of the scene, every one and no other, by the sign's ID; or
 * undefined where they are no object. A sign left out, one the scene lacks or a value its sign
 * lacks adds its error, and the map leaves it out.
 */
export function readSignValues(
  value: unknown,
  path: string,
  errors: SceneError[],
  signs: readonly Sign[] | undefined,
): Map<string, string> | undefined {
  const given = map(value, path, errors);
  if (given === undefined) return undefined;
  const values = new Map<string, string>();
  if (signs === undefined) return values;
  for (const name of Object.keys(given)) {
    if (!signs.some((sign) => sign.id === name)) {
      errors.push({ path: pointer(path, name), message: "no sign of the scene has this ID" });
    }
  }
  for (const sign of signs) {
    if (!Object.hasOwn(given, sign.id)) {
      errors.push({ path, message: `the sign "${sign.id}" is missing` });
      continue;
    }
    const v = signValue(given[sign.id], sign, pointer(path, sign.id), errors);
    if (v !== undefined) values.set(sign.id, v);
  }
  return values;
}

/** A tile's two halves, each its dots from 0 to maxDots, or hidden as "?" or "cloud". */
function readTile(
  value: unknown,
  path: string,
  errors: SceneError[],
): readonly [Half, Half] | undefined {
  const items = array(value, path, errors, 2, 2);
  if (items === undefined) return undefined;
  const halves = items.map((item, i): Half | undefined => {
    if (typeof item === "string" && (hidden as readonly string[]).includes(item)) {
      return item as Half;
    }
    if (typeof item === "number" && Number.isInteger(item) && item >= 0 && item <= maxDots) {
      return item;
    }
    errors.push({ path: pointer(path, i), message: `0 to ${maxDots} dots, "?" or "cloud"` });
    return undefined;
  });
  const [first, second] = halves;
  return first === undefined || second === undefined ? undefined : [first, second];
}

/** Whether a tile's half is hidden, a "?" or a cloud. */
export const isHidden = (half: Half): half is "?" | "cloud" => typeof half === "string";

/** Whether a card is a tile both of whose halves show their dots. */
export const isKnown = (card: Card): boolean =>
  card.tile !== null && !isHidden(card.tile[0]) && !isHidden(card.tile[1]);

/** Whether a card is a gap: a tile both of whose halves are "?". */
export const isGap = (card: Card): boolean => card.tile?.[0] === "?" && card.tile[1] === "?";

function readGroups(
  value: unknown,
  errors: SceneError[],
  signs: readonly Sign[] | undefined,
  taken: Set<string>,
): Group[] | undefined {
  const items = array(value, "/groups", errors, 1, maxGroups);
  if (items === undefined) return undefined;
  const groups: Group[] = [];
  items.forEach((item, i) => {
    const at = pointer("/groups", i);
    const o = object(item, at, errors, ["id", "cards"], ["label", "holder", "layout", "upright"]);
    if (o === undefined) return;
    const id = fresh(o.id, pointer(at, "id"), errors, partId, "a group's ID", taken);
    const named = o.label === undefined ? null : label(o.label, pointer(at, "label"), errors);
    const holder =
      o.holder === undefined
        ? null
        : (string(o.holder, pointer(at, "holder"), errors, holders, "a holder of the kind") as
            | Holder
            | undefined);
    const listed = array(o.cards, pointer(at, "cards"), errors, 1, maxCards);
    const cards = (listed ?? []).map((card, j) =>
      readCard(card, pointer(pointer(at, "cards"), j), errors, signs, taken),
    );
    const read = cards.filter((card) => card !== undefined);
    // A group a card of which did not read is not laid, its error named already.
    const whole = listed !== undefined && read.length === listed.length;
    const laid = readLayout(o, at, errors, whole ? read : undefined);
    if (
      id !== undefined &&
      named !== undefined &&
      holder !== undefined &&
      listed !== undefined &&
      laid !== undefined
    ) {
      groups.push({ id, label: named, holder, ...laid, cards: read });
    }
  });
  return groups;
}

/**
 * How a group lays its cards: a group of tiles, every card a tile, in a row where it names no
 * layout, a chain of 2 tiles to maxChain or a ring of minRing to maxChain, and upright only in a
 * row; a group of no tiles names neither. Its cards are those read, undefined where the list did
 * not.
 */
function readLayout(
  o: Readonly<Record<string, unknown>>,
  path: string,
  errors: SceneError[],
  cards: readonly Card[] | undefined,
): { readonly layout: Layout | null; readonly upright: boolean } | undefined {
  const layout =
    o.layout === undefined
      ? "row"
      : (string(o.layout, pointer(path, "layout"), errors, layouts, "row, chain or ring") as
          | Layout
          | undefined);
  if (o.upright !== undefined && typeof o.upright !== "boolean") {
    errors.push({ path: pointer(path, "upright"), message: "true or false" });
    return undefined;
  }
  const upright = o.upright === true;
  if (layout === undefined || cards === undefined) return undefined;
  const tiles = cards.filter((card) => card.tile !== null).length;
  if (tiles === 0) {
    if (o.layout === undefined && o.upright === undefined) return { layout: null, upright };
    errors.push({ path, message: "a layout of tiles only in a group of tiles" });
    return undefined;
  }
  if (tiles < cards.length) {
    errors.push({ path: pointer(path, "cards"), message: "every card a tile, or none" });
    return undefined;
  }
  if (upright && layout !== "row") {
    errors.push({ path: pointer(path, "upright"), message: "tiles upright only in a row" });
    return undefined;
  }
  const least = layout === "ring" ? minRing : 2;
  if (layout !== "row" && (cards.length < least || cards.length > maxChain)) {
    errors.push({
      path: pointer(path, "cards"),
      message: `a ${layout} of ${least} to ${maxChain} tiles`,
    });
    return undefined;
  }
  return { layout, upright };
}

/** A count an option lays: by things or by the kinds of a sign, of the cards a condition takes. */
function readCount(
  value: unknown,
  path: string,
  errors: SceneError[],
  signs: readonly Sign[],
): Count | undefined {
  const o = object(value, path, errors, ["by"], ["sign", "of"]);
  if (o === undefined) return undefined;
  const by = string(o.by, pointer(path, "by"), errors, ["things", "kinds"], '"things" or "kinds"');
  const of = o.of === undefined ? null : readCondition(o.of, pointer(path, "of"), errors, signs, 1);
  if (by === "things") {
    if (o.sign !== undefined) {
      errors.push({
        path: pointer(path, "sign"),
        message: "no member of this name is allowed here",
      });
      return undefined;
    }
    return of === undefined ? undefined : { by, of };
  }
  if (by === undefined) return undefined;
  if (o.sign === undefined) {
    errors.push({ path, message: 'the member "sign" is missing' });
    return undefined;
  }
  const sign = signNamed(o.sign, pointer(path, "sign"), errors, signs);
  return sign === undefined || of === undefined ? undefined : { by: "kinds", sign: sign.id, of };
}

/** What an option names as an answer, by its member number, groups or sign and values; at most one. */
function readNames(
  o: Readonly<Record<string, unknown>>,
  path: string,
  errors: SceneError[],
  signs: readonly Sign[],
  groups: ReadonlySet<string>,
): Names | null | undefined {
  const forms = ["number", "groups", "values"].filter((m) => Object.hasOwn(o, m));
  if (forms.length > 1 || (Object.hasOwn(o, "count") && forms.length > 0)) {
    errors.push({
      path,
      message: 'at most one of the members "number", "groups", "values" and "count"',
    });
    return undefined;
  }
  if (Object.hasOwn(o, "sign") !== Object.hasOwn(o, "values")) {
    errors.push({ path, message: 'the members "sign" and "values" together' });
    return undefined;
  }
  if (forms.length === 0) return null;
  if (forms[0] === "number") {
    const number = integer(o.number, pointer(path, "number"), errors, 0, maxNumber);
    return number === undefined ? undefined : { number };
  }
  if (forms[0] === "groups") {
    const named = ids(
      o.groups,
      pointer(path, "groups"),
      errors,
      groups,
      "a group of the scene",
      maxGroups,
      0,
    );
    return named === undefined ? undefined : { groups: named };
  }
  const sign = signNamed(o.sign, pointer(path, "sign"), errors, signs);
  if (sign === undefined) return undefined;
  const values = ids(
    o.values,
    pointer(path, "values"),
    errors,
    new Set(sign.values.map((v) => v.id)),
    `a value of the sign "${sign.id}"`,
    maxValues,
  );
  return values === undefined ? undefined : { sign: sign.id, values };
}

function readOptions(
  value: unknown,
  errors: SceneError[],
  taken: Set<string>,
  // The signs and the groups an option may name, none where they did not read whole: an option is
  // then read for its ID and words alone, so a broken sign names no error of the options.
  signs: readonly Sign[] | undefined,
  groups: ReadonlySet<string> | undefined,
): Option[] {
  if (value === undefined) return [];
  const items = array(value, "/options", errors, 1, maxOptions);
  const options: Option[] = [];
  items?.forEach((item, i) => {
    const at = pointer("/options", i);
    const o = object(
      item,
      at,
      errors,
      ["id", "label"],
      ["number", "groups", "sign", "values", "count", "try"],
    );
    if (o === undefined) return;
    const id = fresh(o.id, pointer(at, "id"), errors, partId, "an option's ID", taken);
    const named = label(o.label, pointer(at, "label"), errors);
    if (signs === undefined || groups === undefined) return;
    const names = readNames(o, at, errors, signs, groups);
    const count =
      o.count === undefined ? null : readCount(o.count, pointer(at, "count"), errors, signs);
    const tried =
      o.try === undefined ? null : string(o.try, pointer(at, "try"), errors, partId, "a card's ID");
    const beside = ["number", "groups", "sign", "values", "count"].some((m) => Object.hasOwn(o, m));
    if (o.try !== undefined && beside) {
      errors.push({ path: at, message: 'nothing beside the member "try"' });
      return;
    }
    if (
      id !== undefined &&
      named !== undefined &&
      names !== undefined &&
      count !== undefined &&
      tried !== undefined
    ) {
      options.push({ id, label: named, names, count, try: tried });
    }
  });
  return options;
}

/** A sign and one of its values, as a literal and a column give them. */
function readLiteral(
  o: Readonly<Record<string, unknown>>,
  path: string,
  errors: SceneError[],
  signs: readonly Sign[],
): Literal | undefined {
  const sign = signNamed(o.sign, pointer(path, "sign"), errors, signs);
  const has = Object.hasOwn(o, "is");
  if (has === Object.hasOwn(o, "not")) {
    errors.push({ path, message: 'one of the members "is" and "not"' });
    return undefined;
  }
  const member = has ? "is" : "not";
  const v = signValue(o[member], sign, pointer(path, member), errors);
  if (sign === undefined || v === undefined) return undefined;
  return has ? { sign: sign.id, is: v } : { sign: sign.id, not: v };
}

/**
 * A condition of the scene's signs — a literal, or conditions joined by all or any, nested at most
 * maxDepth deep, the condition given at the depth given, 1 for one of its own —, or undefined with
 * its errors added.
 */
export function readCondition(
  value: unknown,
  path: string,
  errors: SceneError[],
  signs: readonly Sign[],
  depth: number,
): Condition | undefined {
  if (!isObject(value)) {
    errors.push({ path, message: "an object" });
    return undefined;
  }
  const join = Object.hasOwn(value, "all") ? "all" : Object.hasOwn(value, "any") ? "any" : null;
  if (join === null) {
    const o = object(value, path, errors, ["sign"], ["is", "not"]);
    return o === undefined ? undefined : readLiteral(o, path, errors, signs);
  }
  const o = object(value, path, errors, [join]);
  if (o === undefined) return undefined;
  if (depth >= maxDepth) {
    errors.push({ path, message: `conditions nested at most ${maxDepth} deep` });
    return undefined;
  }
  const at = pointer(path, join);
  const items = array(o[join], at, errors, 1, maxJoined);
  if (items === undefined) return undefined;
  const read = items.map((item, i) =>
    readCondition(item, pointer(at, i), errors, signs, depth + 1),
  );
  if (read.some((c) => c === undefined)) return undefined;
  const conditions = read as Condition[];
  return join === "all" ? { all: conditions } : { any: conditions };
}

function readChoose(
  value: unknown,
  errors: SceneError[],
  groups: ReadonlySet<string>,
): Choose | null | undefined {
  if (value === undefined) return null;
  const o = object(value, "/choose", errors, [], ["many", "from", "number", "options", "regions"]);
  if (o === undefined) return undefined;
  let ok = true;
  for (const member of ["many", "number", "options", "regions"]) {
    if (o[member] !== undefined && typeof o[member] !== "boolean") {
      errors.push({ path: pointer("/choose", member), message: "true or false" });
      ok = false;
    }
  }
  const from =
    o.from === undefined
      ? [...groups]
      : ids(o.from, "/choose/from", errors, groups, "a group of the scene", maxGroups, 0);
  if (from === undefined || !ok) return undefined;
  return {
    many: o.many === true,
    from,
    number: o.number === true,
    options: o.options !== false,
    regions: o.regions === true,
  };
}

function readTable(
  value: unknown,
  errors: SceneError[],
  signs: readonly Sign[],
  groups: ReadonlySet<string>,
): Table | null | undefined {
  if (value === undefined) return null;
  const o = object(value, "/table", errors, ["columns"], ["rows"]);
  if (o === undefined) return undefined;
  const rows =
    o.rows === undefined
      ? [...groups]
      : ids(o.rows, "/table/rows", errors, groups, "a group of the scene", maxGroups);
  const items = array(o.columns, "/table/columns", errors, 1, maxColumns);
  const taken = new Set<string>();
  const columns: Column[] = [];
  items?.forEach((item, i) => {
    const at = pointer("/table/columns", i);
    const c = object(item, at, errors, ["id", "label", "sign"], ["is", "not"]);
    if (c === undefined) return;
    const id = fresh(c.id, pointer(at, "id"), errors, nameId, "a column's ID", taken);
    const named = label(c.label, pointer(at, "label"), errors);
    const literal = readLiteral(c, at, errors, signs);
    if (id !== undefined && named !== undefined && literal !== undefined) {
      columns.push({ id, label: named, literal });
    }
  });
  if (rows === undefined || items === undefined || columns.length !== items.length) {
    return undefined;
  }
  return { rows, columns };
}

/** The members of a goal of counts beside its form and among, by its form. */
const countMembers: Readonly<Record<(typeof countForms)[number], readonly string[]>> = {
  count: [],
  kinds: ["of"],
  parts: ["each"],
  most: ["of"],
  fewest: ["of"],
  "group-most": [],
  "group-fewest": [],
  "group-holds": ["number"],
};

function readCounts(
  o: Readonly<Record<string, unknown>>,
  form: (typeof countForms)[number],
  errors: SceneError[],
  signs: readonly Sign[],
): Counts | undefined {
  const at = pointer("/goal", form);
  if (form === "kinds" || form === "most" || form === "fewest" || form === "parts") {
    const sign = signNamed(o[form], at, errors, signs);
    if (form === "parts") {
      const given = map(o.each, "/goal/each", errors);
      if (given === undefined) return undefined;
      const each = new Map<string, number>();
      const names = Object.keys(given);
      if (names.length === 0) errors.push({ path: "/goal/each", message: "a value at least" });
      for (const name of names) {
        const v = signValue(name, sign, pointer("/goal/each", name), errors);
        const n = integer(given[name], pointer("/goal/each", name), errors, 1, maxEach);
        if (v !== undefined && n !== undefined) each.set(v, n);
      }
      return sign !== undefined && each.size === names.length && names.length > 0
        ? { form, sign: sign.id, each }
        : undefined;
    }
    const of = o.of === undefined ? null : readCondition(o.of, "/goal/of", errors, signs, 1);
    return sign === undefined || of === undefined ? undefined : { form, sign: sign.id, of };
  }
  const of = readCondition(o[form], at, errors, signs, 1);
  if (form === "group-holds") {
    const number = integer(o.number, "/goal/number", errors, 0, maxNumber);
    return of === undefined || number === undefined ? undefined : { form, of, number };
  }
  return of === undefined ? undefined : { form, of };
}

function readGoal(
  value: unknown,
  errors: SceneError[],
  signs: readonly Sign[],
  groups: readonly Group[],
): Goal | null | undefined {
  if (value === undefined) return null;
  if (!isObject(value)) {
    errors.push({ path: "/goal", message: "an object" });
    return undefined;
  }
  const forms = goalForms.filter((form) => Object.hasOwn(value, form));
  if (forms.length !== 1) {
    errors.push({
      path: "/goal",
      message: `one of the members ${goalForms
        .slice(0, -1)
        .map((form) => `"${form}"`)
        .join(", ")} and "${goalForms.at(-1)}"`,
    });
    return undefined;
  }
  const form = forms[0] as (typeof goalForms)[number];
  if (form === "domino") return readDomino(value, errors, groups);
  if (form === "regions") return readRegionsGoal(value, errors);
  if (form === "misses") return readMissesGoal(value, errors);
  const extra = form in countMembers ? countMembers[form as (typeof countForms)[number]] : [];
  const o = object(
    value,
    "/goal",
    errors,
    [form, ...extra.filter((m) => m !== "of")],
    ["among", ...extra.filter((m) => m === "of")],
  );
  if (o === undefined) return undefined;
  const known = new Set(groups.map((group) => group.id));
  const at = pointer("/goal", form);

  if (form === "signs") {
    const condition = readCondition(o.signs, at, errors, signs, 1);
    const among = readAmong(o.among, errors, known, undefined);
    return condition === undefined || among === undefined ? undefined : { signs: condition, among };
  }
  if (form === "like") {
    const group = groups.find((g) => g.id === o.like);
    if (group === undefined) {
      errors.push({ path: at, message: "a group of the scene" });
      return undefined;
    }
    if (shared(group, signs).length === 0) {
      errors.push({ path: at, message: "a group whose cards share a value of some sign" });
      return undefined;
    }
    const among = readAmong(o.among, errors, known, group.id);
    return among === undefined ? undefined : { like: group.id, among };
  }
  if (form === "differs") {
    const named = ids(
      o.differs,
      at,
      errors,
      new Set(signs.map((sign) => sign.id)),
      "a sign of the scene",
      maxSigns,
    );
    const among = readAmong(o.among, errors, known, undefined);
    return named === undefined || among === undefined ? undefined : { differs: named, among };
  }
  const counts = readCounts(o, form, errors, signs);
  const among = readAmong(o.among, errors, known, undefined);
  return counts === undefined || among === undefined ? undefined : { counts, among };
}

/**
 * A goal of tiles, over the groups among names: for fits, every row of tiles where it names none,
 * the tiles to choose from; for the others every group. A cloud's goal names the total of every
 * tile of its range and, where more than one cloud hides dots, that each hides as many.
 */
function readDomino(
  value: Readonly<Record<string, unknown>>,
  errors: SceneError[],
  groups: readonly Group[],
): Goal | undefined {
  const cloud = value.domino === "cloud";
  const o = object(value, "/goal", errors, cloud ? ["domino", "total"] : ["domino"], [
    "among",
    ...(cloud ? ["same"] : []),
  ]);
  if (o === undefined) return undefined;
  const form = string(o.domino, "/goal/domino", errors, dominoForms, "a goal of tiles") as
    | (typeof dominoForms)[number]
    | undefined;
  const total = cloud ? integer(o.total, "/goal/total", errors, 0, maxNumber) : 0;
  if (o.same !== undefined && typeof o.same !== "boolean") {
    errors.push({ path: "/goal/same", message: "true or false" });
    return undefined;
  }
  const rows = groups.filter((g) => g.layout === "row").map((g) => g.id);
  const known = new Set(form === "fits" && rows.length > 0 ? rows : groups.map((g) => g.id));
  const among =
    o.among === undefined
      ? [...known]
      : ids(
          o.among,
          "/goal/among",
          errors,
          new Set(groups.map((g) => g.id)),
          "a group of the scene",
          maxGroups,
        );
  if (form === undefined || total === undefined || among === undefined) return undefined;
  const domino: Domino =
    form === "cloud"
      ? { form, total, same: o.same === true }
      : { form: form as Exclude<typeof form, "cloud"> };
  return { domino, among };
}

/**
 * A goal of the count in parts of the circles: the parts it adds, each once, and the least or the
 * most they can hold where it asks one. Whether the scene has those parts is the circles' reading.
 */
function readRegionsGoal(
  value: Readonly<Record<string, unknown>>,
  errors: SceneError[],
): Goal | undefined {
  const o = object(value, "/goal", errors, ["regions"], ["bound"]);
  if (o === undefined) return undefined;
  const named = ids(
    o.regions,
    "/goal/regions",
    errors,
    new Set(regionIds),
    "a part of the circles",
    regionIds.length,
  );
  const bound =
    o.bound === undefined
      ? null
      : (string(o.bound, "/goal/bound", errors, ["least", "most"], '"least" or "most"') as
          | "least"
          | "most"
          | undefined);
  if (named === undefined || bound === undefined) return undefined;
  // The parts in their own order, so one goal is one JSON whatever order the scene names them in.
  const regions = regionIds.filter((id) => named.includes(id));
  return { regions, bound, among: [] };
}

/** A goal of how many are outside some circles, added up: the circles, each once. */
function readMissesGoal(
  value: Readonly<Record<string, unknown>>,
  errors: SceneError[],
): Goal | undefined {
  const o = object(value, "/goal", errors, ["misses"]);
  if (o === undefined) return undefined;
  const named = ids(
    o.misses,
    "/goal/misses",
    errors,
    new Set<string>(circleIds),
    "a circle",
    circleIds.length,
  );
  if (named === undefined) return undefined;
  return { misses: circleIds.filter((id) => named.includes(id)), among: [] };
}

/** A total of a circle or of the box round them: a whole number, or a "?" asked. */
function readTotal(value: unknown, path: string, errors: SceneError[]): Total | undefined {
  if (value === undefined) return null;
  if (value === "?") return "?";
  return integer(value, path, errors, 0, maxCount);
}

/**
 * Two or three circles, read against the scene's signs and groups: the sets, each with its label,
 * its total and, where the circles lay a group's cards, the condition a card meets to lie in it;
 * the box round them; what each part shows; the totals of some parts together; the parts and
 * circles' totals a tap fills, with the numbers of the box; and the ways a fork supposes the parts.
 * What follows from the cards' signs — which part each card lies in — is the kind's to check.
 */
function readCircles(
  value: unknown,
  errors: SceneError[],
  signs: readonly Sign[],
  groups: readonly Group[],
): Circles | null | undefined {
  if (value === undefined) return null;
  const path = "/circles";
  const o = object(
    value,
    path,
    errors,
    ["sets"],
    ["outside", "cards", "regions", "totals", "fill", "suppose", "miss"],
  );
  if (o === undefined) return undefined;
  const group = o.cards === undefined ? null : groups.find((g) => g.id === o.cards);
  if (group === undefined) {
    errors.push({ path: pointer(path, "cards"), message: "a group of the scene" });
  } else if (group !== null) {
    group.cards.forEach((card, i) => {
      if (card.picture === null && card.number === null) {
        errors.push({
          path: pointer(
            pointer(pointer(pointer("/groups", groups.indexOf(group)), "cards"), i),
            "id",
          ),
          message: "a thing or a number card in the circles",
        });
      }
    });
  }
  const listed = array(o.sets, pointer(path, "sets"), errors, 2, circleIds.length);
  const sets: CircleSet[] = [];
  listed?.forEach((item, i) => {
    const at = pointer(pointer(path, "sets"), i);
    const s = object(item, at, errors, ["label"], ["total", "of"]);
    if (s === undefined) return;
    const named = label(s.label, pointer(at, "label"), errors, maxCircleLabel);
    const total = readTotal(s.total, pointer(at, "total"), errors);
    let of: Condition | null | undefined = null;
    if (s.of !== undefined && group === null) {
      errors.push({
        path: pointer(at, "of"),
        message: "a condition only where the circles lay cards",
      });
      of = undefined;
    } else if (s.of === undefined && group !== null && group !== undefined) {
      errors.push({ path: at, message: 'the member "of" is missing' });
      of = undefined;
    } else if (s.of !== undefined) {
      of = readCondition(s.of, pointer(at, "of"), errors, signs, 1);
    }
    if (named !== undefined && total !== undefined && of !== undefined) {
      sets.push({ label: named, total, of });
    }
  });
  let outside: Circles["outside"] | undefined = null;
  if (o.outside !== undefined) {
    const at = pointer(path, "outside");
    const b = object(o.outside, at, errors, [], ["label", "total"]);
    const named =
      b?.label === undefined ? null : label(b.label, pointer(at, "label"), errors, maxCircleLabel);
    const total = b === undefined ? undefined : readTotal(b.total, pointer(at, "total"), errors);
    outside =
      b === undefined || named === undefined || total === undefined
        ? undefined
        : { label: named, total };
  }
  const parts = regionsOf(Array.isArray(o.sets) ? o.sets.length : 2, o.outside !== undefined);
  const slots = [...circleIds.slice(0, listed?.length ?? 2), ...parts];
  const regions = new Map<RegionId, number | "?">();
  if (o.regions !== undefined) {
    const given = map(o.regions, pointer(path, "regions"), errors);
    for (const [id, shown] of Object.entries(given ?? {})) {
      const at = pointer(pointer(path, "regions"), id);
      if (!(parts as readonly string[]).includes(id)) {
        errors.push({ path: at, message: "a part of the circles" });
        continue;
      }
      const read = shown === "?" ? "?" : integer(shown, at, errors, 0, maxCount);
      if (read !== undefined) regions.set(id as RegionId, read);
    }
  }
  const totals = o.totals === undefined ? [] : readTotals(o.totals, errors, parts);
  const fill = o.fill === undefined ? null : readFill(o.fill, errors, slots);
  const suppose = o.suppose === undefined ? [] : readWays(o.suppose, errors, parts);
  const miss = o.miss === undefined ? null : readMiss(o.miss, errors, sets, outside ?? null);
  if (
    group === undefined ||
    listed === undefined ||
    sets.length !== listed.length ||
    outside === undefined ||
    totals === undefined ||
    fill === undefined ||
    suppose === undefined ||
    miss === undefined
  ) {
    return undefined;
  }
  return {
    sets,
    outside,
    cards: group?.id ?? null,
    regions,
    totals,
    fill,
    suppose,
    miss,
  };
}

/**
 * The words before the count outside a circle, where a tap writes it: the count is the box's total
 * less the circle's, so both are told, and no circle holds more than the box.
 */
function readMiss(
  value: unknown,
  errors: SceneError[],
  sets: readonly CircleSet[],
  outside: Circles["outside"],
): string | undefined {
  const path = "/circles/miss";
  const o = object(value, path, errors, ["label"]);
  const all = outside?.total;
  if (typeof all !== "number") {
    errors.push({ path, message: "a box round the circles whose total is told" });
  } else {
    sets.forEach(({ total }, i) => {
      if (typeof total === "number" && total <= all) return;
      errors.push({
        path: pointer(pointer(pointer("/circles", "sets"), i), "total"),
        message: "a total told, no more than the box's, where a tap writes how many are outside",
      });
    });
  }
  return o === undefined ? undefined : label(o.label, pointer(path, "label"), errors, maxMissLabel);
}

/** The totals of some parts together, each its words, one part or more and its number, no parts twice. */
function readTotals(
  value: unknown,
  errors: SceneError[],
  parts: readonly RegionId[],
): readonly PartsTotal[] | undefined {
  const path = "/circles/totals";
  const items = array(value, path, errors, 1, maxTotals);
  if (items === undefined) return undefined;
  const before = errors.length;
  const seen = new Set<string>();
  const totals = items.flatMap((item, i): PartsTotal[] => {
    const at = pointer(path, i);
    const o = object(item, at, errors, ["label", "regions", "total"]);
    if (o === undefined) return [];
    const named = label(o.label, pointer(at, "label"), errors, maxCircleLabel);
    const added = ids(
      o.regions,
      pointer(at, "regions"),
      errors,
      new Set<string>(parts),
      "a part of the circles",
      parts.length,
    );
    const total = readTotal(o.total, pointer(at, "total"), errors);
    if (named === undefined || added === undefined || total === undefined || total === null) {
      return [];
    }
    // The parts in their own order, so one total is one JSON whatever order the scene names them
    // in.
    const regions = parts.filter((id) => added.includes(id));
    const key = regions.join(" ");
    if (seen.has(key)) {
      errors.push({ path: pointer(at, "regions"), message: "these parts are given twice" });
    }
    seen.add(key);
    return [{ label: named, regions, total }];
  });
  return errors.length > before ? undefined : totals;
}

/** The ways a fork supposes the parts, each a count for one part or more, and no way twice. */
function readWays(
  value: unknown,
  errors: SceneError[],
  parts: readonly RegionId[],
): readonly Way[] | undefined {
  const path = "/circles/suppose";
  const items = array(value, path, errors, 1, maxWays);
  if (items === undefined) return undefined;
  const before = errors.length;
  const seen = new Set<string>();
  const ways = items.map((item, i): Way => {
    const at = pointer(path, i);
    const own = errors.length;
    const given = map(item, at, errors);
    if (given === undefined) return {};
    if (Object.keys(given).length === 0) errors.push({ path: at, message: "a part supposed" });
    const counts = new Map<string, number>();
    for (const [id, n] of Object.entries(given)) {
      if (!(parts as readonly string[]).includes(id)) {
        errors.push({ path: pointer(at, id), message: "a part of the circles" });
        continue;
      }
      const count = integer(n, pointer(at, id), errors, 0, maxCount);
      if (count !== undefined) counts.set(id, count);
    }
    // The parts in their own order, so one way is one JSON whatever order the scene names them in.
    const way = Object.fromEntries(
      parts.flatMap((id) => (counts.has(id) ? [[id, counts.get(id) as number]] : [])),
    );
    const key = JSON.stringify(way);
    if (seen.has(key)) errors.push({ path: at, message: "this way is given twice" });
    if (errors.length === own) seen.add(key);
    return way;
  });
  return errors.length > before ? undefined : ways;
}

/** The slots a tap fills, circles' totals and parts each once, and the box's numbers, each once. */
function readFill(
  value: unknown,
  errors: SceneError[],
  slots: readonly string[],
): Circles["fill"] | undefined {
  const path = "/circles/fill";
  const o = object(value, path, errors, ["at", "numbers"]);
  if (o === undefined) return undefined;
  const at = ids(
    o.at,
    pointer(path, "at"),
    errors,
    new Set(slots),
    "a part of the circles or a circle",
    slots.length,
  );
  const items = array(o.numbers, pointer(path, "numbers"), errors, 1, maxBox);
  const numbers: number[] = [];
  items?.forEach((item, i) => {
    const n = integer(item, pointer(pointer(path, "numbers"), i), errors, 0, maxCount);
    if (n === undefined) return;
    if (numbers.includes(n)) {
      errors.push({
        path: pointer(pointer(path, "numbers"), i),
        message: "this number is given twice",
      });
      return;
    }
    numbers.push(n);
  });
  if (at === undefined || items === undefined || numbers.length !== items.length) return undefined;
  // The slots in the order the panel lays them, so one state is one JSON.
  return { at: slots.filter((id) => at.includes(id)), numbers };
}

/** The groups a goal ranges over: those named, or every group but the one it learns from. */
function readAmong(
  value: unknown,
  errors: SceneError[],
  known: ReadonlySet<string>,
  learnsFrom: string | undefined,
): string[] | undefined {
  if (value === undefined) {
    const others = [...known].filter((id) => id !== learnsFrom);
    if (others.length === 0) {
      errors.push({ path: "/goal", message: "another group for the goal to range over" });
      return undefined;
    }
    return others;
  }
  return ids(value, "/goal/among", errors, known, "a group of the scene", maxGroups);
}

/**
 * The values every card of a group gives, as literals in the order of the scene's signs: the rule
 * the group teaches.
 */
export function shared(group: Group, signs: readonly Sign[]): Literal[] {
  const rule: Literal[] = [];
  for (const sign of signs) {
    const first = group.cards[0]?.signs.get(sign.id);
    if (first !== undefined && group.cards.every((card) => card.signs.get(sign.id) === first)) {
      rule.push({ sign: sign.id, is: first });
    }
  }
  return rule;
}

/**
 * A scene read by the kind's schema, or every error it names: the taps, the table and the goal are
 * read once the signs, the groups and the options are, against what they name. A scene whose
 * options lay a count numbers its cards by that count alone, so its taps write no numbers.
 */
export function readScene(input: unknown): Read<Scene> {
  const errors: SceneError[] = [];
  const o = object(
    input,
    "",
    errors,
    [],
    ["groups", "signs", "options", "choose", "table", "goal", "place", "circles"],
  );
  if (o === undefined) return { ok: false, errors };
  // A scene of circles may hold no group; any other holds one at least.
  if (o.groups === undefined && o.circles === undefined) {
    errors.push({ path: "", message: 'the member "groups" is missing' });
    return { ok: false, errors };
  }
  // A scene of tiles names no sign.
  const signs = o.signs === undefined ? [] : readSigns(o.signs, errors);
  const taken = new Set<string>();
  const groups = o.groups === undefined ? [] : readGroups(o.groups, errors, signs, taken);
  const known = new Set((groups ?? []).map((group) => group.id));
  const whole = signs !== undefined && groups !== undefined && errors.length === 0;
  const options = readOptions(
    o.options,
    errors,
    taken,
    whole ? signs : undefined,
    whole ? known : undefined,
  );
  if (signs === undefined || groups === undefined || errors.length > 0) {
    return { ok: false, errors };
  }
  const choose = readChoose(o.choose, errors, known);
  const table = readTable(o.table, errors, signs, known);
  const goal = readGoal(o.goal, errors, signs, groups);
  const place = readPlace(o.place, errors, groups);
  const circles = readCircles(o.circles, errors, signs, groups);
  if (
    errors.length > 0 ||
    choose === undefined ||
    table === undefined ||
    goal === undefined ||
    place === undefined ||
    circles === undefined
  ) {
    return { ok: false, errors };
  }
  besideCircles(circles, { groups, options, choose, goal }, errors);
  if (errors.length > 0) return { ok: false, errors };
  if (choose?.number === true && options.some((option) => option.count !== null)) {
    errors.push({
      path: "/choose/number",
      message: "numbers by a tap where no option lays a count",
    });
    return { ok: false, errors };
  }
  readTries(options, errors, groups, place);
  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, scene: { signs, groups, options, choose, table, goal, place, circles } };
}

/**
 * Whether an ID is one the circles keep for their parts: a part, a circle, the box or a number of
 * it, the total of some parts together where the scene tells any, and the count outside a circle
 * where a tap writes one.
 */
const keptByCircles = (circles: Circles, id: string): boolean =>
  (regionsOf(circles.sets.length, true) as readonly string[]).includes(id) ||
  (circleIds.slice(0, circles.sets.length) as readonly string[]).includes(id) ||
  id === numberBox ||
  /^number-/.test(id) ||
  circles.totals.some((_, i) => totalId(i) === id) ||
  (missIds(circles) as readonly string[]).includes(id);

const missesOnly = "circles of the scene, where a tap writes how many are outside each";

/**
 * What stands only beside circles, or never beside them: a number card only in the circles'
 * group; a tap that chooses a part, and a goal of parts or of those outside, only on circles, the
 * goal's parts and circles those the scene has; and on circles no card, group or option of an ID
 * the circles keep for their parts.
 */
function besideCircles(
  circles: Circles | null,
  scene: Pick<Scene, "groups" | "options" | "choose" | "goal">,
  errors: SceneError[],
): void {
  scene.groups.forEach((group, i) => {
    if (group.id === circles?.cards) return;
    group.cards.forEach((card, j) => {
      if (card.number !== null) {
        errors.push({
          path: pointer(pointer(pointer(pointer("/groups", i), "cards"), j), "number"),
          message: "a number card only in the group the circles lay",
        });
      }
    });
  });
  if (circles === null) {
    if (scene.choose?.regions === true) {
      errors.push({ path: "/choose/regions", message: "parts to choose only on circles" });
    }
    if (scene.goal !== null && "regions" in scene.goal) {
      errors.push({ path: "/goal/regions", message: "a goal of parts only on circles" });
    }
    if (scene.goal !== null && "misses" in scene.goal) {
      errors.push({ path: "/goal/misses", message: missesOnly });
    }
    return;
  }
  if (scene.goal !== null && "misses" in scene.goal) {
    const own = circleIds.slice(0, circles.sets.length);
    if (circles.miss === null || scene.goal.misses.some((id) => !own.includes(id))) {
      errors.push({ path: "/goal/misses", message: missesOnly });
    }
  }
  if (scene.goal !== null && "regions" in scene.goal) {
    const parts = regionsOf(circles.sets.length, circles.outside !== null);
    for (const id of scene.goal.regions.filter((at) => !parts.includes(at))) {
      const message =
        id === "out" ? "a part outside only in a box round them" : "a part of three circles";
      errors.push({ path: "/goal/regions", message });
    }
  }
  const ids = [
    ...scene.groups.flatMap((g, i) => [
      { id: g.id, path: pointer(pointer("/groups", i), "id") },
      ...g.cards.map((c, j) => ({
        id: c.id,
        path: pointer(pointer(pointer(pointer("/groups", i), "cards"), j), "id"),
      })),
    ]),
    ...scene.options.map((o, i) => ({ id: o.id, path: pointer(pointer("/options", i), "id") })),
  ];
  for (const { id, path } of ids) {
    if (keptByCircles(circles, id))
      errors.push({ path, message: "an ID the circles keep for their parts" });
  }
}

/** The gaps of the scene's chains and rings, in the scene's order. */
export function gapsOf(groups: readonly Group[]): Card[] {
  return groups
    .filter((group) => group.layout === "chain" || group.layout === "ring")
    .flatMap((group) => group.cards.filter(isGap));
}

/** Whether a group is a row of tiles each of whose halves shows its dots: tiles to lay or to try. */
const isBox = (group: Group | undefined): boolean =>
  group !== undefined && group.layout === "row" && group.cards.every(isKnown);

/** Where a tap lays a tile: a box of tiles to take them from, in a scene with a gap at least. */
function readPlace(
  value: unknown,
  errors: SceneError[],
  groups: readonly Group[],
): Place | null | undefined {
  if (value === undefined) return null;
  const o = object(value, "/place", errors, ["box"]);
  if (o === undefined) return undefined;
  const box = groups.find((group) => group.id === o.box);
  if (!isBox(box)) {
    errors.push({ path: "/place/box", message: "a row of tiles that show their dots" });
    return undefined;
  }
  if (gapsOf(groups).length === 0) {
    errors.push({ path: "/place", message: "a gap in a chain or a ring" });
    return undefined;
  }
  return { box: (box as Group).id };
}

/**
 * The tiles the options try: each a tile of a box that shows its dots, tried in the one gap of the
 * scene, in a scene that lays no tile by a tap, which would lay a second tile in the same gap.
 */
function readTries(
  options: readonly Option[],
  errors: SceneError[],
  groups: readonly Group[],
  place: Place | null,
): void {
  options.forEach((option, i) => {
    if (option.try === null) return;
    const at = pointer(pointer("/options", i), "try");
    const box = groups.find((group) => group.cards.some((card) => card.id === option.try));
    if (!isBox(box)) {
      errors.push({ path: at, message: "a tile of a row of tiles that show their dots" });
    } else if (gapsOf(groups).length !== 1) {
      errors.push({ path: at, message: "one gap in a chain or a ring to try it in" });
    } else if (place !== null) {
      errors.push({ path: at, message: "no tile tried where a tap lays one" });
    } else if (options.slice(0, i).some((other) => other.try === option.try)) {
      errors.push({ path: at, message: "a tile one option tries" });
    }
  });
}
