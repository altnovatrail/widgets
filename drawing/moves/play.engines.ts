// What the engines' tests of moves share: the scene vectors with a start, a move made by touch on
// the parts the widget reports — water by two taps, where it comes from and where it goes, a way by
// a tap on its log, minutes by a tap on the button each, riders and things by a tap each and then
// the button —, and the plays of the vectors, split into shares, as every kind's are in
// `drawing/play.engines.ts`: each vector played at once with reduced motion, and the sample again
// with its motion.
import { moves } from "../../kinds/moves/index.ts";
import type { Move } from "../../kinds/moves/kind.ts";
import { messages, parts as partsOf } from "../../template/harness.ts";
import { click, namedIn, type Played, playable, stillPlays, type Tab } from "../play.engines.ts";
import { movedParts, states } from "./gesture.ts";
import { MOST_MS } from "./motion.ts";
import { SAMPLE } from "./sample.ts";
import { onSides, type Stage, sidesAt, takenBy, walk } from "./sides.ts";
import { placeParts } from "./sidesShown.ts";

export type Vector = Played<unknown, Move>;

/** The scene vectors of moves with a start, by their files' names. */
export const vectors = playable<Vector>(new URL("../../kinds/moves/vectors/", import.meta.url));

/** The scene vector of a file. */
export const named = namedIn(vectors);

/**
 * The riders or the things a move takes, the first of those alike that stand where it takes them
 * from: all stand where the moves the widget has told since it opened leave them, each of which took
 * the first of those alike too.
 */
async function takenIn(page: Tab, input: unknown, move: Move): Promise<readonly string[]> {
  const read = moves.read(input);
  if (!read.ok || !onSides(read.scene)) return [];
  const { scene } = read;
  const made = (await messages(page)).flatMap(({ method, params }) => {
    const event = params?.event as { readonly move?: Move } | undefined;
    return method === "state" && event?.move !== undefined ? [event.move] : [];
  });
  const stage = walk(scene, sidesAt(scene, moves.start(scene)), made).at(-1) as Stage;
  return takenBy(scene, stage, move).map((place) => placeParts(scene)[place] as string);
}

/**
 * A move as the learner makes it. Nothing a tap lands on moves with the state but the riders, each
 * tapped once, so the boxes of the parts are read once for all the taps of a move.
 */
export async function touch(page: Tab, vector: Vector, move: Move): Promise<void> {
  const at = await partsOf(page);
  for (const id of await takenIn(page, vector.scene, move)) await click(page, at.get(id));
  for (let i = 0; i < states(move); i++) {
    for (const id of movedParts({ move })) {
      const part = at.get(id);
      if (part === undefined)
        throw new Error(`${JSON.stringify(vector.scene).slice(0, 80)}: no part ${id}`);
      await click(page, part);
    }
  }
}

/**
 * The plays of the panel: how long a vector's plays take, as a count; the files of the shares,
 * `vectors-<n>.engines.test.ts` beside this module, in order; and the plays of a share of the scene
 * vectors, in Chromium every one, in WebKit and Firefox the sample `SAMPLE`, and the sample again
 * with its motion in every engine, the clock run past the longest after each move.
 */
export const { weight, shares, playShare } = stillPlays(import.meta.url, {
  kind: "moves",
  vectors,
  sample: SAMPLE,
  touch,
  taps: states,
  run: MOST_MS + 200,
});
