// What the learner's touch means on a scene of moves on the balances: a tap on a thing on a pan
// chooses it, every copy of it on that pan, and on the thing chosen lets it go; with a thing
// chosen, a tap on the same thing on the other pan of its balance takes one off both pans, the
// move off, and a tap on it where it lies on another balance puts in place of one of the thing
// chosen what balances it there, the move swap — the thing chosen may lie on the pan of the "?"
// a goal of a count asks, never the one tapped second; a tap on another thing chooses that one
// instead. A tap on a balance's share pill, with a thing of that balance chosen, shares both its
// pans by that thing's count, the move share, with none says a thing comes first, and with a thing
// alone on its pan that one shares nothing. Where the balances stay as laid, a tap starts on the
// right pan of the "?", the one a swap changes. A thing tapped second that does not lie alone on its
// pan balances nothing, and the panel says why. A pan, a balance, the things asked and the numbers
// beside the balances take no tap: they are the pen's to mark, or a lesson's. Nothing here names the
// DOM.
import type { Move, Scene } from "../../kinds/balance/kind.js";
import { isWeighed } from "../../kinds/balance/level.js";
import type { Box } from "../frame.js";
import type { Layout } from "./layout.js";

/** Where a thing lies: a balance counted from 1, or the pan of the "?". */
export type Where = number | "?";

/** A thing on a pan, as a tap chooses it: where it lies, the pan's side, and its ID. */
export interface Held {
  readonly at: Where;
  readonly side: "left" | "right";
  readonly thing: string;
}

/** What a tap lands on: a copy of a thing on a pan, or a balance's share pill. */
export type WeighTarget = { readonly id: string; readonly box: Box } & (
  | { readonly held: Held }
  | { readonly share: number }
);

/** Whether a scene is one of moves on balances of things, which this module's taps play. */
export const weighs = (scene: Scene, l: Layout): boolean =>
  scene.moves.length > 0 && l.rows === null;

/** What may be tapped, in the keys' order: each copy of a thing, balance by balance, then the pills. */
export function weighTargets(l: Layout): readonly WeighTarget[] {
  const things = l.balances.flatMap((b) =>
    // Of the "?" a move changes its right pan alone; the things asked stand on its left.
    (b.asked ? b.pans.slice(1) : b.pans).flatMap((p) =>
      p.things.map(
        (t): WeighTarget => ({
          id: t.id,
          box: t.box,
          held: { at: b.asked ? "?" : b.n, side: p.side, thing: t.thing as string },
        }),
      ),
    ),
  );
  const shares = l.balances.flatMap((b) =>
    b.share === null ? [] : [{ id: b.share.id, box: b.share.box, share: b.n }],
  );
  return [...things, ...shares];
}

/** Why a thing tapped second balances nothing: how many of it its pan holds, on which balance. */
export interface NotAlone {
  readonly thing: string;
  readonly balance: number;
  readonly count: number;
}

/** What a tap does: the move it plays, if any, the thing left chosen, and what the panel says. */
export interface WeighTap {
  readonly move?: Move;
  readonly held: Held | null;
  readonly said?: "held" | "shareFirst" | "shareTwo" | "startAsked" | "sameThing" | NotAlone;
}

const same = (a: Held, b: Held): boolean =>
  a.at === b.at && a.side === b.side && a.thing === b.thing;

/** How many of a thing lie on the pan a state holds, and whether nothing else lies there. */
function countOf(scene: Scene, state: unknown, held: Held): { count: number; only: boolean } {
  if (!isWeighed(scene, state)) return { count: 0, only: false };
  const pan = held.at === "?" ? state.asked : state.balances[held.at - 1]?.[held.side];
  const item = (pan ?? []).find((i) => "thing" in i && i.thing === held.thing);
  const count = item !== undefined && "count" in item ? item.count : 0;
  return { count, only: pan?.length === 1 };
}

/**
 * What a tap on a target does, with a thing chosen or none, at the state now; laid is whether the
 * panel lays the "?", to which a tap is sent only where it stands.
 */
export function weighTapOn(
  scene: Scene,
  state: unknown,
  target: WeighTarget,
  chosen: Held | null,
  laid = true,
): WeighTap {
  if ("share" in target) {
    if (chosen === null || chosen.at !== target.share) return { held: chosen, said: "shareFirst" };
    const share = countOf(scene, state, chosen).count;
    if (share < 2) return { held: chosen, said: "shareTwo" };
    return { move: { share, balance: target.share }, held: null };
  }
  const tapped = target.held;
  if (scene.fixed && tapped.at !== "?" && chosen?.thing !== tapped.thing) {
    if (chosen !== null) return { held: chosen, said: "sameThing" };
    return laid ? { held: null, said: "startAsked" } : { held: null };
  }
  if (chosen === null || chosen.thing !== tapped.thing) return { held: tapped, said: "held" };
  if (same(chosen, tapped)) return { held: null };
  if (chosen.at === tapped.at && chosen.at !== "?") {
    return { move: { off: tapped.thing, balance: chosen.at }, held: null };
  }
  // The balance that weighs the thing is the one tapped second; the "?" weighs nothing.
  if (tapped.at === "?") return { held: tapped, said: "held" };
  const { count, only } = countOf(scene, state, tapped);
  if (scene.moves.includes("swap") && (count > 1 || !only)) {
    const several = only ? count : 1;
    return { held: chosen, said: { thing: tapped.thing, balance: tapped.at, count: several } };
  }
  return { move: { swap: tapped.thing, balance: chosen.at, by: tapped.at }, held: null };
}
