// The mode of digits picked with no order: a few digits of a row, each once, which stand in a number
// one way alone, rising or falling, so that every picking is one number. A tap picks a digit or lets
// it go, pick, and the number stands with its signs as the digits are picked, whatever the order of
// the taps; keep writes it into the list, or every one, as a fork's option lays them. Two
// suppositions are a fork's too, no taps: orders shows one picking in every order it may be taken,
// of which one alone is the number, and without the list with a digit forgotten. The goal, set_value,
// asks how many numbers there are, or how many begin with a digit.
import { array, integer, isObject, type Members, object, pointer } from "../../cores/json.js";
import type { Ask, Json, Played, Read, SceneError } from "../../cores/kind.js";
import { isWhole, readAs, readAsks, readPlays, rightStates, soleMove } from "../bars/asking.js";
import { keeping, keptOf, refusal } from "./modeForms.js";

/** The fewest digits of a row and the most, and the fewest picked and the most. */
export const minDigits = 4;
export const maxDigits = 7;
export const minPick = 2;
export const maxPick = 4;
/** The most numbers a list holds: on a phone it stands in lines by the first digit. */
export const maxFound = 21;
/** The most digits whose every order a picking shows: of three there are six. */
export const maxOrdered = 3;

export const setOrders = ["rising", "falling"] as const;
export type SetOrder = (typeof setOrders)[number];
export const setAsks = ["count", "first"] as const;
export type SetAsk = (typeof setAsks)[number];

/** A scene of digits as the kind reads it; `found` is every number there is, from the least digits. */
export interface SetScene {
  readonly mode: "set";
  readonly digits: readonly number[];
  readonly pick: number;
  readonly order: SetOrder;
  readonly picks: boolean;
  readonly keeps: boolean;
  readonly orders: boolean;
  readonly withouts: boolean;
  readonly goal: { readonly of: SetAsk; readonly digit: number | null } | null;
  readonly found: readonly string[];
  readonly answer: number | null;
}

/** The list; the digits picked, as the number has them; a picking shown in every order; a digit forgotten. */
export type SetState = {
  readonly kept: readonly string[];
  readonly picked?: readonly number[];
  readonly orders?: readonly number[];
  readonly without?: number;
};

export type SetMove =
  | { readonly pick: number }
  | { readonly keep: "one" | "all" }
  | { readonly orders: readonly number[] }
  | { readonly without: number };

/** Digits in the order a number of the scene has them. */
export const inOrder = (order: SetOrder, digits: readonly number[]): number[] =>
  [...digits].sort((a, b) => (order === "rising" ? a - b : b - a));

/** Whether a digit may stand in a number: 0 of rising digits would come first. */
export const mayStand = ({ order }: Pick<SetScene, "order">, digit: number): boolean =>
  order === "falling" || digit !== 0;

/** Every number of so many of the digits in the order told, by its first digit and then the next. */
function numbersOf(digits: readonly number[], pick: number, order: SetOrder): string[] {
  const row = inOrder(order, digits);
  const from = (at: number, left: number): string[] =>
    left === 0
      ? [""]
      : row.flatMap((digit, i) =>
          i < at ? [] : from(i + 1, left - 1).map((rest) => `${digit}${rest}`),
        );
  return from(0, pick).filter((text) => !text.startsWith("0"));
}

/** Every order in which the digits of one picking may be taken, the number's own first. */
export function ordersOf(digits: readonly number[]): readonly string[] {
  if (digits.length <= 1) return [digits.join("")];
  return digits.flatMap((digit) =>
    ordersOf(digits.filter((other) => other !== digit)).map((rest) => `${digit}${rest}`),
  );
}

/** The digits a state holds picked, as the number has them. */
export function pickedOf(scene: SetScene, state: unknown): readonly number[] {
  const held: unknown = isObject(state) && scene.picks ? state.picked : undefined;
  if (!Array.isArray(held)) return [];
  const digits = scene.digits.filter((d) => held.includes(d) && mayStand(scene, d));
  return inOrder(scene.order, digits).slice(0, scene.pick);
}

/** The list a state holds. */
export const foundOf = (scene: SetScene, state: unknown): readonly string[] =>
  scene.keeps ? keptOf(scene.found, state) : [];

