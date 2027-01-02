// The mode of partners: every order of three or four names on a card, or every throw of two dice in
// a table, and a rule that one stands before another, or that the red die shows more than the blue.
// Exchanging the two makes of each order its partner, and just one of the two keeps the rule, so the
// ways are half of all; a throw that is its own partner, both dice alike, goes with neither half. A
// second rule about the two other names makes fours in place of pairs. A tap joins a card with its
// partner, swap, or lets the two go; the button joins every one, all. The cards lie so that each has
// its partner beside it and a pair its partner under the second exchange: a line of four is one
// four, whether or not the scene has the second rule, so that no step moves a card.
import { array, integer, object, pointer } from "../../cores/json.js";
import type { Ask, Json, SceneError } from "../../cores/kind.js";
import {
  type CasesClaim,
  type CasesCommon,
  type CasesRules,
  type CasesState,
  listed,
  readCasesGoal,
  readInitials,
  readThing,
  readTwo,
  readUsed,
  rightOf,
  toggled,
} from "./casesForms.js";
import type { Thing } from "./scene.js";

/** The names of an order, and the faces of a die. */
export const minNames = 3;
export const maxNames = 4;
export const minFaces = 2;
export const maxDieFaces = 6;

/** What the red die does beside the blue one, by the rule: shows more, or at least as much. */
export const diceRules = ["more", "least"] as const;
export type DiceRule = (typeof diceRules)[number];

export const ALL = "all";

/** A card: an order by its names, or a throw by the red die's number and the blue one's. */
export interface Card {
  readonly id: string;
  readonly of: readonly string[];
  /** Whether it keeps every rule. */
  readonly keeps: boolean;
}

export interface PartnersScene extends CasesCommon {
  readonly mode: "partners";
  /** The names of the orders; none for the dice. */
  readonly names: readonly string[];
  /** The faces of each die; 0 for the orders. */
  readonly faces: number;
  /** The two names each rule is about, the one that stands first before the other. */
  readonly rules: readonly (readonly [string, string])[];
  readonly dice: DiceRule | null;
  /** The cards as they lie, row by row. */
  readonly cards: readonly Card[];
  /** The cards that the exchanges make of each other, by their IDs: pairs, or fours. */
  readonly groups: readonly (readonly string[])[];
  /** The cards that are their own partners. */
  readonly own: readonly string[];
}

/** A group by its first card. */
const named = (group: readonly string[]): string => group[0] as string;
export const groupNames = ({ groups }: PartnersScene): readonly string[] => groups.map(named);

/** An order with two of its names in each other's places. */
const swapped = (order: readonly string[], [a, b]: readonly [string, string]): readonly string[] =>
  order.map((name) => (name === a ? b : name === b ? a : name));

const orderId = (order: readonly string[]): string => order.join(".");
export const throwId = (red: number, blue: number): string => `throw-${red}-${blue}`;

/** The orders of the names in their lines, and the groups the rules' exchanges make. */
function ordersOf(
  names: readonly string[],
  rules: readonly (readonly [string, string])[],
): Pick<PartnersScene, "cards" | "groups" | "own"> {
  const first = rules[0] as readonly [string, string];
  const rest = names.filter((name) => !first.includes(name));
  // The exchange a second rule makes, or would make.
  const second = rules[1] ?? (rest.length === 2 ? (rest as unknown as [string, string]) : null);
  const places = names.map((_, i) => i);
  const lines = places.flatMap((i) =>
    places
      .filter((j) => j > i)
      .map((j) => {
        const others = [...(second ?? rest)];
        const order = places.map((at) => {
          if (at === i) return first[0];
          return at === j ? first[1] : (others.shift() as string);
        });
        const pair = [order, swapped(order, first)];
        return second === null ? pair : [...pair, ...pair.map((one) => swapped(one, second))];
      }),
  );
  const keeps = (order: readonly string[]) =>
    rules.every(([a, b]) => order.indexOf(a) < order.indexOf(b));
  const size = 2 * rules.length;
  const cards = lines.flat().map((of) => ({ id: orderId(of), of, keeps: keeps(of) }));
  const ids = cards.map(({ id }) => id);
  const groups = Array.from({ length: ids.length / size }, (_, i) =>
    ids.slice(i * size, (i + 1) * size),
  );
  return { cards, groups, own: [] };
}

/** The throws of two dice in their table, each pair either side of the slanting line. */
function throwsOf(faces: number, rule: DiceRule): Pick<PartnersScene, "cards" | "groups" | "own"> {
  const numbers = Array.from({ length: faces }, (_, i) => i + 1);
  const cards = numbers.flatMap((red) =>
    numbers.map((blue) => ({
      id: throwId(red, blue),
      of: [String(red), String(blue)],
      keeps: rule === "more" ? red > blue : red >= blue,
    })),
  );
  const groups = numbers.flatMap((red) =>
    numbers.filter((blue) => blue < red).map((blue) => [throwId(red, blue), throwId(blue, red)]),
  );
  return { cards, groups, own: numbers.map((n) => throwId(n, n)) };
}

/** How many a claim counts. */
export function partnersClaimed(scene: PartnersScene, claim: CasesClaim): number {
  const { cards, groups, own, dice } = scene;
  if (claim === "every") return cards.length;
  if (claim === "half") return cards.length / 2;
  return groups.length + (dice === "least" ? own.length : 0);
}

