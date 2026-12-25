// The solver of the kind balance: which thing is the heaviest or the lightest by what the balances
// show. A told answer is the kind's own steps, as a task's solution takes them — "Balance 1: the
// guitar is heavier than the trumpet" —, which hold whatever the things weigh; "It cannot be told"
// is two sets of weights from the core of constraints, each fitting every balance, whose heaviest
// or lightest differ. A scene that neither gives within the core's limit of work is refused, and
// so are balances that no weights fit, and things asked whose number the weights that fit leave
// open, as one row "circle + square = 10".
import {
  compare,
  divide,
  divideWithRemainder,
  type Fraction,
  fraction,
  multiply,
  subtract,
} from "../../cores/arith.js";
import {
  type Constraint,
  constraintsLimit,
  type Problem,
  type Solution,
  solve,
  type Term,
} from "../../cores/constraints.js";
import type { Json } from "../../cores/kind.js";
import { askedValueOf, foundOf } from "./box.js";
import { reducedOf } from "./reduced.js";
import {
  askedNumbersOf,
  type Balance,
  boxAnswers,
  commonRowNumber,
  type Extreme,
  type Item,
  maxNumber,
  maxRowNumber,
  numberMostOf,
  type Scene,
  signOf,
  swappedOf,
} from "./scene.js";

/**
 * The heaviest weight the core gives a thing, the lightest 1: a thing weighs something, and a
 * task's balances fit weights this small, so a scene's two sets of weights that answer apart are
 * found within the core's limit of work.
 */
export const maxWeight = 12;

/**
 * The heaviest weight the core gives a thing of a scene: maxWeight, or the most of a thing on a
 * pan where it is more, so that a melon of twenty pears fits while a scene of a few of each keeps
 * the bound its keys were proven at; or, where the scene's pans hold numbers, maxNumber, the most
 * a pan's numbers come to where the balances move, and on rows beside a box commonRowNumber, or
 * maxRowNumber where a side's numbers come to more, whose shape may be the sum of two numbers no
 * row passes. A shape of a chain of rows may stand for more than any number of the rows — a
 * triangle of two squares, a square and 3 of 10, is 14 —, and a bound that the rows cannot reach is
 * what lets a row that leaves a shape open, as a triangle of a square and 11, be told from one that
 * fixes it.
 */
export function topOf(scene: Scene): number {
  const numbers = scene.balances.flatMap((b) => [...b.numbers.left, ...b.numbers.right]);
  if (numbers.length > 0) {
    if (!boxAnswers(scene)) return maxNumber;
    const sides = scene.balances.flatMap((b) => [b.numbers.left, b.numbers.right]);
    const told = Math.max(...sides.map((side) => side.reduce((sum, n) => sum + Math.abs(n), 0)));
    return told > commonRowNumber ? maxRowNumber : commonRowNumber;
  }
  const counts = scene.balances.flatMap((b) => [...b.left, ...b.right].map((item) => item.count));
  return Math.max(maxWeight, ...counts);
}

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

/** The least and the most a thing can weigh. */
type Bounds = readonly [low: number, high: number];

/**
 * What each thing can weigh by the level balances, from 1 to top: a balance leaves a thing no less
 * and no more than its other things at their least and most let it, again and again until no
 * balance says more. No weights that fit are lost, so the core finds the same ones first, and
 * where one row after another tells a thing alone, its one weight is left. Undefined where a thing
 * is left none.
 */
function boundsOf(
  constraints: readonly Constraint[],
  things: number,
  top: number,
): readonly Bounds[] | undefined {
  const bounds: Bounds[] = Array.from({ length: things }, () => [1, top]);
  const least = ({ variable, factor }: Term) =>
    factor * (bounds[variable] as Bounds)[factor > 0 ? 0 : 1];
  const most = ({ variable, factor }: Term) =>
    factor * (bounds[variable] as Bounds)[factor > 0 ? 1 : 0];
  for (let changed = true; changed; ) {
    changed = false;
    for (const constraint of constraints) {
      if (constraint.kind !== "linear" || constraint.relation !== "equal") continue;
      const { terms, total } = constraint;
      for (const term of terms) {
        const others = terms.filter((other) => other !== term);
        const down = total - others.reduce((sum, other) => sum + most(other), 0);
        const up = total - others.reduce((sum, other) => sum + least(other), 0);
        // What the thing comes to, so many times as it stands in the balance, its sign off.
        const [from, to] = term.factor > 0 ? [down, up] : [-up, -down];
        const times = Math.abs(term.factor);
        const [low, high] = bounds[term.variable] as Bounds;
        const next: Bounds = [
          Math.max(low, -divideWithRemainder(-from, times).quotient),
          Math.min(high, divideWithRemainder(to, times).quotient),
        ];
        if (next[0] > next[1]) return undefined;
        if (next[0] === low && next[1] === high) continue;
        bounds[term.variable] = next;
        changed = true;
      }
    }
  }
  return bounds;
}

