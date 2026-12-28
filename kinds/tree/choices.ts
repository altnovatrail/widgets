// The choices of the kind tree's mode of places: two to four places filled one after another, each
// with so many choices, and one branch drawn for all the branches like it, so that the ends are
// counted by multiplying and never listed. A place's choices are things of the scene or a count of
// things alike but for their numbers; where a thing is used up, once, a place lacks those the places
// before it took. Each place must have as many choices whatever the places before it took, or one
// branch would not stand for the others: so a place with a rule of its own, as a number's first
// digit, is filled before those whose choices hold its own. Where a way is a set, the ends that hold
// the same things in another order are one way, as many of them as the orders of the places.
import { array, integer, object, pointer, string } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import type { Thing, WayName } from "./scene.js";

/** The fewest and the most places, and the most choices of one: a phone's line of things. */
export const minPlaces = 2;
export const maxPlaces = 4;
export const maxChoices = 12;

/** The most name tags of one place, each wide enough on a phone to read its name. */
export const maxTags = 5;

/** The most ends of all the branches, as the course's numbers go. */
export const maxEnds = 10_000;

/** The most orders of one set a panel frames: those of three places. */
export const maxOrders = 6;

/** Whether the ends of one set can be framed: one set stands in several orders, a panel's at most. */
export const mayFrame = (choices: Choices): boolean =>
  choices.orders > 1 && choices.orders <= maxOrders;

/** What a way is, as `ways` of a scene of one group names it. */
const wayNames = ["sets", "lists"] as const;

/** A place: its label, and its choices in a row, of which the branch drawn takes one. */
export interface Place {
  readonly label: string | null;
  /** The choices by their things' IDs, or by their numbers from 1 where the scene gives a count. */
  readonly row: readonly string[];
  /** The choices of the row the places before took, by their places in it from 0. */
  readonly gone: readonly number[];
  /** The choice the branch drawn takes, by its place in the row: the first not gone. */
  readonly takes: number;
  /** How many choices the place has on every branch. */
  readonly count: number;
}

export interface Choices {
  readonly places: readonly Place[];
  /** Whether the choices are things of the scene, or numbers up to a count. */
  readonly named: boolean;
  readonly ways: WayName;
  readonly ends: number;
  /** In how many orders one set may stand, where the places share their choices, each used up; else 1. */
  readonly orders: number;
}

/** What a goal of the places asks. */
export const choicesAsks = ["count", "ends", "orders", "open", "same"] as const;
export type ChoicesAsk = (typeof choicesAsks)[number];

/** A goal of the places, with how many of them stand open where it asks that. */
export type ChoicesGoal = {
  readonly choices: ChoicesAsk;
  readonly places: number | null;
  readonly ways?: undefined;
  readonly coins?: undefined;
  readonly matches?: undefined;
};

/**
 * How a fork's option counts: the choices of the places added, every end a way, or the ends of one
 * set one way.
 */
export const claims = ["added", "ends", "sets"] as const;
export type Claim = (typeof claims)[number];

/** The parts: a place, from 1, a choice of it, the two buttons, and the set with its orders, from 1. */
export const placePart = (n: number): string => `place-${n}`;
export const choiceOfPlace = (n: number, choice: string): string => `${placePart(n)}.${choice}`;
export const OPEN = "open";
export const SAME = "same";
export const SET = "set";
export const orderPart = (n: number): string => `order-${n}`;

/** The number a claim comes to. */
export function claimed(choices: Choices, claim: Claim): number {
  if (claim === "added") return choices.places.reduce((sum, place) => sum + place.count, 0);
  return claim === "ends" ? choices.ends : choices.ends / choices.orders;
}

/** How many ways there are: every end, or the ends shared by the orders of one set. */
export const waysIn = (choices: Choices): number =>
  claimed(choices, choices.ways === "sets" ? "sets" : "ends");

