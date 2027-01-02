// What the engines' tests of expr share: the scene vectors with a start that the panel draws, a move
// made by touch on the parts the widget reports, or by its handle where no touch makes it, and the
// plays of the vectors, split into shares, as every kind's are in `drawing/play.engines.ts`. The
// panel has no motion, so each vector is played once, at once.

import { cardPart } from "../../kinds/expr/chain.ts";
import type { LetterMove } from "../../kinds/expr/letterKind.ts";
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
import { letterMoved } from "./letterShown.ts";
import { isDrawn, SAMPLE } from "./sample.ts";

type Card = number | string;
type Move =
  | { choose: Card }
  | { fill: { at: string; card: Card } }
  | { suppose: { number: number } }
  | LetterMove;
export type Vector = Played<unknown, Move>;

/** The scene vectors of expr with a start whose scene the panel draws, by their files' names. */
export const vectors = playable<Vector>(
  new URL("../../kinds/expr/vectors/", import.meta.url),
).filter(({ vector }) => isDrawn(vector));

/** The scene vector of a file. */
export const named = namedIn(vectors);

/**
 * A move as the learner makes it, on the parts the widget reports: a card chosen by a tap on it in
 * the row of options, and a card put on a place by a tap on the place and then on the card. A supposition has
 * no gesture — a lesson's fork plays it by its option, the tutor by its handle —, so it is its
 * handle's call. Beside a letter each box and card is tapped in turn, but for two moves no tap
 * makes, which are their handles' too: the letter moved once it stands, and a number of a fork's
 * that no card holds.
 */
export async function touch(page: Tab, _vector: Vector, move: Move): Promise<void> {
  if ("suppose" in move) return byHandle(page, "suppose", move.suppose);
  if ("name" in move || "add" in move || "build" in move || "put" in move) {
    const at = await partsOf(page);
    const ids = letterMoved(move);
    const state = (await statesSent(page)).at(-1)?.params?.state as { named?: unknown } | undefined;
    const named = "name" in move && typeof state?.named === "string";
    if ("name" in move && named) return byHandle(page, "name", { at: move.name });
    if ("put" in move && !at.has(ids[0] as string)) return byHandle(page, "put", move.put);
    for (const id of ids) await click(page, at.get(id));
    return;
  }
  if ("fill" in move) {
    await click(page, (await partsOf(page)).get(move.fill.at));
    await click(page, (await partsOf(page)).get(cardPart(move.fill.card)));
    return;
  }
  await click(page, (await partsOf(page)).get(cardPart(move.choose)));
}

/**
 * The plays of a panel with no motion: how long a vector's plays take, as a count; the files of
 * the shares, `vectors-<n>.engines.test.ts` beside this module, in order; and the plays of a share
 * of the scene vectors, in Chromium every vector the panel draws, in WebKit and Firefox the sample
 * `SAMPLE`.
 */
export const { weight, shares, playShare } = stillPlays(import.meta.url, {
  kind: "expr",
  vectors,
  sample: SAMPLE,
  touch,
});
