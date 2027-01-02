// The mode of digits laid in places that the calendar or the clock allows: four digit cards and the
// two places of a day and two of a month, or of the hours and the minutes. A tap lays a card in a
// place, lay, which refuses what no year of 365 days and no clock has, with the reason, and takes it
// back, back; keep writes what stands into the list, or lays every one, and guess any order of the cards with
// what is wrong in it ringed, both as a fork's option plays them, no tap. A scene may ask one pair
// alone, only, with the other laid already, given, or still to be laid. The goal, places_value, asks
// how many there are. Every order of the cards is tried against the calendar or the clock.
import { array, integer, isObject, type Members, object, pointer } from "../../cores/json.js";
import type { Ask, Json, Played, Read, SceneError } from "../../cores/kind.js";
import { isWhole, readAs, readAsks, readPlays, rightStates, soleMove } from "../bars/asking.js";
import { keeping, keptOf, refusal } from "./modeForms.js";

/** The digits of a scene, and the places: two pairs of two. */
export const placeCount = 4;
export const placesOf = ["date", "time"] as const;
export type PlacesOf = (typeof placesOf)[number];
export const pairs = ["day", "month", "hours", "minutes"] as const;
export type Pair = (typeof pairs)[number];
/** The pairs of each, as they are written, and the mark between them. */
export const pairsOf: Readonly<Record<PlacesOf, readonly [Pair, Pair]>> = {
  date: ["day", "month"],
  time: ["hours", "minutes"],
};
export const markOf: Readonly<Record<PlacesOf, string>> = { date: ".", time: ":" };

/** The places by their names, the two of each pair in order. */
export const slotNames = pairs.flatMap((pair) => [`${pair}-1`, `${pair}-2`]);
export const slotsOf = (of: PlacesOf): readonly string[] =>
  pairsOf[of].flatMap((pair) => [`${pair}-1`, `${pair}-2`]);
/** The places a pair has. */
export const slotsIn = (pair: Pair): readonly string[] => [`${pair}-1`, `${pair}-2`];

/** The days of each month of a year of 365. */
const daysIn = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] as const;

/** Why two pairs are no date and no time: the pair that is wrong, and what is wrong with it. */
export interface Wrong {
  readonly pair: Pair;
  readonly reason: "no-day" | "no-month" | "no-hour" | "no-minute" | "day-past-month";
}

/** A scene as the kind reads it; `found` is every date or time there is, or every pair asked. */
export interface PlacesScene {
  readonly mode: "places";
  readonly digits: readonly number[];
  readonly of: PlacesOf;
  /** The pair asked alone, and how the other stands already, or null for both. */
  readonly only: Pair | null;
  readonly given: string | null;
  readonly lays: boolean;
  readonly keeps: boolean;
  readonly guesses: boolean;
  readonly goal: { readonly of: "count" } | null;
  readonly found: readonly string[];
  readonly answer: number | null;
}

/** The list; the digit in each place laid; any order of the cards, guessed. */
export type PlacesState = {
  readonly kept: readonly string[];
  readonly stands?: { readonly [place: string]: number };
  readonly guess?: readonly number[];
};

export type PlacesMove =
  | { readonly lay: { readonly digit: number; readonly at: string } }
  | { readonly back: string }
  | { readonly keep: "one" | "all" }
  | { readonly guess: readonly number[] };

/** What is wrong with a pair by itself, or null. */
function wrongPair(pair: Pair, text: string): Wrong | null {
  const n = Number(text);
  switch (pair) {
    case "day":
      return n >= 1 && n <= 31 ? null : { pair, reason: "no-day" };
    case "month":
      return n >= 1 && n <= 12 ? null : { pair, reason: "no-month" };
    case "hours":
      return n <= 23 ? null : { pair, reason: "no-hour" };
    case "minutes":
      return n <= 59 ? null : { pair, reason: "no-minute" };
  }
}

/** Everything a pair may still be, whatever digit comes to its empty places. */
function wholes([a, b]: readonly (number | undefined)[]): readonly string[] {
  const ten = Array.from({ length: 10 }, (_, d) => d);
  const firsts = a === undefined ? ten : [a];
  return firsts.flatMap((x) => (b === undefined ? ten : [b]).map((y) => `${x}${y}`));
}

