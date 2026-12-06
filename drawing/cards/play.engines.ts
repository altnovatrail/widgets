// What the engines' tests of cards share: the scene vectors with a start, a tap made by touch on
// the part the widget reports — the card or option chosen, the option that names a count or tries
// a tile, the tile of the box laid in a gap or the gap whose tile turns, the gap chosen first by a
// tap and another let go by Escape —, and the plays of the vectors, split into shares, as every kind's
// are in `drawing/play.engines.ts`. The panel has no motion, so each vector is played once, at
// once.
import { canonicalKey } from "../../cores/key.ts";
import { cards } from "../../kinds/cards/index.ts";
import type { Move } from "../../kinds/cards/kind.ts";
import { parts as partsOf, widgetFrame } from "../../template/harness.ts";
import {
  asGiven,
  click,
  namedIn,
  type Played,
  playable,
  playShare as playShareOf,
  sharesBeside,
  type Tab,
  weightOf,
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
 * turns; none for a move no tap makes.
 */
export function tapped(scene: unknown, move: Move): string | undefined {
  if ("choose" in move) return move.choose;
  if ("place" in move) return move.place.card;
  if ("turn" in move) return move.turn.at;
  const read = cards.read(scene);
  if (!read.ok) return undefined;
  if ("try" in move) return read.scene.options.find((o) => o.try === move.try.card)?.id;
  if (!("count" in move)) return undefined;
  const key = canonicalKey(move.count);
  return read.scene.counters.find((c) => c.key === key)?.id;
}

/** The gap a move of tiles needs chosen first, or none: chosen for a tile laid or turned, none for a choice. */
const gapFor = (move: Move): string | undefined =>
  "place" in move ? move.place.at : "turn" in move ? move.turn.at : undefined;

/**
 * A tap as the learner makes it: on the part it acts on, where the widget reports it, the gap it
 * needs chosen first by a tap of its own, and another gap chosen let go by Escape.
 */
export async function touch(page: Tab, scene: unknown, move: Move): Promise<void> {
  const id = tapped(scene, move);
  if (id === undefined) throw new Error(`no tap makes ${JSON.stringify(move)}`);
  const gap = gapFor(move);
  const frame = await widgetFrame(page);
  const picked = frame.locator("g.tile.picked");
  const chosen = (await picked.count()) > 0 ? await picked.getAttribute("data-part") : null;
  if (chosen !== null && chosen !== gap) {
    await frame.locator("main.cards > svg").press("Escape");
    await picked.waitFor({ state: "detached" });
  }
  if (gap !== undefined && chosen !== gap) {
    await click(page, (await partsOf(page)).get(gap));
    await picked.waitFor();
  }
  return click(page, (await partsOf(page)).get(id));
}

/**
 * How long a vector's plays take, as a count: its moves, each waited on, an opening for each
 * sequence, and the first opening, which lays the scene as given.
 */
export const weight = (vector: Pick<Vector, "sequences">): number => weightOf(vector, 1, true);

/** The files of the shares,`vectors-<n>.engines.test.ts` beside this module, in order. */
export const shares = (): string[] => sharesBeside(import.meta.url);

/**
 * The plays of a share of the scene vectors, the share of the file at `url`: each vector's scene
 * opened as given, then its taps played by touch and each state held to the vector's, in Chromium
 * every vector, in WebKit and Firefox the sample `SAMPLE`. Gives how many vectors the share plays
 * in Chromium, which its file holds above none.
 */
export function playShare(url: string): number {
  return playShareOf(url, {
    kind: "cards",
    vectors,
    sample: SAMPLE,
    touch: (page, vector, move) => touch(page, vector.scene, move),
    openings: () => [asGiven],
    first: true,
    named: (file) => `plays ${file}'s taps by touch and reports its states`,
  });
}
