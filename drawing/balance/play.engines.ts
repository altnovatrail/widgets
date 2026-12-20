// What the engines' tests of balance share: the scene vectors with a start that the panel plays, a
// move made by touch on the parts the widget reports, and the plays of the vectors, split into
// shares, as every kind's are in `drawing/play.engines.ts`. The panel has no motion, so each
// vector is played once, at once.

import { balance } from "../../kinds/balance/index.ts";
import { rowItemsOf } from "../../kinds/balance/parts.ts";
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
import { isDrawn, SAMPLE } from "./sample.ts";

type Move =
  | { choose: string | number }
  | { order: { at: number; thing: string } }
  | { suppose: { thing: string } }
  | { swap: { shape: string; number: number } }
  | { take: { thing: string; row: number } }
  | { suppose: { take: string | number; from: string; row: number } };
export type Vector = Played<unknown, Move>;

/**
 * The scene vectors of balance with a start that the panel plays by touch, by their files' names.
 */
export const vectors = playable<Vector>(
  new URL("../../kinds/balance/vectors/", import.meta.url),
).filter(({ vector }) => isDrawn(vector));

/** The first copy of a shape on the rows, which a tap chooses it by. */
function firstCopy(vector: Vector, shape: string): string {
  const read = balance.read(vector.scene);
  if (!read.ok) throw new Error("the vector's scene is no scene of balance");
  const first = rowItemsOf(read.scene).find(
    (it) => "thing" in it.token && it.token.thing === shape,
  );
  if (first === undefined) throw new Error(`no copy of ${shape} lies on the rows`);
  return first.id;
}

/** The scene vector of a file. */
export const named = namedIn(vectors);

/**
 * A move as the learner makes it, on the parts the widget reports: a choice or a supposition by a
 * tap on its option, a thing put on the row by a tap on its place and then on its option; on rows,
 * a number chosen by a tap on it in the row of options, and a number written in a shape by a tap on the
 * shape's first copy and then on the number. On a fork a tap on a thing's option supposes it, so a
 * choice of a thing there is no tap's and fails. Beside the box, a take off both sides of a row and
 * a supposition off one side have no gesture — a lesson's fork plays them by its options, the tutor
 * by their handles —, so each is its handle's call.
 */
export async function touch(page: Tab, vector: Vector, move: Move): Promise<void> {
  const scene = vector.scene as { suppose?: unknown; things?: Record<string, unknown> };
  if ("take" in move) return byHandle(page, "take", move.take);
  if ("swap" in move) {
    await click(page, (await partsOf(page)).get(firstCopy(vector, move.swap.shape)));
    await click(page, (await partsOf(page)).get(`number-${move.swap.number}`));
    return;
  }
  if ("choose" in move && typeof move.choose === "number") {
    await click(page, (await partsOf(page)).get(`number-${move.choose}`));
    return;
  }
  if ("choose" in move && scene.suppose === true && scene.things?.[move.choose] !== undefined) {
    throw new Error(`no tap chooses the thing ${move.choose} on a fork: a tap there supposes it`);
  }
  if ("order" in move) {
    await click(page, (await partsOf(page)).get(`order-${move.order.at}`));
    await click(page, (await partsOf(page)).get(`option-${move.order.thing}`));
    return;
  }
  const tapped = "choose" in move ? { thing: move.choose } : move.suppose;
  if ("take" in tapped) return byHandle(page, "suppose", tapped);
  await click(page, (await partsOf(page)).get(`option-${tapped.thing}`));
}

/**
 * The plays of a panel with no motion: how long a vector's plays take, as a count; the files of
 * the shares, `vectors-<n>.engines.test.ts` beside this module, in order; and the plays of a share
 * of the scene vectors, in Chromium every vector the panel plays, in WebKit and Firefox the sample
 * `SAMPLE`.
 */
export const { weight, shares, playShare } = stillPlays(import.meta.url, {
  kind: "balance",
  vectors,
  sample: SAMPLE,
  touch,
});
