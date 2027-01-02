// What the engines' tests of sums share: the scene vectors with a start, those the engines play —
// their scene drawn —, a move made by touch on the parts the widget reports — a card chosen by a
// tap on it, a number put into a place by a tap on the place and then on a card of the number, a
// dart thrown by a tap on its ring, an option chosen by a tap on its pill —, or
// by its handle where no tap makes it — a fork's supposition —, and the plays of the vectors, split into shares, as
// every kind's are in `drawing/play.engines.ts`. The panel has no motion, so each vector is played
// once, at once.

import { isObject } from "../../cores/json.ts";
import { sums } from "../../kinds/sums/index.ts";
import type { Move } from "../../kinds/sums/kind.ts";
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
import { isDrawn, SAMPLE } from "./sample.ts";

export type Vector = Played<unknown, Move>;

const all = playable<Vector>(new URL("../../kinds/sums/vectors/", import.meta.url));

/** The scene vectors of sums the engines play, by their files' names. */
export const vectors = all.filter(({ vector }) => isDrawn(vector));

/** The scene vector of a file with a start, played or not. */
export const named = namedIn(all);

/**
 * A move as the learner makes it: a tap on each part it acts on in turn — the place a fill fills,
 * then the first card of its number; the card a choice chooses —; a fork's supposition, which no
 * tap makes, as the tutor's call of its handle.
 */
export async function touch(page: Tab, vector: Vector, move: Move): Promise<void> {
  if ("suppose" in move) return byHandle(page, "suppose", move.suppose);
  const read = sums.read(vector.scene);
  const alone = read.ok ? read.scene.alone : null;
  const [held] = alone === null ? [] : Object.values(move);
  if (alone !== null && isObject(held) && "suppose" in held) {
    return byHandle(page, alone.name, held);
  }
  const onTarget = isObject(vector.scene) && "targets" in vector.scene;
  const ids = movedParts({ move }, onTarget, alone);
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
  kind: "sums",
  vectors,
  sample: SAMPLE,
  touch,
});
