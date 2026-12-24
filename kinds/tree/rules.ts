// The rules of a scene of tree, the statement's: two things never on one branch, of any scene;
// where a way is a list of one group's things, a thing at or not at a place of it, as a 0 that
// never stands first; and, where a way orders every thing of the group, a thing beside, not beside,
// left or right of another, in the forms of the topic's own solver. A rule
// takes a leaf away from the ways counted; it lays no leaf otherwise, and the drawing shows none.
import { array, isObject, object, pointer, string } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import type { Group, Level } from "./scene.js";

/** The most rules a scene gives, as the topic's solver reads them. */
export const maxRules = 6;

/**
 * A thing at a place of a list, or not at it: a list that leaves the thing out breaks "at" and
 * keeps "not-at".
 */
export const placeIs = ["at", "not-at"] as const;
export type PlaceIs = (typeof placeIs)[number];

/** A thing beside another, not beside it, somewhere left of it or somewhere right of it. */
export const ofIs = ["next-to", "not-next-to", "left-of", "right-of"] as const;
export type OfIs = (typeof ofIs)[number];

/** The ends of a list, a place named in words; a place in figures counts from 1 at the left. */
export const ends = ["left-end", "right-end"] as const;
export type End = (typeof ends)[number];

export type Rule =
  | { readonly apart: readonly string[] }
  | { readonly who: string; readonly is: PlaceIs; readonly place: End | number }
  | { readonly who: string; readonly is: OfIs; readonly of: string };

/** Whether a rule reads the places of a list: every rule but apart. */
export const ofOrder = (rule: Rule): rule is Exclude<Rule, { readonly apart: unknown }> =>
  !("apart" in rule);

/** Whether a branch of the tree breaks a rule: a leaf that does is no way. */
export function breaks(rule: Rule, branch: readonly string[]): boolean {
  if (!ofOrder(rule)) return rule.apart.every((thing) => branch.includes(thing));
  if ("place" in rule) {
    const place =
      rule.place === "left-end" ? 1 : rule.place === "right-end" ? branch.length : rule.place;
    return (branch[place - 1] === rule.who) === (rule.is === "not-at");
  }
  const at = branch.indexOf(rule.who) + 1;
  const of = branch.indexOf(rule.of) + 1;
  const beside = at - of === 1 || of - at === 1;
  if (rule.is === "next-to") return !beside;
  if (rule.is === "not-next-to") return beside;
  return rule.is === "left-of" ? at > of : at < of;
}

/** The index of the first rule a branch breaks, or null where it keeps them all. */
export function brokenBy(rules: readonly Rule[], branch: readonly string[]): number | null {
  const index = rules.findIndex((rule) => breaks(rule, branch));
  return index === -1 ? null : index;
}

/** The choices the rules are read against: the levels, or the one group. */
type Choices = { readonly levels: readonly Level[]; readonly group: Group | null };

function readThing(
  value: unknown,
  path: string,
  errors: SceneError[],
  things: ReadonlyMap<string, unknown> | undefined,
): string | undefined {
  if (typeof value !== "string" || (things !== undefined && !things.has(value))) {
    errors.push({ path, message: "a thing of the scene" });
    return undefined;
  }
  return value;
}

function readApart(
  item: unknown,
  at: string,
  errors: SceneError[],
  things: ReadonlyMap<string, unknown> | undefined,
  choices: Choices | undefined,
): Rule | undefined {
  const members = object(item, at, errors, ["apart"]);
  const path = pointer(at, "apart");
  const list = members === undefined ? undefined : array(members.apart, path, errors, 2, 2);
  if (list === undefined) return undefined;
  const before = errors.length;
  const ids = list.map((id, i) => readThing(id, pointer(path, i), errors, things));
  if (errors.length > before) return undefined;
  const [a, b] = ids as [string, string];
  const level = (id: string) => choices?.levels.findIndex((l) => l.things.includes(id));
  if (a === b || (choices?.group === null && level(a) === level(b))) {
    errors.push({ path, message: "two things a branch may hold together" });
    return undefined;
  }
  return { apart: [a, b] };
}