/** The choices the branch drawn takes, place by place. */
export const branchOf = (choices: Choices): string[] =>
  choices.places.map((place) => place.row[place.takes] as string);

/** Every order of the set the branch holds, the branch's own first. */
export function ordersOf(choices: Choices): string[][] {
  const orders = (left: readonly string[]): string[][] =>
    left.length === 0
      ? [[]]
      : left.flatMap((one) => orders(left.filter((o) => o !== one)).map((rest) => [one, ...rest]));
  return orders(branchOf(choices));
}

/** The numbers of a count of choices alike, from 1. */
const numbers = (count: number): string[] => Array.from({ length: count }, (_, i) => String(i + 1));

/** What a member gives of the choices of a place: a list of the scene's things, or a count. */
function readRow(
  members: { readonly [member: string]: unknown },
  path: string,
  errors: SceneError[],
  things: ReadonlyMap<string, Thing> | undefined,
): { readonly row: readonly string[]; readonly named: boolean } | null | undefined {
  const { from, count } = members;
  if (from === undefined && count === undefined) return null;
  if (from !== undefined && count !== undefined) {
    errors.push({ path, message: "the choices from or their count, one of them" });
    return undefined;
  }
  if (count !== undefined) {
    const n = integer(count, pointer(path, "count"), errors, 1, maxChoices);
    return n === undefined ? undefined : { row: numbers(n), named: false };
  }
  const at = pointer(path, "from");
  const items = array(from, at, errors, 1, maxChoices);
  if (items === undefined) return undefined;
  const before = errors.length;
  const row: string[] = [];
  for (const [i, id] of items.entries()) {
    if (typeof id !== "string" || (things !== undefined && !things.has(id))) {
      errors.push({ path: pointer(at, i), message: "a thing of the scene" });
    } else if (row.includes(id)) {
      errors.push({ path: pointer(at, i), message: "a thing named once" });
    } else {
      row.push(id);
    }
  }
  const tags = row.filter((id) => {
    const thing = things?.get(id);
    return thing !== undefined && "name" in thing && !("picture" in thing);
  });
  if (tags.length > maxTags) errors.push({ path: at, message: `at most ${maxTags} name tags` });
  return errors.length > before ? undefined : { row, named: true };
}

/**
 * The places as one branch fills them, each with the choices left whatever the branch; or the
 * index of the first place that has more choices on some branches than on others, or none.
 */
function filled(
  rows: readonly { readonly label: string | null; readonly row: readonly string[] }[],
  once: boolean,
): { readonly places: Place[] } | { readonly at: number; readonly message: string } {
  const places: Place[] = [];
  const taken: string[] = [];
  for (const [at, { label, row }] of rows.entries()) {
    const above = once ? rows.slice(0, at) : [];
    const uneven = above.some((other) => {
      const shared = other.row.filter((choice) => row.includes(choice)).length;
      return shared > 0 && shared < other.row.length;
    });
    if (uneven) {
      const message =
        "as many choices whatever the places before it took: a place with a rule of its own comes first";
      return { at, message };
    }
    const gone = once
      ? taken.filter((choice) => row.includes(choice)).map((choice) => row.indexOf(choice))
      : [];
    const count = row.length - gone.length;
    if (count < 1) return { at, message: "a choice left once the places before it took theirs" };
    const takes = row.findIndex((_, i) => !gone.includes(i));
    taken.push(row[takes] as string);
    places.push({ label, row, gone: gone.sort((a, b) => a - b), takes, count });
  }
  return { places };
}

/**
 * The places of a scene: their choices, each its own or those the scene gives for them all, things
 * or counts, never both; whether a thing is used up; and what a way is, a set only where every
 * place has the same choices, each used up. Every thing of the scene stands in some place, and the
 * ends are maxEnds at most.
 */