/** The picking a state shows in every order, or null. */
export function ordersIn(scene: SetScene, state: unknown): readonly number[] | null {
  const held: unknown = isObject(state) && scene.orders ? state.orders : undefined;
  return orderable(scene, held);
}

/** The digit a state forgets, or null. */
export function withoutOf(scene: SetScene, state: unknown): number | null {
  const held: unknown = isObject(state) && scene.withouts ? state.without : undefined;
  return isWhole(held) && scene.digits.includes(held) ? held : null;
}

/** A whole picking as the number has it, of a list in any order, or null for what is none. */
function orderable(scene: SetScene, value: unknown): readonly number[] | null {
  if (!Array.isArray(value) || value.length !== scene.pick) return null;
  const digits = inOrder(
    scene.order,
    scene.digits.filter((d) => value.includes(d)),
  );
  return scene.found.includes(digits.join("")) ? digits : null;
}

const stateOf = (kept: readonly string[], picked: readonly number[] = []): SetState => ({
  kept,
  ...(picked.length === 0 ? {} : { picked }),
});

/** Plays a move on digits; what a fork supposed is let go by every other move. */
export function playSet(scene: SetScene, state: SetState, move: SetMove): Played<SetState> {
  const [name, value] = soleMove(move) ?? ["", null];
  const [kept, picked] = [foundOf(scene, state), pickedOf(scene, state)];
  switch (name) {
    case "pick": {
      if (!isWhole(value)) return refusal("not-a-move");
      if (!scene.picks) return refusal("op-not-in-scene");
      if (!scene.digits.includes(value)) return refusal("no-part");
      if (!mayStand(scene, value)) return refusal("zero-first");
      if (picked.includes(value)) {
        return {
          ok: true,
          state: stateOf(
            kept,
            picked.filter((d) => d !== value),
          ),
        };
      }
      if (kept.length === scene.found.length) return refusal("all-kept");
      if (picked.length === scene.pick) return refusal("set-full");
      return { ok: true, state: stateOf(kept, inOrder(scene.order, [...picked, value])) };
    }
    case "keep": {
      if (!scene.keeps) return refusal("op-not-in-scene");
      const standing = picked.length === scene.pick ? picked.join("") : null;
      const list = keeping(scene.found, kept, standing, value);
      return typeof list === "string" ? refusal(list) : { ok: true, state: stateOf(list) };
    }
    case "orders": {
      if (!scene.orders) return refusal("op-not-in-scene");
      const orders = orderable(scene, value);
      if (orders === null) return refusal("not-a-move");
      const same = ordersIn(scene, state)?.join("") === orders.join("");
      return { ok: true, state: { ...stateOf(kept, picked), ...(same ? {} : { orders }) } };
    }
    case "without": {
      if (!isWhole(value)) return refusal("not-a-move");
      if (!scene.withouts) return refusal("op-not-in-scene");
      if (!scene.digits.includes(value)) return refusal("no-part");
      const same = withoutOf(scene, state) === value;
      return { ok: true, state: { ...stateOf(kept, picked), ...(same ? {} : { without: value }) } };
    }
    default:
      return refusal("not-a-move");
  }
}

/** What the list holds once the goal is met: every number, or every one that begins with its digit. */
export const askedOf = ({ goal, found }: Pick<SetScene, "goal" | "found">): readonly string[] =>
  goal?.of === "first" ? found.filter((text) => text.startsWith(`${goal.digit}`)) : found;

/**
 * The moves the solver tries: the next number of the list that the goal asks, its digits one by one
 * and then the list. A learner may find the numbers in any order, and the order changes nothing: so
 * the whole list is led to by one way, and a state with the numbers found in another is none of the
 * graph's, which would otherwise hold every set of them.
 */
export function setMoves(scene: SetScene, state: SetState): readonly SetMove[] {
  if (!scene.picks) return [];
  const picked = pickedOf(scene, state);
  const kept = foundOf(scene, state);
  const next = scene.keeps ? askedOf(scene).find((text) => !kept.includes(text)) : scene.found[0];
  if (next === undefined) return [];
  if (picked.join("") === next) return scene.keeps ? [{ keep: "one" }] : [];
  const digit = [...next].map(Number).find((d) => !picked.includes(d)) as number;
  return [{ pick: digit }];
}

export const setStart = (_: SetScene): SetState => stateOf([]);

