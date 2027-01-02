// What the engines' tests of logic share: the scene vectors with a start, a move made by touch on
// the parts the widget reports, or by its handle where no touch makes it, and the plays of the
// vectors, split into shares, as every kind's are in `drawing/play.engines.ts`. The panel has no
// motion, so each vector is played once, at once.

import { isObject } from "../../cores/json.ts";
import { logic } from "../../kinds/logic/index.ts";
import type { Move, State } from "../../kinds/logic/kind.ts";
import { boxPart } from "../../kinds/logic/scene.ts";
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
import { aloneLaid } from "./alone.ts";
import { ASSUME_PART, slotPart } from "./layout.ts";
import { PLAYED_AT, SAMPLE } from "./sample.ts";

export type Vector = Played<unknown, Move>;

/** The scene vectors of logic with a start, which the panel plays, by their files' names. */
export const vectors = playable<Vector>(new URL("../../kinds/logic/vectors/", import.meta.url));

/** The scene vector of a file. */
export const named = namedIn(vectors);

/**
 * Whether a tap chooses an item of a vector's scene: where it plays no fill, every item; where it
 * does, the words of an option alone.
 */
function tapChooses(vector: Vector, item: string): boolean {
  const scene: unknown = vector.scene;
  if (!isObject(scene) || !isObject(scene.operations) || scene.operations.fill === undefined) {
    return true;
  }
  return isObject(scene.words) && scene.words[item] !== undefined;
}

/** The part of a picture of its own a tap on which, from the state reported last, makes a move. */
async function tapPlays(page: Tab, vector: Vector, move: Move): Promise<string | undefined> {
  const read = logic.read(vector.scene);
  if (!read.ok || read.scene.alone === null) return undefined;
  const state = (await statesSent(page)).at(-1)?.params?.state ?? logic.start(read.scene);
  return aloneLaid(read.scene.alone, PLAYED_AT)
    .picture.targets({ state: state as State, lang: "en" })
    .find(({ plays }) => JSON.stringify(plays) === JSON.stringify(move))?.id;
}

/**
 * A move as the learner makes it, on the parts the widget reports: an item chosen by a tap on it in
 * the row of options, and a member put in a slot by a tap on the slot and then on the item, and the
 * learner's own supposition made by its button and then a slot, and taken back by the button. Any other supposition
 * has no gesture — a lesson's fork plays it by its option, the tutor by its handle —, and neither
 * has the choice of a name or a thing on a scene that plays fill, so each is its handle's call. A move
 * of a picture of its own is a tap where one from the state before makes it, its handle's call where
 * a tap comes to it only through another state.
 */
export async function touch(page: Tab, vector: Vector, move: Move): Promise<void> {
  if ("suppose" in move) return byHandle(page, "suppose", move.suppose);
  if ("ties" in move || "heard" in move) {
    const part = await tapPlays(page, vector, move);
    if (part !== undefined) return click(page, (await partsOf(page)).get(part));
    return byHandle(page, ...(Object.entries(move)[0] as [string, unknown]));
  }
  if ("choose" in move && !tapChooses(vector, move.choose)) {
    return byHandle(page, "choose", { thing: move.choose });
  }
  if ("assume" in move || "drop" in move) {
    await click(page, (await partsOf(page)).get(ASSUME_PART));
    if ("assume" in move) await click(page, (await partsOf(page)).get(slotPart(move.assume.at)));
    return;
  }
  if ("fill" in move) {
    await click(page, (await partsOf(page)).get(slotPart(move.fill.at)));
    await click(page, (await partsOf(page)).get(boxPart(move.fill.thing)));
    return;
  }
  await click(page, (await partsOf(page)).get(boxPart(move.choose)));
}

/**
 * The plays of a panel with no motion: how long a vector's plays take, as a count; the files of
 * the shares, `vectors-<n>.engines.test.ts` beside this module, in order; and the plays of a share
 * of the scene vectors, in Chromium every vector with a start, in WebKit and Firefox the sample
 * `SAMPLE`.
 */
export const { weight, shares, playShare } = stillPlays(import.meta.url, {
  kind: "logic",
  vectors,
  sample: SAMPLE,
  touch,
});
