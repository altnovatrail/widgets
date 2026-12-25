// A scene of the kind bars: things, each a picture of the line's set, in groups, each in its
// holder. In the mode of parts the groups stand side by side, each thing with the strip of its
// parts under it — legs, wheels or ears —, a fence hiding what the scene gives behind it, or
// showing only the heads of two kinds of things behind it, or cards of the numbers of parts two
// kinds have in place of the heads, and the bar of the whole, a cell for each part the statement
// tells; in the mode of rows each group, or each kind, is a row of things
// with no parts, the rows aligned, in bands of ten or spread, so that things pair one to one, a
// thing of a kind in packs of ten lying as its packs and its ones, and a group standing for copies
// like it. The options are pills a tap chooses among; add lets things join a group, grow lets heads
// grow, move lets things go from a row to another, pair lets a thing of one of two rows be joined
// to one of the other, any or only the one in its place, deal gives the things out into empty
// holders a thing each round, pack puts a box round the next line of a group's things, a box's
// worth each, where they stand, and year puts one thing more into every row at once, as every
// person's age grows by one a year, or takes one from each; and at most one goal — parts, the parts
// of the things a selection takes, most-parts, the group whose things have the most parts, reach,
// how many of a thing a group takes to make the whole, heads, how many heads are of a kind once the
// parts make the whole, difference, by how many one selection outnumbers another, most and fewest,
// the group that holds the most or the fewest things, each of the last three after the moves the
// statement tells, and same, the fewest moves that make two groups hold as many, paired, the things
// of the longer of two rows left over once they pair column by column, even-out, the fewest things
// passed that make every group hold as many, to-reach, how many more a group takes to hold a
// number, total, how many things the groups hold with their copies, in-each, how many each holder
// gets once the things are dealt out, groups, how many boxes of a size the things fill, and of rows
// that are ages, a thing for each year a person has lived: age, how old a person is, age-gap, by
// how many years one is older than another, sum-of-ages, what some ages make together, each now, in
// some years or some years ago, and years-until and years-ago, in how many years, or how many ago,
// an age or a sum of ages is a number. The reading finds no answer: what a goal asks is the kind's.
import { compare, type Fraction, fraction, readFraction } from "../../cores/arith.js";
import { array, integer, isObject, map, object, pointer, string } from "../../cores/json.js";
import type { Read, SceneError } from "../../cores/kind.js";
import { idPattern, maxIdLength, type Picture, pictures } from "../line/things.js";

/** What a thing's parts are, each drawn by the kind as a small figure, with no word. */
export const partNames = ["leg", "wheel", "ear"] as const;
export type PartName = (typeof partNames)[number];

/** The most parts one thing has: an insect's six legs. */
export const maxParts = 6;

/**
 * What a group stands in: a yard, a pen, or a fence that hides what is behind it, of the topic of
 * legs and ears; a tree, a plate, a basket, a pond, a jar or a box, of the topic of comparing
 * groups.
 */
export const holders = [
  ...["yard", "pen", "fence"],
  ...["tree", "plate", "basket", "pond", "jar", "box"],
] as const;
export type Holder = (typeof holders)[number];

/** The most things a scene names: two in each of the most groups. */
export const maxKinds = 12;

/** The most groups a scene lays side by side, or as rows. */
export const maxGroups = 6;

/** The most things the scene's groups hold in all, and the most a move or a pack's kind counts. */
export const maxItems = 100;

/**
 * The most things one group lays, all its kinds together: three lines of ten on a phone, a pack of
 * ten of a kind in packs laid as one, so that a group holds up to maxItems things in packs.
 */
export const maxHeld = 24;

/** How many things of a kind in packs one pack holds. */
export const packOf = 10;

/** The most copies a group stands for, and the most holders deal gives the things out into. */
export const maxCopies = 10;
export const maxHolders = maxGroups - 1;

/** The smallest and the largest box pack fills and the goal groups counts by, and a share. */
export const minSize = 2;
export const maxSize = 10;

/** The fewest and the most things a group's own line holds: a box's worth, or a phone's line. */
export const minLine = minSize;
export const maxLine = maxSize;

/**
 * The most states the counts a scene's ways of move reach between more groups than a way and its
 * way back may hold, times the options' choices and the one of none: the kind's limit of states.
 */
export const maxStates = 5_000;

/**
 * The most states such ways reach times the moves from each, so that their graph keeps within the
 * kind's limit of work, 10 million: a move from a state of six groups' counts weighs 166 of it at
 * most as the search core counts it, its key and the core's own, held here to 200; five groups'
 * 3060 states and 20 ways took 9.2 million, 3876 and 20 passed it.
 */
export const maxWayWork = 50_000;

/** The most kinds of things one group holds. */
export const maxInGroup = 2;

/** The fewest and the most options a tap chooses among: a phone's line of pills. */
export const minOptions = 2;
export const maxOptions = 6;

/** The longest label of a group or an option, in characters. */
export const maxLabel = 24;

/**
 * A group's ID: small letters and digits from a letter, with no hyphen, so that a thing of it,
 * "yard-1", reads one way; and none of the words the other parts begin with.
 */
export const groupPattern = /^[a-z][a-z0-9]*$/;
export const reservedGroups = [
  ...["whole", "option", "add", "grow", "deal", "pack", "packed"],
  "year",
  "undo",
] as const;

/** An option's ID: kebab-case, from a letter or a digit, as a number in figures, "12", is. */
export const optionPattern = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** The goals a scene may ask, one at most. */
export const goalNames = [
  ...["parts", "most-parts", "reach", "heads"],
  ...["difference", "most", "fewest", "same", "paired"],
  ...["even-out", "to-reach", "total", "in-each", "groups"],
  ...["age", "age-gap", "sum-of-ages", "years-until", "years-ago"],
] as const;

/** How the goal groups counts its boxes: the full ones alone, or one more for the rest. */
export const roundNames = ["down", "up"] as const;
export type Round = (typeof roundNames)[number];

/**
 * How the rows lie: every row's things in the same columns from the left, aligned; so too, but the
 * rows past ten things going on together in bands, each band the next ten of every row, bands; or
 * each group's things spread evenly over its span of the width, spread.
 */
export const rowsNames = ["aligned", "spread", "bands"] as const;
export type Rows = (typeof rowsNames)[number];

/** What a row is: a group's things, or a kind's, whatever group holds them. */
export const byNames = ["group", "kind"] as const;
export type By = (typeof byNames)[number];

/** The narrowest and the widest span of a spread row, of the width. */
export const minSpan = fraction(3, 10);
export const maxSpan = fraction(1);

/** The most heads a fence shows, so that the counts of those grown, 0 to 12, are 13 states. */
export const maxHeads = 12;

/** The most parts the bar of the whole has: ten lines of ten on a phone. */
export const maxWhole = 100;

/**
 * The most pairs of a group and a thing a scene lets join, so that every count they reach is
 * within the kind's limit of states, the options' choices beside them.
 */
export const maxAdds = 2;

/** The most years a scene goes on or back from now, by the operation year or in a goal's question. */
export const maxYears = 50;

/** The most ages a goal adds up. */
export const maxAges = 4;

/** The most moves a statement tells before its question. */
export const maxAfter = 4;

export interface Thing {
  /** Its picture; null for a kind of heads told by a card of its number of parts, a chair's 4. */
  readonly picture: Picture | null;
  /**
   * How many parts it has, 1 to 6, and what they are; null each for a thing with no strip, and
   * what they are alone for a card, whose parts are plain cells with no word.
   */
  readonly parts: number | null;
  readonly part: PartName | null;
  /** Whether its things lie in packs of ten and ones, wherever they stand: a row's thing alone. */
  readonly packs: boolean;
}

/**
 * Heads over a fence, their things unseen: each is of the plain kind at the start, and grow gives
 * a head the grown kind's parts, more of the same part.
 */
export interface Heads {
  readonly count: number;
  readonly plain: string;
  readonly grown: string;
}

export interface Group {
  readonly id: string;
  readonly holder: Holder | null;
  readonly label: string | null;
  /** Each kind of thing it holds, with how many, in the order of their IDs. */
  readonly items: readonly (readonly [thing: string, count: number])[];
  /**
   * The things the group keeps room for, at least its own, so that a group that grows from one
   * scene to the next keeps the bar and the options where they were; it changes no rule.
   */
  readonly room: number;
  /** The heads over a fence, of two kinds; null where the group shows none. */
  readonly heads: Heads | null;
  /**
   * The part of the width a spread row of the group's things takes, the whole where the scene
   * gives none; null where the rows are not spread.
   */
  readonly span: Fraction | null;
  /** How many groups like it the group stands for, itself among them: 1 where the scene says none. */
  readonly copies: number;
  /**
   * How many of its things a line of the panel holds, on a phone and on an iPad alike, as a box's
   * worth; null where the panel's own line does. The group pack packs lies in lines of a box.
   */
  readonly line: number | null;
}

/**
 * Things given out by deal: a round takes one thing for each holder, in order, from the groups that
 * hold them, the first first, each from its row's end, and gives each holder one.
 */
