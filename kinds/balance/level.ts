// The moves a learner makes on balances, as a task's solution does: take one thing off both pans —
// "Take one carrot off each pan" —, put in a thing's place what weighs as much as it by another level
// balance — "On balance 1, put 5 apples in place of the melon" —, and share both pans alike — "Share
// the 8 strawberries between the 2 pineapples". Each keeps a level balance level and a tipped one as
// it tips, whatever the things weigh; a move after which it would not is refused. The goal of a
// count is a level balance with the things asked on one pan and only the thing counted on the other,
// or the pan of the "?" — the things asked, changed by the swaps — holding only the thing counted;
// the count is its key, measured, which every such state shares, as the moves are sound.
import { isObject } from "../../cores/json.js";
import type { Played } from "../../cores/kind.js";
import { type Item, maxCount, maxItems, type Scene, type Weighing } from "./scene.js";

/** A thing on a pan, so many of it, as a state writes it: its count always given. */
export type Held = { readonly thing: string; readonly count: number };

/** A balance's two pans as a state holds them, each in the order of the scene's things. */
export type Pans = { readonly left: readonly Held[]; readonly right: readonly Held[] };

/**
 * The balances as the learner's moves leave them, in the scene's order, their tilts the scene's;
 * and, where the goal asks a count, the pan of the "?", the things asked as the swaps leave them.
 */
export type Weighed = { readonly balances: readonly Pans[]; readonly asked?: readonly Held[] };

/** Where a swap lays what it puts in a thing's place: a balance counted from 1, or the "?". */
export type Target = number | "?";

/**
 * A move on the balances: one of a thing off both pans of a balance; one of a thing on a balance, or
 * on the "?", put by the other pan of balance by, where it lies alone, once, and the pans are level;
 * every count on both pans of a balance shared by a whole number from 2.
 */
export type Weigh =
  | { readonly off: string; readonly balance: number }
  | { readonly swap: string; readonly balance: Target; readonly by: number }
  | { readonly share: number; readonly balance: number };

/** The scene's things in their order, by ID, so that a pan keeps one order whatever made it. */
function orderOf(scene: Scene): (pan: readonly Held[]) => Held[] {
  const ids = [...scene.things.keys()];
  return (pan) => [...pan].sort((a, b) => ids.indexOf(a.thing) - ids.indexOf(b.thing));
}

const held = (pan: readonly Item[]): Held[] =>
  pan.map((item) => ({ thing: item.thing, count: item.count }));

/** The balances as the scene lays them, and the "?" where the goal asks a count. */
export function startOf(scene: Scene): Weighed {
  const order = orderOf(scene);
  const balances = scene.balances.map((b) => ({
    left: order(held(b.left)),
    right: order(held(b.right)),
  }));
  const goal = scene.goal;
  return goal !== null && "count" in goal
    ? { balances, asked: order(held(goal.as)) }
    : { balances };
}

/**
 * Whether a state is the scene's balances as moves may leave them: a pan of each balance, and of
 * the "?" where the goal asks a count, 1 to maxItems things of the scene, each once, in the scene's
 * order, with a count from 1 to maxCount. A state reported from outside the kind may be none, and
 * then no move is played from it and no goal is met.
 */
export function isWeighed(scene: Scene, state: unknown): state is Weighed {
  const ids = [...scene.things.keys()];
  const pan = (value: unknown): boolean =>
    Array.isArray(value) &&
    value.length >= 1 &&
    value.length <= maxItems &&
    value.every(
      (item, i) =>
        isObject(item) &&
        Object.keys(item).length === 2 &&
        typeof item.thing === "string" &&
        scene.things.has(item.thing) &&
        // Each thing after the one before it in the scene's order, so each once.
        (i === 0 || ids.indexOf(item.thing) > ids.indexOf((value[i - 1] as Held).thing)) &&
        Number.isInteger(item.count) &&
        (item.count as number) >= 1 &&
        (item.count as number) <= maxCount,
    );
  if (!isObject(state) || !Array.isArray(state.balances)) return false;
  const counts = scene.goal !== null && "count" in scene.goal;
  return (
    Object.keys(state).length === (counts ? 2 : 1) &&
    (!counts || pan(state.asked)) &&
    state.balances.length === scene.balances.length &&
    state.balances.every(
      (b: unknown) => isObject(b) && Object.keys(b).length === 2 && pan(b.left) && pan(b.right),
    )
  );
}

const countOn = (pan: readonly Held[], thing: string): number =>
  pan.find((item) => item.thing === thing)?.count ?? 0;

/** A pan with so many of a thing more, or less where by is below 0; a count of 0 leaves it. */
function plus(pan: readonly Held[], thing: string, by: number): Held[] {
  const count = countOn(pan, thing) + by;
  const others = pan.filter((item) => item.thing !== thing);
  return count === 0 ? others : [...others, { thing, count }];
}

/** Whether a pan keeps within a scene's bounds: a thing at most maxCount, at most maxItems. */
const within = (pan: readonly Held[]): boolean =>
  pan.length <= maxItems && pan.every((item) => item.count <= maxCount);

/** What lies on the other pan of a level balance, where a thing lies alone, once, on one. */
function weighsAs(scene: Scene, state: Weighed, by: number, thing: string): readonly Held[] | null {
  const pans = state.balances[by - 1];
  if (pans === undefined || scene.balances[by - 1]?.tilt !== "level") return null;
  const alone = (pan: readonly Held[]) =>
    pan.length === 1 && pan[0]?.thing === thing && pan[0].count === 1;
  if (alone(pans.left)) return pans.right;
  if (alone(pans.right)) return pans.left;
  return null;
}

