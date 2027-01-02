// What the engines' tests of games share: the scene vectors with a start, a move made by touch on
// the part the widget reports — a take or the opponent's turn by its button, of two heaps a thing
// and then the button, a mark by its number or cell, a square of places —, a supposition and
// partners a fork lights by their handles, as no tap makes one, and the plays of the vectors, split
// into shares, as every kind's are in `drawing/play.engines.ts`: each vector played at once with reduced
// motion, and the sample again with its motion.
import { games } from "../../kinds/games/index.ts";
import type { Move, State } from "../../kinds/games/kind.ts";
import { type AnyMove, isPlaces } from "../../kinds/games/modes.ts";
import type { PlacesMove } from "../../kinds/games/placesKind.ts";
import { parts as partsOf, statesSent } from "../../template/harness.ts";
import {
  byHandle,
  click,
  namedIn,
  type Played,
  playable,
  stillPlays,
  type Tab,
} from "../play.engines.ts";
import { movedParts } from "./gesture.ts";
import { MOST_MS } from "./motion.ts";
import { placesMoved } from "./placesShown.ts";
import { SAMPLE } from "./sample.ts";

export type Vector = Played<unknown, AnyMove>;

/** The scene vectors of games with a start, by their files' names. */
export const vectors = playable<Vector>(new URL("../../kinds/games/vectors/", import.meta.url));

/** The scene vector of a file. */
export const named = namedIn(vectors);

/** A move as the learner makes it, or as a lesson's fork does. */
export async function touch(page: Tab, vector: Vector, move: AnyMove): Promise<void> {
  if ("suppose" in move) {
    const { suppose } = move;
    const args =
      typeof suppose === "number" ? { take: suppose } : { take: suppose.count, heap: suppose.heap };
    await byHandle(page, "suppose", args);
    return;
  }
  if ("partner" in move && "by" in move.partner) {
    await byHandle(page, "partner", { square: move.partner.of, by: move.partner.by });
    return;
  }
  const read = games.read(vector.scene);
  if (!read.ok) throw new Error("no scene of the kind");
  const at = await partsOf(page);
  // A tap on a thing of a heap makes no move, so the parts taken before it hold for the button too.
  const state = ((await statesSent(page)).at(-1)?.params?.state ?? {}) as State;
  const { scene } = read;
  const taps = isPlaces(scene)
    ? placesMoved(move as PlacesMove)
    : movedParts({ scene, state }, move as Move);
  for (const id of taps) {
    const part = at.get(id);
    if (part === undefined)
      throw new Error(`${JSON.stringify(vector.scene).slice(0, 80)}: no part ${id}`);
    await click(page, part);
  }
}

/**
 * The plays of the panel: how long a vector's plays take, as a count; the files of the shares,
 * `vectors-<n>.engines.test.ts` beside this module, in order; and the plays of a share of the scene
 * vectors, in Chromium every one, in WebKit and Firefox the sample `SAMPLE`, and the sample again
 * with its motion in every engine, the clock run past the longest after each move.
 */
export const { weight, shares, playShare } = stillPlays(import.meta.url, {
  kind: "games",
  vectors,
  sample: SAMPLE,
  touch,
  taps: () => 1,
  run: MOST_MS + 200,
});
