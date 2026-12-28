// How the panel of moves goes from one state to the next over the time of a move, with no DOM: the
// water flows from what the jugs held to what they hold, through every line of a way laid whole;
// the two go along the road through every minute run, a train through every second; the boat
// crosses and the things turn over, and a number of a board goes to the one it is wiped with, through
// every line of a way too. A line is written as the move
// that leads to it begins, so the log grows as the picture moves. A change that takes a move back
// is laid at once.
import type { Line } from "../../kinds/moves/jugs.js";
import { laidOf, lineOf, type State } from "../../kinds/moves/kind.js";
import type { BoardScene, JugScene, Scene } from "../../kinds/moves/scene.js";
import { eased } from "../panel.js";
import { isTimed, type Seen, timeOf, waterOf } from "./rows.js";
import { onSides, type SidesScene, sideMoves } from "./sides.js";

/**
 * How long one move of water, one line of a way and one minute or second take, and the most, in ms.
 */
export const MOVE_MS = 450;
export const LINE_MS = 350;
export const MINUTE_MS = 600;
export const MOST_MS = 3000;
/** How long one crossing and one turning take. */
export const CROSS_MS = 900;
export const TURN_MS = 450;
/** How long one number of a board goes to the other. */
export const WIPE_MS = 600;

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

const motionOf = (path: readonly Line[], way: string | null, each: number): Motion => ({
  path,
  way,
  ms: Math.min(MOST_MS, (path.length - 1) * each),
});

/** The way a state has laid and the one before it had not. */
function newlyLaid(
  scene: JugScene | SidesScene | BoardScene,
  from: State,
  to: State,
): string | undefined {
  const was = laidOf(scene, from);
  return laidOf(scene, to).find((id) => !was.includes(id));
}

const EACH_MS = { boat: CROSS_MS, things: TURN_MS, board: WIPE_MS } as const;

/** The crossings, the turnings or the numbers wiped a change made, each from its line to the next. */
function sidesMotion(
  scene: SidesScene | BoardScene,
  before: Pick<Seen, "state" | "trail">,
  after: Pick<Seen, "state" | "trail">,
): Motion | undefined {
  const each = EACH_MS[scene.mode];
  const lines = (from: number, to: number): readonly Line[] =>
    Array.from({ length: to - from + 1 }, (_, i) => [from + i]);
  if (scene.ways !== null) {
    const way = newlyLaid(scene, before.state, after.state);
    const told = (scene.ways as readonly { id: string; moves: readonly unknown[] }[]).find(
      ({ id }) => id === way,
    );
    return told === undefined ? undefined : motionOf(lines(0, told.moves.length), told.id, each);
  }
  const [was, now] = [sideMoves(before).length, sideMoves(after).length];
  return now <= was ? undefined : motionOf(lines(was, now), null, each);
}

/** The motion from a state to the one a move leads to; none where the change takes a move back. */
export function motion(
  scene: Scene,
  before: Pick<Seen, "state" | "trail">,
  after: Pick<Seen, "state" | "trail">,
): Motion | undefined {
  const [from, to]: readonly [State, State] = [before.state, after.state];
  if (isTimed(scene)) {
    const [m, n] = [timeOf(scene, from), timeOf(scene, to)];
    if (n <= m) return undefined;
    const path = Array.from({ length: n - m + 1 }, (_, i): Line => [m + i]);
    return motionOf(path, null, MINUTE_MS);
  }
  if (onSides(scene) || scene.mode === "board") return sidesMotion(scene, before, after);
  if (scene.ways !== null) {
    const told = scene.ways.find(({ id }) => id === newlyLaid(scene, from, to));
    return told === undefined ? undefined : motionOf(told.lines, told.id, LINE_MS);
  }
  if (waterOf(after.trail).length <= waterOf(before.trail).length) return undefined;
  return motionOf([lineOf(scene, from), lineOf(scene, to)], null, MOVE_MS);
}

/**
 * What a motion shows once a share of its time, 0 to 1, has run; `even`, at one pace all the way, as
 * those on a road and a train go.
 */
export function momentAt({ path, way }: Motion, share: number, even: boolean): Moment {
  const steps = path.length - 1;
  const gone = Math.min(1, Math.max(0, share)) * steps;
  const step = Math.min(steps - 1, Math.floor(gone));
  const part = even ? gone - step : eased(gone - step);
  const [from, to] = [path[step] as Line, path[step + 1] as Line];
  return {
    at: from.map((n, i) => n + ((to[i] as number) - n) * part),
    way,
    back: steps - step - 1,
  };
}
