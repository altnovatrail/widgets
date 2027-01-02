// What the three modes of equal cases of the kind tree share: orders joined with their partners,
// kinds/tree/partners.ts, ways counted by their middle one, kinds/tree/middle.ts, and a table of two
// throws or two draws, kinds/tree/throws.ts. The moves a scene plays and the ways a fork's option
// counts, by their names; what a state holds of them; and the rules each mode gives the kind.
import { array, isObject, object, pointer, string } from "../../cores/json.js";
import type { Ask, Json, SceneError } from "../../cores/kind.js";
import type { Thing } from "./scene.js";

/** The modes, each by the member of the scene it reads. */
export const casesModes = ["partners", "middle", "throws"] as const;
export type CasesMode = (typeof casesModes)[number];

/** The moves of each mode; suppose is a fork's option's, and no tap makes it. */
export const casesMoves = {
  partners: ["swap", "all", "suppose"],
  middle: ["case", "ends", "suppose"],
  throws: ["lucky", "sum", "suppose"],
} as const;
export type CasesMoveName = (typeof casesMoves)[CasesMode][number];

/**
 * How a fork's option counts. Of partners: every one a way, half of every one, or half of those that
 * have a partner. Of the middle: every pair of roads from both its roads, each road once, the first
 * case alone, or the cases put together. Of throws: the cells that are not lucky, the lucky ones
 * beside the rest, each sum or kind as often as another, lucky or not as often, or the lucky cells
 * of all.
 */
export const casesClaims = {
  partners: ["every", "half", "pairs"],
  middle: ["twice", "roads", "first", "cases"],
  throws: ["others", "rest", "kinds", "either", "cases"],
} as const;
export type CasesClaim = (typeof casesClaims)[CasesMode][number];
export const allCasesClaims = [
  ...new Set<CasesClaim>(casesModes.flatMap((mode) => [...casesClaims[mode]])),
];

/** What a goal of each mode asks. */
export const casesAsks = {
  partners: ["all", "keep", "own", "one", "every"],
  middle: ["all", "case", "open", "every"],
  throws: ["cases", "lucky", "chance", "mark"],
} as const;

/** A goal of one of the modes: what it asks, and the case it names. */
export type CasesGoal = {
  readonly cases: string;
  readonly at: string | null;
  readonly ways?: undefined;
  readonly coins?: undefined;
  readonly choices?: undefined;
  readonly matches?: undefined;
};

/** What every scene of these modes holds. */
export interface CasesCommon {
  readonly plays: ReadonlySet<CasesMoveName>;
  readonly goal: CasesGoal | null;
}

/**
 * A state of these modes: of partners the groups joined, by their first cards; of the middle the
 * cases open and, where the scene plays ends, the number written at each, one still unwritten left
 * out; of throws the cells marked. Each in the scene's order, so that one position is one JSON. And
 * how a fork's option counts, or null.
 */
export type CasesState = {
  readonly joined?: readonly string[];
  readonly opened?: readonly string[];
  readonly ends?: { readonly [name: string]: number };
  readonly lucky?: readonly string[];
  readonly supposed?: CasesClaim | null;
};

export type CasesMove =
  | { readonly swap: string }
  | { readonly all: true }
  | { readonly case: string }
  | { readonly ends: number }
  | { readonly lucky: string }
  | { readonly sum: number };

/** The rules of a mode: a move played gives the next state, or the reason it is refused. */
export interface CasesRules<S> {
  /** A state read as the scene has it, whatever one from outside names, with no claim. */
  held(scene: S, state: unknown): CasesState;
  play(scene: S, held: CasesState, name: CasesMoveName, value: unknown): CasesState | string;
  /** Whether a claim can be made of the scene. */
  claims(scene: S, claim: CasesClaim): boolean;
  /** The next moves toward a goal a state meets; none where a number is asked. */
  toward(scene: S, held: CasesState): readonly CasesMove[];
  /** Whether a state meets the goal; never where a number is asked, which no state answers. */
  meets(scene: S, held: CasesState): boolean;
  asks(scene: S): Ask<Json>;
}