export interface Deal {
  /** The holders, empty at the start, in the scene's order. */
  readonly to: readonly string[];
  /** The groups the things come from: every other group that holds things, in the scene's order. */
  readonly from: readonly string[];
  /** The one kind they hold. */
  readonly thing: string;
}

/**
 * The things of a group boxed by pack where they stand: the group lies in lines of a box's worth,
 * and a tap draws a box round the next line; no thing moves.
 */
export interface Pack {
  readonly thing: string;
  readonly size: number;
  /** The one group that holds the kind, and nothing else. */
  readonly group: string;
  /** Whether a line short of a box is boxed too, the last box with empty places. */
  readonly rest: boolean;
}

/**
 * Years that pass by the move year: each puts one thing more into every row, a person's age, and
 * each gone back takes one, never past the first year of the youngest.
 */
export interface Year {
  /** The most years on from now, null where only what the rows hold and maxYears bound them. */
  readonly most: number | null;
}

/**
 * A pair the scene lets join: things of a kind put into a group, by the move add, and the most of
 * them it puts there past those the scene gives, null where only the kind's limit of things holds.
 */
export interface Add {
  readonly to: string;
  readonly thing: string;
  readonly most: number | null;
}

/**
 * A way the scene lets things go, by the move move: from a group's row to another's. A scene gives
 * one way, or one and its way back.
 */
export interface Way {
  readonly from: string;
  readonly to: string;
}

/**
 * Things a statement moves before its question: as many as the count from a group to another, of
 * the kind where it names one, or else the last of the group's row, its kinds in the order of their
 * IDs.
 */
export interface Moved {
  readonly from: string;
  readonly to: string;
  readonly count: number;
  readonly thing: string | null;
}

export interface Option {
  readonly id: string;
  readonly label: string;
}

/**
 * The things a goal reads: those of a kind, `of`, those of a group, `in`, or those of a kind in a
 * group; every thing of the scene where it names neither.
 */
export interface Selection {
  readonly of: string | null;
  readonly in: string | null;
}

export type Goal =
  | { readonly asks: "parts"; readonly selection: Selection }
  | { readonly asks: "most-parts" }
  | { readonly asks: "reach"; readonly thing: string; readonly to: string }
  | { readonly asks: "heads"; readonly in: string; readonly of: string | null }
  | {
      readonly asks: "difference";
      readonly a: Selection;
      readonly b: Selection;
      readonly after: readonly Moved[];
    }
  | {
      readonly asks: "most" | "fewest";
      readonly of: string | null;
      readonly after: readonly Moved[];
    }
  | { readonly asks: "same" | "paired"; readonly a: string; readonly b: string }
  | { readonly asks: "even-out"; readonly of: string | null }
  | {
      readonly asks: "to-reach";
      readonly in: string;
      readonly target: number;
      readonly of: string | null;
      readonly after: readonly Moved[];
    }
  | { readonly asks: "total"; readonly selection: Selection }
  | { readonly asks: "in-each"; readonly into: number; readonly of: string | null }
  | {
      readonly asks: "groups";
      readonly size: number;
      readonly round: Round;
      readonly of: string | null;
    }
  | {
      /** How old a person is, a row by its group, so many years on from now, or back below 0. */
      readonly asks: "age";
      readonly who: string;
      readonly years: number;
    }
  | {
      /** By how many years a is older than b at that time. */
      readonly asks: "age-gap";
      readonly a: string;
      readonly b: string;
      readonly years: number;
    }
  | {
      /** What the ages of some people make together at that time. */
      readonly asks: "sum-of-ages";
      readonly people: readonly string[];
      readonly years: number;
    }
  | {
      /** In how many years, or how many ago, the ages of the people make the number, one's or a sum. */
      readonly asks: "years-until" | "years-ago";
      readonly people: readonly string[];
      readonly is: number;
    };

export interface Scene {
  readonly things: ReadonlyMap<string, Thing>;
  readonly groups: readonly Group[];
  /** The parts the bar of the whole has, or null where the scene lays no bar. */
  readonly whole: number | null;
  /** Whether the bar fills from its left by the things, group by group, as they stand. */
  readonly fill: boolean;
  /** How the rows lie, in the mode of rows; null in the mode of parts. */
  readonly rows: Rows | null;
  /** What a row is in the mode of rows: a group's things, where the scene says nothing. */
  readonly by: By;
  /** The pairs the scene lets join, in its order; none where it plays no add. */
  readonly adds: readonly Add[];
  /** Whether the scene lets the heads of its group of heads grow. */
  readonly grow: boolean;
  /** The ways things may go from a row to another; none where the scene plays no move. */
  readonly ways: readonly Way[];
  /** Whether a thing of one row may be paired with one of the other, by the move pair. */
  readonly pair: boolean;
  /** Whether pair joins a thing only to the one in its place in the other row. */
  readonly byPlace: boolean;
  /** The things the scene lets deal give out, or null where it plays no deal. */
  readonly deal: Deal | null;
  /** The boxes the scene lets pack fill, or null where it plays no pack. */
  readonly pack: Pack | null;
  /** The years the scene lets pass, or null where it plays no year. */
  readonly year: Year | null;
  /** The options a tap chooses among, in the scene's order; null where the scene lays none. */
  readonly options: readonly Option[] | null;
  readonly goal: Goal | null;
}

/** The part of the n-th thing of a group, from 1. */
export const thingPart = (group: string, n: number): string => `${group}-${n}`;

/** The part of the n-th pack of ten of a group, from 1, its kinds in the order of their IDs. */
export const packPart = (group: string, n: number): string => `${group}-p${n}`;

/**
 * How many things a group lays of its kinds and their counts: a kind in packs of ten its packs and
 * its ones, any other each thing.
 */
export function laidCount(
  things: ReadonlyMap<string, Pick<Thing, "packs">>,
  kinds: readonly (readonly [thing: string, count: number])[],
): number {
  return kinds.reduce((sum, [id, n]) => {
    const packs = things.get(id)?.packs === true;
    return sum + (packs ? Math.floor(n / packOf) + (n % packOf) : n);
  }, 0);
}

/**
 * Whether a group hides what the scene gives it: a fence, behind which the things the scene gives
 * stand unseen, counted by every goal and filling the bar all the same; what add puts there is
 * seen.
 */
export const hides = (group: Group): boolean => group.holder === "fence";

/** The picture of a thing that stands in a group or a row: only a kind of heads has none. */
export const pictureOf = (thing: Pick<Thing, "picture">): Picture => thing.picture as Picture;

/** Whether a group's heads are cards of their numbers of parts, which stand in no holder. */
export const showsCards = (group: Pick<Group, "heads" | "holder">): boolean =>
  group.heads !== null && group.holder === null;

/** The group that shows heads, or undefined where none does. */
export const headsGroup = (groups: readonly Group[]): Group | undefined =>
  groups.find((group) => group.heads !== null);

/** A text of 1 to so many characters, maxLabel where none is named, as the schema's lengths count them. */
export function readLabel(
  value: unknown,
  path: string,
  errors: SceneError[],
  most = maxLabel,
): string | undefined {
  const length = typeof value === "string" ? [...value].length : 0;
  if (typeof value !== "string" || length < 1 || length > most) {
    errors.push({ path, message: `a text of 1 to ${most} characters` });
    return undefined;
  }
  return value;
}

const thingId = (id: string): boolean => id.length <= maxIdLength && idPattern.test(id);

function readThing(value: unknown, path: string, errors: SceneError[]): Thing | undefined {
  const members = object(value, path, errors, [], ["picture", "parts", "part", "packs"]);
  if (members === undefined) return undefined;
  const before = errors.length;
  // With its number of parts alone, the thing is told by a card of it.
  const card =
    members.picture === undefined && members.parts !== undefined && members.part === undefined;
  if (members.picture === undefined && !card) {
    errors.push({ path, message: 'the member "picture" is missing' });
  }
  if (members.packs !== undefined && typeof members.packs !== "boolean") {
    errors.push({ path: pointer(path, "packs"), message: "true or false" });
  } else if (members.packs === true && members.parts !== undefined) {
    errors.push({ path: pointer(path, "packs"), message: "packs of a thing with no parts" });
  }
  const picture =
    members.picture === undefined
      ? null
      : string(members.picture, pointer(path, "picture"), errors, pictures, "a picture of the set");
  const parts =
    members.parts === undefined
      ? null
      : integer(members.parts, pointer(path, "parts"), errors, 1, maxParts);
  const part =
    members.part === undefined
      ? null
      : string(
          members.part,
          pointer(path, "part"),
          errors,
          partNames,
          `one of ${partNames.join(", ")}`,
        );
  if (!card && (members.parts === undefined) !== (members.part === undefined)) {
    const missing = members.parts === undefined ? "parts" : "part";
    errors.push({ path, message: `the member "${missing}" is missing` });
  }
  if (
    errors.length > before ||
    picture === undefined ||
    parts === undefined ||
    part === undefined
  ) {
    return undefined;
  }
  return {
    picture: picture as Picture | null,
    parts,
    part: part as PartName | null,
    packs: members.packs === true,
  };
}

