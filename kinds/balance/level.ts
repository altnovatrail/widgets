// The moves a learner makes on balances, as a task's solution does: take one thing off both pans —
// "Take one carrot off each pan" — or a number — "the heart and 2 make 9", 9 take away 2 —, put in a
// thing's place what weighs as much as it by another level balance — "On balance 1, put 5 apples in
// place of the melon", "put 4 in place of the square" —, and share both pans alike — "Share the 8
// strawberries between the 2 pineapples", "share 14 into two equal parts". Each keeps a level
// balance level and a tipped one as it tips, whatever the things weigh; a move after which it would
// not is refused. A number on a pan is a weight of its own, and a pan's numbers weigh as their sum.
// The goal of a count is a level balance with the things asked on one pan and only the thing counted
// on the other, or the pan of the "?" — the things asked, changed by the swaps — holding only the
// thing counted; the goal of a number is the same with only a number in place of the thing counted,
// and the things it asks may hold numbers beside them, as "a star + 5".
// The count or the number is its key, measured, which every such state shares, as the moves are
// sound.
//
// Where the scene supposes, a learner may also ask what a move that is not sound would do: some of a
// thing taken off one pan of a level balance, or put on it, which tips the balance. The balances
// stay as they are, the supposition beside them, until the next move lets it go.
import { isObject } from "../../cores/json.js";
import type { Played } from "../../cores/kind.js";
import { paramsOf } from "./chain.js";
import {
  askedNumbersOf,
  askedOf,
  countMostOf,
  type Item,
  maxCount,
  maxItems,
  maxNumber,
  type Scene,
  type Weighing,
} from "./scene.js";

/** A thing on a pan, so many of it, as a state writes it: its count always given. */
export type Held = { readonly thing: string; readonly count: number };

/** A pan's numbers as a state writes them: one, their sum, after the pan's things. */
export type Sum = { readonly number: number };

/** A pan as a state holds it: its things in the order of the scene's, then its numbers' sum. */
export type Pan = readonly (Held | Sum)[];

/** A balance's two pans as a state holds them. */
export type Pans = { readonly left: Pan; readonly right: Pan };

/** A pan's side. */
type Side = "left" | "right";

/** So many of a thing supposed taken off one pan of a balance, counted from 1, or put on it. */
export type Supposed =
  | {
      readonly take: string;
      readonly from: Side;
      readonly balance: number;
      readonly count: number;
    }
  | { readonly put: string; readonly on: Side; readonly balance: number; readonly count: number };

/**
 * The balances as the learner's moves leave them, in the scene's order, their tilts the scene's;
 * where the goal asks a count or a number, the pan of the "?", the things asked as the swaps leave
 * them; and where the scene supposes, what is supposed, or null.
 */
export type Weighed = {
  readonly balances: readonly Pans[];
  readonly asked?: Pan;
  readonly supposed?: Supposed | null;
};

/** Where a swap lays what it puts in a thing's place: a balance counted from 1, or the "?". */
export type Target = number | "?";

/**
 * A move on the balances: one of a thing, or as many as count says, off both pans of a balance, or
 * a number, the whole of one pan's numbers, off both; one of a thing on a balance, or on the "?",
 * put by the other pan of balance by, where it lies alone, once, and the pans are level; every
 * count and number on both pans of a balance shared by a whole number from 2; or some of a thing
 * supposed off one pan or put on it, one where count is left out.
 */
export type Weigh =
  | { readonly off: string | number; readonly balance: number; readonly count?: number }
  | { readonly swap: string; readonly balance: Target; readonly by: number }
  | { readonly share: number; readonly balance: number }
  | { readonly suppose: Supposed };

const isHeld = (item: Held | Sum): item is Held => "thing" in item;

/** What a pan's numbers come to, 0 where it holds none. */
const numberOn = (pan: Pan): number =>
  pan.reduce((sum, item) => (isHeld(item) ? sum : sum + item.number), 0);

const byCodeUnits = (a: string, b: string): number => Number(a > b) - Number(a < b);

