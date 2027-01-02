// What the modes of bars for the lessons of grade 6 read and play alike: a move's one name with what
// it takes, a number supposed at the "?", the operations a scene names, the one thing a goal asks,
// and the states that meet a goal, listed in the proof so that a lesson's step takes each.
import {
  array,
  integer,
  isObject,
  type Members,
  object,
  pointer,
  string,
} from "../../cores/json.js";
import type { Json, Read, SceneError } from "../../cores/kind.js";
import { chosenIn } from "./choice.js";
import type { Option } from "./scene.js";
import { maxNumber } from "./strips.js";

export const isWhole = (value: unknown): value is number =>
  typeof value === "number" && Number.isInteger(value);

/** A move's one name and what it takes, or null for what is no move. */
export function soleMove(move: unknown): readonly [string, unknown] | null {
  const [one, ...more] = isObject(move) ? Object.entries(move) : [];
  return one === undefined || more.length > 0 ? null : one;
}

interface Supposing {
  readonly suppose: boolean;
  readonly options: readonly Option[] | null;
}

/** The number a state holds supposed at the "?"; beside an option chosen, none. */
export function askedIn(scene: Supposing, state: unknown): number | null {
  if (!scene.suppose || chosenIn(scene, state) !== null || !isObject(state)) return null;
  const value: unknown = state.supposed;
  const asked: unknown = isObject(value) ? value.asked : undefined;
  return isWhole(asked) && asked >= 1 && asked <= maxNumber ? asked : null;
}

/** The number a supposition names, or why it is refused. */
export function supposing({ suppose }: Supposing, value: unknown): number | string {
  if (!suppose) return "op-not-in-scene";
  const one = soleMove(value);
  if (one === null) return "not-a-move";
  // The equal part a scene of strips supposes is none of these modes'.
  if (one[0] === "unit") return "not-in-scene";
  const [name, asked] = one;
  return name === "asked" && isWhole(asked) && asked >= 1 && asked <= maxNumber
    ? asked
    : "not-a-move";
}

/** The members of a state that a scene's suppositions and options add. */
export const asideOf = (
  { suppose, options }: Supposing,
  chosen: string | null,
  supposed: number | null,
): { readonly supposed?: { readonly asked: number } | null; readonly chosen?: string | null } => ({
  ...(suppose ? { supposed: supposed === null ? null : { asked: supposed } } : {}),
  ...(options === null ? {} : { chosen }),
});

/** Which of a mode's operations a scene plays; each of `plain` takes no members of its own. */
export function readPlays(
  value: unknown,
  plain: readonly string[],
  errors: SceneError[],
  others: readonly string[] = [],
): Members {
  const path = "/operations";
  const given = value === undefined ? {} : object(value, path, errors, [], [...plain, ...others]);
  for (const name of plain) {
    if (given?.[name] !== undefined) object(given[name], pointer(path, name), errors, []);
  }
  return given ?? {};
}

/** What the goal of a name asks, with its other members; null for a scene with no goal. */
export function readAsks<Asks extends string>(
  value: unknown,
  name: string,
  asks: readonly Asks[],
  errors: SceneError[],
  others: readonly string[] = [],
): { readonly of: Asks; readonly members: Members } | null {
  if (value === undefined) return null;
  const path = pointer("/goal", name);
  const goal = object(value, "/goal", errors, [name]);
  const members = goal && object(goal[name], path, errors, ["of"], others);
  if (members === undefined) return null;
  const message = `one of ${asks.join(", ")}`;
  const of = string(members.of, pointer(path, "of"), errors, asks, message);
  return of === undefined ? null : { of: of as Asks, members };
}

/** Whole numbers from the least up, none twice. */
export function readRising(
  value: unknown,
  path: string,
  errors: SceneError[],
  [fewest, most]: readonly [number, number],
): number[] {
  const numbers: number[] = [];
  for (const [i, item] of (array(value, path, errors, fewest, most) ?? []).entries()) {
    const n = integer(item, pointer(path, i), errors, 1, maxNumber);
    if (n === undefined) continue;
    if (numbers.some((other) => other >= n)) {
      errors.push({ path: pointer(path, i), message: "numbers from the least up" });
    }
    numbers.push(n);
  }
  return numbers;
}

/** The most states a proof lists one by one, as many as a lesson's step takes. */
export const maxRight = 64;

/** The states that meet a goal with no option chosen, as a proof's witness lists them. */
export const rightStates = <State extends Json>(
  states: readonly State[],
): { readonly [member: string]: Json } =>
  states.length === 0
    ? {}
    : { ways: states.length, ...(states.length > maxRight ? {} : { right: [...states] }) };

/** A reading that came to a scene, or to the errors it names. */
export const readAs = <Scene>(scene: Scene, errors: readonly SceneError[]): Read<Scene> =>
  errors.length > 0 ? { ok: false, errors: [...errors] } : { ok: true, scene };