type Done = Played<Weighed>;

function off(scene: Scene, state: Weighed, thing: string, at: number): Done {
  const pans = state.balances[at - 1] as Pans;
  const [l, r] = [countOn(pans.left, thing), countOn(pans.right, thing)];
  if (l === 0 && r === 0) return { ok: false, reason: "no-thing" };
  if (l === 0 || r === 0) return { ok: false, reason: "not-level" };
  const left = plus(pans.left, thing, -1);
  const right = plus(pans.right, thing, -1);
  if (left.length === 0 || right.length === 0) return { ok: false, reason: "empty-pan" };
  return { ok: true, state: withBalance(scene, state, at, { left, right }) };
}

function share(scene: Scene, state: Weighed, n: number, at: number): Done {
  const pans = state.balances[at - 1] as Pans;
  const all = [...pans.left, ...pans.right];
  if (all.some((item) => item.count % n !== 0)) return { ok: false, reason: "not-level" };
  const part = (pan: readonly Held[]) => pan.map((item) => ({ ...item, count: item.count / n }));
  const shared = { left: part(pans.left), right: part(pans.right) };
  return { ok: true, state: withBalance(scene, state, at, shared) };
}

/** The pans a swap may lay on: a balance's two, or the "?" alone. */
const pansAt = (state: Weighed, at: Target): readonly (readonly Held[])[] => {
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
  if (sides.length > 1) return { ok: false, reason: "on-both-pans" };
  const weighed = weighsAs(scene, state, by, thing);
  if (weighed === null) return { ok: false, reason: "not-level" };
  const put = orderOf(scene)(
    weighed.reduce((pan, item) => plus(pan, item.thing, item.count), plus(side, thing, -1)),
  );
  if (!within(put)) return { ok: false, reason: "too-many" };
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
 * or where no count is asked, no-balance; a thing on no pan the move names, no-thing; a swap of a
 * thing on both pans, on-both-pans, which comes off both first; a swap by its own balance,
 * same-balance; a move after which the balance would not be level, not-level — a thing off one pan
 * alone, a share that leaves a part, a swap by a balance that does not weigh the thing alone, once,
 * level; a thing off both pans that leaves them empty, empty-pan; a swap past a pan's bounds,
 * too-many; and any move from a state that is no balances of the scene, not-a-state.
 */
export function weigh(scene: Scene, state: unknown, move: unknown): Done {
  if (!isObject(move)) return { ok: false, reason: "not-a-move" };
  const names = Object.keys(move).sort().join(",");
  const name: Weighing | undefined =
    names === "balance,off" && typeof move.off === "string"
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
  if (name === "off") return off(scene, state, move.off as string, at as number);
  if (name === "share") return share(scene, state, move.share as number, at as number);
  return swap(scene, state, move.swap as string, at as Target, move.by as number);
}

/**
 * Every move worth trying from a state, in a fixed order, which a proof's path follows: each thing
 * off both pans, by balance and the scene's order of things; each swap, by the balance that weighs
 * the thing, then the balance it lays on and the "?" last; each share, by balance and from 2 up. A
 * thing off one pan alone, a swap by a balance that does not weigh it alone and a share that leaves
 * a part are not listed; a move that would empty both pans or pass a pan's bounds is, and refused.
 */
export function weighsFrom(scene: Scene, state: unknown): Weigh[] {
  const ids = [...scene.things.keys()];
  const moves: Weigh[] = [];
  if (!isWeighed(scene, state)) return moves;
  const numbers = state.balances.map((_, i) => i + 1);
  if (scene.moves.includes("off")) {
    for (const at of numbers) {
      const { left, right } = state.balances[at - 1] as Pans;
      for (const id of ids) {
        if (countOn(left, id) > 0 && countOn(right, id) > 0) moves.push({ off: id, balance: at });
      }
    }
  }
  if (scene.moves.includes("swap")) {
    const targets: Target[] = state.asked === undefined ? numbers : [...numbers, "?"];
    for (const by of numbers) {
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
    for (const at of numbers) {
      const { left, right } = state.balances[at - 1] as Pans;
      for (let n = 2; n <= maxCount; n += 1) {
        if ([...left, ...right].every((item) => item.count % n === 0)) {
          moves.push({ share: n, balance: at });
        }
      }
    }
  }
  return moves;
}

/**
 * How many of the thing counted weigh as much as the things asked, where the state shows it: the "?"
 * holding only the thing counted, or a level balance with the things asked on one pan and only the
 * thing counted on the other; undefined where it shows none.
 */
export function countedOf(scene: Scene, state: unknown): number | undefined {
  const goal = scene.goal;
  if (goal === null || !("count" in goal) || !isWeighed(scene, state)) return undefined;
  const only = (pan: readonly Held[] | undefined) =>
    pan !== undefined && pan.length === 1 && pan[0]?.thing === goal.count
      ? pan[0].count
      : undefined;
  const asked = only(state.asked);
  if (asked !== undefined) return asked;
  const as = orderOf(scene)(held(goal.as));
  const same = (pan: readonly Held[]) =>
    pan.length === as.length &&
    pan.every((item, i) => item.thing === as[i]?.thing && item.count === as[i]?.count);
  for (const [i, pans] of state.balances.entries()) {
    if (scene.balances[i]?.tilt !== "level") continue;
    if (same(pans.left) && only(pans.right) !== undefined) return only(pans.right);
    if (same(pans.right) && only(pans.left) !== undefined) return only(pans.left);
  }
  return undefined;
}