/**
 * The scene's things as a pan lists them: by ID in UTF-16 order, since JSON gives the order of the
 * names of an object no meaning, so two equal scenes post equal states.
 */
const listed = (scene: Scene): string[] => [...scene.things.keys()].sort(byCodeUnits);

/**
 * A pan as a state writes it, whatever made it: each thing once, by ID, its counts
 * added, one of 0 left out; then the numbers as one, their sum, where it is above 0.
 */
function orderOf(scene: Scene): (pan: Pan) => Pan {
  const ids = listed(scene);
  return (pan) => {
    const counts = new Map<string, number>();
    for (const item of pan) {
      if (isHeld(item)) counts.set(item.thing, (counts.get(item.thing) ?? 0) + item.count);
    }
    const things = ids
      .filter((id) => (counts.get(id) ?? 0) > 0)
      .map((id) => ({ thing: id, count: counts.get(id) as number }));
    const number = numberOn(pan);
    return number > 0 ? [...things, { number }] : things;
  };
}

const laid = (items: readonly Item[], numbers: readonly number[] = []): Pan => [
  ...items.map((item) => ({ thing: item.thing, count: item.count })),
  ...numbers.map((number) => ({ number })),
];

/** The balances as the scene lays them, and the "?" where the goal asks a count or a number. */
export function startOf(scene: Scene): Weighed {
  const order = orderOf(scene);
  const balances = scene.balances.map((b) => ({
    left: order(laid(b.left, b.numbers.left)),
    right: order(laid(b.right, b.numbers.right)),
  }));
  const asked = askedOf(scene.goal);
  return {
    balances,
    ...(asked === undefined ? {} : { asked: order(laid(asked, askedNumbersOf(scene.goal))) }),
    ...(scene.suppose ? { supposed: null } : {}),
  };
}

/**
 * Whether a state is the scene's balances as moves may leave them: a pan of each balance, and of
 * the "?" where the goal asks a count or a number, 0 to maxItems things of the scene, each once, in
 * the order of their IDs, with a count from 1 to the scene's most, then at most one number, from 1 to maxNumber,
 * and never empty; and where the scene supposes, what those pans allow supposed, or null. A state
 * reported from outside the kind may be none, and then no move is played
 * from it and no goal is met.
 */
export function isWeighed(scene: Scene, state: unknown): state is Weighed {
  const ids = listed(scene);
  const most = countMostOf(scene);
  const pan = (value: unknown): boolean => {
    if (!Array.isArray(value) || value.length === 0) return false;
    const last: unknown = value.at(-1);
    const summed =
      isObject(last) &&
      Object.keys(last).length === 1 &&
      Number.isInteger(last.number) &&
      (last.number as number) >= 1 &&
      (last.number as number) <= maxNumber;
    const things = summed ? value.slice(0, -1) : value;
    return (
      things.length <= maxItems &&
      things.every(
        (item, i) =>
          isObject(item) &&
          Object.keys(item).length === 2 &&
          typeof item.thing === "string" &&
          scene.things.has(item.thing) &&
          // Each thing after the one before it by ID, so each once.
          (i === 0 || ids.indexOf(item.thing) > ids.indexOf((things[i - 1] as Held).thing)) &&
          Number.isInteger(item.count) &&
          (item.count as number) >= 1 &&
          (item.count as number) <= most,
      )
    );
  };
  if (!isObject(state) || !Array.isArray(state.balances)) return false;
  const asks = askedOf(scene.goal) !== undefined;
  return (
    Object.keys(state).length === 1 + Number(asks) + Number(scene.suppose) &&
    (!asks || pan(state.asked)) &&
    state.balances.length === scene.balances.length &&
    state.balances.every(
      (b: unknown) => isObject(b) && Object.keys(b).length === 2 && pan(b.left) && pan(b.right),
    ) &&
    (!scene.suppose ||
      state.supposed === null ||
      (isObject(state.supposed) &&
        Object.hasOwn(state.supposed, "count") &&
        typeof supposing(scene, state.balances as Pans[], state.supposed) === "object"))
  );
}

