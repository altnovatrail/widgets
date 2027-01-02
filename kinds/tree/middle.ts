// The mode of cases by the middle one: numbers of three digits whose middle digit is larger, or
// smaller, than both others, or pairs of roads that meet in a town. Once the middle stands, its two
// ends have nothing to do with each other: a case for each middle, with a number of branches of its
// own, each case one multiplication, and the cases added. A tap opens a case, or folds it back,
// case; where the scene plays ends, the number of choices each end has is the learner's own, written
// at the one case open with none, and the panel judges no number: the goal does.
import { array, integer, isObject, object, pointer, string } from "../../cores/json.js";
import type { Ask, Json, SceneError } from "../../cores/kind.js";
import {
  type CasesClaim,
  type CasesCommon,
  type CasesRules,
  type CasesState,
  listed,
  readCasesGoal,
  readFlag,
  readInitials,
  readThing,
  readTwo,
  readUsed,
  rightOf,
  toggled,
} from "./casesForms.js";
import type { Thing } from "./scene.js";

/** The largest digit of a scene, from 1, and the towns of a map. */
export const minDigit = 3;
export const maxDigit = 6;
export const minTowns = 3;
export const maxTowns = 5;
export const maxTownRoads = (maxTowns * (maxTowns - 1)) / 2;

export const middleIs = ["larger", "smaller"] as const;
export type MiddleIs = (typeof middleIs)[number];

/**
 * How the two ends are chosen: each of all its choices; unlike, the second of one fewer; or a pair
 * in no order, as two roads that meet, where half of those are the same again.
 */
export type Ends = "alike" | "unlike" | "pair";

/** A case: its middle, the choices each end has, and how many ways that makes. */
export interface Case {
  readonly name: string;
  /** What each end may be: digits, or the towns its roads lead to. */
  readonly choices: readonly string[];
  readonly count: number;
}

export interface MiddleScene extends CasesCommon {
  readonly mode: "middle";
  /** Whether the middle is a town of a map, not a digit. */
  readonly towns: boolean;
  readonly roads: readonly (readonly [string, string])[];
  readonly ends: Ends;
  /** In the order they lie: the one with the most branches first, or the towns in the scene's order. */
  readonly cases: readonly Case[];
  /** The cases a tap may open. */
  readonly opens: readonly string[];
  /** Whether a case writes what its branches multiply to. */
  readonly products: boolean;
  readonly total: number;
}

export const casePart = (name: string): string => `case-${name}`;
export const countPart = (n: number): string => `count-${n}`;
export const namesOf = ({ cases }: Pick<MiddleScene, "cases">): readonly string[] =>
  cases.map(({ name }) => name);

/** The most choices an end may have: the numbers the panel offers go from 0 to it. */
export const mostEnds = ({ towns, cases }: Pick<MiddleScene, "towns" | "cases">): number =>
  towns ? cases.length - 1 : Math.max(...cases.map(({ choices }) => choices.length));

/** How many ways a case has whose ends have so many choices. */
export function waysOfEnds(ends: Ends, choices: number): number {
  if (ends === "alike") return choices * choices;
  const both = choices * Math.max(0, choices - 1);
  return ends === "pair" ? both / 2 : both;
}

/** What a claim makes of each case, in their order; the first case alone for that claim. */
export function middleClaimed(scene: MiddleScene, claim: CasesClaim): readonly number[] {
  const { cases, roads } = scene;
  if (claim === "roads") return roads.map(() => 1);
  if (claim === "twice") return cases.map(({ choices }) => waysOfEnds("unlike", choices.length));
  const counts = cases.map(({ count }) => count);
  return claim === "first" ? counts.slice(0, 1) : counts;
}

const openedIn = (scene: MiddleScene, state: unknown): readonly string[] =>
  listed(namesOf(scene), state, "opened").filter((name) => scene.opens.includes(name));

/** The case open with no number written yet, which the next number goes to; none where there is none. */
export const waiting = (scene: MiddleScene, state: CasesState): string | null =>
  scene.plays.has("ends")
    ? ((state.opened ?? []).find((name) => state.ends?.[name] === undefined) ?? null)
    : null;

/** The state with so many cases open, and a number at each of them that has one. */
function stateOf(
  scene: MiddleScene,
  opened: readonly string[],
  ends: { readonly [name: string]: number | undefined },
): CasesState {
  if (!scene.plays.has("case")) return {};
  if (!scene.plays.has("ends")) return { opened };
  const written = opened.flatMap((name) => {
    const n = ends[name];
    return n === undefined ? [] : [[name, n] as const];
  });
  return { opened, ends: Object.fromEntries(written) };
}

/** Whether a number may be written at a case. */
const mayWrite = (scene: MiddleScene, value: unknown): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= mostEnds(scene);

/** The case by its name. */
const caseAt = (scene: MiddleScene, name: string): Case | undefined =>
  scene.cases.find((one) => one.name === name);

