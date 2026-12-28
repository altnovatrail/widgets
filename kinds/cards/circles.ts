// The circles of the kind cards, two or three: the part each card of the circles' group lies in, by
// its signs; what the scene refuses of them once the cards are laid; the numbers a state fills in
// the parts and the circles' totals; the totals a way a fork supposes does not add up to; and the
// goal of the count in some parts, worked out from the sums the totals told make of them,
// corners.ts, so that the middle follows from the totals as a child finds it, or the givens leave
// it open.
import { isObject, pointer } from "../../cores/json.js";
import { canonicalKey } from "../../cores/key.js";
import type { Json, SceneError } from "../../cores/kind.js";
import { boundOf, firstWay, PastLimit, type Spent, type Told } from "./corners.js";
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

/** The goal of how many are outside some circles, added up. */
export type MissesGoal = Extract<Goal, { readonly misses: readonly CircleId[] }>;

/** Whether a goal is one of how many are outside some circles. */
export const isMissesGoal = (goal: Goal | null): goal is MissesGoal =>
  goal !== null && "misses" in goal;

/** How many are outside a circle: the box's total less its own; 0 where a tap writes no such count. */
export function missOf(circles: Circles, at: CircleId): number {
  const own = circles.sets[circleIds.indexOf(at)]?.total;
  const all = circles.outside?.total;
  return typeof own === "number" && typeof all === "number" ? all - own : 0;
}

/**
 * The circles beside which a state has written how many are outside them, in their order: a state
 * from outside the kind may name a circle twice, or one the scene lacks, and the rules count no
 * such item.
 */
export function missedOf(circles: Circles | null, missed: unknown): readonly CircleId[] {
  if (circles === null || circles.miss === null || !Array.isArray(missed)) return [];
  return circleIds.slice(0, circles.sets.length).filter((id) => missed.includes(id));
}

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

/** The counts the givens leave open and the sums they stand in, as corners.ts takes them. */
interface Open {
  readonly parts: readonly RegionId[];
  /** Each part's count where the scene tells it, else null. */
  readonly known: ReadonlyMap<RegionId, number | null>;
  /** The parts not told that a total told adds, in their order: the counts of the sums. */
  readonly tied: readonly RegionId[];
  /** The parts not told that no total told adds: any count from none to `most`. */
  readonly loose: readonly RegionId[];
  readonly told: readonly Told[];
  /** The most a loose part is looked for: 100, or the greatest number told where one is more. */
  readonly most: number;
}

/**
 * What the circles leave open: a total for each told, of the parts inside its circle, of the parts
 * it adds, or of every part for the box round them, less the counts of its parts the scene tells.
 */
function openOf(scene: Pick<Scene, "groups" | "circles">): Open {
  const circles = scene.circles as Circles;
  const parts = partsOf(circles);
  const known = knownCounts(scene);
  const sums: { readonly of: readonly RegionId[]; readonly total: number }[] = [];
  const tell = (total: Total | undefined, of: (at: RegionId) => boolean) => {
    if (typeof total === "number") sums.push({ of: parts.filter(of), total });
  };
  circles.sets.forEach((set, i) => {
    tell(set.total, (at) => regionIn[at][i] === true);
  });
  for (const t of circles.totals) tell(t.total, (at) => t.regions.includes(at));
  tell(circles.outside?.total, () => true);
  const unknown = parts.filter((at) => (known.get(at) ?? null) === null);
  const tied = unknown.filter((at) => sums.some(({ of }) => of.includes(at)));
  const counts = [...known.values()].flatMap((n) => (n === null ? [] : [n]));
  return {
    parts,
    known,
    tied,
    loose: unknown.filter((at) => !tied.includes(at)),
    told: sums.map(({ of, total }) => ({
      of: of.flatMap((at) => (tied.includes(at) ? [tied.indexOf(at)] : [])),
      total: of.reduce((left, at) => left - (known.get(at) ?? 0), total),
    })),
    most: Math.max(commonCount, ...sums.map(({ total }) => total), ...counts),
  };
}

/** The answer of a goal of parts: its count, or two counts the givens leave open, and its witness. */
export type RegionsAnswer =
  | {
      readonly value: number;
      readonly witness: { readonly [member: string]: Json };
    }
  | { readonly untold: true; readonly witness: { readonly [member: string]: Json } }
  | { readonly refused: string };

const atOdds: RegionsAnswer = { refused: "givens that no count of the parts agrees with" };

/**
 * The count of the goal's parts together, worked out from the sums the givens tell, never by trying
 * the counts: the one count every way of filling the parts not told gives, with each part's count
 * where every way gives one, `{"regions": {"in-1": 6, "in-1-2": 5, …}}`, null where the ways
 * differ; or, with a bound, the least or the most of those counts, with the parts of a way that
 * reaches it, an example; or, with no bound, two counts the ways give apart, "untold". Refused
 * where no way agrees with the givens, or the work passes its limit.
 */
