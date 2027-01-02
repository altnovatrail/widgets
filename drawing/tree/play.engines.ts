// What the engines' tests of tree share: the scene vectors with a start, those the engines play —
// their scene drawn —, a move made by touch on the parts the widget reports — a node grown by a tap
// on it, an option chosen by a tap on its pill, a coin taken or a value tried by a tap on a coin or
// a kind, a payment kept by a tap on the button, a place opened or a set framed by theirs, a match turned
// by a tap on its cell —, or by its handle where no tap makes it — a fork's grow-all, a line or a
// claim it supposes, a table it lays, the cells of one sum —, and the plays of the vectors, split into shares, as every
// kind's are in `drawing/play.engines.ts`: each vector played at once with reduced motion; the
// panel has no motion of its own.

import { tree } from "../../kinds/tree/index.ts";
import type { Move } from "../../kinds/tree/kind.ts";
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

const all = playable<Vector>(new URL("../../kinds/tree/vectors/", import.meta.url));

/** The scene vectors of tree the engines play, by their files' names. */
export const vectors = all.filter(({ vector }) => isDrawn(vector));

/** The scene vector of a file with a start, played or not. */
export const named = namedIn(all);

/**
 * A move as the learner makes it: a tap on the node it grows, the option it chooses, the first coin
 * of a holder of the value it takes, the kind of the strip it takes or tries, the button that keeps
 * a payment, opens a place or frames a set, the first cell of the match it turns; a fork's grow-all,
 * a line or a claim it supposes, a table it lays and the cells of one sum, which no tap makes, as the tutor's call of the
 * handle.
 */
export async function touch(page: Tab, vector: Vector, move: Move): Promise<void> {
  if ("grow-all" in move) return byHandle(page, "grow_all", move["grow-all"]);
  if ("suppose" in move) {
    const { suppose } = move;
    const args = typeof suppose === "string" ? { count: suppose } : { line: suppose };
    return byHandle(page, "suppose", args);
  }
  if ("lay" in move) return byHandle(page, "lay", { results: move.lay });
  if ("sum" in move) return byHandle(page, "sum", { sum: move.sum });
  const read = tree.read(vector.scene);
  if (!read.ok) throw new Error(`${JSON.stringify(vector.scene).slice(0, 80)}: no scene of tree`);
  const [id] = movedParts({ move }, read.scene);
  if (id === undefined) throw new Error(`no tap makes ${JSON.stringify(move)}`);
  const part = (await partsOf(page)).get(id);
  if (part === undefined)
    throw new Error(`${JSON.stringify(vector.scene).slice(0, 80)}: no part ${id}`);
  await click(page, part);
}

/**
 * The plays of the panel: how long a vector's plays take, as a count; the files of the shares,
 * `vectors-<n>.engines.test.ts` beside this module, in order; and the plays of a share of the scene
 * vectors, in Chromium every vector the engines play, in WebKit and Firefox the sample `SAMPLE`.
 */
export const { weight, shares, playShare } = stillPlays(import.meta.url, {
  kind: "tree",
  vectors,
  sample: SAMPLE,
  touch,
});