function readThings(value: unknown, errors: SceneError[]): Map<string, Thing> | undefined {
  const path = "/bars/things";
  const members = map(value, path, errors);
  if (members === undefined) return undefined;
  const ids = Object.keys(members);
  const before = errors.length;
  if (ids.length < 1 || ids.length > maxKinds) {
    errors.push({ path, message: `1 to ${maxKinds} things` });
  }
  const things = new Map<string, Thing>();
  for (const id of ids) {
    const at = pointer(path, id);
    if (!thingId(id)) {
      errors.push({ path: at, message: `an ID in kebab-case of 1 to ${maxIdLength} characters` });
    }
    const thing = readThing(members[id], at, errors);
    if (thing !== undefined) things.set(id, thing);
  }
  return errors.length > before ? undefined : things;
}

function readItems(
  value: unknown,
  path: string,
  errors: SceneError[],
  things: ReadonlyMap<string, Thing> | undefined,
): Group["items"] | undefined {
  const members = map(value, path, errors);
  if (members === undefined) return undefined;
  const before = errors.length;
  // By their IDs, so that a scene written again with its members in another order reads the same.
  const ids = Object.keys(members).sort((a, b) => Number(a > b) - Number(a < b));
  if (ids.length > maxInGroup) {
    errors.push({ path, message: `at most ${maxInGroup} kinds of things` });
  }
  const items: (readonly [string, number])[] = [];
  for (const id of ids) {
    const at = pointer(path, id);
    if (things !== undefined && !things.has(id)) {
      errors.push({ path: at, message: "a thing of the scene" });
    } else if (things?.get(id)?.picture === null) {
      errors.push({ path: at, message: "a thing with a picture" });
    }
    const count = integer(members[id], at, errors, 1, maxItems);
    if (count !== undefined) items.push([id, count]);
  }
  return errors.length > before ? undefined : items;
}

/**
 * The heads of a group: how many, and the two kinds, the plain one first, each with parts of the
 * same name, the grown one with more of them.
 */
function readHeads(
  value: unknown,
  path: string,
  errors: SceneError[],
  things: ReadonlyMap<string, Thing> | undefined,
): Heads | undefined {
  const members = object(value, path, errors, ["count", "kinds"]);
  if (members === undefined) return undefined;
  const before = errors.length;
  const count = integer(members.count, pointer(path, "count"), errors, 1, maxHeads);
  const at = pointer(path, "kinds");
  const kinds = array(members.kinds, at, errors, 2, 2);
  if (kinds === undefined || count === undefined || errors.length > before) return undefined;
  for (const [i, id] of kinds.entries()) {
    if (typeof id !== "string" || (things !== undefined && !things.has(id))) {
      errors.push({ path: pointer(at, i), message: "a thing of the scene" });
    }
  }
  if (errors.length > before || things === undefined) return undefined;
  const [plain, grown] = kinds as [string, string];
  const p = things.get(plain);
  const g = things.get(grown);
  if (p?.parts == null || g?.parts == null || p.part !== g.part || g.parts <= p.parts) {
    errors.push({
      path: at,
      message: "two kinds with parts of one name, the second with more of them",
    });
    return undefined;
  }
  return { count, plain, grown };
}

function readGroup(
  value: unknown,
  path: string,
  errors: SceneError[],
  things: ReadonlyMap<string, Thing> | undefined,
): Group | undefined {
  const members = object(
    value,
    path,
    errors,
    ["id", "items"],
    ["holder", "label", "room", "heads", "span", "copies", "line"],
  );
  if (members === undefined) return undefined;
  const before = errors.length;
  const id = members.id;
  const idOk =
    typeof id === "string" &&
    id.length <= maxIdLength &&
    groupPattern.test(id) &&
    !(reservedGroups as readonly string[]).includes(id);
  if (!idOk) {
    errors.push({
      path: pointer(path, "id"),
      message: `a group's ID: 1 to ${maxIdLength} small letters and digits from a letter, and no word of a part`,
    });
  }
  const holder =
    members.holder === undefined
      ? null
      : string(
          members.holder,
          pointer(path, "holder"),
          errors,
          holders,
          `one of ${holders.join(", ")}`,
        );
  const label =
    members.label === undefined ? null : readLabel(members.label, pointer(path, "label"), errors);
  const items = readItems(members.items, pointer(path, "items"), errors, things);
  const heads =
    members.heads === undefined
      ? null
      : readHeads(members.heads, pointer(path, "heads"), errors, things);
  const cards = heads != null && things?.get(heads.plain)?.picture === null;
  const stands = holder === (cards ? null : "fence");
  if (heads != null && (!stands || (items !== undefined && items.length > 0))) {
    const message = cards
      ? "cards in no holder, beside no other thing"
      : "heads over a fence that holds nothing else";
    errors.push({ path: pointer(path, "heads"), message });
  }
  const own =
    (items !== undefined && things !== undefined ? laidCount(things, items) : 0) +
    (heads?.count ?? 0);
  if (own > maxHeld) {
    const message = `at most ${maxHeld} things a group lays, a pack of ten as one`;
    errors.push({ path: pointer(path, "items"), message });
  }
  const room =
    members.room === undefined
      ? own
      : integer(members.room, pointer(path, "room"), errors, Math.max(own, 1), maxHeld);
  const span = members.span === undefined ? null : readSpan(members.span, path, errors);
  const copies =
    members.copies === undefined
      ? 1
      : integer(members.copies, pointer(path, "copies"), errors, 2, maxCopies);
  const line =
    members.line === undefined
      ? null
      : integer(members.line, pointer(path, "line"), errors, minLine, maxLine);
  if (
    errors.length > before ||
    holder === undefined ||
    label === undefined ||
    items === undefined ||
    room === undefined ||
    heads === undefined ||
    span === undefined ||
    copies === undefined ||
    line === undefined
  ) {
    return undefined;
  }
  return {
    id: id as string,
    holder: holder as Holder | null,
    label,
    items,
    room,
    heads,
    span,
    copies,
    line,
  };
}

/** A spread row's span of the width, from minSpan to maxSpan, as the core of fractions writes it. */
function readSpan(value: unknown, path: string, errors: SceneError[]): Fraction | undefined {
  const at = pointer(path, "span");
  const span = readFraction(value, at, errors);
  if (span === undefined) return undefined;
  if (compare(span, minSpan) < 0 || compare(span, maxSpan) > 0) {
    errors.push({ path: at, message: 'a part of the width from "3/10" to "1"' });
    return undefined;
  }
  return span;
}

function readGroups(
  value: unknown,
  errors: SceneError[],
  things: ReadonlyMap<string, Thing> | undefined,
): Group[] | undefined {
  const path = "/bars/groups";
  const items = array(value, path, errors, 1, maxGroups);
  if (items === undefined) return undefined;
  const before = errors.length;
  const groups: Group[] = [];
  for (const [i, item] of items.entries()) {
    const group = readGroup(item, pointer(path, i), errors, things);
    if (group === undefined) continue;
    if (groups.some((other) => other.id === group.id)) {
      errors.push({ path: pointer(pointer(path, i), "id"), message: "a group's ID of its own" });
    } else {
      groups.push(group);
    }
  }
  const all = groups.reduce(
    (sum, group) => sum + group.items.reduce((n, [, c]) => n + c, group.heads?.count ?? 0),
    0,
  );
  if (all > maxItems) errors.push({ path, message: `at most ${maxItems} things in all` });
  if (groups.filter((group) => group.heads !== null).length > 1) {
    errors.push({ path, message: "heads in one group at most" });
  }
  return errors.length > before ? undefined : groups;
}

export function readOptions(
  value: unknown,
  errors: SceneError[],
  path = "/bars/options",
): Option[] | undefined {
  const items = array(value, path, errors, minOptions, maxOptions);
  if (items === undefined) return undefined;
  const before = errors.length;
  const options: Option[] = [];
  for (const [i, item] of items.entries()) {
    const at = pointer(path, i);
    const members = object(item, at, errors, ["id", "label"]);
    if (members === undefined) continue;
    const id = members.id;
    if (typeof id !== "string" || id.length > maxIdLength || !optionPattern.test(id)) {
      errors.push({
        path: pointer(at, "id"),
        message: `an option's ID in kebab-case of 1 to ${maxIdLength} characters`,
      });
    } else if (options.some((other) => other.id === id)) {
      errors.push({ path: pointer(at, "id"), message: "an option's ID of its own" });
    }
    const label = readLabel(members.label, pointer(at, "label"), errors);
    if (typeof id === "string" && label !== undefined) options.push({ id, label });
  }
  return errors.length > before ? undefined : options;
}

/**
 * The pairs of the operation add: each a group and a thing of the scene, none twice, and none that
 * would give a group a kind of thing past its most; each with the most things it puts, or none.
 */
