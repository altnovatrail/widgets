// Rule cards: one or two cards, each turning one thing into one to three, change every thing of a
// row at once, step by step; a thing no card names stays. A learner writes each row again
// underneath, thing by thing, putting a thing among the options at the end of the row being written, a
// new row begun once the row above is written whole; the goals — which strip of the box is the row
// after the steps, how long it is, how many of a thing it holds — are read off the scene with no
// search. A row's length is the scene's, so a wrong thing written moves no row after it.
import { isObject, object, pointer } from "../../cores/json.js";
import type { Ask, Json, Played, SceneError } from "../../cores/kind.js";
import {
  type Box,
  boxPart,
  maxRow,
  maxStart,
  maxTo,
  readId,
  readRow,
  type Thing,
} from "./things.js";

/** The fewest and the most cards; the most steps a goal asks. */
export const minCards = 1;
export const maxCards = 2;
export const maxSteps = 4;

/** A rule card: the thing it changes, and the things it turns it into, in their order. */
export interface RuleCard {
  readonly from: string;
  readonly to: readonly string[];
}

/** The goals of rule cards, by their one member. */
export type RulesGoal =
  | { readonly after: number }
  | { readonly length: number }
  | { readonly count: { readonly thing: string; readonly after: number } };

export interface RulesScene {
  readonly mode: "rules";
  readonly things: ReadonlyMap<string, Thing>;
  readonly cards: readonly RuleCard[];
  /** The row the cards start from. */
  readonly row: readonly string[];
  readonly box: Box;
  /** What choose takes: the name of each item of the box. */
  readonly choices: readonly string[];
  readonly goal: RulesGoal | null;
  /** The rows a learner writes: the goal's steps, or one where the scene asks none. */
  readonly steps: number;
  /** The row after each step, the first step's first, as many as the steps. */
  readonly rows: readonly (readonly string[])[];
}

/** The rows written, the last one perhaps not whole, and the item of the box chosen. */
export type RulesState = {
  readonly rows: readonly (readonly string[])[];
  readonly chosen: string | null;
};

/** The row one step makes of a row: each thing a card names turned by it, the others kept. */
export function stepOf(cards: readonly RuleCard[], row: readonly string[]): string[] {
  return row.flatMap((thing) => cards.find((card) => card.from === thing)?.to ?? [thing]);
}

/** The steps a goal names: its own, or one where the scene asks none. */
const stepsOf = (goal: RulesGoal | null): number =>
  goal === null
    ? 1
    : "count" in goal
      ? goal.count.after
      : "after" in goal
        ? goal.after
        : goal.length;

function readCards(things: ReadonlyMap<string, Thing>, value: unknown, errors: SceneError[]) {
  const before = errors.length;
  if (!Array.isArray(value) || value.length < minCards || value.length > maxCards) {
    errors.push({ path: "/rules/cards", message: `an array of ${minCards} to ${maxCards} items` });
    return undefined;
  }
  const cards: RuleCard[] = [];
  for (const [i, item] of value.entries()) {
    const at = pointer("/rules/cards", i);
    const o = object(item, at, errors, ["from", "to"]);
    if (o === undefined) continue;
    const from = readId(things, o.from, pointer(at, "from"), errors);
    const to = readRow(things, o.to, pointer(at, "to"), errors, 1, maxTo);
    if (from === undefined || to === undefined) continue;
    if (cards.some((card) => card.from === from)) {
      errors.push({ path: pointer(at, "from"), message: "a thing no other card changes" });
      continue;
    }
    cards.push({ from, to });
  }
  return errors.length > before ? undefined : cards;
}

function readGoal(
  things: ReadonlyMap<string, Thing>,
  value: unknown,
  errors: SceneError[],
): RulesGoal | null | undefined {
  if (value === undefined) return null;
  const before = errors.length;
  const goal = object(value, "/goal", errors, [], ["after", "length", "count"]);
  if (goal === undefined || errors.length > before) return undefined;
  const names = Object.keys(goal);
  const steps = (n: unknown, path: string) => {
    if (typeof n === "number" && Number.isInteger(n) && n >= 1 && n <= maxSteps) return n;
    errors.push({ path, message: `a whole number of steps from 1 to ${maxSteps}` });
    return undefined;
  };
  if (names.length === 1 && (names[0] === "after" || names[0] === "length")) {
    const n = steps(goal[names[0]], pointer("/goal", names[0]));
    if (n === undefined) return undefined;
    return names[0] === "after" ? { after: n } : { length: n };
  }
  if (names.length === 1 && names[0] === "count") {
    const o = object(goal.count, "/goal/count", errors, ["thing", "after"]);
    if (o === undefined) return undefined;
    const thing = readId(things, o.thing, "/goal/count/thing", errors);
    const n = steps(o.after, "/goal/count/after");
    return thing === undefined || n === undefined ? undefined : { count: { thing, after: n } };
  }
  errors.push({ path: "/goal", message: "one member of after, length, count" });
  return undefined;
}

/**
 * Rule cards as a scene gives them, beside their things, box and goal, or undefined with their
 * errors added: a card that changes a thing another card changes, a row after the steps longer
 * than 20 things, a goal of a strip whose strips do not hold the row after its steps, and a goal of
 * a length or a count whose box lacks a thing the rows hold.
 */