const countOn = (pan: Pan, thing: string): number =>
  pan.find((item): item is Held => isHeld(item) && item.thing === thing)?.count ?? 0;

/** Whether a pan keeps within a scene's bounds: maxItems things, its most of each, maxNumber. */
const within = (scene: Scene, pan: Pan): boolean =>
  pan.filter(isHeld).length <= maxItems &&
  pan.every((item) => !isHeld(item) || item.count <= countMostOf(scene)) &&
  numberOn(pan) <= maxNumber;

/**
 * What a move or a state supposes on the pans given, its count always written, or why it cannot be:
 * no such form, not-a-move; a balance the scene lacks, no-balance; one that is tipped already,
 * not-level; more of a thing taken than the pan holds, or a thing the scene lacks, no-thing; a pan
 * past its bounds with what is put, too-many.
 */
function supposing(scene: Scene, balances: readonly Pans[], given: unknown): Supposed | string {
  const { count = 1, ...rest } = isObject(given) ? given : {};
  const take = paramsOf(rest, ["take", "from", "balance"]);
  const put = paramsOf(rest, ["put", "on", "balance"]);
  const [thing, side, balance] =
    take === undefined ? [put?.put, put?.on, put?.balance] : [take.take, take.from, take.balance];
  if (
    typeof thing !== "string" ||
    (side !== "left" && side !== "right") ||
    !isCount(count) ||
    count < 1 ||
    count > maxCount
  ) {
    return "not-a-move";
  }
  const pans = isCount(balance) ? balances[balance - 1] : undefined;
  if (pans === undefined) return "no-balance";
  const at = balance as number;
  if (scene.balances[at - 1]?.tilt !== "level") return "not-level";
  if (take !== undefined) {
    return countOn(pans[side], thing) < count
      ? "no-thing"
      : { take: thing, from: side, balance: at, count };
  }
  if (!scene.things.has(thing)) return "no-thing";
  return within(scene, orderOf(scene)([...pans[side], { thing, count }]))
    ? { put: thing, on: side, balance: at, count }
    : "too-many";
}

/** Where a supposition tips its balance: toward the pan put on, or away from the one taken off. */
export const lowerOf = (supposed: Supposed): Side => {
  if ("put" in supposed) return supposed.on;
  return supposed.from === "left" ? "right" : "left";
};

/** What lies on the other pan of a level balance, where a thing lies alone, once, on one. */
function weighsAs(scene: Scene, state: Weighed, by: number, thing: string): Pan | null {
  const pans = state.balances[by - 1];
  if (pans === undefined || scene.balances[by - 1]?.tilt !== "level") return null;
  const alone = (pan: Pan) => {
    const [item] = pan;
    return pan.length === 1 && item !== undefined && isHeld(item) && item.thing === thing
      ? item.count === 1
      : false;
  };
  if (alone(pans.left)) return pans.right;
  if (alone(pans.right)) return pans.left;
  return null;
}

type Done = Played<Weighed>;

function off(scene: Scene, state: Weighed, thing: string, at: number, count: number): Done {
  const pans = state.balances[at - 1] as Pans;
  const [l, r] = [countOn(pans.left, thing), countOn(pans.right, thing)];
  if (l === 0 && r === 0) return { ok: false, reason: "no-thing" };
  if (l < count || r < count) return { ok: false, reason: "not-level" };
  const order = orderOf(scene);
  const left = order([...pans.left, { thing, count: -count }]);
  const right = order([...pans.right, { thing, count: -count }]);
  if (left.length === 0 || right.length === 0) return { ok: false, reason: "empty-pan" };
  return { ok: true, state: withBalance(scene, state, at, { left, right }) };
}