function readAdds(
  value: unknown,
  errors: SceneError[],
  things: ReadonlyMap<string, Thing> | undefined,
  groups: readonly Group[] | undefined,
): Add[] | undefined {
  const path = "/operations/add";
  const items = array(value, path, errors, 1, maxAdds);
  if (items === undefined) return undefined;
  const before = errors.length;
  const adds: Add[] = [];
  for (const [i, item] of items.entries()) {
    const at = pointer(path, i);
    const members = object(item, at, errors, ["to", "thing"], ["most"]);
    if (members === undefined) continue;
    const { to, thing } = members;
    const most =
      members.most === undefined
        ? null
        : integer(members.most, pointer(at, "most"), errors, 1, maxItems);
    const group = typeof to === "string" ? groups?.find((g) => g.id === to) : undefined;
    if (typeof to !== "string" || (groups !== undefined && group === undefined)) {
      errors.push({ path: pointer(at, "to"), message: "a group of the scene" });
    } else if (group?.heads != null) {
      errors.push({ path: pointer(at, "to"), message: "a group with no heads" });
    }
    if (typeof thing !== "string" || (things !== undefined && !things.has(thing))) {
      errors.push({ path: pointer(at, "thing"), message: "a thing of the scene" });
    } else if (things?.get(thing)?.picture === null) {
      errors.push({ path: pointer(at, "thing"), message: "a thing with a picture" });
    }
    if (typeof to !== "string" || typeof thing !== "string" || most === undefined) continue;
    if (adds.some((other) => other.to === to && other.thing === thing)) {
      errors.push({ path: at, message: "a pair of a group and a thing of its own" });
    }
    adds.push({ to, thing, most });
  }
  if (errors.length > before) return undefined;
  for (const group of groups ?? []) {
    if (new Set(heldOrAdded(group, adds)).size > maxInGroup) {
      const message = `at most ${maxInGroup} kinds of things in a group, those added among them`;
      errors.push({ path, message });
    }
  }
  return errors.length > before ? undefined : adds;
}

/** The kinds a group holds or the scene lets join it by add. */
const heldOrAdded = (group: Group, adds: readonly Add[]): string[] => [
  ...group.items.map(([id]) => id),
  ...adds.filter((add) => add.to === group.id).map((add) => add.thing),
];

/** Whether ways are one way, or one and its way back. */
export const wayAndBack = (ways: readonly Way[]): boolean => {
  const [first, back, more] = ways;
  if (first === undefined || more !== undefined) return false;
  return back === undefined || (back.from === first.to && back.to === first.from);
};

/**
 * The ways of the operation move: one, or one and its way back, or any ways between the scene's
 * groups where its things are of one kind and nothing is added; each from a group of the scene to
 * another, none twice, none that would give a group a kind of thing past its most. Beside add the
 * things are of one kind and join only the groups the ways go between, so that every count the
 * moves and the things added reach together is within the kind's limit of states.
 */
function readWays(
  value: unknown,
  errors: SceneError[],
  things: ReadonlyMap<string, Thing> | undefined,
  groups: readonly Group[] | undefined,
  adds: readonly Add[] | undefined,
): Way[] | undefined {
  const path = "/operations/move";
  const items = array(value, path, errors, 1, maxGroups * (maxGroups - 1));
  if (items === undefined) return undefined;
  const before = errors.length;
  const ways: Way[] = [];
  for (const [i, item] of items.entries()) {
    const at = pointer(path, i);
    const members = object(item, at, errors, ["from", "to"]);
    if (members === undefined) continue;
    const { from, to } = members;
    for (const [name, id] of [
      ["from", from],
      ["to", to],
    ] as const) {
      if (typeof id !== "string" || (groups !== undefined && !groups.some((g) => g.id === id))) {
        errors.push({ path: pointer(at, name), message: "a group of the scene" });
      }
    }
    if (typeof from !== "string" || typeof to !== "string") continue;
    if (from === to) errors.push({ path: at, message: "two groups apart" });
    if (ways.some((way) => way.from === from && way.to === to)) {
      errors.push({ path: at, message: "a way of its own" });
    }
    ways.push({ from, to });
  }
  if (errors.length > before || groups === undefined || adds === undefined) return undefined;
  const [first] = ways as [Way];
  if (!wayAndBack(ways) && (things === undefined || things.size !== 1 || adds.length > 0)) {
    const message = "one way, or one and its way back, but for things of one kind and no add";
    errors.push({ path, message });
    return undefined;
  }
  const held = (id: string): string[] => {
    const group = groups.find((g) => g.id === id) as Group;
    return heldOrAdded(group, adds);
  };
  if (new Set([...held(first.from), ...held(first.to)]).size > maxInGroup) {
    const message = `at most ${maxInGroup} kinds of things in a group, those moved in among them`;
    errors.push({ path, message });
  }
  const between = [first.from, first.to];
  const oneKind = things === undefined || things.size === 1;
  if (adds.length > 0 && (!oneKind || adds.some((add) => !between.includes(add.to)))) {
    const message = "beside add, things of one kind, added only to the groups they move between";
    errors.push({ path: "/operations", message });
  }
  return errors.length > before ? undefined : ways;
}

/** How many things of every kind a group is given. */
const givenCount = (group: Group): number => group.items.reduce((n, [, count]) => n + count, 0);

/**
 * The holders of deal: 2 to maxHolders groups of the scene apart, each given nothing; the things
 * come from every other group that holds any, of one kind, which no fence hides.
 */
function readDeal(
  value: unknown,
  errors: SceneError[],
  groups: readonly Group[] | undefined,
): Deal | undefined {
  const path = "/operations/deal";
  const members = object(value, path, errors, ["to"]);
  if (members === undefined) return undefined;
  const at = pointer(path, "to");
  const items = array(members.to, at, errors, 2, maxHolders);
  if (items === undefined) return undefined;
  const before = errors.length;
  const to: string[] = [];
  for (const [i, id] of items.entries()) {
    const group = typeof id === "string" ? groups?.find((g) => g.id === id) : undefined;
    if (typeof id !== "string" || (groups !== undefined && group === undefined)) {
      errors.push({ path: pointer(at, i), message: "a group of the scene" });
    } else if (to.includes(id)) {
      errors.push({ path: pointer(at, i), message: "a holder of its own" });
    } else if (group !== undefined && (givenCount(group) > 0 || group.heads !== null)) {
      errors.push({ path: pointer(at, i), message: "a holder given nothing" });
    } else {
      to.push(id);
    }
  }
  if (errors.length > before || groups === undefined) return undefined;
  const from = groups.filter((g) => !to.includes(g.id) && givenCount(g) > 0);
  const kinds = new Set(from.flatMap((g) => g.items.map(([id]) => id)));
  if (from.length === 0 || kinds.size !== 1 || from.some(hides)) {
    errors.push({ path, message: "things of one kind to deal, no fence hiding them" });
    return undefined;
  }
  return { to, from: from.map((g) => g.id), thing: [...kinds][0] as string };
}

/**
 * The pack: a thing of the scene, not in packs of ten, that one group holds alone, no fence hiding
 * it, a box's size, and whether the last box may be short; one box at least can be made.
 */
function readPack(
  value: unknown,
  errors: SceneError[],
  things: ReadonlyMap<string, Thing> | undefined,
  groups: readonly Group[] | undefined,
): Pack | undefined {
  const path = "/operations/pack";
  const members = object(value, path, errors, ["thing", "size"], ["rest"]);
  if (members === undefined) return undefined;
  const before = errors.length;
  const { thing, rest } = members;
  if (rest !== undefined && typeof rest !== "boolean") {
    errors.push({ path: pointer(path, "rest"), message: "true or false" });
  }
  const size = integer(members.size, pointer(path, "size"), errors, minSize, maxSize);
  const from = (groups ?? []).filter((g) => g.items.some(([id]) => id === thing));
  const [group, more] = from;
  if (typeof thing !== "string" || (things !== undefined && !things.has(thing))) {
    errors.push({ path: pointer(path, "thing"), message: "a thing of the scene" });
  } else if (things?.get(thing)?.packs === true) {
    errors.push({ path: pointer(path, "thing"), message: "a thing not in packs of ten" });
  } else if (
    groups !== undefined &&
    (group === undefined || more !== undefined || group.items.length > 1 || hides(group))
  ) {
    errors.push({
      path: pointer(path, "thing"),
      message: "a thing one group holds, and nothing else, no fence hiding it",
    });
  } else if (group !== undefined && size !== undefined) {
    if (group.line !== null && group.line !== size) {
      errors.push({ path, message: "a box's size that is the group's line" });
    }
    if (rest !== true && givenCount(group) < size) {
      errors.push({ path: pointer(path, "size"), message: "things that fill a box, at least" });
    }
  }
  if (errors.length > before || size === undefined || group === undefined) return undefined;
  return { thing: thing as string, size, group: group.id, rest: rest === true };
}

/** The years a scene lets pass: the most on from now, where it gives one. */
function readYear(value: unknown, errors: SceneError[]): Year | undefined {
  const path = "/operations/year";
  const members = object(value, path, errors, [], ["most"]);
  if (members === undefined) return undefined;
  if (members.most === undefined) return { most: null };
  const most = integer(members.most, pointer(path, "most"), errors, 1, maxYears);
  return most === undefined ? undefined : { most };
}

