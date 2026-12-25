// The circles of the kind cards, two or three: the part each card of the circles' group lies in, by
// its signs; what the scene refuses of them once the cards are laid; the numbers a state fills in
// the parts and the circles' totals; the totals a way a fork supposes does not add up to; and the
// goal of the count in some parts, found on the core of constraints — a part's count a variable,
// each total told a sum of the parts it holds —, so that the middle follows from the totals as a
// child finds it, or the givens leave it open.
import {
  type Constraint,
  constraintsLimit,
  derive,
  type Problem,
  solve,
  type Term,
  tell,
} from "../../cores/constraints.js";
import { isObject, pointer } from "../../cores/json.js";
import { canonicalKey } from "../../cores/key.js";
import type { Json, SceneError } from "../../cores/kind.js";
import { reducedOf } from "../balance/reduced.js";
import { holds } from "./counts.js";
import {
  type Card,
  type CircleId,
  type Circles,
  circleIds,
  commonCount,
  type Goal,
  maxInRegion,
  maxInThree,
  type RegionId,
  regionIn,
  regionsOf,
  type Scene,
  type Total,
  totalId,
  type Way,
} from "./scene.js";

/** The goal of the count in parts of the circles. */
export type RegionsGoal = Extract<Goal, { readonly regions: readonly RegionId[] }>;

/** Whether a goal is one of the count in parts of the circles. */
export const isRegionsGoal = (goal: Goal | null): goal is RegionsGoal =>
  goal !== null && "regions" in goal;

/** The parts the circles have, in their order: the part outside only where a box is round them. */
export const partsOf = (circles: Circles): readonly RegionId[] =>
  regionsOf(circles.sets.length, circles.outside !== null);

/** The part a card lies in: inside each circle whose condition its signs meet, and in no other. */
export function regionOf(circles: Circles, card: Pick<Card, "signs">): RegionId {
  const within = circles.sets.map((set) => holds(card, set.of));
  const parts = regionsOf(circles.sets.length, true);
  return parts.find((at) => within.every((is, i) => regionIn[at][i] === is)) as RegionId;
}

/** The most cards a part of the circles holds, as many as a phone's part lays. */
export function mostIn(circles: Pick<Circles, "sets">, at: RegionId): number {
  if (circles.sets.length === 2) return maxInRegion;
  return regionIn[at].filter(Boolean).length > 1 ? maxInThree.shared : maxInThree.alone;
}

/** The cards of the circles' group in each part they lie in, in the scene's order. */
export function laidIn(scene: Pick<Scene, "groups" | "circles">): ReadonlyMap<RegionId, Card[]> {
  const laid = new Map<RegionId, Card[]>();
  const circles = scene.circles;
  const group = scene.groups.find((g) => g.id === circles?.cards);
  if (circles === null || group === undefined) return laid;
  for (const card of group.cards) {
    const at = regionOf(circles, card);
    laid.set(at, [...(laid.get(at) ?? []), card]);
  }
  return laid;
}

/**
 * What the circles refuse once their cards are laid: a card outside them all with no box round
 * them; more cards in a part than a phone's part lays; a count written in a part that holds cards;
 * a slot to fill that holds cards, a count or a total already; a part a tap both chooses and fills;
 * and a part supposed that holds cards, a count or a slot.
 */