/** What is wrong with two pairs as they stand, the first of them first, or null for a date or a time. */
export function wrongOf(of: PlacesOf, [first, second]: readonly [string, string]): Wrong | null {
  const [a, b] = pairsOf[of];
  const wrong = wrongPair(a, first) ?? wrongPair(b, second);
  if (wrong !== null || of === "time") return wrong;
  const days = daysIn[Number(second) - 1] as number;
  return Number(first) <= days ? null : { pair: a, reason: "day-past-month" };
}

/** Every order of the digits, one of each, as two pairs. */
function ordersOf(digits: readonly number[]): readonly (readonly [string, string])[] {
  const texts = (left: readonly number[]): string[] =>
    left.length === 0
      ? [""]
      : left.flatMap((d, i) => texts(left.filter((_, k) => k !== i)).map((rest) => `${d}${rest}`));
  return [...new Set(texts(digits))].map((text) => [text.slice(0, 2), text.slice(2)] as const);
}

type Asked = Pick<PlacesScene, "digits" | "of" | "only" | "given">;

/** Everything there is to find, as the list writes it, from the month or the hours that come first. */
function foundIn({ digits, of, only, given }: Asked): readonly string[] {
  const right = ordersOf(digits).filter((two) => wrongOf(of, two) === null);
  const [first] = pairsOf[of];
  if (only !== null) {
    const own = only === first ? 0 : 1;
    const held = right.filter((two) => given === null || two[1 - own] === given);
    return [...new Set(held.map((two) => two[own] as string))].sort();
  }
  const key = ([a, b]: readonly [string, string]) => (of === "date" ? `${b}${a}` : `${a}${b}`);
  return [...right].sort((a, b) => (key(a) < key(b) ? -1 : 1)).map((two) => two.join(markOf[of]));
}

/** The places a tap lays a card in, as they are written. */
export const openSlots = ({ of, only }: Pick<PlacesScene, "of" | "only">): readonly string[] =>
  only === null ? slotsOf(of) : slotsIn(only);

/** The digit in each place where the scene lays it from the start. */
export function givenSlots({ of, only, given }: PlacesScene): ReadonlyMap<string, number> {
  const other = pairsOf[of].find((pair) => pair !== only);
  if (given === null || other === undefined) return new Map();
  return new Map(slotsIn(other).map((at, i) => [at, Number(given[i])]));
}

/** How many cards of a digit some digits hold. */
const countIn = (digits: readonly number[], digit: number): number =>
  digits.filter((d) => d === digit).length;

/** The cards that stand in no place: the digits, each as often as it is left. */
export function trayOf(scene: PlacesScene, stands: ReadonlyMap<string, number>): readonly number[] {
  const left = [...scene.digits];
  for (const digit of [...givenSlots(scene).values(), ...stands.values()]) {
    const i = left.indexOf(digit);
    if (i >= 0) left.splice(i, 1);
  }
  return left;
}

/** The digits a state lays in the open places, no card twice, whatever a state from outside names. */
export function standsOf(scene: PlacesScene, state: unknown): ReadonlyMap<string, number> {
  const held: unknown = isObject(state) && scene.lays ? state.stands : undefined;
  const stands = new Map<string, number>();
  if (!isObject(held)) return stands;
  for (const at of openSlots(scene)) {
    const digit: unknown = Object.hasOwn(held, at) ? held[at] : undefined;
    if (isWhole(digit) && trayOf(scene, stands).includes(digit)) stands.set(at, digit);
  }
  return stands;
}

/** The list a state holds. */
export const listOf = (scene: PlacesScene, state: unknown): readonly string[] =>
  scene.keeps ? keptOf(scene.found, state) : [];

/** An order of all the cards, or null for what is none. */
function orderOf(scene: PlacesScene, value: unknown): readonly number[] | null {
  if (!Array.isArray(value) || value.length !== placeCount || !value.every(isWhole)) return null;
  const order: readonly number[] = value;
  return order.every((d) => countIn(order, d) === countIn(scene.digits, d)) ? order : null;
}

/** The order of the cards a state guesses, or null. */
export const guessOf = (scene: PlacesScene, state: unknown): readonly number[] | null =>
  orderOf(scene, isObject(state) && scene.guesses ? state.guess : undefined);

/** An order of the cards as two pairs. */
export const pairsIn = (order: readonly number[]): readonly [string, string] => [
  order.slice(0, 2).join(""),
  order.slice(2).join(""),
];

/** What stands in the places asked, as the list writes it, or null while one is empty. */
function standing(scene: PlacesScene, stands: ReadonlyMap<string, number>): string | null {
  const open = openSlots(scene);
  if (stands.size < open.length) return null;
  const text = open.map((at) => stands.get(at)).join("");
  return scene.only === null ? `${text.slice(0, 2)}${markOf[scene.of]}${text.slice(2)}` : text;
}