/**
 * The operations the scene plays: add, or grow of a scene that shows heads, not both, and move,
 * so that every count they reach is within the kind's limit of states; or pair, deal, pack or year
 * alone, as a thing's ID is its place in its row, which the others change, and the rounds dealt,
 * the boxes packed and the years passed are what their state holds; a tap on an option needs none.
 * An add's most stands only where nothing moves, as a thing moved in is told from one added by no
 * count.
 */
function readOperations(
  value: unknown,
  errors: SceneError[],
  things: ReadonlyMap<string, Thing> | undefined,
  groups: readonly Group[] | undefined,
):
  | {
      readonly adds: Add[];
      readonly grow: boolean;
      readonly ways: Way[];
      readonly pair: boolean;
      readonly byPlace: boolean;
      readonly deal: Deal | null;
      readonly pack: Pack | null;
      readonly year: Year | null;
    }
  | undefined {
  if (value === undefined) {
    const none = { deal: null, pack: null, year: null };
    return { adds: [], grow: false, ways: [], pair: false, byPlace: false, ...none };
  }
  const path = "/operations";
  const names = ["add", "grow", "move", "pair", "deal", "pack", "year"];
  const members = object(value, path, errors, [], names);
  if (members === undefined) return undefined;
  const before = errors.length;
  const adds = members.add === undefined ? [] : readAdds(members.add, errors, things, groups);
  const grow = members.grow !== undefined;
  const growing = grow ? object(members.grow, pointer(path, "grow"), errors, []) : undefined;
  if (growing !== undefined && groups !== undefined && headsGroup(groups) === undefined) {
    errors.push({ path: pointer(path, "grow"), message: "a group of heads to grow" });
  }
  if (grow && members.add !== undefined) {
    errors.push({ path, message: "add or grow, not both" });
  }
  const ways =
    members.move === undefined ? [] : readWays(members.move, errors, things, groups, adds);
  if (members.move !== undefined && adds?.some((add) => add.most !== null)) {
    errors.push({ path, message: "an add's most where nothing moves" });
  }
  const pair = members.pair !== undefined;
  let byPlace = false;
  if (pair) {
    const at = pointer(path, "pair");
    const by = object(members.pair, at, errors, [], ["by"])?.by;
    byPlace = by === "place";
    if (by !== undefined && !byPlace) errors.push({ path: pointer(at, "by"), message: "place" });
    if (members.add !== undefined || grow || members.move !== undefined) {
      errors.push({ path, message: "pair alone, beside no add, grow or move" });
    }
  }
  const deal = members.deal === undefined ? null : readDeal(members.deal, errors, groups);
  const pack = members.pack === undefined ? null : readPack(members.pack, errors, things, groups);
  const year = members.year === undefined ? null : readYear(members.year, errors);
  for (const name of ["deal", "pack", "year"] as const) {
    if (
      members[name] !== undefined &&
      names.some((one) => one !== name && members[one] !== undefined)
    ) {
      errors.push({ path, message: `${name} alone, beside no other operation` });
    }
  }
  return errors.length > before ||
    adds === undefined ||
    ways === undefined ||
    deal === undefined ||
    pack === undefined ||
    year === undefined
    ? undefined
    : { adds, grow, ways, pair, byPlace, deal, pack, year };
}

/** The bar of the whole and whether it fills: no filling with no bar. */
function readBar(
  bars: Readonly<Record<string, unknown>>,
  errors: SceneError[],
): { readonly whole: number | null; readonly fill: boolean } | undefined {
  const before = errors.length;
  const whole =
    bars.whole === undefined ? null : integer(bars.whole, "/bars/whole", errors, 1, maxWhole);
  if (bars.fill !== undefined && typeof bars.fill !== "boolean") {
    errors.push({ path: "/bars/fill", message: "true or false" });
  } else if (bars.fill !== undefined && bars.whole === undefined) {
    errors.push({ path: "/bars/fill", message: "a bar of the whole to fill" });
  }
  return errors.length > before || whole === undefined
    ? undefined
    : { whole, fill: bars.fill === true };
}

function readReach(
  value: unknown,
  errors: SceneError[],
  things: ReadonlyMap<string, Thing> | undefined,
  groups: readonly Group[] | undefined,
): Goal | undefined {
  const at = "/goal/reach";
  const reach = object(value, at, errors, ["thing", "to"]);
  if (reach === undefined) return undefined;
  const before = errors.length;
  const { thing, to } = reach;
  if (typeof thing !== "string" || (things !== undefined && !things.has(thing))) {
    errors.push({ path: pointer(at, "thing"), message: "a thing of the scene" });
  }
  if (typeof to !== "string" || (groups !== undefined && !groups.some((g) => g.id === to))) {
    errors.push({ path: pointer(at, "to"), message: "a group of the scene" });
  }
  if (errors.length > before) return undefined;
  return { asks: "reach", thing: thing as string, to: to as string };
}

function readHeadsGoal(
  value: unknown,
  errors: SceneError[],
  things: ReadonlyMap<string, Thing> | undefined,
  groups: readonly Group[] | undefined,
): Goal | undefined {
  const at = "/goal/heads";
  const heads = object(value, at, errors, ["in"], ["of"]);
  if (heads === undefined) return undefined;
  const before = errors.length;
  const { of, in: inGroup } = heads;
  if (
    typeof inGroup !== "string" ||
    (groups !== undefined && !groups.some((group) => group.id === inGroup))
  ) {
    errors.push({ path: pointer(at, "in"), message: "a group of the scene" });
  }
  if (of !== undefined && (typeof of !== "string" || (things !== undefined && !things.has(of)))) {
    errors.push({ path: pointer(at, "of"), message: "a thing of the scene" });
  }
  if (errors.length > before) return undefined;
  return { asks: "heads", in: inGroup as string, of: (of as string | undefined) ?? null };
}

function readGoal(
  value: unknown,
  errors: SceneError[],
  things: ReadonlyMap<string, Thing> | undefined,
  groups: readonly Group[] | undefined,
): Goal | undefined {
  const path = "/goal";
  const members = object(value, path, errors, [], goalNames);
  if (members === undefined) return undefined;
  const given = goalNames.filter((name) => Object.hasOwn(members, name));
  if (given.length !== 1) {
    errors.push({ path, message: `one goal, of ${goalNames.join(", ")}` });
    return undefined;
  }
  const name = given[0] as (typeof goalNames)[number];
  if (name === "reach") return readReach(members.reach, errors, things, groups);
  if (name === "heads") return readHeadsGoal(members.heads, errors, things, groups);
  if (name === "most-parts") {
    const most = object(members["most-parts"], pointer(path, "most-parts"), errors, []);
    return most === undefined ? undefined : { asks: "most-parts" };
  }
  const at = pointer(path, name);
  if (name === "parts" || name === "total") {
    const selection = readSelection(members[name], at, errors, things, groups);
    return selection === undefined ? undefined : { asks: name, selection };
  }
  if (name === "even-out" || name === "in-each" || name === "groups" || name === "to-reach") {
    return readShare(name, members[name], at, errors, things, groups);
  }
  if (name === "years-until" || name === "years-ago") {
    return readYears(name, members[name], at, errors, groups);
  }
  if (name === "age" || name === "age-gap" || name === "sum-of-ages") {
    return readAges(name, members[name], at, errors, groups);
  }
  if (name === "same" || name === "paired")
    return readSame(name, members[name], at, errors, groups);
  if (name === "difference") {
    const sides = object(members.difference, at, errors, ["a", "b"], ["after"]);
    if (sides === undefined) return undefined;
    const a = readSelection(sides.a, pointer(at, "a"), errors, things, groups);
    const b = readSelection(sides.b, pointer(at, "b"), errors, things, groups);
    const after = readAfter(sides.after, pointer(at, "after"), errors, things, groups);
    return a === undefined || b === undefined || after === undefined
      ? undefined
      : { asks: "difference", a, b, after };
  }
  const most = object(members[name], at, errors, [], ["of", "after"]);
  if (most === undefined) return undefined;
  const before = errors.length;
  const { of } = most;
  if (of !== undefined && (typeof of !== "string" || (things !== undefined && !things.has(of)))) {
    errors.push({ path: pointer(at, "of"), message: "a thing of the scene" });
  }
  const after = readAfter(most.after, pointer(at, "after"), errors, things, groups);
  if (errors.length > before || after === undefined) return undefined;
  return { asks: name, of: (of as string | undefined) ?? null, after };
}

/** A kind a goal names, `of`, where it names one: a thing of the scene. */
function readOf(
  of: unknown,
  at: string,
  errors: SceneError[],
  things: ReadonlyMap<string, Thing> | undefined,
): string | null {
  if (of === undefined) return null;
  if (typeof of !== "string" || (things !== undefined && !things.has(of))) {
    errors.push({ path: pointer(at, "of"), message: "a thing of the scene" });
    return null;
  }
  return of;
}

/**
 * The goals that share things out or count them on, each of the kind it names or of every thing:
 * even-out; to-reach, of a group of the scene and a target, after the moves a statement tells;
 * in-each, into how many; groups, by a box's size and how it rounds.
 */