export function readRules(
  value: unknown,
  root: { readonly [member: string]: unknown },
  things: ReadonlyMap<string, Thing>,
  box: Box | null,
  errors: SceneError[],
): RulesScene | undefined {
  const o = object(value, "/rules", errors, ["cards", "row"]);
  if (o === undefined) return undefined;
  const cards = readCards(things, o.cards, errors);
  const row = readRow(things, o.row, "/rules/row", errors, 1, maxStart);
  const goal = readGoal(things, root.goal, errors);
  if (cards === undefined || row === undefined || goal === undefined) return undefined;
  const steps = stepsOf(goal);
  const rows: string[][] = [];
  for (let i = 0, last: readonly string[] = row; i < steps; i++) {
    last = stepOf(cards, last);
    if (last.length > maxRow) {
      errors.push({ path: "/goal", message: `steps that keep every row to ${maxRow} things` });
      return undefined;
    }
    rows.push(last as string[]);
  }
  const items = box ?? { items: [], things: [], strips: [], names: [] };
  const scene: RulesScene = {
    mode: "rules",
    things,
    cards,
    row,
    box: items,
    choices: items.names,
    goal,
    steps,
    rows,
  };
  if (goal !== null && "after" in goal && rulesAnswer(scene) === null) {
    errors.push({ path: "/box", message: "a box whose strips hold the row after the steps" });
    return undefined;
  }
  // A length or a count is met by the rows written, so the box holds every thing they hold.
  if (
    goal !== null &&
    !("after" in goal) &&
    rows.some((r) => r.some((thing) => !items.things.includes(thing)))
  ) {
    errors.push({ path: "/box", message: "a box that holds every thing the rows hold" });
    return undefined;
  }
  return scene;
}

/** The letter of the strip that is the row after the goal's steps; null for another goal or none. */
export function rulesAnswer(scene: RulesScene): string | null {
  const { goal, box, rows } = scene;
  if (goal === null || !("after" in goal)) return null;
  const row = JSON.stringify(rows[goal.after - 1]);
  const at = box.items.findIndex(
    (item) => typeof item !== "string" && JSON.stringify(item) === row,
  );
  return at < 0 ? null : (box.names[at] as string);
}

/** The rows written in a state; one from outside that is no list of rows of things counts as none. */
export function rowsOf(scene: RulesScene, state: RulesState): readonly (readonly string[])[] {
  const rows: unknown = isObject(state) ? state.rows : undefined;
  if (
    !Array.isArray(rows) ||
    rows.length > scene.steps ||
    !rows.every(
      (row, i) =>
        Array.isArray(row) &&
        row.length >= 1 &&
        (i === rows.length - 1
          ? row.length <= (scene.rows[i] as readonly string[]).length
          : row.length === (scene.rows[i] as readonly string[]).length) &&
        row.every((thing) => scene.box.things.includes(thing as string)),
    )
  ) {
    return [];
  }
  return rows as string[][];
}

/**
 * Where the next thing put goes: the index of the row being written and of its place; null where
 * every row is written whole.
 */
function nextPlace(scene: RulesScene, rows: readonly (readonly string[])[]) {
  const last = rows.length - 1;
  if (
    last >= 0 &&
    (rows[last] as readonly string[]).length < (scene.rows[last] as readonly string[]).length
  ) {
    return { row: last, place: (rows[last] as readonly string[]).length };
  }
  return rows.length < scene.steps ? { row: rows.length, place: 0 } : null;
}

/**
 * A thing of the box put at the end of the row being written, or at the start of a new row once
 * the one above is written whole: refused not-in-box for a thing the box lacks, and written where
 * every row the scene asks is written whole.
 */
export function put(
  scene: RulesScene,
  state: RulesState,
  thing: string,
  chosen: string | null,
): Played<RulesState> {
  if (!scene.box.things.includes(thing)) return { ok: false, reason: "not-in-box" };
  const rows = rowsOf(scene, state);
  const next = nextPlace(scene, rows);
  if (next === null) return { ok: false, reason: "written" };
  const written = rows.map((row, i) => (i === next.row ? [...row, thing] : [...row]));
  if (next.place === 0) written.push([thing]);
  return { ok: true, state: { rows: written, chosen } };
}

/**
 * The thing the solver puts next: the one the cards put on the place the row being written reaches,
 * where the box holds it. A wrong thing a learner puts is a state the solver does not lay, as every
 * thing on every place would pass the kind's limits: undo takes it back.
 */
export function rightPut(scene: RulesScene, state: RulesState): string | null {
  const next = nextPlace(scene, rowsOf(scene, state));
  if (next === null) return null;
  const thing = (scene.rows[next.row] as readonly string[])[next.place] as string;
  return scene.box.things.includes(thing) ? thing : null;
}

/** Whether a state meets the goal: the strip chosen, or every row the steps make written right. */
export function rulesMeets(scene: RulesScene, state: RulesState, chosen: string | null): boolean {
  const { goal } = scene;
  if (goal === null) return false;
  if ("after" in goal) return chosen === rulesAnswer(scene);
  return JSON.stringify(rowsOf(scene, state)) === JSON.stringify(scene.rows);
}

/**
 * What the goal of a scene that has one asks: the strip's part, the row's length or the count of a
 * thing, with the rows the steps make.
 */
export function rulesAsks(scene: RulesScene): Ask<Json> {
  const { rows } = scene;
  const goal = scene.goal as RulesGoal;
  const witness: { readonly [member: string]: Json } = { rows: rows.map((row) => [...row]) };
  if ("after" in goal) {
    return { key: "parts", parts: [boxPart(rulesAnswer(scene) as string)], witness };
  }
  const row = rows[rows.length - 1] as readonly string[];
  const value =
    "length" in goal ? row.length : row.filter((thing) => thing === goal.count.thing).length;
  return { key: "value", value, witness };
}