/** Whether a case stands open and right, whatever the scene has the learner write. */
const stands = (scene: MiddleScene, held: CasesState, name: string): boolean =>
  (held.opened ?? []).includes(name) &&
  (!scene.plays.has("ends") || held.ends?.[name] === caseAt(scene, name)?.choices.length);

/** The cases a goal of a state needs open, and whether any other may stand open beside them. */
function needed(scene: MiddleScene): {
  readonly names: readonly string[];
  readonly empty: boolean;
} {
  const { goal, cases } = scene;
  if (goal?.cases === "open") return { names: [goal.at as string], empty: false };
  return { names: cases.filter(({ count }) => count > 0).map(({ name }) => name), empty: true };
}

/** Every state that meets a goal of a state: with a case of no way open too, or folded. */
function rightStates(scene: MiddleScene): readonly CasesState[] {
  const { names, empty } = needed(scene);
  const spare = empty
    ? scene.cases.filter(({ name, count }) => count === 0 && scene.opens.includes(name))
    : [];
  const sets: (readonly string[])[] = [names];
  for (const { name } of spare) sets.push(...sets.map((set) => [...set, name]));
  const counts = Object.fromEntries(scene.cases.map((c) => [c.name, c.choices.length]));
  return sets.map((set) =>
    stateOf(
      scene,
      namesOf(scene).filter((name) => set.includes(name)),
      counts,
    ),
  );
}

const isState = (scene: MiddleScene): boolean =>
  scene.goal?.cases === "open" || scene.goal?.cases === "every";

export const middleRules: CasesRules<MiddleScene> = {
  held(scene, state) {
    const opened = openedIn(scene, state);
    const given: unknown = isObject(state) ? state.ends : undefined;
    const ends: { [name: string]: number } = {};
    for (const name of opened) {
      const n: unknown = isObject(given) && Object.hasOwn(given, name) ? given[name] : undefined;
      if (mayWrite(scene, n)) ends[name] = n;
    }
    // One case alone waits for its number.
    const first = opened.find((name) => ends[name] === undefined);
    const kept = scene.plays.has("ends")
      ? opened.filter((name) => ends[name] !== undefined || name === first)
      : opened;
    return stateOf(scene, kept, ends);
  },
  play(scene, held, name, value) {
    const opened = held.opened ?? [];
    const now = waiting(scene, held);
    if (name === "ends") {
      if (!mayWrite(scene, value)) return "not-a-move";
      if (now === null) return "no-case";
      return stateOf(scene, opened, { ...held.ends, [now]: value });
    }
    if (typeof value !== "string") return "not-a-move";
    if (caseAt(scene, value) === undefined) return "no-case-there";
    if (!scene.opens.includes(value)) return "closed";
    if (!scene.plays.has("ends")) return stateOf(scene, toggled(namesOf(scene), opened, value), {});
    // A case with its number waits for another; one that waits folds, and so does it where another opens.
    const others = opened.filter((one) => one !== now && one !== value);
    const next = value === now ? others : [...others, value];
    return stateOf(
      scene,
      namesOf(scene).filter((one) => next.includes(one)),
      { ...held.ends, [value]: undefined },
    );
  },
  claims: (scene, claim) =>
    claim === "roads" ? scene.towns : claim !== "twice" || scene.ends === "pair",
  toward(scene, held) {
    if (!isState(scene)) return [];
    const now = waiting(scene, held);
    const { names, empty } = needed(scene);
    const may = (name: string) =>
      names.includes(name) || (empty && caseAt(scene, name)?.count === 0);
    if (now !== null) {
      return may(now) ? [{ ends: caseAt(scene, now)?.choices.length ?? 0 }] : [{ case: now }];
    }
    const wrong = (held.opened ?? []).find((name) => !may(name) || !stands(scene, held, name));
    const next = wrong ?? names.find((name) => !stands(scene, held, name));
    return next === undefined ? [] : [{ case: next }];
  },
  meets(scene, held) {
    if (!isState(scene)) return false;
    const { names, empty } = needed(scene);
    const opened = held.opened ?? [];
    return (
      names.every((name) => stands(scene, held, name)) &&
      opened.every(
        (name) =>
          names.includes(name) ||
          (empty && caseAt(scene, name)?.count === 0 && stands(scene, held, name)),
      )
    );
  },
  asks(scene): Ask<Json> {
    const { goal, cases, total } = scene;
    const counts = Object.fromEntries(cases.map((c) => [c.name, [c.choices.length, c.count]]));
    const value = goal?.at == null ? total : (caseAt(scene, goal.at)?.count ?? 0);
    const right = isState(scene) ? rightOf(rightStates(scene)) : {};
    return { key: "value", value, witness: { cases: counts, ...right } };
  },
};

const at = "/middle";

interface Laid {
  readonly cases: readonly Case[];
  readonly ends: Ends;
  readonly roads: MiddleScene["roads"];
}