function readShare(
  name: "even-out" | "to-reach" | "in-each" | "groups",
  value: unknown,
  at: string,
  errors: SceneError[],
  things: ReadonlyMap<string, Thing> | undefined,
  groups: readonly Group[] | undefined,
): Goal | undefined {
  const required = {
    "even-out": [],
    "to-reach": ["in", "target"],
    "in-each": ["into"],
    groups: ["size", "round"],
  }[name];
  const members = object(value, at, errors, required, [
    "of",
    ...(name === "to-reach" ? ["after"] : []),
  ]);
  if (members === undefined) return undefined;
  const before = errors.length;
  const of = readOf(members.of, at, errors, things);
  if (name === "even-out") return errors.length > before ? undefined : { asks: name, of };
  if (name === "in-each") {
    const into = integer(members.into, pointer(at, "into"), errors, 2, maxSize);
    return errors.length > before || into === undefined ? undefined : { asks: name, into, of };
  }
  if (name === "groups") {
    const size = integer(members.size, pointer(at, "size"), errors, minSize, maxSize);
    const round = string(
      members.round,
      pointer(at, "round"),
      errors,
      roundNames,
      `one of ${roundNames.join(", ")}`,
    );
    if (errors.length > before || size === undefined || round === undefined) return undefined;
    return { asks: name, size, round: round as Round, of };
  }
  const inGroup = members.in;
  if (
    typeof inGroup !== "string" ||
    (groups !== undefined && !groups.some((g) => g.id === inGroup))
  ) {
    errors.push({ path: pointer(at, "in"), message: "a group of the scene" });
  }
  const target = integer(members.target, pointer(at, "target"), errors, 1, maxItems);
  const after = readAfter(members.after, pointer(at, "after"), errors, things, groups);
  if (errors.length > before || target === undefined || after === undefined) return undefined;
  return { asks: name, in: inGroup as string, target, of, after };
}

/** A person a goal of ages names, a row by its group: a group of the scene. */
function readPerson(
  value: unknown,
  at: string,
  errors: SceneError[],
  groups: readonly Group[] | undefined,
): string {
  if (typeof value !== "string" || (groups !== undefined && !groups.some((g) => g.id === value))) {
    errors.push({ path: at, message: "a group of the scene" });
    return "";
  }
  return value;
}

/** The people whose ages a goal adds up: 2 to maxAges groups of the scene, none twice. */
function readPeople(
  value: unknown,
  at: string,
  errors: SceneError[],
  groups: readonly Group[] | undefined,
): string[] {
  const items = array(value, at, errors, 2, maxAges) ?? [];
  const people: string[] = [];
  for (const [i, item] of items.entries()) {
    const person = readPerson(item, pointer(at, i), errors, groups);
    if (person !== "" && people.includes(person)) {
      errors.push({ path: pointer(at, i), message: "a person of their own" });
    }
    people.push(person);
  }
  return people;
}

/**
 * The time a goal of ages asks about: so many years on from now, in, or back, ago, 1 to maxYears,
 * never both; now, 0, where it gives neither.
 */
function readTime(
  members: Readonly<Record<string, unknown>>,
  at: string,
  errors: SceneError[],
): number {
  if (members.in !== undefined && members.ago !== undefined) {
    errors.push({ path: at, message: "in or ago, not both" });
    return 0;
  }
  if (members.in !== undefined) {
    return integer(members.in, pointer(at, "in"), errors, 1, maxYears) ?? 0;
  }
  if (members.ago === undefined) return 0;
  return -(integer(members.ago, pointer(at, "ago"), errors, 1, maxYears) ?? 0);
}

/** The goals age, age-gap and sum-of-ages, each now, in some years or some years ago. */
function readAges(
  name: "age" | "age-gap" | "sum-of-ages",
  value: unknown,
  at: string,
  errors: SceneError[],
  groups: readonly Group[] | undefined,
): Goal | undefined {
  const required = { age: ["who"], "age-gap": ["a", "b"], "sum-of-ages": ["of"] }[name];
  const members = object(value, at, errors, required, ["in", "ago"]);
  if (members === undefined) return undefined;
  const before = errors.length;
  const years = readTime(members, at, errors);
  const person = (member: string) =>
    readPerson(members[member], pointer(at, member), errors, groups);
  let goal: Goal;
  if (name === "age") goal = { asks: name, who: person("who"), years };
  else if (name === "sum-of-ages") {
    goal = { asks: name, people: readPeople(members.of, pointer(at, "of"), errors, groups), years };
  } else {
    goal = { asks: name, a: person("a"), b: person("b"), years };
    if (errors.length === before && goal.a === goal.b) {
      errors.push({ path: at, message: "two groups apart" });
    }
  }
  return errors.length > before ? undefined : goal;
}

/**
 * The goals years-until and years-ago: an age a person, who, reaches or had, or a number, is, the
 * ages of some people, sum, make together, 1 to maxItems; one pair or the other.
 */
function readYears(
  name: "years-until" | "years-ago",
  value: unknown,
  at: string,
  errors: SceneError[],
  groups: readonly Group[] | undefined,
): Goal | undefined {
  const adds = isObject(value) && Object.hasOwn(value, "sum");
  const members = object(value, at, errors, adds ? ["sum", "is"] : ["who", "age"]);
  if (members === undefined) return undefined;
  const before = errors.length;
  const people = adds
    ? readPeople(members.sum, pointer(at, "sum"), errors, groups)
    : [readPerson(members.who, pointer(at, "who"), errors, groups)];
  const told = adds ? "is" : "age";
  const is = integer(members[told], pointer(at, told), errors, 1, maxItems);
  if (errors.length > before || is === undefined) return undefined;
  return { asks: name, people, is };
}

/** The goal same or paired: two groups of the scene apart. */
function readSame(
  name: "same" | "paired",
  value: unknown,
  at: string,
  errors: SceneError[],
  groups: readonly Group[] | undefined,
): Goal | undefined {
  const sides = object(value, at, errors, ["a", "b"]);
  if (sides === undefined) return undefined;
  const before = errors.length;
  const { a, b } = sides;
  for (const [name, id] of [
    ["a", a],
    ["b", b],
  ] as const) {
    if (typeof id !== "string" || (groups !== undefined && !groups.some((g) => g.id === id))) {
      errors.push({ path: pointer(at, name), message: "a group of the scene" });
    }
  }
  if (errors.length === before && a === b) errors.push({ path: at, message: "two groups apart" });
  return errors.length > before ? undefined : { asks: name, a: a as string, b: b as string };
}

/**
 * The moves a statement tells before its question, none where it tells none: each from a group of
 * the scene to another, of a thing of the scene where it names one. Whether a group holds the
 * things then is the kind's, which counts them.
 */
function readAfter(
  value: unknown,
  at: string,
  errors: SceneError[],
  things: ReadonlyMap<string, Thing> | undefined,
  groups: readonly Group[] | undefined,
): Moved[] | undefined {
  if (value === undefined) return [];
  const items = array(value, at, errors, 1, maxAfter);
  if (items === undefined) return undefined;
  const before = errors.length;
  const after: Moved[] = [];
  for (const [i, item] of items.entries()) {
    const wrapper = object(item, pointer(at, i), errors, ["move"]);
    if (wrapper === undefined) continue;
    const path = pointer(pointer(at, i), "move");
    const members = object(wrapper.move, path, errors, ["from", "to", "count"], ["thing"]);
    if (members === undefined) continue;
    const { from, to, thing } = members;
    const mark = errors.length;
    for (const [name, id] of [
      ["from", from],
      ["to", to],
    ] as const) {
      const group = typeof id === "string" ? groups?.find((g) => g.id === id) : undefined;
      if (typeof id !== "string" || (groups !== undefined && group === undefined)) {
        errors.push({ path: pointer(path, name), message: "a group of the scene" });
      } else if (group?.heads != null) {
        errors.push({ path: pointer(path, name), message: "a group that shows no heads" });
      }
    }
    const count = integer(members.count, pointer(path, "count"), errors, 1, maxItems);
    const named =
      thing === undefined || (typeof thing === "string" && (things?.has(thing) ?? true));
    if (!named) errors.push({ path: pointer(path, "thing"), message: "a thing of the scene" });
    if (errors.length > mark || count === undefined) continue;
    if (from === to) errors.push({ path, message: "two groups apart" });
    const kind = (thing as string | undefined) ?? null;
    after.push({ from: from as string, to: to as string, count, thing: kind });
  }
  return errors.length > before ? undefined : after;
}