export const setGraphState = (scene: SetScene, state: SetState): SetState =>
  stateOf(foundOf(scene, state), pickedOf(scene, state));

export function setMeets(scene: SetScene, state: SetState): boolean {
  if (scene.goal === null || !scene.keeps) return false;
  if (ordersIn(scene, state) !== null || withoutOf(scene, state) !== null) return false;
  const asked = askedOf(scene);
  const kept = foundOf(scene, state);
  return (
    pickedOf(scene, state).length === 0 &&
    kept.length === asked.length &&
    asked.every((text) => kept.includes(text))
  );
}

/** The goal's key, how many, and what shows it: every number, and the list that holds them. */
export function setAsk(scene: SetScene): Ask<SetState> {
  if (scene.answer === null) return { key: "fewest" };
  const asked = askedOf(scene);
  const states = scene.picks && scene.keeps ? [stateOf(asked)] : [];
  const witness: { readonly [member: string]: Json } = { found: asked, ...rightStates(states) };
  return { key: "value", value: scene.answer, witness };
}

const at = "/set";

function readDigits(value: unknown, errors: SceneError[]): number[] {
  const path = pointer(at, "digits");
  const digits: number[] = [];
  for (const [i, item] of (array(value, path, errors, minDigits, maxDigits) ?? []).entries()) {
    const digit = integer(item, pointer(path, i), errors, 0, 9);
    if (digit === undefined) continue;
    if (digits.includes(digit)) {
      errors.push({ path: pointer(path, i), message: "each digit once" });
    }
    digits.push(digit);
  }
  return digits;
}

function readGoal(value: unknown, digits: readonly number[], errors: SceneError[]) {
  const goal = readAsks(value, "set_value", setAsks, errors, ["digit"]);
  if (goal === null) return null;
  const path = "/goal/set_value/digit";
  const { digit } = goal.members;
  if (goal.of === "count") {
    if (digit !== undefined)
      errors.push({ path, message: "left out where the goal asks them all" });
    return { of: goal.of, digit: null };
  }
  const named = integer(digit, path, errors, 0, 9);
  if (named !== undefined && !digits.includes(named)) {
    errors.push({ path, message: "a digit of the row" });
  }
  return { of: goal.of, digit: named ?? null };
}

/** A scene of digits read, or every error it names. */
export function readSet(input: unknown): Read<SetScene> {
  const errors: SceneError[] = [];
  const root = object(input, "", errors, ["set"], ["operations", "goal"]);
  const members: Members | undefined =
    root && object(root.set, at, errors, ["digits", "pick", "order"]);
  if (root === undefined || members === undefined) return { ok: false, errors };
  const digits = readDigits(members.digits, errors);
  const pick = integer(members.pick, pointer(at, "pick"), errors, minPick, maxPick) ?? minPick;
  const order = setOrders.find((one) => one === members.order);
  if (order === undefined) {
    errors.push({ path: pointer(at, "order"), message: `one of ${setOrders.join(", ")}` });
  }
  const plays = readPlays(root.operations, ["pick", "keep", "orders", "without"], errors);
  const goal = readGoal(root.goal, digits, errors);
  if (order === undefined || errors.length > 0) return { ok: false, errors };
  const found = numbersOf(digits, pick, order);
  if (pick >= digits.length) {
    errors.push({ path: pointer(at, "pick"), message: "fewer than the digits" });
  } else if (found.length > maxFound) {
    errors.push({ path: at, message: `digits that make ${maxFound} numbers at most` });
  }
  if (plays.keep !== undefined && plays.pick === undefined) {
    errors.push({ path: "/operations/keep", message: "pick beside it" });
  }
  if (plays.orders !== undefined && pick > maxOrdered) {
    errors.push({ path: "/operations/orders", message: `${maxOrdered} digits picked at most` });
  }
  const asked = askedOf({ goal, found });
  if (goal !== null && asked.length === 0) {
    errors.push({ path: "/goal/set_value/digit", message: "a digit some number begins with" });
  }
  const scene: SetScene = {
    mode: "set",
    digits,
    pick,
    order,
    picks: plays.pick !== undefined,
    keeps: plays.keep !== undefined,
    orders: plays.orders !== undefined,
    withouts: plays.without !== undefined,
    goal,
    found,
    answer: goal === null ? null : asked.length,
  };
  return readAs(scene, errors);
}