/** Whether a way of the choices is a list of one group's things, whose places a rule may name. */
const aList = (choices: Choices): boolean => choices.group?.ways === "lists";

/** Whether a way orders every thing of one group, each once, so that each two stand on it. */
const anOrder = (choices: Choices): boolean =>
  aList(choices) &&
  choices.group?.repeat === false &&
  choices.group.pick === choices.group.things.length;

function readOfOrder(
  item: unknown,
  at: string,
  errors: SceneError[],
  things: ReadonlyMap<string, unknown> | undefined,
  choices: Choices | undefined,
): Rule | undefined {
  const members = object(item, at, errors, ["who", "is"], ["place", "of"]);
  if (members === undefined) return undefined;
  const before = errors.length;
  const who = readThing(members.who, pointer(at, "who"), errors, things);
  const all = [...placeIs, ...ofIs];
  const is = string(members.is, pointer(at, "is"), errors, all, `one of ${all.join(", ")}`);
  if (is === undefined) return undefined;
  const [needs, lacks] = (placeIs as readonly string[]).includes(is)
    ? ["place", "of"]
    : ["of", "place"];
  if (choices !== undefined && needs === "place" && !aList(choices)) {
    errors.push({ path: at, message: "a rule of a place only where a way is a list" });
  }
  if (choices !== undefined && needs === "of" && !anOrder(choices)) {
    const message = "a rule of two things of an order only where a way orders every thing once";
    errors.push({ path: at, message });
  }
  if (Object.hasOwn(members, lacks)) {
    errors.push({ path: pointer(at, lacks), message: `no ${lacks} beside ${is}` });
  }
  if (!Object.hasOwn(members, needs)) {
    errors.push({ path: at, message: `the member "${needs}" is missing` });
    return undefined;
  }
  if (needs === "of") {
    const of = readThing(members.of, pointer(at, "of"), errors, things);
    if (of !== undefined && of === who) {
      errors.push({ path: pointer(at, "of"), message: "a thing other than who" });
    }
    return errors.length > before
      ? undefined
      : { who: who as string, is: is as OfIs, of: of as string };
  }
  const value = members.place;
  // With no list no pick bounds a place: the rule is refused already, and its place is not.
  const last = choices !== undefined && aList(choices) ? choices.group?.pick : undefined;
  const isEnd = typeof value === "string" && (ends as readonly string[]).includes(value);
  const isPlace =
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 1 &&
    (last === undefined || value <= last);
  if (!isEnd && !isPlace) {
    const to = last === undefined ? "" : ` to ${last}`;
    const message = `${ends.join(" or ")}, or a whole number from 1${to}`;
    errors.push({ path: pointer(at, "place"), message });
  }
  const place = isEnd || isPlace ? (value as End | number) : undefined;
  return errors.length > before || place === undefined
    ? undefined
    : { who: who as string, is: is as PlaceIs, place };
}

/**
 * The statement's rules, none where left out: 1 to maxRules, each two things apart — of two levels,
 * or of the group —, a rule of a place, only where a way is a list of one group's things, its place
 * an end or a place of the list, or a rule of two things of an order, only where a way orders every
 * thing of the group once, its other thing another.
 */
export function readRules(
  value: unknown,
  errors: SceneError[],
  things: ReadonlyMap<string, unknown> | undefined,
  choices: Choices | undefined,
): Rule[] | undefined {
  if (value === undefined) return [];
  const path = "/rules";
  const items = array(value, path, errors, 1, maxRules);
  if (items === undefined) return undefined;
  const before = errors.length;
  const rules: Rule[] = [];
  for (const [i, item] of items.entries()) {
    const at = pointer(path, i);
    const read =
      isObject(item) && Object.hasOwn(item, "apart")
        ? readApart(item, at, errors, things, choices)
        : readOfOrder(item, at, errors, things, choices);
    if (read !== undefined) rules.push(read);
  }
  return errors.length > before ? undefined : rules;
}
