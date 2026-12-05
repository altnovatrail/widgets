// The solver of the kind balance: which thing is the heaviest or the lightest by what the balances
// show. A told answer is the kind's own steps, as a task's solution takes them — "Balance 1: the
// guitar is heavier than the trumpet" —, which hold whatever the things weigh; "It cannot be told"
// is two sets of weights from the core of constraints, each fitting every balance, whose heaviest
// or lightest differ. A scene that neither gives within the core's limit of work is refused, and
// so are balances that no weights fit.
import {
  type Constraint,
  constraintsLimit,
  type Problem,
  type Solution,
  solve,
  type Term,
} from "../../cores/constraints.js";
import type { Json } from "../../cores/kind.js";
import type { Balance, Extreme, Item, Scene } from "./scene.js";

/**
 * The heaviest weight the core gives a thing, the lightest 1: a thing weighs something, and a
 * task's balances fit weights this small, so a scene's two sets of weights that answer apart are
 * found within the core's limit of work.
 */
export const maxWeight = 12;

/**
 * A step a balance tells by itself, once what lies on both pans is taken off both: the thing alone
 * on a pan, or so many of it, is heavier than each thing of the other pan that pan holds as many of
 * or more, where its own pan is lower, or where the balance is level and the other pan holds more
 * than as many of that thing.
 */
export interface Step {
  /** The balance, counted from 1 in the scene's order, as a task's solution names it. */
  readonly balance: number;
  readonly heavier: string;
  readonly than: readonly string[];
}

/** The answer of the balances: told, with its steps, or untold, with two sets of weights. */
export type Answer =
  | { readonly told: string; readonly steps: readonly Step[] }
  | { readonly untold: readonly [Solution, Solution] };

/**
 * A pan's things once what lies on both pans is taken off both, as many of each as the other pan
 * holds: two eggs against an egg and a cake are one egg against the cake.
 */
function left(pan: readonly Item[], other: readonly Item[]): Item[] {
  const on = (thing: string): number => other.find((item) => item.thing === thing)?.count ?? 0;
  return pan
    .map((item) => ({ thing: item.thing, count: item.count - on(item.thing) }))
    .filter((item) => item.count > 0);
}

/** The steps one balance tells by itself, the balance counted from 1 as number. */
function heavierBy(balance: Balance, number: number): Step[] {
  const steps: Step[] = [];
  const pans = [left(balance.left, balance.right), left(balance.right, balance.left)] as const;
  const sides: readonly (readonly [readonly Item[], readonly Item[], boolean])[] = [
    [pans[0], pans[1], balance.tilt === "left"],
    [pans[1], pans[0], balance.tilt === "right"],
  ];
  for (const [own, other, lower] of sides) {
    const [only] = own;
    if (only === undefined || own.length > 1 || !(lower || balance.tilt === "level")) continue;
    const than = other
      .filter(
        (item) =>
          item.count >= only.count && (lower || item.count > only.count || other.length > 1),
      )
      .map((item) => item.thing);
    if (than.length > 0) steps.push({ balance: number, heavier: only.thing, than });
  }
  return steps;
}

/** The steps every balance tells by itself, in the scene's order. */
export function stepsOf(scene: Scene): Step[] {
  return scene.balances.flatMap((balance, i) => heavierBy(balance, i + 1));
}

/** What each thing is heavier than, by the steps and their chains, every thing of the scene's. */
export function chainsOf(scene: Scene, steps: readonly Step[]): ReadonlyMap<string, Set<string>> {
  const ids = [...scene.things.keys()];
  const below = new Map(ids.map((id) => [id, new Set<string>()]));
  for (const step of steps) {
    for (const thing of step.than) below.get(step.heavier)?.add(thing);
  }
  for (const via of ids) {
    for (const id of ids) {
      const under = below.get(id) as Set<string>;
      if (under.has(via)) for (const thing of below.get(via) as Set<string>) under.add(thing);
    }
  }
  return below;
}

/**
 * The thing the steps make the heaviest or the lightest — heavier, by a chain of steps, than every
 * other thing, or lighter than each —, or undefined where they make none so.
 */
export function toldBy(scene: Scene, steps: readonly Step[], which: Extreme): string | undefined {
  const ids = [...scene.things.keys()];
  const below = chainsOf(scene, steps);
  const others = (id: string) => ids.filter((other) => other !== id);
  return ids.find((id) =>
    which === "heaviest"
      ? others(id).every((other) => below.get(id)?.has(other))
      : others(id).every((other) => below.get(other)?.has(id)),
  );
}

/**
 * The balances as a problem of the core: a variable for each thing, in the scene's order, its
 * weight from 1 to maxWeight; each balance the left pan's things, each times its count, less the
 * right pan's — 0 where it is level, above 0 where the left pan is lower, below where the right
 * is. A thing on both pans counts once, by what it adds less what it takes. Undefined where a
 * balance tips with the same things on both pans, which no weights fit.
 */