export function circlesErrors(scene: Scene): SceneError[] {
  const circles = scene.circles;
  if (circles === null) return [];
  const errors: SceneError[] = [];
  const laid = laidIn(scene);
  const outside = laid.get("out") ?? [];
  if (circles.outside === null && outside.length > 0) {
    errors.push({
      path: "/circles/cards",
      message: `a card outside ${circles.sets.length === 2 ? "both" : "all three"} circles, ${outside[0]?.id}, needs the box round them`,
    });
  }
  for (const [at, cards] of laid) {
    const most = mostIn(circles, at);
    if (cards.length > most) {
      errors.push({
        path: "/circles/cards",
        message: `at most ${most} cards in a part, not ${cards.length} in ${at}`,
      });
    }
    if (circles.regions.has(at)) {
      errors.push({
        path: pointer("/circles/regions", at),
        message: "nothing written in a part that holds cards",
      });
    }
  }
  circles.fill?.at.forEach((slot, i) => {
    const path = pointer(pointer("/circles/fill", "at"), i);
    const set = (circleIds as readonly string[]).indexOf(slot);
    if (set !== -1) {
      if (typeof circles.sets[set]?.total === "number") {
        errors.push({ path, message: "a circle whose total is not written" });
      }
      return;
    }
    const region = slot as RegionId;
    if (laid.has(region) || typeof circles.regions.get(region) === "number") {
      errors.push({ path, message: "a part that holds no cards and no count" });
    } else if (scene.choose?.regions === true) {
      errors.push({ path, message: "a part a tap fills or chooses, not both" });
    }
  });
  circles.suppose.forEach((way, i) => {
    for (const at of Object.keys(way) as RegionId[]) {
      const told = laid.has(at) || typeof circles.regions.get(at) === "number";
      if (told || circles.fill?.at.includes(at) === true) {
        errors.push({
          path: pointer(pointer("/circles/suppose", i), at),
          message: "a part that holds no cards, no count and no slot",
        });
      }
    }
  });
  return errors;
}

/**
 * The way of the scene a value names, whatever the order of its members: a move's, or a state's
 * supposition; none where it names no way of the scene.
 */
export function wayOf(circles: Circles | null, value: unknown): Way | null {
  if (circles === null || !isObject(value)) return null;
  let key: string;
  try {
    key = canonicalKey(value as Json);
  } catch {
    return null;
  }
  return circles.suppose.find((way) => canonicalKey(way as Json) === key) ?? null;
}

/** A total the parts supposed do not add up to: a circle's, some parts' together, or the box's, `outside`. */
export interface Broken {
  readonly id: CircleId | `total-${number}` | "outside";
  /** What its parts hold together, and the total the scene gives it. */
  readonly holds: number;
  readonly total: number;
}

/**
 * The totals a way breaks: each circle, the parts a total adds, and the box round them, whose parts
 * the scene and the way tell together, and whose sum is not its total given. One with a part
 * neither tells is not broken.
 */
export function brokenBy(scene: Pick<Scene, "groups" | "circles">, way: Way | null): Broken[] {
  const circles = scene.circles;
  if (circles === null || way === null) return [];
  const known = knownCounts(scene);
  const parts = partsOf(circles);
  const off = (id: Broken["id"], total: Total | undefined, of: readonly RegionId[]): Broken[] => {
    if (typeof total !== "number") return [];
    let holds = 0;
    for (const at of of) {
      const n = way[at] ?? known.get(at) ?? null;
      if (n === null) return [];
      holds += n;
    }
    return holds === total ? [] : [{ id, holds, total }];
  };
  return [
    ...circles.sets.flatMap((set, i) =>
      off(
        circleIds[i] as Broken["id"],
        set.total,
        parts.filter((at) => regionIn[at][i]),
      ),
    ),
    ...circles.totals.flatMap((t, i) => off(totalId(i), t.total, t.regions)),
    ...off("outside", circles.outside?.total, parts),
  ];
}

/**
 * Each part's count where the scene tells it — its cards, or the count written in it; none where
 * the circles lay a group's cards and the part holds none, nothing written and no slot — else null.
 */
export function knownCounts(
  scene: Pick<Scene, "groups" | "circles">,
): Map<RegionId, number | null> {
  const counts = new Map<RegionId, number | null>();
  const circles = scene.circles;
  if (circles === null) return counts;
  const laid = laidIn(scene);
  const slots = circles.fill?.at ?? [];
  for (const at of partsOf(circles)) {
    const written = circles.regions.get(at);
    const cards = laid.get(at);
    const empty = circles.cards !== null && written === undefined && !slots.includes(at);
    counts.set(
      at,
      cards !== undefined ? cards.length : typeof written === "number" ? written : empty ? 0 : null,
    );
  }
  return counts;
}