/** A selection of a goal: a kind of the scene, a group of it, both, or neither. */
function readSelection(
  value: unknown,
  at: string,
  errors: SceneError[],
  things: ReadonlyMap<string, Thing> | undefined,
  groups: readonly Group[] | undefined,
): Selection | undefined {
  const selection = object(value, at, errors, [], ["of", "in"]);
  if (selection === undefined) return undefined;
  const before = errors.length;
  const { of, in: inGroup } = selection;
  if (of !== undefined && (typeof of !== "string" || (things !== undefined && !things.has(of)))) {
    errors.push({ path: pointer(at, "of"), message: "a thing of the scene" });
  }
  if (
    inGroup !== undefined &&
    (typeof inGroup !== "string" ||
      (groups !== undefined && !groups.some((group) => group.id === inGroup)))
  ) {
    errors.push({ path: pointer(at, "in"), message: "a group of the scene" });
  }
  if (errors.length > before) return undefined;
  return { of: (of as string | undefined) ?? null, in: (inGroup as string | undefined) ?? null };
}

/**
 * Whether a kind's ID is another part's too: a group's, a thing's of a group, `a-1`, or an
 * option's or a button's, by their words.
 */
const namesAPart = (id: string, groups: readonly Group[]): boolean =>
  groups.some((group) => id === group.id || new RegExp(`^${group.id}-[0-9]+$`).test(id)) ||
  /^(option|add|grow)-/.test(id);

/**
 * The most states the pairings of two rows may reach, times the choices of the options: those of
 * rows of six and seven, which the kind's limit of work holds, so that a scene the reading takes is
 * proved.
 */
export const maxPairings = 1716;

/** How many ways there are to choose k of n. */
function choose(n: number, k: number): number {
  let ways = 1;
  for (let i = 1; i <= k; i++) ways = (ways * (n - k + i)) / i;
  return Math.round(ways);
}

/** How many ways there are to take each of n things or leave it: 1 doubled n times. */
const doubled = (n: number): number =>
  Array.from({ length: n }).reduce((ways: number) => ways * 2, 1);

/**
 * Refuses a scene that pairs where the pairings of its two rows, times the options' choices and the
 * one of none, pass maxPairings: those that never cross, as many as the ways to choose the things
 * of one row among those of both, or, place by place, each thing of the shorter row paired or not.
 */
function checkPairings(
  groups: readonly Group[],
  options: readonly unknown[] | null,
  byPlace: boolean,
  errors: SceneError[],
): void {
  const [upper, lower] = groups.map((group) => group.items.reduce((n, [, count]) => n + count, 0));
  if (upper === undefined || lower === undefined) return;
  const pairings = byPlace ? doubled(Math.min(upper, lower)) : choose(upper + lower, upper);
  const states = pairings * (options === null ? 1 : options.length + 1);
  if (states > maxPairings) {
    errors.push({
      path: "/operations/pair",
      message: `two rows whose pairings, times the options' choices, are ${maxPairings} at most`,
    });
  }
}

/**
 * The mode of rows, where the scene gives rows: how they lie, what a row is, and each group's span
 * where they are spread, the whole where it gives none. A row's things have no parts and no bar
 * lies under the rows; rows of kinds lie aligned, four at most, no kind of another part's ID; a
 * span stands only in a spread row; things move only between rows of groups, and pair only between
 * two no fence hides.
 * What it reads of the things, the groups and the pairs to add it checks where they read, so that
 * an error of theirs hides none of the rows'.
 */
function readRows(
  bars: Readonly<Record<string, unknown>>,
  errors: SceneError[],
  things: ReadonlyMap<string, Thing> | undefined,
  groups: readonly Group[] | undefined,
  adds: readonly Add[] | undefined,
  moving: boolean,
  pairing: boolean,
): { readonly rows: Rows | null; readonly by: By; readonly groups: Group[] } | undefined {
  const before = errors.length;
  if (moving && (bars.rows === undefined || bars.by === "kind")) {
    errors.push({ path: "/operations/move", message: "rows of groups to move things between" });
  }
  if (pairing && (bars.rows === undefined || bars.by === "kind" || groups?.length !== 2)) {
    errors.push({ path: "/operations/pair", message: "two rows of groups to pair things between" });
  }
  // A fence hides things a tap cannot reach, which a pairing the goal asks would still need.
  if (pairing && groups?.some((group) => group.holder === "fence")) {
    errors.push({ path: "/operations/pair", message: "rows no fence hides" });
  }
  const rows =
    bars.rows === undefined
      ? null
      : string(bars.rows, "/bars/rows", errors, rowsNames, `one of ${rowsNames.join(", ")}`);
  const by =
    bars.by === undefined
      ? "group"
      : string(bars.by, "/bars/by", errors, byNames, `one of ${byNames.join(", ")}`);
  if (rows === undefined || by === undefined) return undefined;
  if (bars.by !== undefined && rows === null) {
    errors.push({ path: "/bars/by", message: "rows to lay" });
  }
  if (rows !== null) {
    if (bars.whole !== undefined) {
      errors.push({ path: "/bars/whole", message: "no bar beside rows" });
    }
    for (const [id, thing] of things ?? []) {
      if (thing.parts !== null) {
        errors.push({ path: pointer("/bars/things", id), message: "a thing of a row, no parts" });
      }
    }
  }
  const headed = groups === undefined ? undefined : headsGroup(groups)?.heads;
  for (const [id, thing] of groups === undefined ? [] : (things ?? [])) {
    if (thing.picture === null && id !== headed?.plain && id !== headed?.grown) {
      errors.push({
        path: pointer("/bars/things", id),
        message: "a picture, but for heads' kinds",
      });
    }
  }
  if (by === "kind" && rows !== null && rows !== "aligned") {
    errors.push({ path: "/bars/rows", message: "rows of kinds aligned" });
  }
  if (by === "kind" && groups !== undefined && adds !== undefined) {
    const kinds = new Set([
      ...groups.flatMap((group) => group.items.map(([id]) => id)),
      ...adds.map((add) => add.thing),
    ]);
    if (kinds.size > maxGroups) {
      errors.push({ path: "/bars/by", message: `at most ${maxGroups} kinds, a row each` });
    }
    // A row of a kind is the part of the kind's ID, beside the other parts.
    for (const id of things?.keys() ?? []) {
      if (namesAPart(id, groups)) {
        errors.push({
          path: pointer("/bars/things", id),
          message: "no ID of another part, as its row is a part",
        });
      }
    }
  }
  for (const [i, group] of (groups ?? []).entries()) {
    if (group.span !== null && rows !== "spread") {
      const at = pointer(pointer("/bars/groups", i), "span");
      errors.push({ path: at, message: "a span of a spread row" });
    }
  }
  if (errors.length > before || things === undefined || groups === undefined) return undefined;
  return {
    rows: rows as Rows | null,
    by: by as By,
    groups: groups.map((group) => ({
      ...group,
      span: rows === "spread" ? (group.span ?? maxSpan) : null,
    })),
  };
}

/**
 * How many ways a count of things lies in groups of the caps given, each from 0 to its cap: the
 * counts things of one kind reach as they go between those groups, at most.
 */
function layings(total: number, caps: readonly number[]): number {
  let ways: number[] = Array.from({ length: total + 1 }, (_, n) => (n === 0 ? 1 : 0));
  for (const cap of caps) {
    const next = Array.from({ length: total + 1 }, () => 0);
    for (let n = 0; n <= total; n++) {
      for (let k = 0; k <= Math.min(cap, n); k++) next[n] = (next[n] ?? 0) + (ways[n - k] ?? 0);
    }
    ways = next;
  }
  return ways[total] ?? 0;
}

/**
 * The counts the ways of move reach where they go between more groups than a way and its way back:
 * things of one kind, so that each set of groups the ways join keeps its total, and a group holds
 * up to maxHeld things, or maxItems where they lie in packs of ten; the product over those sets.
 */
function wayCounts(scene: Pick<Scene, "things" | "groups" | "ways">): number {
  const packs = [...scene.things.values()].some((thing) => thing.packs);
  const cap = packs ? maxItems : maxHeld;
  const joined = new Map(scene.groups.map((g) => [g.id, g.id]));
  const root = (id: string): string => {
    const up = joined.get(id) as string;
    return up === id ? id : root(up);
  };
  for (const way of scene.ways) joined.set(root(way.from), root(way.to));
  const sets = new Map<string, Group[]>();
  for (const group of scene.groups) {
    sets.set(root(group.id), [...(sets.get(root(group.id)) ?? []), group]);
  }
  let product = 1;
  for (const set of sets.values()) {
    const total = set.reduce((n, g) => n + givenCount(g), 0);
    product *= layings(
      total,
      set.map(() => cap),
    );
  }
  return product;
}

/** Whether a goal reads its rows as ages. */
const ofAges = (goal: Goal | null): boolean =>
  goal !== null &&
  (goal.asks === "age" ||
    goal.asks === "age-gap" ||
    goal.asks === "sum-of-ages" ||
    goal.asks === "years-until" ||
    goal.asks === "years-ago");

/**
 * The rows of a scene that plays year, or whose goal reads ages: rows of groups, each the age of a
 * person, one thing or more of one kind, no fence hiding them.
 */
function checkAges(
  scene: Omit<Scene, "goal">,
  goal: Goal | null,
  ofGroups: boolean,
  errors: SceneError[],
): void {
  const asked = ofAges(goal);
  if (scene.year === null && !asked) return;
  if (!ofGroups) {
    errors.push({
      path: scene.year !== null ? "/operations/year" : `/goal/${goal?.asks}`,
      message: "rows of groups, each an age",
    });
    return;
  }
  for (const [i, group] of scene.groups.entries()) {
    if (group.items.length !== 1 || hides(group)) {
      errors.push({
        path: pointer("/bars/groups", i),
        message: "an age: things of one kind, one or more, no fence hiding them",
      });
    }
  }
}

