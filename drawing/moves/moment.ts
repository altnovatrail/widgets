// What a motion of the panel of moves goes through and what of it stands at a moment, the same for
// every mode. Which motion a change makes is motion.ts's.
import type { Line } from "../../kinds/moves/jugs.js";

/** The longest a motion takes, in ms. */
export const MOST_MS = 3000;

export interface Motion {
  /**
   * What the picture goes through, one after another: the lines of the jugs, the minutes, or the
   * places of the lines of a river's log, a row's or a board's among those the picture stands at
   * the end of.
   */
  readonly path: readonly Line[];
  /** The way laid, whose log fills; none for the scene's own log. */
  readonly way: string | null;
  readonly ms: number;
}

/** What the picture shows at a moment of a motion. */
export interface Moment {
  /** What each jug holds, or the minute or the line's place alone; parts of a whole while it goes. */
  readonly at: Line;
  readonly way: string | null;
  /** How many of the last lines are not written yet. */
  readonly back: number;
}

/** A motion through a path, so long for each step of it. */
export const motionOf = (path: readonly Line[], way: string | null, each: number): Motion => ({
  path,
  way,
  ms: Math.min(MOST_MS, (path.length - 1) * each),
});