/** The names a state's list holds of those there are, in their order. */
export function listed(all: readonly string[], state: unknown, member: string): readonly string[] {
  const held: unknown = isObject(state) ? state[member] : undefined;
  return Array.isArray(held) ? all.filter((one) => held.includes(one)) : [];
}

/** A list with one of the names there are put in, or taken out where it stands. */
export const toggled = (
  all: readonly string[],
  held: readonly string[],
  name: string,
): readonly string[] =>
  all.filter((one) => (one === name ? !held.includes(one) : held.includes(one)));

/** The states that meet a goal, as a proof's witness lists them for a lesson's step. */
export const rightOf = (states: readonly CasesState[]): { readonly [member: string]: Json } => ({
  ways: states.length,
  right: states as readonly Json[],
});

/** The thing of a scene a name is, or an error at its path. */
export function readThing(
  value: unknown,
  path: string,
  errors: SceneError[],
  things: ReadonlyMap<string, Thing>,
): string | undefined {
  if (typeof value === "string" && things.has(value)) return value;
  errors.push({ path, message: "a thing of the scene" });
  return undefined;
}

/** Two names of a list, unlike; undefined with the error where they are none. */
export function readTwo(
  value: unknown,
  path: string,
  errors: SceneError[],
  names: readonly string[],
): readonly [string, string] | undefined {
  const two = array(value, path, errors, 2, 2);
  if (two === undefined) return undefined;
  const [a, b] = two;
  if (
    typeof a === "string" &&
    typeof b === "string" &&
    a !== b &&
    names.includes(a) &&
    names.includes(b)
  ) {
    return [a, b];
  }
  errors.push({ path, message: "two of the names, unlike" });
  return undefined;
}

/** True or false, with what stands where the scene leaves it out. */
export function readFlag(
  value: unknown,
  path: string,
  errors: SceneError[],
  otherwise: boolean,
): boolean {
  if (value === undefined) return otherwise;
  if (typeof value !== "boolean") errors.push({ path, message: "true or false" });
  return value === true;
}

/** Every thing of the scene stands in the mode's own member. */
export function readUsed(
  things: ReadonlyMap<string, Thing>,
  used: readonly string[],
  errors: SceneError[],
): void {
  for (const id of things.keys()) {
    if (!used.includes(id)) {
      errors.push({ path: pointer("/things", id), message: "a thing the scene lays" });
    }
  }
}

/** The longest name a card, a town or a row of the table writes, in characters. */
export const maxLetters = 8;

/** What a thing writes where there is no room for its picture or its tag: its name's first letter. */
export const initialOf = (thing: Thing | undefined): string | null => {
  const name = thing !== undefined && "name" in thing ? thing.name : undefined;
  return name === undefined ? null : ([...name.trim()][0]?.toUpperCase() ?? null);
};

/** Names of things whose first letters tell them apart, as the cards and the map write them. */
export function readInitials(
  ids: readonly string[],
  path: string,
  errors: SceneError[],
  things: ReadonlyMap<string, Thing>,
): void {
  const letters = ids.map((id) => initialOf(things.get(id)));
  if (letters.includes(null) || new Set(letters).size < letters.length) {
    errors.push({ path, message: "things with names, each with a first letter of its own" });
  }
}

/** A goal of a mode, and the case it names where it asks one that `names` holds. */
export function readCasesGoal(
  value: unknown,
  mode: CasesMode,
  errors: SceneError[],
  names: readonly string[] = [],
): CasesGoal | null {
  if (value === undefined) return null;
  const path = `/goal/${mode}`;
  const goal = object(value, "/goal", errors, [mode]);
  const members = goal && object(goal[mode], path, errors, ["ask"], ["at"]);
  if (members === undefined) return null;
  const asks: readonly string[] = casesAsks[mode];
  const said = `one of ${asks.join(", ")}`;
  const ask = string(members.ask, pointer(path, "ask"), errors, asks, said);
  if (ask === undefined) return null;
  const needs = mode === "middle" && (ask === "case" || ask === "open");
  const at = pointer(path, "at");
  if (!needs) {
    if (members.at !== undefined)
      errors.push({ path: at, message: "only where one case is asked" });
    return { cases: ask, at: null };
  }
  const one = string(members.at, at, errors, names, "a case of the scene");
  return one === undefined ? null : { cases: ask, at: one };
}
