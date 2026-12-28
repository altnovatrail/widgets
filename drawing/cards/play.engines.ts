// What the engines' tests of cards share: the scene vectors with a start, a tap made by touch on
// the part the widget reports — the card or option chosen, the option that names a count or tries
// a tile, the tile of the box laid in a gap or the gap whose tile turns, the gap chosen first by a
// tap and another let go by Escape, a number of the box of two circles written in the slot chosen
// first alike —, and the plays of the vectors, split into shares, as every kind's
// are in `drawing/play.engines.ts`. The panel has no motion, so each vector is played once, at
// once.
import { canonicalKey } from "../../cores/key.ts";
import { cards } from "../../kinds/cards/index.ts";
import type { Move } from "../../kinds/cards/kind.ts";
import { circleIds, missId, numberId } from "../../kinds/cards/scene.ts";
import { parts as partsOf, widgetFrame } from "../../template/harness.ts";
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

export type Vector = Played<unknown, Move>;

/**
 * The scene vectors of cards with a start, which a learner plays, by their files' names, but those
 * the panel does not draw yet.
 */
export const vectors = playable<Vector>(
  new URL("../../kinds/cards/vectors/", import.meta.url),
).filter(({ vector }) => isDrawn(vector));

/** The scene vector of a file. */
export const named = namedIn(vectors);

/**
 * The part a tap is made on: the card or the option a move chooses, the option of the scene
 * whose count it lays or that tries its tile, the tile of the box it lays, the gap whose tile it
 * turns, the count outside a circle it writes; none for a move no tap makes.
 */
export function tapped(scene: unknown, move: Move): string | undefined {
  if ("choose" in move) return move.choose;
  if ("place" in move) return move.place.card;
  if ("turn" in move) return move.turn.at;
  if ("fill" in move) return numberId(move.fill.number);
  if ("miss" in move) return missId(circleIds.indexOf(move.miss));
  const read = cards.read(scene);
  if (!read.ok) return undefined;
  if ("try" in move) return read.scene.options.find((o) => o.try === move.try.card)?.id;
  if (!("count" in move)) return undefined;
  const key = canonicalKey(move.count);
  return read.scene.counters.find((c) => c.key === key)?.id;
}

/**
 * The gap a move of tiles needs chosen first, or the slot a number is written in, or none: chosen
 * for a tile laid or turned or a number written, none for a choice.
 */
const gapFor = (move: Move): string | undefined =>
  "place" in move
    ? move.place.at
    : "turn" in move
      ? move.turn.at
      : "fill" in move
        ? move.fill.at
        : undefined;

/**
 * Clicks a part where a touch acts on it: a circle's total by its slot over the circle, which the
 * circle's own box does not centre on, every other part where the harness reports it.
 */
async function tap(page: Tab, id: string): Promise<void> {
  const slot = (await widgetFrame(page)).locator(`g.slot[data-part="${id}"]`);
  const box = (await slot.count()) > 0 ? await slot.boundingBox() : null;
  if (box !== null) return page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  return click(page, (await partsOf(page)).get(id));
}

/**
 * A tap as the learner makes it: on the part it acts on, where the widget reports it, the gap it
 * needs chosen first by a tap of its own, and another gap chosen let go by Escape. A supposition of
 * two circles has no gesture — a lesson's fork plays it by its option, the tutor by its handle —,
 * so it is its handle's call.
 */
export async function touch(page: Tab, scene: unknown, move: Move): Promise<void> {
  if ("suppose" in move) return byHandle(page, "suppose", { counts: move.suppose });
  const id = tapped(scene, move);
  if (id === undefined) throw new Error(`no tap makes ${JSON.stringify(move)}`);
  const gap = gapFor(move);
  const frame = await widgetFrame(page);
  const picked = frame.locator("g.picked");
  const chosen = (await picked.count()) > 0 ? await picked.getAttribute("data-part") : null;
  if (chosen !== null && chosen !== gap) {
    await frame.locator("main.cards > svg").press("Escape");
    await picked.waitFor({ state: "detached" });
  }
  if (gap !== undefined && chosen !== gap) {
    await tap(page, gap);
    await picked.waitFor();
  }
  return tap(page, id);
}

/**
 * The plays of a panel with no motion: how long a vector's plays take, as a count; the files of
 * the shares, `vectors-<n>.engines.test.ts` beside this module, in order; and the plays of a share
 * of the scene vectors, in Chromium every vector the panel draws, in WebKit and Firefox the sample
 * `SAMPLE`.
 */
export const { weight, shares, playShare } = stillPlays(import.meta.url, {
  kind: "cards",
  vectors,
  sample: SAMPLE,
  touch: (page, vector, move) => touch(page, vector.scene, move),
});