/** What is wrong with the cards as they stand, or null where a date or a time may still come of them. */
function wrongStands(scene: PlacesScene, stands: ReadonlyMap<string, number>): Wrong | null {
  const all = new Map([...givenSlots(scene), ...stands]);
  const may: string[][] = [];
  for (const pair of pairsOf[scene.of]) {
    const texts = wholes(slotsIn(pair).map((at) => all.get(at)));
    const right = texts.filter((text) => wrongPair(pair, text) === null);
    if (right.length === 0) return wrongPair(pair, texts[0] as string);
    may.push(right);
  }
  // Each pair may come right by itself, and the two still fit no month: a day of the thirties and 02.
  const [first, second] = may as [string[], string[]];
  const wrong = first.flatMap((a) => second.map((b) => wrongOf(scene.of, [a, b])));
  return wrong.includes(null) ? null : (wrong[0] as Wrong);
}

const stateOf = (
  scene: PlacesScene,
  kept: readonly string[],
  stands: ReadonlyMap<string, number> = new Map(),
): PlacesState => {
  const laid = openSlots(scene).flatMap((at) => {
    const digit = stands.get(at);
    return digit === undefined ? [] : [[at, digit] as const];
  });
  return { kept, ...(laid.length === 0 ? {} : { stands: Object.fromEntries(laid) }) };
};

function playLay(scene: PlacesScene, state: PlacesState, value: unknown): Played<PlacesState> {
  const lay = isObject(value) && Object.keys(value).length === 2 ? value : null;
  const [digit, at] = [lay?.digit, lay?.at];
  if (!isWhole(digit) || typeof at !== "string") return refusal("not-a-move");
  if (!scene.lays) return refusal("op-not-in-scene");
  if (!scene.digits.includes(digit) || !slotsOf(scene.of).includes(at)) return refusal("no-part");
  if (!openSlots(scene).includes(at)) return refusal("not-open");
  const kept = listOf(scene, state);
  if (kept.length === scene.found.length) return refusal("all-kept");
  const stands = new Map(standsOf(scene, state));
  const before = stands.get(at);
  if (!trayOf(scene, stands).includes(digit)) {
    // Its one card stands in another place: it moves, and what stood here takes that place.
    const from = [...stands].find(([, held]) => held === digit)?.[0];
    if (from === undefined) return refusal("no-part");
    if (before === undefined) stands.delete(from);
    else stands.set(from, before);
  }
  stands.set(at, digit);
  const wrong = wrongStands(scene, stands);
  if (wrong !== null) return refusal(wrong.reason);
  return { ok: true, state: stateOf(scene, kept, stands) };
}

/** Plays a move on places; a guess is let go by every other move. */
export function playPlaces(
  scene: PlacesScene,
  state: PlacesState,
  move: PlacesMove,
): Played<PlacesState> {
  const [name, value] = soleMove(move) ?? ["", null];
  const kept = listOf(scene, state);
  switch (name) {
    case "lay":
      return playLay(scene, state, value);
    case "back": {
      if (typeof value !== "string") return refusal("not-a-move");
      if (!scene.lays) return refusal("op-not-in-scene");
      if (!slotsOf(scene.of).includes(value)) return refusal("no-part");
      const stands = new Map(standsOf(scene, state));
      if (!stands.delete(value)) return refusal("not-laid");
      return { ok: true, state: stateOf(scene, kept, stands) };
    }
    case "keep": {
      if (!scene.keeps) return refusal("op-not-in-scene");
      const text = standing(scene, standsOf(scene, state));
      // A month or an hour may be one alone, and the cards left fit nothing beside it.
      if (value === "one" && text !== null && !scene.found.includes(text)) return refusal("no-way");
      const list = keeping(scene.found, kept, text, value);
      return typeof list === "string" ? refusal(list) : { ok: true, state: stateOf(scene, list) };
    }
    case "guess": {
      if (!scene.guesses) return refusal("op-not-in-scene");
      const guess = orderOf(scene, value);
      if (guess === null) return refusal("not-a-move");
      const same = guessOf(scene, state)?.join("") === guess.join("");
      const now = stateOf(scene, kept, standsOf(scene, state));
      return { ok: true, state: same ? now : { ...now, guess } };
    }
    default:
      return refusal("not-a-move");
  }
}

/**
 * The moves the solver tries: the next of the list, its cards one by one from the first place and
 * then the list, by one way as the digits picked with no order, and for the same reason.
 */