export function readChoices(
  value: unknown,
  errors: SceneError[],
  things: ReadonlyMap<string, Thing> | undefined,
  readLabel: (value: unknown, path: string, errors: SceneError[]) => string | undefined,
): Choices | undefined {
  const path = "/choices";
  const before = errors.length;
  const members = object(value, path, errors, ["places"], ["from", "count", "once", "ways"]);
  if (members === undefined) return undefined;
  const all = readRow(members, path, errors, things);
  const once = members.once === undefined ? false : members.once;
  if (typeof once !== "boolean") {
    errors.push({ path: `${path}/once`, message: "true or false" });
  }
  const ways =
    members.ways === undefined
      ? "lists"
      : string(members.ways, `${path}/ways`, errors, wayNames, `one of ${wayNames.join(", ")}`);
  const items = array(members.places, `${path}/places`, errors, minPlaces, maxPlaces);
  const rows: { label: string | null; row: readonly string[]; named: boolean; own: boolean }[] = [];
  for (const [i, item] of (items ?? []).entries()) {
    const at = pointer(`${path}/places`, i);
    const place = object(item, at, errors, [], ["label", "from", "count"]);
    if (place === undefined) continue;
    const label =
      place.label === undefined ? null : readLabel(place.label, pointer(at, "label"), errors);
    const own = readRow(place, at, errors, things);
    const row = own === null ? all : own;
    if (row === null) {
      errors.push({ path: at, message: "choices, its own or the scene's for every place" });
    }
    if (label === undefined || row === undefined || row === null) continue;
    rows.push({ label, ...row, own: own !== null });
  }
  if (errors.length > before || items === undefined || ways === undefined) return undefined;
  const named = rows[0]?.named === true;
  if (rows.some((row) => row.named !== named)) {
    errors.push({ path: `${path}/places`, message: "things in every place, or a count in each" });
  }
  if (all !== null && rows.every((row) => row.own)) {
    errors.push({
      path,
      message: "choices for every place only where some place has none of its own",
    });
  }
  for (const id of things?.keys() ?? []) {
    if (!rows.some((row) => row.named && row.row.includes(id))) {
      errors.push({ path: pointer("/things", id), message: "a thing some place may take" });
    }
  }
  const first = rows[0]?.row ?? [];
  const shared =
    once === true &&
    rows.every(({ row }) => row.length === first.length && row.every((c) => first.includes(c)));
  if (ways === "sets" && !shared) {
    errors.push({
      path: `${path}/ways`,
      message: "sets only where every place has the same choices, each used up once taken",
    });
  }
  const laid = filled(rows, once === true);
  if ("at" in laid) {
    errors.push({ path: pointer(`${path}/places`, laid.at), message: laid.message });
    return undefined;
  }
  const ends = laid.places.reduce((product, place) => product * place.count, 1);
  if (ends > maxEnds) errors.push({ path, message: `at most ${maxEnds} ends` });
  if (errors.length > before) return undefined;
  const orders = shared ? laid.places.reduce((product, _, i) => product * (i + 1), 1) : 1;
  return { places: laid.places, named, ways: ways as WayName, ends, orders };
}

/** A goal of the places: what it asks, and beside `open` how many of them stand open. */
export function readChoicesGoal(
  value: unknown,
  path: string,
  errors: SceneError[],
  choices: Choices | undefined,
): ChoicesGoal | undefined {
  const members = object(value, path, errors, ["ask"], ["places"]);
  if (members === undefined) return undefined;
  const said = `one of ${choicesAsks.join(", ")}`;
  const ask = string(members.ask, pointer(path, "ask"), errors, choicesAsks, said);
  if (ask === undefined) return undefined;
  const at = pointer(path, "places");
  if (ask !== "open") {
    if (members.places === undefined) return { choices: ask as ChoicesAsk, places: null };
    errors.push({ path: at, message: "how many places only where open asks" });
    return undefined;
  }
  const most = choices?.places.length ?? maxPlaces;
  const places = integer(members.places, at, errors, minPlaces, most);
  return places === undefined ? undefined : { choices: "open", places };
}
