// The goals of a wall, each answered on the core of constraints, never by a search or an arithmetic
// of the kind's own: a variable for each brick to fill, its values the numbers a brick holds; for
// each brick above the bottom row a constraint `linear`, itself less the two under it equal to 0,
// the numbers given taken to its total, named by the brick's part. The "?" is the question of the
// core's `tell`, and the whole filling the derivation's end, so each answer comes with the steps
// that a hint and a walkthrough show.
import {
  type Constraint,
  constraintsLimit,
  derive,
  type Problem,
  type Step,
  type Term,
  tell,
} from "../../cores/constraints.js";
import { integer, isObject, object, pointer } from "../../cores/json.js";
import type { Json, SceneError } from "../../cores/kind.js";
import { maxNumber, type Place, stacks, toFill } from "./wall.js";

/** The clue of a brick tried, as a step names it. */
export const TRY = "try";

/** The numbers a brick may hold, ascending: the domain of each brick to fill. */
const numbers = Array.from({ length: maxNumber + 1 }, (_, n) => n);

/** A wall as a problem of the core: the bricks to fill, its variables, and each clue's name. */
export interface WallProblem {
  readonly problem: Problem;
  /** The clue of each constraint, by its index: a brick's part, or TRY. */
  readonly clues: readonly string[];
  /** The index of the brick each variable stands for, in the bricks' order. */
  readonly places: readonly number[];
}

/**
 * The wall as a problem of the core. With bricks tried, each is held to its number by a constraint
 * `in`, the clue TRY, and only a brick to fill keeps its rule: the wall is filled up from the
 * number tried, and a given brick the filling breaks is the child's to see.
 */
export function wallProblem(
  bricks: readonly Place[],
  tried?: ReadonlyMap<number, number>,
): WallProblem {
  const places = bricks.flatMap((brick, index) => (toFill(brick) ? [index] : []));
  const variable = new Map(places.map((place, index) => [place, index]));
  const constraints: Constraint[] = [];
  const clues: string[] = [];
  for (const [place, number] of tried ?? []) {
    constraints.push({ kind: "in", variable: variable.get(place) as number, values: [number] });
    clues.push(TRY);
  }
  for (const { top, under } of stacks(bricks)) {
    const brick = bricks[top] as Place;
    if (tried !== undefined && !toFill(brick)) continue;
    const terms: Term[] = [];
    let total = 0;
    for (const [at, factor] of [
      [top, 1],
      [under[0], -1],
      [under[1], -1],
    ] as const) {
      const v = variable.get(at);
      if (v === undefined) total -= factor * ((bricks[at] as Place).holds as number);
      else terms.push({ variable: v, factor });
    }
    // A brick and the two under it all given are held to the rule as the wall is read.
    if (terms.length === 0) continue;
    constraints.push({ kind: "linear", terms, relation: "equal", total });
    clues.push(brick.id);
  }
  return { problem: { domains: places.map(() => numbers), constraints }, clues, places };
}

/** A step of the derivation as the witness writes it: bricks and clues by their parts. */
function stepJson(bricks: readonly Place[], wall: WallProblem, step: Step): Json {
  const json: Record<string, Json> = {
    place: (bricks[wall.places[step.variable] as number] as Place).id,
    lost: [...step.lost],
    left: [...step.left],
  };
  if ("by" in step) json.by = [...new Set(step.by.map((index) => wall.clues[index] as string))];
  else json.tried = step.tried.map((inner) => stepJson(bricks, wall, inner));
  return json;
}

/**
 * The goal of a scene: the number on the "?", or every brick to fill filled — to the wall's one
 * filling, or from the bricks tried by the rule alone —; each with its key, read off the scene by
 * the core, and the witness that shows it.
 */
export type Goal =
  | {
      readonly asks: "value";
      /** The "?", by its index. */
      readonly at: number;
      readonly answer: number;
      readonly witness: { readonly [member: string]: Json };
    }
  | {
      readonly asks: "fill";
      /** The number each brick to fill holds once filled, by the brick's index, in its order. */
      readonly filling: ReadonlyMap<number, number>;
      readonly witness: { readonly [member: string]: Json };
    };

const valueOk = (n: number, box: readonly number[]): boolean => box.includes(n);

// Past the core's one limit of work: a wall of three rows stays far within it, but a reading
// names what it could not decide rather than a fault the wall does not have.
const passed = "a wall the core of constraints decides within its limit of work";
const none = `a wall some numbers from 0 to ${maxNumber} fill`;

/** Why a wall gives the "?" no one number, by what the core's tell answers. */
const valueFaults = {
  undecided: passed,
  untold: 'a wall that tells the number on "?": two fillings differ there',
  none,
} as const;

/** Why a wall, or a try on it, gives no one filling, by how the core's derivation ends. */
const fillFaults = {
  wall: {
    undecided: passed,
    open: "a wall with one filling: two fillings differ",
    contradiction: none,
  },
  try: {
    undecided: passed,
    open: "a try that fills every empty brick, each the sum of the two under it",
    contradiction: `a try the rule fills the wall from, with numbers from 0 to ${maxNumber}`,
  },
} as const;

