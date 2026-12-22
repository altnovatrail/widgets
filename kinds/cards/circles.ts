// Two circles of the kind cards: the part each card of the circles' group lies in, by its signs;
// what the scene refuses of them once the cards are laid; the numbers a state fills in the parts
// and the circles' totals; the circles a way a fork supposes leaves off their totals; and the goal
// of the count in some parts, found on the core of constraints — a part's count a variable, each
// total given a sum of the parts it holds —, so that the middle follows from the totals as a child
// finds it, or the givens leave it open.
import { constraintsLimit, derive, type Problem, solve, tell } from "../../cores/constraints.js";
import { isObject, pointer } from "../../cores/json.js";
import { canonicalKey } from "../../cores/key.js";
import type { Json, SceneError } from "../../cores/kind.js";
import { holds } from "./counts.js";
import {
  type Card,
  type Circles,
  circleIds,
  type Goal,
  maxCount,
  maxInRegion,
  type RegionId,
  regionIds,
  regionIn,
  type Scene,
  type Total,
  type Way,
} from "./scene.js";

/** The goal of the count in parts of two circles. */
export type RegionsGoal = Extract<Goal, { readonly regions: readonly RegionId[] }>;

/** Whether a goal is one of the count in parts of two circles. */
export const isRegionsGoal = (goal: Goal | null): goal is RegionsGoal =>
  goal !== null && "regions" in goal;

/** The parts the circles have, in their order: the part outside only where a box is round them. */
export const partsOf = (circles: Circles): readonly RegionId[] =>
  regionIds.filter((id) => id !== "out" || circles.outside !== null);

/** The part a card lies in: inside each circle whose condition its signs meet, and in no other. */
export function regionOf(circles: Circles, card: Pick<Card, "signs">): RegionId {
  const [a, b] = circles.sets.map((set) => holds(card, set.of));
  return a ? (b ? "in-1-2" : "in-1") : b ? "in-2" : "out";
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
 * What the circles refuse once their cards are laid: a card outside both with no box round them;
 * more cards in a part than a phone's part lays; a count written in a part that holds cards; a
 * slot to fill that holds cards, a count or a total already; a part a tap both chooses and fills;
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
      message: `a card outside both circles, ${outside[0]?.id}, needs the box round them`,
    });
  }
  for (const [at, cards] of laid) {
    if (cards.length > maxInRegion) {
      errors.push({
        path: "/circles/cards",
        message: `at most ${maxInRegion} cards in a part, not ${cards.length} in ${at}`,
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
    const set = slot === "circle-1" ? 0 : slot === "circle-2" ? 1 : null;
    if (set !== null) {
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

/** A total the parts supposed do not add up to: a circle's, or the box's, `outside`. */
export interface Broken {
  readonly id: "circle-1" | "circle-2" | "outside";
  /** What its parts hold together, and the total the scene gives it. */
  readonly holds: number;
  readonly total: number;
}

/**
 * The totals a way breaks: each circle, and the box round them, whose parts the scene and the way
 * tell together, and whose sum is not its total given. One with a part neither tells is not broken.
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
 * order, its count where the scene tells it, else any from 0 to 100; a sum for each total given, of
 * the parts inside its circle, or of every part for the box round them; and, where the goal adds
 * two parts or more, a variable more for their count together, equal to their sum.
 */
export function circlesProblem(
  scene: Pick<Scene, "groups" | "circles">,
  goal: RegionsGoal,
): { readonly problem: Problem; readonly asked: number; readonly parts: readonly RegionId[] } {
  const circles = scene.circles as Circles;
  const parts = partsOf(circles);
  const known = knownCounts(scene);
  const any = Array.from({ length: maxCount + 1 }, (_, n) => n);
  const domains: number[][] = parts.map((at) => {
    const n = known.get(at);
    return n === null || n === undefined ? any : [n];
  });
  const constraints: Problem["constraints"][number][] = [];
  circles.sets.forEach((set, i) => {
    if (typeof set.total !== "number") return;
    const inside = parts.flatMap((at, v) => (regionIn[at][i] ? [v] : []));
    constraints.push({ kind: "sum", variables: inside, total: set.total });
  });
  const whole = circles.outside?.total;
  if (typeof whole === "number") {
    constraints.push({ kind: "sum", variables: parts.map((_, v) => v), total: whole });
  }
  const added = goal.regions.map((at) => parts.indexOf(at));
  if (added.length === 1) {
    return { problem: { domains, constraints }, asked: added[0] as number, parts };
  }
  const asked = domains.length;
  domains.push(Array.from({ length: maxCount * added.length + 1 }, (_, n) => n));
  constraints.push({
    kind: "linear",
    terms: [{ variable: asked, factor: 1 }, ...added.map((variable) => ({ variable, factor: -1 }))],
    relation: "equal",
    total: 0,
  });
  return { problem: { domains, constraints }, asked, parts };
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
  const { problem, asked, parts } = circlesProblem(scene, goal);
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