/** The number n off both pans: the whole of one pan's numbers, and as much of the other's. */
function offNumber(scene: Scene, state: Weighed, n: number, at: number): Done {
  const pans = state.balances[at - 1] as Pans;
  const [l, r] = [numberOn(pans.left), numberOn(pans.right)];
  if (l !== n && r !== n) return { ok: false, reason: "no-thing" };
  // The other pan holds no number, or less than n: the balance would not stay level.
  if (Math.min(l, r) < n) return { ok: false, reason: "not-level" };
  const order = orderOf(scene);
  const left = order([...pans.left, { number: -n }]);
  const right = order([...pans.right, { number: -n }]);
  if (left.length === 0 || right.length === 0) return { ok: false, reason: "empty-pan" };
  return { ok: true, state: withBalance(scene, state, at, { left, right }) };
}

const amounts = (pan: Pan): number[] =>
  pan.map((item) => (isHeld(item) ? item.count : item.number));

function share(scene: Scene, state: Weighed, n: number, at: number): Done {
  const pans = state.balances[at - 1] as Pans;
  if ([...amounts(pans.left), ...amounts(pans.right)].some((amount) => amount % n !== 0)) {
    return { ok: false, reason: "not-level" };
  }
  const part = (pan: Pan): Pan =>
    pan.map((item) =>
      isHeld(item) ? { ...item, count: item.count / n } : { number: item.number / n },
    );
  const shared = { left: part(pans.left), right: part(pans.right) };
  return { ok: true, state: withBalance(scene, state, at, shared) };
}

/** The pans a swap may lay on: a balance's two, or the "?" alone. */
const pansAt = (state: Weighed, at: Target): readonly Pan[] => {
  if (at === "?") return [state.asked ?? []];
  const pans = state.balances[at - 1] as Pans;
  return [pans.left, pans.right];
};

function swap(scene: Scene, state: Weighed, thing: string, at: Target, by: number): Done {
  if (at === by) return { ok: false, reason: "same-balance" };
  if (state.balances[by - 1] === undefined) return { ok: false, reason: "no-balance" };
  const sides = pansAt(state, at).filter((pan) => countOn(pan, thing) > 0);
  const [side] = sides;
  if (side === undefined) return { ok: false, reason: "no-thing" };
  if (scene.fixed && at !== "?") return { ok: false, reason: "balances-stay" };
  if (sides.length > 1) return { ok: false, reason: "on-both-pans" };
  const weighed = weighsAs(scene, state, by, thing);
  if (weighed === null) return { ok: false, reason: "not-level" };
  const put = orderOf(scene)([...side, { thing, count: -1 }, ...weighed]);
  if (!within(scene, put)) return { ok: false, reason: "too-many" };
  if (at === "?") return { ok: true, state: { ...state, asked: put } };
  const pans = state.balances[at - 1] as Pans;
  const changed =
    side === pans.left ? { left: put, right: pans.right } : { left: pans.left, right: put };
  return { ok: true, state: withBalance(scene, state, at, changed) };
}

function withBalance(scene: Scene, state: Weighed, at: number, pans: Pans): Weighed {
  const order = orderOf(scene);
  const balances = state.balances.map((b, i) =>
    i === at - 1 ? { left: order(pans.left), right: order(pans.right) } : b,
  );
  return { ...state, balances };
}

const isCount = (n: unknown): n is number => typeof n === "number" && Number.isInteger(n);

/**
 * A move on the balances by the scene's rules. It refuses what is no such move, not-a-move; a move
 * the scene does not allow, op-not-in-scene; a balance it lacks, or the "?" for any move but a swap
 * or where no count or number is asked, no-balance; a thing on no pan the move names, or a number
 * that is neither pan's numbers whole, no-thing; a swap of a thing on both pans, on-both-pans,
 * which comes off both first; a swap by its own balance, same-balance; a swap on a balance where
 * they stay as laid, balances-stay; a move after which the balance would not be level, not-level —
 * a thing off one pan alone, or more of it than a pan holds, a number off a pan whose numbers come
 * to less, a share that leaves a part, a swap by a balance that does not weigh the thing alone,
 * once, level; a thing or a number off both pans that leaves one empty, empty-pan; a swap past a
 * pan's bounds, too-many; and any move from a state that is no balances of the scene, not-a-state.
 * A supposition refuses as supposing says, and any other move lets one go.
 */