export function problemOf(scene: Scene): Problem | undefined {
  const ids = [...scene.things.keys()];
  const constraints: Constraint[] = [];
  for (const { left, right, tilt } of scene.balances) {
    const factors = new Map<number, number>();
    const add = (items: readonly Item[], sign: number) => {
      for (const item of items) {
        const at = ids.indexOf(item.thing);
        factors.set(at, (factors.get(at) ?? 0) + sign * item.count);
      }
    };
    // Tipped, the core's "less" reads the higher pan's things less the lower's below 0.
    add(left, tilt === "left" ? -1 : 1);
    add(right, tilt === "left" ? 1 : -1);
    const terms: Term[] = [...factors]
      .filter(([, factor]) => factor !== 0)
      .map(([variable, factor]) => ({ variable, factor }));
    if (terms.length === 0) {
      if (tilt === "level") continue;
      return undefined;
    }
    constraints.push({
      kind: "linear",
      terms,
      relation: tilt === "level" ? "equal" : "less",
      total: 0,
    });
  }
  const weights = Array.from({ length: maxWeight }, (_, i) => i + 1);
  return { domains: ids.map(() => weights), constraints };
}

/** The variable of the one heaviest or lightest weight of a solution, -1 where two share it. */
export function extremeOf(solution: Solution, which: Extreme): number {
  const best = which === "heaviest" ? Math.max(...solution) : Math.min(...solution);
  const at = solution.indexOf(best);
  return solution.lastIndexOf(best) === at ? at : -1;
}

/** Why a scene is refused, at the member of the scene that is at fault. */
export interface Refusal {
  readonly path: "/balances" | "/goal";
  readonly message: string;
}

/**
 * The answer of a scene's goal, null for a scene with none, or why the scene is refused: at
 * /balances, balances no weights from 1 to maxWeight fit, or that the core does not decide within
 * its limit, with a goal or without; at /goal, a goal whose steps tell nothing and whose weights
 * never answer apart, or whose search passes the core's limit.
 */
export function answerOf(scene: Scene, which: Extreme | null): Answer | Refusal | null {
  const problem = problemOf(scene);
  if (problem === undefined) {
    return {
      path: "/balances",
      message: "balances that some weights fit: one tips with the same things on both pans",
    };
  }
  let work = 0;
  // The first solution with the constraints more, within what is left of the core's one limit.
  const first = (more: readonly Constraint[]): Solution | null | undefined => {
    const solved = solve(
      { domains: problem.domains, constraints: [...problem.constraints, ...more] },
      constraintsLimit - work,
    );
    work += solved.work;
    return "undecided" in solved ? undefined : (solved.solutions[0] ?? null);
  };
  const within = "balances the core of constraints decides within its limit of work";
  const any = first([]);
  if (any === undefined) return { path: "/balances", message: within };
  if (any === null) {
    return { path: "/balances", message: `balances that some weights from 1 to ${maxWeight} fit` };
  }
  if (which === null) return null;
  const steps = stepsOf(scene);
  const told = toldBy(scene, steps, which);
  const ids = [...scene.things.keys()];
  if (told !== undefined) {
    // The steps hold whatever the things weigh, so the core's weights cannot answer otherwise.
    if (extremeOf(any, which) !== ids.indexOf(told)) {
      throw new Error(`the steps of balance tell ${told}, and the core's weights do not`);
    }
    return { told, steps };
  }
  // Each thing in turn made the one heaviest or lightest, the first two the balances allow; a thing
  // a step puts under another, or over it, is never so, and its search is left out.
  const below = chainsOf(scene, steps);
  const ruledOut = (id: string): boolean =>
    which === "heaviest"
      ? ids.some((other) => below.get(other)?.has(id))
      : (below.get(id)?.size ?? 0) > 0;
  const found: Solution[] = [];
  for (let at = 0; at < ids.length; at += 1) {
    if (ruledOut(ids[at] as string)) continue;
    const more = ids.flatMap((_, other): Constraint[] =>
      other === at
        ? []
        : [
            {
              kind: "less",
              a: which === "heaviest" ? other : at,
              b: which === "heaviest" ? at : other,
            },
          ],
    );
    const solution = first(more);
    if (solution === undefined) return { path: "/goal", message: within };
    if (solution !== null) found.push(solution);
    if (found.length === 2) return { untold: [found[0] as Solution, found[1] as Solution] };
  }
  return {
    path: "/goal",
    message: `balances whose steps tell the ${which} thing, or two sets of weights that answer apart`,
  };
}

/** The witness of an answer: the steps, or the two sets of weights, each by the things' IDs. */
export function witnessOf(scene: Scene, answer: Answer): { readonly [member: string]: Json } {
  if ("told" in answer) {
    return {
      steps: answer.steps.map((step) => ({
        balance: step.balance,
        heavier: step.heavier,
        than: [...step.than],
      })),
    };
  }
  const ids = [...scene.things.keys()];
  return {
    weights: answer.untold.map((solution) =>
      Object.fromEntries(ids.map((id, i) => [id, solution[i] as number])),
    ),
  };
}
