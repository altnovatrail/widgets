// How the panel of games goes from one state to the next over the time of a move, with no DOM: take
// by take, the learner's and then the opponent's, the things of each going from the heap or the
// counter along the strip. A take is written in the log as it begins. A change that takes a move
// back, and one that takes nothing, are laid at once.
import type { Ply } from "../../kinds/games/game.js";
import { eased } from "../panel.js";
import { made, type Seen } from "./rounds.js";

/** How long one take lasts, and the most of all, in milliseconds. */
export const TAKE_MS = 600;
export const MOST_MS = 3000;

export interface Motion {
  /** How many of the last takes the motion goes through. */
  readonly takes: number;
  readonly ms: number;
}

/** What the panel shows at a moment of a motion. */
export interface Moment {
  /** How many of the last takes have not begun. */
  readonly back: number;
  /** How far the last take begun is, 0 to 1. */
  readonly part: number;
}

const same = (a: Ply, b: Ply | undefined): boolean =>
  a.who === b?.who && a.take === b.take && a.left === b.left;

/**
 * The motion from a view to the next: the takes past those both have made, as another option of a
 * fork begins again from its step; none where no take was added.
 */
export function motion(before: Seen, after: Seen): Motion | undefined {
  const [was, now] = [made(before), made(after)];
  const other = now.findIndex((ply, i) => !same(ply, was[i]));
  const takes = other < 0 ? 0 : now.length - other;
  return takes > 0 ? { takes, ms: Math.min(MOST_MS, takes * TAKE_MS) } : undefined;
}

/** What a motion shows once a share of its time, 0 to 1, has run. */
export function momentAt({ takes }: Motion, share: number): Moment {
  const gone = Math.min(1, Math.max(0, share)) * takes;
  const take = Math.min(takes - 1, Math.floor(gone));
  return { back: takes - take - 1, part: eased(gone - take) };
}