export function weigh(scene: Scene, state: unknown, move: unknown): Done {
  if (!isObject(move)) return { ok: false, reason: "not-a-move" };
  const guess = paramsOf(move, ["suppose"]);
  if (guess !== undefined) {
    if (!scene.suppose) return { ok: false, reason: "op-not-in-scene" };
    if (!isWeighed(scene, state)) return { ok: false, reason: "not-a-state" };
    const supposed = supposing(scene, state.balances, guess.suppose);
    return typeof supposed === "string"
      ? { ok: false, reason: supposed }
      : { ok: true, state: { ...state, supposed } };
  }
  const names = Object.keys(move)
    .sort((a, b) => Number(a > b) - Number(a < b))
    .join(",");
  const taken = move.off;
  const count = move.count;
  const offs =
    (names === "balance,off" &&
      (typeof taken === "string" || (isCount(taken) && taken >= 1 && taken <= maxNumber))) ||
    (names === "balance,count,off" &&
      typeof taken === "string" &&
      isCount(count) &&
      count >= 1 &&
      count <= maxCount);
  const name: Weighing | undefined = offs
    ? "off"
    : names === "balance,by,swap" && typeof move.swap === "string" && isCount(move.by)
      ? "swap"
      : names === "balance,share" &&
          isCount(move.share) &&
          move.share >= 2 &&
          move.share <= maxCount
        ? "share"
        : undefined;
  if (name === undefined) return { ok: false, reason: "not-a-move" };
  if (!scene.moves.includes(name)) return { ok: false, reason: "op-not-in-scene" };
  if (!isWeighed(scene, state)) return { ok: false, reason: "not-a-state" };
  const at = move.balance;
  const onAsked = at === "?" && name === "swap" && state.asked !== undefined;
  if (!onAsked && !(isCount(at) && state.balances[at - 1] !== undefined)) {
    return { ok: false, reason: "no-balance" };
  }
  const played = (): Done => {
    if (name === "off") {
      return typeof taken === "number"
        ? offNumber(scene, state, taken, at as number)
        : off(scene, state, taken as string, at as number, isCount(count) ? count : 1);
    }
    if (name === "share") return share(scene, state, move.share as number, at as number);
    return swap(scene, state, move.swap as string, at as Target, move.by as number);
  };
  const done = played();
  return done.ok && scene.suppose ? { ok: true, state: { ...done.state, supposed: null } } : done;
}

/**
 * Every move worth trying from a state, in a fixed order, which a proof's path follows: on each
 * balance, each thing off both pans in the scene's order of things, then the smaller pan's numbers
 * off both; each swap, by the balance that weighs the thing, then the balance it lays on and the
 * "?" last; each share, by balance and from 2 up. A thing off one pan alone, a number off a pan
 * whose numbers come to less, a swap by a balance that does not weigh it alone and a share that
 * leaves a part are not listed; a move that would empty a pan or pass a pan's bounds is, and
 * refused. A thing comes off one by one, as many at once a shorter way to a state the list reaches.
 * Last, where the scene supposes, on each level balance and pan every count of a thing it holds
 * taken, then every count put that the other pan holds.
 */
export function weighsFrom(scene: Scene, state: unknown): Weigh[] {
  const ids = [...scene.things.keys()];
  const moves: Weigh[] = [];
  if (!isWeighed(scene, state)) return moves;
  const counted = state.balances.map((_, i) => i + 1);
  if (scene.moves.includes("off")) {
    for (const at of counted) {
      const { left, right } = state.balances[at - 1] as Pans;
      for (const id of ids) {
        if (countOn(left, id) > 0 && countOn(right, id) > 0) moves.push({ off: id, balance: at });
      }
      const [l, r] = [numberOn(left), numberOn(right)];
      if (l > 0 && r > 0) moves.push({ off: Math.min(l, r), balance: at });
    }
  }
  if (scene.moves.includes("swap")) {
    const targets: Target[] = [
      ...(scene.fixed ? [] : counted),
      ...(state.asked === undefined ? [] : (["?"] as const)),
    ];
    for (const by of counted) {
      for (const id of ids) {
        if (weighsAs(scene, state, by, id) === null) continue;
        for (const at of targets) {
          const on = pansAt(state, at).filter((pan) => countOn(pan, id) > 0).length;
          if (at !== by && on === 1) moves.push({ swap: id, balance: at, by });
        }
      }
    }
  }
  if (scene.moves.includes("share")) {
    for (const at of counted) {
      const { left, right } = state.balances[at - 1] as Pans;
      const all = [...amounts(left), ...amounts(right)];
      for (let n = 2; n <= maxCount; n += 1) {
        if (all.every((amount) => amount % n === 0)) moves.push({ share: n, balance: at });
      }
    }
  }
  if (scene.suppose) moves.push(...suppositionsFrom(scene, state));
  return moves;
}