/**
 * The problem of the core of constraints the circles make: a variable for each part, in their
 * order, its count where the scene tells it, else any from 0 to 100, or to the greatest number told
 * where one is more; a sum for each total told, of the parts inside its circle, of the parts it
 * adds, or of every part for the box round them; and, where the goal adds two parts or more, a
 * variable more for their count together, equal to their sum. Three circles, totals of parts and
 * counts past 100 take the sums solved for each other too, and no count the sums leave no room
 * for: a search over the parts they share would pass the core's limit.
 */
export function circlesProblem(
  scene: Pick<Scene, "groups" | "circles">,
  goal: RegionsGoal,
): {
  readonly problem: Problem;
  readonly asked: number;
  readonly parts: readonly RegionId[];
  /** Whether the sums are solved for each other and the counts they leave no room for taken off. */
  readonly eased: boolean;
} {
  const circles = scene.circles as Circles;
  const parts = partsOf(circles);
  const known = knownCounts(scene);
  const told: { readonly variables: readonly number[]; readonly total: number }[] = [];
  const tell = (total: Total | undefined, of: (at: RegionId) => boolean) => {
    if (typeof total !== "number") return;
    told.push({ variables: parts.flatMap((at, v) => (of(at) ? [v] : [])), total });
  };
  circles.sets.forEach((set, i) => {
    tell(set.total, (at) => regionIn[at][i] === true);
  });
  for (const t of circles.totals) tell(t.total, (at) => t.regions.includes(at));
  tell(circles.outside?.total, () => true);
  const counts = [...known.values()].flatMap((n) => (n === null ? [] : [n]));
  const most = Math.max(commonCount, ...told.map(({ total }) => total), ...counts);
  const any = Array.from({ length: most + 1 }, (_, n) => n);
  const domains: number[][] = parts.map((at) => {
    const n = known.get(at);
    return n === null || n === undefined ? any : [n];
  });
  const constraints: Problem["constraints"][number][] = told.map((sum) => ({
    kind: "sum",
    ...sum,
  }));
  const added = goal.regions.map((at) => parts.indexOf(at));
  const linear = (terms: readonly Term[], total: number) =>
    ({ kind: "linear", terms, relation: "equal", total }) as const;
  const equations = told.map(({ variables, total }) =>
    linear(
      variables.map((variable) => ({ variable, factor: 1 })),
      total,
    ),
  );
  let asked = added[0] as number;
  if (added.length > 1) {
    asked = domains.length;
    domains.push(Array.from({ length: most * added.length + 1 }, (_, n) => n));
    const sum = linear(
      [{ variable: asked, factor: 1 }, ...added.map((variable) => ({ variable, factor: -1 }))],
      0,
    );
    constraints.push(sum);
    equations.push(sum);
  }
  if (circles.sets.length === 2 && circles.totals.length === 0 && most <= commonCount) {
    return { problem: { domains, constraints }, asked, parts, eased: false };
  }
  const solved = solvedBackward(equations, domains.length);
  return {
    problem: { domains: narrowed(domains, solved), constraints: [...constraints, ...solved] },
    asked,
    parts,
    eased: true,
  };
}

/** An equation of the core: its terms add up to its total. */
interface Equation {
  readonly kind: "linear";
  readonly terms: readonly Term[];
  readonly relation: "equal";
  readonly total: number;
}

const isEquation = (constraint: Constraint): constraint is Equation =>
  constraint.kind === "linear" && constraint.relation === "equal";

const equationsOf = (problem: Problem): readonly Equation[] =>
  problem.constraints.filter(isEquation);

/**
 * The equations solved for each other, a variable told by those before it: the core gives the
 * variables their values in their order, so what the first leave to the last needs no trying. A
 * variable the equations tell stands by itself.
 */