/** How many a goal of a number asks. */
export function partnersNumber(scene: PartnersScene, ask: string): number {
  if (ask === "all") return scene.cards.length;
  if (ask === "own") return scene.own.length;
  return ask === "keep" ? scene.cards.filter(({ keeps }) => keeps).length : scene.groups.length;
}

const joinedIn = (scene: PartnersScene, state: unknown): readonly string[] =>
  listed(groupNames(scene), state, "joined");

export const partnersRules: CasesRules<PartnersScene> = {
  held: (scene, state) =>
    scene.plays.has("swap") || scene.plays.has("all") ? { joined: joinedIn(scene, state) } : {},
  play(scene, held, name, value) {
    const joined = held.joined ?? [];
    const all = groupNames(scene);
    if (name === "all") {
      if (value !== true) return "not-a-move";
      return { joined: joined.length === all.length ? [] : all };
    }
    if (typeof value !== "string") return "not-a-move";
    if (scene.own.includes(value)) return "own-partner";
    const group = scene.groups.find((ids) => ids.includes(value));
    return group === undefined ? "no-card" : { joined: toggled(all, joined, named(group)) };
  },
  // Half of an odd number of throws is no number of throws.
  claims: ({ cards }, claim) => claim !== "half" || cards.length % 2 === 0,
  toward(scene, { joined = [] }) {
    const ask = scene.goal?.cases;
    const all = groupNames(scene);
    const next = all.find((name) => !joined.includes(name));
    if (ask === "one") {
      const spare = joined.at(-1);
      if (spare !== undefined) return joined.length > 1 ? [{ swap: spare }] : [];
      return [{ swap: all[0] as string }];
    }
    if (ask !== "every" || next === undefined) return [];
    return [scene.plays.has("all") ? { all: true } : { swap: next }];
  },
  meets(scene, { joined = [] }) {
    const ask = scene.goal?.cases;
    return ask === "one"
      ? joined.length === 1
      : ask === "every" && joined.length === scene.groups.length;
  },
  asks(scene): Ask<Json> {
    const ask = scene.goal?.cases ?? "all";
    const { cards, groups, own } = scene;
    const all = groupNames(scene);
    const counted = { all: cards.length, groups: groups.length, own: own.length };
    const right: Record<string, readonly CasesState[]> = {
      one: all.map((name) => ({ joined: [name] })),
      every: [{ joined: all }],
    };
    const states = right[ask];
    return {
      key: "value",
      value: partnersNumber(scene, ask),
      witness: { ...counted, ...(states === undefined ? {} : rightOf(states)) },
    };
  },
};

const at = "/partners";

/** The rules about the names: one or two, about names of their own. */
function readRules(
  value: unknown,
  names: readonly string[],
  errors: SceneError[],
): readonly (readonly [string, string])[] {
  const path = pointer(at, "before");
  const rules = (array(value, path, errors, 1, 2) ?? []).flatMap((rule, i) => {
    const two = readTwo(rule, pointer(path, i), errors, names);
    return two === undefined ? [] : [two];
  });
  if (new Set(rules.flat()).size < 2 * rules.length) {
    errors.push({ path, message: "two rules about four names, no name in both" });
  }
  return rules;
}

/** A scene of partners read: its own member and its goal, or null with the errors. */
export function readPartners(
  root: { readonly [member: string]: unknown },
  errors: SceneError[],
  things: ReadonlyMap<string, Thing>,
  plays: PartnersScene["plays"],
): PartnersScene | null {
  const before = errors.length;
  const members = object(root.partners, at, errors, [], ["names", "before", "dice"]);
  if (members === undefined) return null;
  let names: string[] = [];
  let faces = 0;
  let dice: DiceRule | null = null;
  let rules: PartnersScene["rules"] = [];
  if (members.dice !== undefined) {
    if (members.names !== undefined || members.before !== undefined) {
      errors.push({ path: at, message: "names with their rules, or two dice" });
    }
    const path = pointer(at, "dice");
    const own = object(members.dice, path, errors, ["faces", "red"]);
    faces = integer(own?.faces, pointer(path, "faces"), errors, minFaces, maxDieFaces) ?? 0;
    dice = diceRules.find((rule) => rule === own?.red) ?? null;
    if (dice === null) {
      errors.push({ path: pointer(path, "red"), message: `one of ${diceRules.join(", ")}` });
    }
  } else {
    const path = pointer(at, "names");
    names = (array(members.names, path, errors, minNames, maxNames) ?? []).flatMap(
      (name, i) => readThing(name, pointer(path, i), errors, things) ?? [],
    );
    if (new Set(names).size < names.length) errors.push({ path, message: "each name once" });
    readInitials(names, path, errors, things);
    rules = readRules(members.before, names, errors);
  }
  readUsed(things, names, errors);
  const goal = readCasesGoal(root.goal, "partners", errors);
  const ask = goal?.cases;
  if (ask === "own" && dice === null) {
    errors.push({ path: "/goal/partners/ask", message: "own only of two dice" });
  }
  if (ask === "one" && !plays.has("swap")) {
    errors.push({ path: "/goal/partners/ask", message: "one only where the scene plays swap" });
  }
  if (ask === "every" && !plays.has("swap") && !plays.has("all")) {
    errors.push({ path: "/goal/partners/ask", message: "every only where the scene joins them" });
  }
  if (errors.length > before) return null;
  const laid = dice === null ? ordersOf(names, rules) : throwsOf(faces, dice);
  return { mode: "partners", plays, goal, names, faces, rules, dice, ...laid };
}