/**
 * The balances as a problem of the core: a variable for each thing, in the scene's order, its
 * weight from 1 to top, or on rows beside a box, whose top is ten times a pan's and more, what the
 * rows leave it of that, so that the order the shapes stand in costs the search nothing; each
 * balance the left pan's things, each times its count, less the right pan's — the right pan's
 * numbers less the left's where it is level, more where the left pan is lower, less where the right
 * is. A thing on both pans counts once, by what it adds less what it takes; a thing or a number a
 * row takes away, "square − circle", by its own sign. Undefined where a balance whose things all
 * come off both pans still does not hang as its numbers do — tips with the same on both pans, or
 * holds unlike numbers level —, which no weights fit.
 */
export function problemOf(scene: Scene, top = topOf(scene)): Problem | undefined {
  const ids = [...scene.things.keys()];
  const constraints: Constraint[] = [];
  const sum = (numbers: readonly number[]) => numbers.reduce((total, n) => total + n, 0);
  for (const { left, right, numbers, tilt } of scene.balances) {
    const factors = new Map<number, number>();
    const add = (items: readonly Item[], sign: number) => {
      for (const item of items) {
        const at = ids.indexOf(item.thing);
        factors.set(at, (factors.get(at) ?? 0) + sign * signOf(item) * item.count);
      }
    };
    // Tipped, the core's "less" reads the higher pan's things less the lower's below 0.
    add(left, tilt === "left" ? -1 : 1);
    add(right, tilt === "left" ? 1 : -1);
    const terms: Term[] = [...factors]
      .filter(([, factor]) => factor !== 0)
      .map(([variable, factor]) => ({ variable, factor }));
    // The numbers on the other side, with the signs the things take.
    const [l, r] = [sum(numbers.left), sum(numbers.right)];
    const total = tilt === "left" ? l - r : r - l;
    if (terms.length === 0) {
      if (tilt === "level" ? total === 0 : total > 0) continue;
      return undefined;
    }
    constraints.push({
      kind: "linear",
      terms,
      relation: tilt === "level" ? "equal" : "less",
      total,
    });
  }
  const every: readonly Bounds[] = ids.map(() => [1, top]);
  // Past the hundreds a search over two rows that share a shape would pass the core's limit.
  if (boxAnswers(scene) && top > commonRowNumber) {
    constraints.push(...reducedOf(constraints, ids.length));
  }
  const bounds = boxAnswers(scene) ? boundsOf(constraints, ids.length, top) : every;
  // Where the rows leave a thing no weight, the core has none to give and finds none that fit.
  const domains = ids.map((_, at) => {
    const [low, high] = bounds?.[at] ?? [1, 0];
    return Array.from({ length: high - low + 1 }, (_, i) => low + i);
  });
  return { domains, constraints };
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

/** How many of the thing counted a goal of a count asks, and weights that fit the balances and show it. */
export interface Counted {
  readonly count: number;
  readonly weights: Solution;
}

/**
 * Whether things weigh nothing together, by their factors, whatever weights fit the balances: the
 * level balances, added and taken away by some fractions, give those factors. Weights fit already,
 * and a little more or less of each keeps a tipped balance tipped, so nothing but the level
 * balances holds the factors to 0, and no top of the weights tells it.
 */
function follows(problem: Problem, factors: ReadonlyMap<number, number>): boolean {
  const zero = fraction(0);
  const things = problem.domains.length;
  const rowOf = (of: ReadonlyMap<number, number>): Fraction[] =>
    Array.from({ length: things }, (_, i) => fraction(of.get(i) ?? 0));
  const isZero = (value: Fraction) => compare(value, zero) === 0;
  const lead = (row: readonly Fraction[]) => row.findIndex((value) => !isZero(value));
  const basis: Fraction[][] = [];
  const reduced = (row: Fraction[]): Fraction[] =>
    basis.reduce((left, by) => {
      const at = lead(by);
      const times = divide(left[at] as Fraction, by[at] as Fraction);
      return left.map((value, i) => subtract(value, multiply(times, by[i] as Fraction)));
    }, row);
  for (const constraint of problem.constraints) {
    if (constraint.kind !== "linear" || constraint.relation !== "equal") continue;
    const row = reduced(rowOf(new Map(constraint.terms.map((t) => [t.variable, t.factor]))));
    if (lead(row) >= 0) basis.push(row);
  }
  return reduced(rowOf(factors)).every(isZero);
}

/**
 * How many of the thing counted weigh as much as the things asked, less those that stay beside it,
 * by the balances alone, or why they do not tell: the count one set of weights gives, whole, and every other that fits too.
 */
export function countedOf(scene: Scene): Counted | Refusal {
  const untold: Refusal = {
    path: "/goal",
    message: "balances that give one count, a whole number",
  };
  const goal = scene.goal;
  const problem = problemOf(scene);
  if (goal === null || !("count" in goal) || problem === undefined) return untold;
  const ids = [...scene.things.keys()];
  const found = solve(problem, constraintsLimit);
  const weights = "undecided" in found ? undefined : found.solutions[0];
  if (weights === undefined) return untold;
  const at = ids.indexOf(goal.count);
  const swapped = swappedOf(goal);
  const total = swapped.reduce(
    (sum, item) => sum + item.count * (weights[ids.indexOf(item.thing)] as number),
    0,
  );
  const count = total / (weights[at] as number);
  if (!Number.isInteger(count)) return untold;
  const factors = new Map([[at, -count]]);
  for (const item of swapped) {
    const thing = ids.indexOf(item.thing);
    factors.set(thing, (factors.get(thing) ?? 0) + item.count);
  }
  return follows(problem, factors) ? { count, weights } : untold;
}

/**
 * The answer of a scene's goal, null for a scene with none or whose answer moves reach, or why the
 * scene is refused: at /balances, balances no weights from 1 to the scene's top fit, or that the
 * core does not decide within its limit, with a goal or without; at /goal, a goal whose steps tell
 * nothing and whose weights never answer apart, things asked whose number the weights that fit
 * leave open or that come, with the numbers beside them, past what a pan holds, or a search past
 * the core's limit.
 */
export function answerOf(
  scene: Scene,
  which: Extreme | null,
  asked?: readonly Item[],
): Answer | Refusal | null {
  const common = topOf(scene);
  let problem = problemOf(scene, common);
  if (problem === undefined) {
    return {
      path: "/balances",
      message:
        "balances that some weights fit: one tips with the same things on both pans, or is level with them beside unlike numbers",
    };
  }
  let work = 0;
  // The first solution with the constraints more, within what is left of the core's one limit.
  const first = (more: readonly Constraint[], of: Problem): Solution | null | undefined => {
    const solved = solve(
      { domains: of.domains, constraints: [...of.constraints, ...more] },
      constraintsLimit - work,
    );
    work += solved.work;
    return "undecided" in solved ? undefined : (solved.solutions[0] ?? null);
  };
  const within = "balances the core of constraints decides within its limit of work";
  // Shapes the rows leave open cost the search their top each, so weights a pan's numbers reach are
  // looked for first, and larger ones where none of those fit.
  const rows = boxAnswers(scene);
  const near = rows ? problemOf(scene, maxNumber) : undefined;
  let any = near === undefined ? null : first([], near);
  if (any === null) any = first([], problem);
  // A shape that several others make may weigh more than any number the rows tell.
  const top = rows ? maxRowNumber : common;
  if (any === null && top > common) {
    problem = problemOf(scene, top) as Problem;
    any = first([], problem);
  }
  if (any === undefined) return { path: "/balances", message: within };
  if (any === null) {
    return { path: "/balances", message: `balances that some weights from 1 to ${top} fit` };
  }
  const fitting = problem;
  const ids = [...scene.things.keys()];
  if (asked !== undefined) {
    // The things asked weigh one number where no weights that fit weigh them less, nor more.
    const terms = asked.map((item) => ({
      variable: ids.indexOf(item.thing),
      factor: signOf(item) * item.count,
    }));
    const value = terms.reduce((sum, t) => sum + t.factor * (any[t.variable] as number), 0);
    // Rows beside a box that tell the things asked, one after another or all together, fix their
    // number, with no search for another.
    const factors = new Map<number, number>();
    for (const t of terms) factors.set(t.variable, (factors.get(t.variable) ?? 0) + t.factor);
    const read =
      scene.box.length > 0 &&
      (askedValueOf(scene, foundOf(scene)) !== undefined || follows(fitting, factors));
    const negated = terms.map((t) => ({ variable: t.variable, factor: -t.factor }));
    for (const [side, total] of read
      ? []
      : ([
          [terms, value],
          [negated, -value],
        ] as const)) {
      const other = first([{ kind: "linear", terms: side, relation: "less", total }], fitting);
      if (other === undefined) return { path: "/goal", message: within };
      if (other !== null) {
        return { path: "/goal", message: "things asked that the balances give one number" };
      }
    }
    // A side holds numbers up to its most, so a "?" that comes to more is a number no move shows.
    const most = numberMostOf(scene);
    const beside = askedNumbersOf(scene.goal).reduce((sum, n) => sum + n, 0);
    if (value + beside > most || value + beside < 1) {
      return { path: "/goal", message: `things asked that come to 1 to ${most}` };
    }
    return null;
  }
  if (which === null) return null;
  const steps = stepsOf(scene);
  const told = toldBy(scene, steps, which);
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
    const solution = first(more, fitting);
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