function solvedBackward(equations: readonly Equation[], variables: number): readonly Equation[] {
  const turned = (all: readonly Equation[]) =>
    all.map((equation) => ({
      ...equation,
      terms: equation.terms.map((t) => ({ ...t, variable: variables - 1 - t.variable })),
    }));
  return turned(reducedOf(turned(equations), variables).filter(isEquation));
}

/**
 * The domains with no value an equation leaves no room for, whatever the others take between their
 * least and their greatest, until none goes. A domain of no value is left as it was: the core finds
 * that no values agree.
 */
function narrowed(domains: Problem["domains"], equations: readonly Equation[]): number[][] {
  const kept = domains.map((domain) => [...domain]);
  const ends = (t: Term): readonly [number, number] => {
    const domain = kept[t.variable] as number[];
    const [a, b] = [(domain[0] as number) * t.factor, (domain.at(-1) as number) * t.factor];
    return a < b ? [a, b] : [b, a];
  };
  let less = true;
  while (less) {
    less = false;
    for (const { terms, total } of equations) {
      for (const t of terms) {
        const others = terms.filter((other) => other !== t).map(ends);
        const least = total - others.reduce((sum, [, most]) => sum + most, 0);
        const most = total - others.reduce((sum, [low]) => sum + low, 0);
        const domain = kept[t.variable] as number[];
        const next = domain.filter((n) => n * t.factor >= least && n * t.factor <= most);
        if (next.length > 0 && next.length < domain.length) {
          kept[t.variable] = next;
          less = true;
        }
      }
    }
  }
  return kept;
}

/** The answer of a goal of parts: its count, or two counts the givens leave open, and its witness. */
export type RegionsAnswer =
  | {
      readonly value: number;
      readonly witness: { readonly [member: string]: Json };
    }
  | { readonly untold: true; readonly witness: { readonly [member: string]: Json } }
  | { readonly refused: string };

/**
 * The count of the goal's parts together, as the core of constraints tells it from the givens: the
 * one count every way of filling the parts not told gives, with each part's count where every way
 * gives one, `{"regions": {"in-1": 6, "in-1-2": 5, …}}`, null where the ways differ; or, with a
 * bound, the least or the most of those counts, with the parts of a way that reaches it; or, with
 * no bound, two counts the ways give apart, "untold". Refused where no way agrees with the givens,
 * or the work passes the core's limit.
 */
export function circlesAnswer(
  scene: Pick<Scene, "groups" | "circles">,
  goal: RegionsGoal,
): RegionsAnswer {
  const { problem, asked, parts, eased } = circlesProblem(scene, goal);
  const regionsOf = (values: readonly (readonly number[])[]): Json =>
    Object.fromEntries(
      parts.map((at, v) => [at, values[v]?.length === 1 ? (values[v]?.[0] ?? null) : null]),
    );
  if (goal.bound !== null) {
    const solved = solve(problem, constraintsLimit, true);
    if ("undecided" in solved) return { refused: "a goal of parts past the limit of work" };
    const [first, ...rest] = solved.solutions;
    if (first === undefined) return { refused: "givens that no count of the parts agrees with" };
    const pick = (a: readonly number[], b: readonly number[]) =>
      (
        goal.bound === "least"
          ? (b[asked] as number) < (a[asked] as number)
          : (b[asked] as number) > (a[asked] as number)
      )
        ? b
        : a;
    const best = rest.reduce((held, next) => pick(held, next), first);
    return {
      value: best[asked] as number,
      witness: { regions: regionsOf(best.map((n) => [n])), bound: goal.bound },
    };
  }
  if (eased) return askedOf(problem, asked, regionsOf);
  const told = tell(problem, { variable: asked }, constraintsLimit);
  if ("undecided" in told) return { refused: "a goal of parts past the limit of work" };
  if (told.outcome === "none") return { refused: "givens that no count of the parts agrees with" };
  if (told.outcome === "untold") {
    return {
      untold: true,
      witness: { counts: told.solutions.map((s) => s[asked] as number) },
    };
  }
  const derived = derive(problem, constraintsLimit);
  const regions = "undecided" in derived ? regionsOf([]) : regionsOf(derived.domains);
  return { value: told.value, witness: { regions } };
}