/**
 * What the mode of rows alone lays, and the shapes of the operations that ride on it: things in
 * packs of ten only in rows and never beside pair; copies only in rows of groups that play nothing,
 * beside the goal total or none; a group's own line only in aligned rows of groups, of things not
 * in packs; deal only in rows of groups and pack in aligned ones; ways of move between more
 * groups than a way and its way back only where the counts they reach, times the options' choices
 * and the one of none, keep within maxStates, and times the moves from each within maxWayWork;
 * adds of things in packs of ten only with their most, within maxStates.
 */
function checkRowsOnly(scene: Omit<Scene, "goal">, goal: Goal | null, errors: SceneError[]): void {
  const ofGroups = scene.rows !== null && scene.by === "group";
  for (const [id, thing] of scene.things) {
    if (thing.packs && !ofGroups) {
      errors.push({
        path: pointer(pointer("/bars/things", id), "packs"),
        message: "packs in rows of groups",
      });
    }
  }
  const packs = [...scene.things.values()].some((thing) => thing.packs);
  if (packs && scene.pair) {
    errors.push({ path: "/operations/pair", message: "rows of things not in packs" });
  }
  // A pack of ten lies five places wide from a line's start, which a kind before it would shift.
  for (const [i, group] of scene.groups.entries()) {
    const kinds = new Set([
      ...heldOrAdded(group, scene.adds),
      ...scene.ways
        .filter((way) => way.to === group.id)
        .flatMap((way) => {
          const from = scene.groups.find((one) => one.id === way.from);
          return from === undefined ? [] : heldOrAdded(from, scene.adds);
        }),
      ...(scene.deal?.to.includes(group.id) === true ? [scene.deal.thing] : []),
    ]);
    const packed = [...kinds].some((id) => scene.things.get(id)?.packs === true);
    if (packed && kinds.size > 1) {
      errors.push({
        path: pointer("/bars/groups", i),
        message: "a kind in packs of ten alone in its group",
      });
    }
  }
  for (const [i, group] of scene.groups.entries()) {
    if (group.line === null) continue;
    const tens = group.items.some(([id]) => scene.things.get(id)?.packs === true);
    if (!ofGroups || scene.rows !== "aligned" || tens) {
      errors.push({
        path: pointer(pointer("/bars/groups", i), "line"),
        message: "a line of an aligned row of a group, of things not in packs",
      });
    }
  }
  for (const [i, group] of scene.groups.entries()) {
    if (group.copies === 1) continue;
    const at = pointer(pointer("/bars/groups", i), "copies");
    if (!ofGroups) errors.push({ path: at, message: "copies in rows of groups" });
  }
  if (scene.groups.some((group) => group.copies > 1)) {
    const plays =
      scene.adds.length > 0 ||
      scene.grow ||
      scene.ways.length > 0 ||
      scene.pair ||
      scene.deal !== null ||
      scene.pack !== null ||
      scene.year !== null;
    if (plays) errors.push({ path: "/operations", message: "copies beside no operation" });
    if (goal !== null && goal.asks !== "total") {
      errors.push({ path: "/goal", message: "total, where a group stands for copies" });
    }
  }
  if (scene.deal !== null && !ofGroups) {
    errors.push({ path: "/operations/deal", message: "rows of groups to deal" });
  }
  if (scene.pack !== null && !(ofGroups && scene.rows === "aligned")) {
    errors.push({ path: "/operations/pack", message: "aligned rows of groups to pack" });
  }
  checkAges(scene, goal, ofGroups, errors);
  const choices = (scene.options?.length ?? 0) + 1;
  if (scene.ways.length > 0 && !wayAndBack(scene.ways)) {
    const states = wayCounts(scene) * choices;
    const moves = scene.ways.length * (packs ? 2 : 1) + choices - 1;
    if (states > maxStates) {
      errors.push({
        path: "/operations/move",
        message: `ways whose counts, times the options' choices, are ${maxStates} at most`,
      });
    } else if (states * moves > maxWayWork) {
      errors.push({
        path: "/operations/move",
        message: `ways whose states, times the moves from each, are ${maxWayWork} at most`,
      });
    }
  }
  // Things in packs of ten added lie up to maxItems a group, past the counts of two adds within
  // maxHeld: each such add names its most, which no scene that moves things gives, and the counts
  // the adds reach, times the options' choices, keep within maxStates.
  const packing = scene.adds.filter((add) => scene.things.get(add.thing)?.packs === true);
  if (packing.some((add) => add.most === null)) {
    errors.push({ path: "/operations/add", message: "a most for each add of things in packs" });
  } else if (packing.length > 0) {
    const states = scene.adds.reduce((n, add) => n * ((add.most ?? maxHeld) + 1), choices);
    if (states > maxStates) {
      errors.push({
        path: "/operations/add",
        message: `adds of things in packs whose counts, times the options' choices, are ${maxStates} at most`,
      });
    }
  }
}

/**
 * A scene read by the kind's schema, and refused where the schema cannot say it: a group of a
 * thing the scene does not name, two groups of one ID, more than maxItems things in all, a group
 * that lays more than maxHeld, a pack of ten as one, a group's room short of its own things, a
 * filling with no bar, two options of one ID, a pair to add of a group or a thing the scene lacks,
 * given twice, past a group's kinds or into a group of heads, heads of a thing the scene lacks, of
 * kinds whose parts differ in name or do not grow, or in two groups, grow with no heads, a goal
 * that reads a thing or a group the scene lacks; and, in the mode of rows, a bar, a thing with
 * parts, rows of kinds spread or in bands, more than maxGroups or of a kind that is a group's ID, a
 * span of a row not spread, or one past its bounds; packs of ten out of rows of groups, beside pair
 * or beside another kind in a group, or added with no most or past maxStates counts; copies out of
 * rows of groups, beside an operation or under a goal but total; move with no rows or rows of
 * kinds, of a group to itself, a way given twice, ways past one and its way back but for things of
 * one kind and no add, or whose counts, times the options' choices, pass maxStates or, times the
 * moves from each, maxWayWork, past a group's kinds, or beside add of more than one kind or into a
 * group it does not go between; pair beside add, grow or move, or where the scene lays no two rows
 * of groups; deal or pack beside another operation or out of rows of groups, deal into a group the
 * scene lacks, one named twice or one given things, of more than one kind or behind a fence, pack
 * out of aligned rows, of a kind in packs of ten or that no one group holds alone in sight, of a
 * box's size that is not the group's line or that its things do not fill; a group's line out of
 * aligned rows of groups or of things in packs of ten; year beside another operation; year or
 * a goal of ages out of rows of groups, or over a group that is no age — nothing in it, two kinds
 * or a fence over it —; a goal of ages that names one person twice, or in and ago both; a move a
 * statement tells of a group to itself or of a group that shows heads; same or paired of a group to
 * itself.
 */
export function readScene(input: unknown): Read<Scene> {
  const errors: SceneError[] = [];
  const root = object(input, "", errors, ["bars"], ["operations", "goal"]);
  if (root === undefined) return { ok: false, errors };
  const optional = ["whole", "fill", "options", "rows", "by"];
  const bars = object(root.bars, "/bars", errors, ["things", "groups"], optional);
  const things = bars === undefined ? undefined : readThings(bars.things, errors);
  const groups = bars === undefined ? undefined : readGroups(bars.groups, errors, things);
  const bar = bars === undefined ? undefined : readBar(bars, errors);
  const options =
    bars === undefined || bars.options === undefined ? null : readOptions(bars.options, errors);
  const operations = readOperations(root.operations, errors, things, groups);
  const moving = isObject(root.operations) && root.operations.move !== undefined;
  const pairing = isObject(root.operations) && root.operations.pair !== undefined;
  const rows =
    bars === undefined
      ? undefined
      : readRows(bars, errors, things, groups, operations?.adds, moving, pairing);
  if (pairing && groups?.length === 2 && options !== undefined) {
    checkPairings(groups, options, operations?.byPlace === true, errors);
  }
  const goal = root.goal === undefined ? null : readGoal(root.goal, errors, things, groups);
  if (
    things === undefined ||
    rows === undefined ||
    bar === undefined ||
    options === undefined ||
    operations === undefined ||
    goal === undefined ||
    errors.length > 0
  ) {
    return { ok: false, errors };
  }
  const read = { things, ...rows, ...bar, ...operations, options };
  checkRowsOnly(read, goal, errors);
  // The group packed lies in lines of a box's worth, whether or not the scene says so.
  const { pack } = operations;
  const lined = rows.groups.map((group) =>
    group.id === pack?.group ? { ...group, line: pack.size } : group,
  );
  return errors.length > 0
    ? { ok: false, errors }
    : { ok: true, scene: { ...read, groups: lined, goal } };
}