/** The number on the "?" and its derivation, or undefined with its error added. */
function readValue(
  value: unknown,
  bricks: readonly Place[],
  box: readonly number[],
  errors: SceneError[],
): Goal | undefined {
  const path = "/goal/value";
  const asked = bricks.findIndex((brick) => brick.holds === "?");
  const id = bricks[asked]?.id;
  if (id === undefined || value !== id) {
    errors.push({
      path,
      message:
        id === undefined ? 'a wall with a "?", which the goal asks' : `the "?" of the wall, ${id}`,
    });
    return undefined;
  }
  const wall = wallProblem(bricks);
  const told = tell(wall.problem, { variable: wall.places.indexOf(asked) }, constraintsLimit);
  if ("undecided" in told || told.outcome !== "told") {
    errors.push({ path, message: valueFaults["undecided" in told ? "undecided" : told.outcome] });
    return undefined;
  }
  if (!valueOk(told.value, box)) {
    errors.push({ path: "/box", message: `a box that holds the answer, ${told.value}` });
    return undefined;
  }
  const steps = told.steps.map((step) => stepJson(bricks, wall, step));
  return { asks: "value", at: asked, answer: told.value, witness: { at: id, steps } };
}

/** The bricks tried, each a brick to fill and a number of the box; none where it is true. */
function readTried(
  value: unknown,
  bricks: readonly Place[],
  box: readonly number[],
  errors: SceneError[],
): ReadonlyMap<number, number> | null | undefined {
  const path = "/goal/fill";
  if (value === true) return null;
  if (!isObject(value) || Object.keys(value).length === 0) {
    errors.push({ path, message: "true, or the bricks tried, at least one, each with its number" });
    return undefined;
  }
  const before = errors.length;
  const tried = new Map<number, number>();
  for (const [id, number] of Object.entries(value)) {
    const at = pointer(path, id);
    const place = bricks.findIndex((brick) => brick.id === id);
    if (place < 0 || !toFill(bricks[place] as Place)) {
      errors.push({ path: at, message: 'an empty brick or the "?" of the wall' });
      continue;
    }
    const n = integer(number, at, errors, 0, maxNumber);
    if (n !== undefined && !valueOk(n, box)) {
      errors.push({ path: at, message: "a number of the box" });
    } else if (n !== undefined) {
      tried.set(place, n);
    }
  }
  return errors.length > before ? undefined : tried;
}

/** Every brick to fill filled, and the derivation, or undefined with its error added. */
function readFill(
  value: unknown,
  bricks: readonly Place[],
  box: readonly number[],
  errors: SceneError[],
): Goal | undefined {
  const path = "/goal/fill";
  if (!bricks.some(toFill)) {
    errors.push({ path, message: 'a wall with a brick to fill, empty or the "?"' });
    return undefined;
  }
  const tried = readTried(value, bricks, box, errors);
  if (tried === undefined) return undefined;
  const wall = wallProblem(bricks, tried ?? undefined);
  const derived = derive(wall.problem, constraintsLimit);
  if ("undecided" in derived || derived.end !== "solved") {
    const why = "undecided" in derived ? "undecided" : (derived.end as "open" | "contradiction");
    errors.push({ path, message: fillFaults[tried === null ? "wall" : "try"][why] });
    return undefined;
  }
  const filling = new Map(
    wall.places.map((place, v) => [place, (derived.domains[v] as readonly number[])[0] as number]),
  );
  const lacks = [...new Set(filling.values())].filter((n) => !valueOk(n, box));
  if (lacks.length > 0) {
    errors.push({
      path: "/box",
      message: `a box that holds each number of the filling: it lacks ${lacks.join(", ")}`,
    });
    return undefined;
  }
  const witness = {
    places: wall.places.map((place) => (bricks[place] as Place).id),
    steps: derived.steps.map((step) => stepJson(bricks, wall, step)),
  };
  return { asks: "fill", filling, witness };
}

/** The names of the goals, one of which a scene's goal gives. */
export const goalNames = ["value", "fill"] as const;

/**
 * The scene's goal, answered on the core, or undefined with its errors added: a goal only beside
 * Pip's box, whose numbers a state meets it with, and the box only holding the answer.
 */
export function readGoal(
  value: unknown,
  bricks: readonly Place[],
  box: readonly number[] | null,
  errors: SceneError[],
): Goal | undefined {
  const path = "/goal";
  const before = errors.length;
  const members = object(value, path, errors, [], [...goalNames]);
  if (members === undefined || errors.length > before) return undefined;
  const named = goalNames.filter((name) => Object.hasOwn(members, name));
  const asks = named[0];
  if (asks === undefined || named.length > 1) {
    errors.push({ path, message: `one goal, ${goalNames.join(" or ")}` });
    return undefined;
  }
  if (box === null) {
    errors.push({ path, message: "a goal only beside Pip's box, whose numbers meet it" });
    return undefined;
  }
  return asks === "value"
    ? readValue(members.value, bricks, box, errors)
    : readFill(members.fill, bricks, box, errors);
}
