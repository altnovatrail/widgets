// What the learner's touch means on a scene of moves on the balances: a tap on a thing on a pan
// chooses it, every copy of it on that pan, and on the thing chosen lets it go; with a thing
// chosen, a tap on the same thing on the other pan of its balance takes one off both pans, the
// move off, and a tap on it where it lies on another balance puts in place of one of the thing
// chosen what balances it there, the move swap — the thing chosen may lie on the pan of the "?"
// a goal of a count asks, never the one tapped second; a tap on another thing chooses that one
// instead. A tap on a balance's share pill, with a thing of that balance chosen, shares both its
// pans by that thing's count, the move share, with none says a thing comes first, and with a thing
// alone on its pan that one shares nothing. A pan, a
// balance and the "?" take no tap of their own: they are the pen's to mark. Nothing here names
// the DOM.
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
    b.pans.flatMap((p) =>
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

/** What a tap does: the move it plays, if any, the thing left chosen, and what the panel says. */
export interface WeighTap {
  readonly move?: Move;
  readonly held: Held | null;
  readonly said?: "held" | "shareFirst" | "shareTwo";
}

const same = (a: Held, b: Held): boolean =>
  a.at === b.at && a.side === b.side && a.thing === b.thing;

/** How many of a thing lie on the pan a state holds, or the scene lays where the state is none. */
function countOf(scene: Scene, state: unknown, held: Held): number {
  if (!isWeighed(scene, state)) return 0;
  const pan = held.at === "?" ? state.asked : state.balances[held.at - 1]?.[held.side];
  const item = (pan ?? []).find((i) => "thing" in i && i.thing === held.thing);
  return item !== undefined && "count" in item ? item.count : 0;
}

/** What a tap on a target does, with a thing chosen or none, at the state now. */
export function weighTapOn(
  scene: Scene,
  state: unknown,
  target: WeighTarget,
  chosen: Held | null,
): WeighTap {
  if ("share" in target) {
    if (chosen === null || chosen.at !== target.share) return { held: chosen, said: "shareFirst" };
    const share = countOf(scene, state, chosen);
    if (share < 2) return { held: chosen, said: "shareTwo" };
    return { move: { share, balance: target.share }, held: null };
  }
  const tapped = target.held;
  if (chosen === null || chosen.thing !== tapped.thing) return { held: tapped, said: "held" };
  if (same(chosen, tapped)) return { held: null };
  if (chosen.at === tapped.at && chosen.at !== "?") {
    return { move: { off: tapped.thing, balance: chosen.at }, held: null };
  }
  // The balance that weighs the thing is the one tapped second; the "?" weighs nothing.
  if (tapped.at === "?") return { held: tapped, said: "held" };
  return { move: { swap: tapped.thing, balance: chosen.at, by: tapped.at }, held: null };
}