export function placesMoves(scene: PlacesScene, state: PlacesState): readonly PlacesMove[] {
  if (!scene.lays) return [];
  const kept = listOf(scene, state);
  const next = scene.found.find((text) => !kept.includes(text));
  if (next === undefined) return [];
  const stands = standsOf(scene, state);
  const digits = [...next].filter((c) => c !== markOf[scene.of]).map(Number);
  const open = openSlots(scene);
  const i = open.findIndex((at, k) => stands.get(at) !== digits[k]);
  if (i >= 0) return [{ lay: { digit: digits[i] as number, at: open[i] as string } }];
  return scene.keeps ? [{ keep: "one" }] : [];
}

export const placesStart = (scene: PlacesScene): PlacesState => stateOf(scene, []);

export const placesGraphState = (scene: PlacesScene, state: PlacesState): PlacesState =>
  stateOf(scene, listOf(scene, state), standsOf(scene, state));

export const placesMeet = (scene: PlacesScene, state: PlacesState): boolean =>
  scene.goal !== null &&
  scene.keeps &&
  guessOf(scene, state) === null &&
  standsOf(scene, state).size === 0 &&
  listOf(scene, state).length === scene.found.length;

/** The goal's key, how many, and what shows it: every one, and the list that holds them. */
export function placesAsk(scene: PlacesScene): Ask<PlacesState> {
  if (scene.answer === null) return { key: "fewest" };
  const states = scene.lays && scene.keeps ? [stateOf(scene, scene.found)] : [];
  const witness: { readonly [member: string]: Json } = {
    found: scene.found,
    ...rightStates(states),
  };
  return { key: "value", value: scene.answer, witness };
}

const at = "/places";

/** The pair a scene asks alone, and how the other stands. */
function readOnly(
  members: Members,
  of: PlacesOf,
  digits: readonly number[],
  errors: SceneError[],
): Pick<PlacesScene, "only" | "given"> {
  const { only, given } = members;
  const own = pairsOf[of].find((pair) => pair === only) ?? null;
  if (only !== undefined && own === null) {
    errors.push({ path: pointer(at, "only"), message: `one of ${pairsOf[of].join(", ")}` });
  }
  if (given === undefined) return { only: own, given: null };
  const path = pointer(at, "given");
  const text = typeof given === "string" && /^[0-9]{2}$/.test(given) ? given : null;
  const held = [...(text ?? "")].map(Number);
  if (text === null || held.some((d) => countIn(held, d) > countIn(digits, d))) {
    errors.push({ path, message: "two digits of the cards" });
  } else if (own === null) errors.push({ path, message: "only beside it" });
  return { only: own, given: text };
}

/** A scene of places read, or every error it names. */
export function readPlaces(input: unknown): Read<PlacesScene> {
  const errors: SceneError[] = [];
  const root = object(input, "", errors, ["places"], ["operations", "goal"]);
  const members = root && object(root.places, at, errors, ["digits", "of"], ["only", "given"]);
  if (root === undefined || members === undefined) return { ok: false, errors };
  const path = pointer(at, "digits");
  const digits = (array(members.digits, path, errors, placeCount, placeCount) ?? []).flatMap(
    (item, i) => integer(item, pointer(path, i), errors, 0, 9) ?? [],
  );
  const of = placesOf.find((one) => one === members.of);
  if (of === undefined) {
    errors.push({ path: pointer(at, "of"), message: `one of ${placesOf.join(", ")}` });
    return { ok: false, errors };
  }
  const pair = readOnly(members, of, digits, errors);
  const plays = readPlays(root.operations, ["lay", "keep", "guess"], errors);
  const goal = readAsks(root.goal, "places_value", ["count"], errors);
  if (errors.length > 0) return { ok: false, errors };
  const found = foundIn({ digits, of, ...pair });
  if (found.length === 0) {
    errors.push({ path, message: `digits that make a ${of === "date" ? "date" : "time"}` });
  }
  if (plays.keep !== undefined && plays.lay === undefined) {
    errors.push({ path: "/operations/keep", message: "lay beside it" });
  }
  const scene: PlacesScene = {
    mode: "places",
    digits,
    of,
    ...pair,
    lays: plays.lay !== undefined,
    keeps: plays.keep !== undefined,
    guesses: plays.guess !== undefined,
    goal: goal === null ? null : { of: "count" },
    found,
    answer: goal === null ? null : found.length,
  };
  return readAs(scene, errors);
}