/**
 * The answer of an eased problem with no bound: a first way of filling the parts, and for the
 * count asked, then for each part, a way that gives it another count, by a search with that one
 * count taken off. The derivation by steps, which `tell` works out besides, tries every count of
 * the parts left open and would pass the limit where few are told.
 */
function askedOf(
  problem: Problem,
  asked: number,
  regionsOf: (values: readonly (readonly number[])[]) => Json,
): RegionsAnswer {
  let work = 0;
  const past: { readonly refused: string } = { refused: "a goal of parts past the limit of work" };
  const search = (domains: Problem["domains"]) => {
    if (work > constraintsLimit) return undefined;
    const solved = solve({ ...problem, domains }, constraintsLimit - work);
    work += solved.work;
    return "undecided" in solved ? undefined : (solved.solutions[0] ?? null);
  };
  const first = search(problem.domains);
  if (first === undefined) return past;
  if (first === null) return { refused: "givens that no count of the parts agrees with" };
  /** A way that gives a variable another count; null for none, undefined past the limit. */
  const another = (at: number) => {
    const domains = problem.domains.map((domain, v) =>
      v === at ? domain.filter((n) => n !== first[at]) : domain,
    );
    return domains[at]?.length === 0 ? null : search(narrowed(domains, equationsOf(problem)));
  };
  const other = another(asked);
  if (other === undefined) return past;
  if (other !== null) {
    return { untold: true, witness: { counts: [first[asked] as number, other[asked] as number] } };
  }
  // A part whose other counts pass the limit is not told, as one the ways leave open.
  const told = first.map((n, v) => (another(v) === null ? [n] : []));
  return { value: first[asked] as number, witness: { regions: regionsOf(told) } };
}

/** A circle's slot by its index, or a part, as the state fills it. */
export type Slot = string;

/**
 * The numbers a state fills, by the slot's ID, in the order of the slots: a state from outside the
 * kind may name a slot the scene does not fill or a number its box lacks, and the rules count no
 * such item.
 */
export function filledOf(circles: Circles | null, filled: unknown): ReadonlyMap<Slot, number> {
  const found = new Map<Slot, number>();
  const fill = circles?.fill;
  if (fill === null || fill === undefined || !isObject(filled)) return found;
  for (const slot of fill.at) {
    const n: unknown = Object.hasOwn(filled, slot) ? filled[slot] : undefined;
    if (typeof n === "number" && fill.numbers.includes(n)) found.set(slot, n);
  }
  return found;
}

/**
 * Whether a state answers a goal of parts by what it fills: every part the goal adds told — by its
 * cards, its count or the number filled in it —, one of them filled, each part filled the count the
 * givens tell of it where they tell one, `fixed`, the answer's witness, and their counts adding up
 * to the goal's answer.
 */
export function filledAnswer(
  scene: Pick<Scene, "groups" | "circles">,
  goal: RegionsGoal,
  filled: ReadonlyMap<Slot, number>,
  value: number,
  fixed: Json = null,
): boolean {
  const known = knownCounts(scene);
  const told = isObject(fixed) ? fixed : {};
  let sum = 0;
  let any = false;
  for (const at of goal.regions) {
    const n = filled.get(at) ?? known.get(at) ?? null;
    if (n === null) return false;
    const must = told[at];
    if (filled.has(at) && typeof must === "number" && must !== n) return false;
    any ||= filled.has(at);
    sum += n;
  }
  return any && sum === value;
}

/** Whether a tap can fill a part the goal adds: one of them is a slot, and every other is told. */
export function fillsGoal(scene: Pick<Scene, "groups" | "circles">, goal: RegionsGoal): boolean {
  const slots = scene.circles?.fill?.at ?? [];
  const known = knownCounts(scene);
  return (
    goal.regions.some((at) => slots.includes(at)) &&
    goal.regions.every((at) => slots.includes(at) || known.get(at) !== null)
  );
}
