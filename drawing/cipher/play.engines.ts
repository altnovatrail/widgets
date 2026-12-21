// What the engines' tests of cipher share: the scene vectors with a start, a move made by touch on
// the parts the widget reports — a thing among the options chosen by a tap on it, a slot filled by a tap
// on the slot and then on the line of the key —, or by its handle where no tap makes it — a fork's
// supposition —, and the plays of the vectors, split into shares, as every kind's are in
// `drawing/play.engines.ts`. The panel has no motion, so each vector is played once, at once.

import type { Move } from "../../kinds/cipher/kind.ts";
import { parts as partsOf } from "../../template/harness.ts";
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
import { SAMPLE } from "./sample.ts";

export type Vector = Played<unknown, Move>;

const all = playable<Vector>(new URL("../../kinds/cipher/vectors/", import.meta.url));

/** The scene vectors of cipher the engines play, by their files' names: every one with a start. */
export const vectors = all;

/** The scene vector of a file with a start. */
export const named = namedIn(all);

/**
 * A move as the learner makes it: a tap on each part it acts on in turn — the slot a fill fills,
 * then the line of the key; the thing a choice chooses —; a fork's supposition, which no tap
 * makes, as the tutor's call of its handle.
 */
export async function touch(page: Tab, vector: Vector, move: Move): Promise<void> {
  if ("suppose" in move) return byHandle(page, "suppose", { thing: move.suppose });
  const ids = movedParts({ move });
  if (ids.length === 0) throw new Error(`no tap makes ${JSON.stringify(move)}`);
  for (const id of ids) {
    const part = (await partsOf(page)).get(id);
    if (part === undefined)
      throw new Error(`${JSON.stringify(vector.scene).slice(0, 80)}: no part ${id}`);
    await click(page, part);
  }
}

/**
 * The plays of the panel: how long a vector's plays take, as a count; the files of the shares,
 * `vectors-<n>.engines.test.ts` beside this module, in order; and the plays of a share of the scene
 * vectors, in Chromium every vector the engines play, in WebKit and Firefox the sample `SAMPLE`.
 */
export const { weight, shares, playShare } = stillPlays(import.meta.url, {
  kind: "cipher",
  vectors,
  sample: SAMPLE,
  touch,
});