const counted = (ends: Ends, name: string, choices: readonly string[]): Case => ({
  name,
  choices,
  count: waysOfEnds(ends, choices.length),
});

/** The cases of numbers of three digits, by their middle digit. */
function readDigits(
  members: { readonly [member: string]: unknown },
  errors: SceneError[],
): Laid | null {
  const to = integer(members.to, pointer(at, "to"), errors, minDigit, maxDigit);
  const is = string(
    members.is,
    pointer(at, "is"),
    errors,
    middleIs,
    `one of ${middleIs.join(", ")}`,
  );
  const ends = readFlag(members.alike, pointer(at, "alike"), errors, true) ? "alike" : "unlike";
  for (const name of ["towns", "roads", "order"]) {
    if (members[name] !== undefined) {
      errors.push({ path: pointer(at, name), message: "digits up to one, or towns and roads" });
    }
  }
  if (to === undefined || is === undefined) return null;
  const digits = Array.from({ length: to }, (_, i) => i + 1);
  const order = is === "larger" ? [...digits].reverse() : digits;
  const cases = order.map((n) => {
    const choices = digits.filter((d) => (is === "larger" ? d < n : d > n)).map(String);
    return counted(ends, String(n), choices);
  });
  return { cases, ends, roads: [] };
}

/** The cases of pairs of roads, by the town they meet in. */
function readTowns(
  members: { readonly [member: string]: unknown },
  errors: SceneError[],
  things: ReadonlyMap<string, Thing>,
): Laid {
  const path = pointer(at, "towns");
  const towns = (array(members.towns, path, errors, minTowns, maxTowns) ?? []).flatMap(
    (town, i) => readThing(town, pointer(path, i), errors, things) ?? [],
  );
  if (new Set(towns).size < towns.length) errors.push({ path, message: "each town once" });
  readInitials(towns, path, errors, things);
  const from = pointer(at, "roads");
  const roads = (array(members.roads, from, errors, 2, maxTownRoads) ?? []).flatMap((road, i) => {
    const two = readTwo(road, pointer(from, i), errors, towns);
    return two === undefined ? [] : [two];
  });
  if (new Set(roads.map((road) => [...road].sort().join(" "))).size < roads.length) {
    errors.push({ path: from, message: "one road between two towns" });
  }
  const ends = readFlag(members.order, pointer(at, "order"), errors, false) ? "unlike" : "pair";
  for (const name of ["is", "alike"]) {
    if (members[name] !== undefined) {
      errors.push({ path: pointer(at, name), message: "only of digits" });
    }
  }
  const cases = towns.map((town) => {
    const choices = towns.filter((other) =>
      roads.some((road) => road.includes(town) && road.includes(other) && other !== town),
    );
    return counted(ends, town, choices);
  });
  return { cases, ends, roads };
}

/** The cases a tap may open: those the scene names, or every one. */
function readOpens(
  value: unknown,
  names: readonly string[],
  errors: SceneError[],
): readonly string[] {
  if (value === undefined) return names;
  const path = pointer(at, "opens");
  const given = (array(value, path, errors, 1, maxDigit) ?? []).flatMap(
    (name, i) => string(name, pointer(path, i), errors, names, "a case of the scene") ?? [],
  );
  return names.filter((name) => given.includes(name));
}

/** A scene of the middle read: its own member and its goal, or null with the errors. */
export function readMiddle(
  root: { readonly [member: string]: unknown },
  errors: SceneError[],
  things: ReadonlyMap<string, Thing>,
  plays: MiddleScene["plays"],
): MiddleScene | null {
  const before = errors.length;
  const optional = ["to", "is", "alike", "towns", "roads", "order", "opens", "products"];
  const members = object(root.middle, at, errors, [], optional);
  if (members === undefined) return null;
  const towns = members.to === undefined;
  const laid = towns ? readTowns(members, errors, things) : readDigits(members, errors);
  if (laid === null) return null;
  const names = namesOf(laid);
  readUsed(things, towns ? names : [], errors);
  const opens = readOpens(members.opens, names, errors);
  const products = readFlag(members.products, pointer(at, "products"), errors, false);
  const goal = readCasesGoal(root.goal, "middle", errors, names);
  if (plays.has("ends") && !plays.has("case")) {
    errors.push({ path: "/moves", message: "ends only beside case" });
  }
  const total = laid.cases.reduce((sum, { count }) => sum + count, 0);
  if (total === 0) errors.push({ path: at, message: "a way at least" });
  const scene: MiddleScene = {
    ...{ mode: "middle", plays, goal, towns, ...laid, opens, products, total },
  };
  if (isState(scene)) {
    const ask = "/goal/middle/ask";
    if (!plays.has("case")) {
      errors.push({ path: ask, message: "a case open only where the scene plays case" });
    }
    if (needed(scene).names.some((name) => !opens.includes(name))) {
      errors.push({ path: pointer(at, "opens"), message: "every case the goal needs open" });
    }
  }
  return errors.length > before ? null : scene;
}