export function circlesAnswer(
  scene: Pick<Scene, "groups" | "circles">,
  goal: RegionsGoal,
): RegionsAnswer {
  try {
    const open = openOf(scene);
    return goal.bound === null ? toldOf(open, goal.regions) : boundedOf(open, goal, goal.bound);
  } catch (error) {
    if (error instanceof PastLimit) return { refused: "a goal of parts past the limit of work" };
    throw error;
  }
}

/** Each part's count, told by the scene or by a way of the open ones, a loose one by its own. */
const countsOf = (
  { known, tied }: Open,
  way: readonly number[],
  loose: (at: RegionId) => number,
): ((at: RegionId) => number) => {
  return (at) => known.get(at) ?? way[tied.indexOf(at)] ?? loose(at);
};

const together = (regions: readonly RegionId[], count: (at: RegionId) => number): number =>
  regions.reduce((sum, at) => sum + count(at), 0);

/** The least or the most of the goal's parts together, and the first way that reaches it. */
function boundedOf(open: Open, goal: RegionsGoal, bound: "least" | "most"): RegionsAnswer {
  const asked = goal.regions.flatMap((at) =>
    open.tied.includes(at) ? [open.tied.indexOf(at)] : [],
  );
  const found = boundOf(open.tied.length, open.told, asked, bound, { work: 0 });
  if (found === null) return atOdds;
  const count = countsOf(open, found.way, (at) =>
    bound === "most" && goal.regions.includes(at) ? open.most : 0,
  );
  return {
    value: together(goal.regions, count),
    witness: { regions: Object.fromEntries(open.parts.map((at) => [at, count(at)])), bound },
  };
}

/** Whether a way comes before another: the first count apart the less. */
const before = (a: readonly number[], b: readonly number[]): boolean => {
  const i = a.findIndex((n, k) => n !== b[k]);
  return i !== -1 && (a[i] as number) < (b[i] as number);
};

/** The one count of the parts asked and of each part every way gives alike, or two counts apart. */
function toldOf(open: Open, regions: readonly RegionId[]): RegionsAnswer {
  const { parts, known, tied, loose, told } = open;
  const spent: Spent = { work: 0 };
  const first = firstWay(tied.length, told, null, spent);
  if (first === null) return atOdds;
  const count = countsOf(open, first, () => 0);
  const value = together(regions, count);
  /** The ways that give some tied counts another sum than the first way does, the first of each side. */
  const others = (of: readonly number[]) => {
    const n = of.reduce((sum, i) => sum + (first[i] as number), 0);
    return (["at most", "at least"] as const).flatMap((is) => {
      const way = firstWay(
        tied.length,
        told,
        { of, is, n: is === "at most" ? n - 1 : n + 1 },
        spent,
      );
      return way === null ? [] : [way];
    });
  };
  const asked = regions.flatMap((at) => (tied.includes(at) ? [tied.indexOf(at)] : []));
  const apart = others(asked).map((way) => ({ way, count: countsOf(open, way, () => 0) }));
  const free = loose.filter((at) => regions.includes(at)).at(-1);
  // One more in a loose part asked is a way too, the first after the first one's own.
  if (free !== undefined)
    apart.push({ way: first, count: countsOf(open, first, (at) => (at === free ? 1 : 0)) });
  const counts = apart
    .map((one) => ({ ...one, all: parts.map(one.count) }))
    .sort((a, b) => (before(a.all, b.all) ? -1 : 1));
  const [other] = counts;
  if (other !== undefined) {
    return { untold: true, witness: { counts: [value, together(regions, other.count)] } };
  }
  const alike = (at: RegionId): boolean =>
    (known.get(at) ?? null) !== null ||
    (tied.includes(at) && others([tied.indexOf(at)]).length === 0);
  return {
    value,
    witness: {
      regions: Object.fromEntries(parts.map((at) => [at, alike(at) ? count(at) : null])),
    },
  };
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
 * cards, its count or the number filled in it —, one of them filled, their counts adding up to the
 * goal's answer, and every number filled one the givens let be: each part of the goal's the count
 * they tell of it where they tell one, `fixed`, the answer's witness; or, under a bound, whose
 * witness is one way of reaching it of many, all of them together a way or a part of one.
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
  return any && sum === value && (goal.bound === null || agrees(scene, filled));
}

/** Whether some way of filling the parts not told gives every slot filled its number. */
function agrees(
  scene: Pick<Scene, "groups" | "circles">,
  filled: ReadonlyMap<Slot, number>,
): boolean {
  const circles = scene.circles as Circles;
  const regions = new Map(circles.regions);
  for (const at of partsOf(circles)) {
    const n = filled.get(at);
    if (n !== undefined) regions.set(at, n);
  }
  const sets = circles.sets.map((set, i) => ({
    ...set,
    total: filled.get(circleIds[i] as string) ?? set.total,
  }));
  const all: RegionsGoal = { regions: partsOf(circles), bound: "least", among: [] };
  return "value" in circlesAnswer({ ...scene, circles: { ...circles, regions, sets } }, all);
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