function suppositionsFrom(scene: Scene, state: Weighed): Weigh[] {
  const upTo = (pan: Pan): Held[] =>
    pan
      .filter(isHeld)
      .flatMap(({ thing, count }) =>
        Array.from({ length: count }, (_, i) => ({ thing, count: i + 1 })),
      );
  return state.balances
    .flatMap((pans, i): Supposed[] => {
      const balance = i + 1;
      return (["left", "right"] as const).flatMap((side): Supposed[] => [
        ...upTo(pans[side]).map(({ thing, count }) => ({
          take: thing,
          from: side,
          balance,
          count,
        })),
        ...upTo(pans[side === "left" ? "right" : "left"]).map(({ thing, count }) => ({
          put: thing,
          on: side,
          balance,
          count,
        })),
      ]);
    })
    .filter((supposed) => typeof supposing(scene, state.balances, supposed) === "object")
    .map((suppose) => ({ suppose }));
}

/**
 * The measure of the goal where the state shows it: how many of the thing counted weigh as much as
 * the things asked, or the number they stand for — the "?" holding only the thing counted, or only
 * a number, or a level balance with the things asked, and the numbers beside them, on one pan and
 * only that on the other; where the goal is a step on the way, the "?" holding the things that stay
 * and only the thing counted beside them; undefined where it shows none.
 */
export function measureOf(scene: Scene, state: unknown): number | undefined {
  const goal = scene.goal;
  const asked = askedOf(goal);
  if (goal === null || asked === undefined || !isWeighed(scene, state)) return undefined;
  const counted = "count" in goal ? goal.count : undefined;
  // What a pan holding only what the goal measures weighs: so many of the thing counted, or a number.
  const only = (pan: Pan | undefined): number | undefined => {
    const item = pan?.length === 1 ? pan[0] : undefined;
    if (item === undefined) return undefined;
    if (counted === undefined) return isHeld(item) ? undefined : item.number;
    return isHeld(item) && item.thing === counted ? item.count : undefined;
  };
  if ("count" in goal && goal.beside !== undefined) {
    // A step on the way: those things still on the "?", and beside them only what is counted.
    const stay = new Map(goal.beside.map((item) => [item.thing, item.count]));
    const pan = state.asked ?? [];
    if (![...stay].every(([thing, count]) => countOn(pan, thing) === count)) return undefined;
    return only(pan.filter((item) => !(isHeld(item) && stay.has(item.thing))));
  }
  const onAsked = only(state.asked);
  if (onAsked !== undefined) return onAsked;
  const as = orderOf(scene)(laid(asked, askedNumbersOf(goal)));
  const same = (pan: Pan) =>
    pan.length === as.length &&
    pan.every((item, i) => {
      const other = as[i] as Held | Sum;
      return isHeld(item)
        ? isHeld(other) && item.thing === other.thing && item.count === other.count
        : !isHeld(other) && item.number === other.number;
    });
  for (const [i, pans] of state.balances.entries()) {
    if (scene.balances[i]?.tilt !== "level") continue;
    if (same(pans.left) && only(pans.right) !== undefined) return only(pans.right);
    if (same(pans.right) && only(pans.left) !== undefined) return only(pans.left);
  }
  return undefined;
}
