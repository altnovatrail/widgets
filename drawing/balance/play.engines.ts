// What the engines' tests of balance share: the scene vectors with a start that the panel plays, a
// move made by touch on the parts the widget reports, and the plays of the vectors, split into
// shares, as every kind's are in `drawing/play.engines.ts`. The panel has no motion, so each
// vector is played once, at once.
import { parts as partsOf } from "../../template/harness.ts";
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

type Move =
  | { choose: string }
  | { order: { at: number; thing: string } }
  | { suppose: { thing: string } };
export type Vector = Played<unknown, Move>;

/** The scene vectors of balance with a start that the panel plays, by their files' names. */
export const vectors = playable<Vector>(
  new URL("../../kinds/balance/vectors/", import.meta.url),
).filter(({ vector }) => isDrawn(vector));

/** The scene vector of a file. */
export const named = namedIn(vectors);

/**
 * A move as the learner makes it, on the parts the widget reports: a choice or a supposition by a
 * tap on its option, a thing put on the row by a tap on its place and then on its option. On a
 * fork a tap on a thing's option supposes it, so a choice of a thing there is no tap's and fails.
 */
export async function touch(page: Tab, vector: Vector, move: Move): Promise<void> {
  const scene = vector.scene as { suppose?: unknown; things?: Record<string, unknown> };
  if ("choose" in move && scene.suppose === true && scene.things?.[move.choose] !== undefined) {
    throw new Error(`no tap chooses the thing ${move.choose} on a fork: a tap there supposes it`);
  }
  if ("order" in move) {
    await click(page, (await partsOf(page)).get(`order-${move.order.at}`));
    await click(page, (await partsOf(page)).get(`option-${move.order.thing}`));
    return;
  }
  const option = "choose" in move ? move.choose : move.suppose.thing;
  await click(page, (await partsOf(page)).get(`option-${option}`));
}

/**
 * How long a vector's plays take, as a count: its moves, each waited on, an opening for each
 * sequence, and the first opening, which lays the scene as given.
 */
export const weight = (vector: Pick<Vector, "sequences">): number => weightOf(vector, 1, true);

/** The files of the shares, `vectors-<n>.engines.test.ts` beside this module, in order. */
export const shares = (): string[] => sharesBeside(import.meta.url);

/**
 * The plays of a share of the scene vectors, the share of the file at `url`: each vector's scene
 * opened as given, then its taps played by touch and each state held to the vector's, in Chromium
 * every vector the panel plays, in WebKit and Firefox the sample `SAMPLE`. Gives how many vectors
 * the share plays in Chromium, which its file holds above none.
 */
export function playShare(url: string): number {
  return playShareOf(url, {
    kind: "balance",
    vectors,
    sample: SAMPLE,
    touch: (page, vector, move) => touch(page, vector, move),
    openings: () => [asGiven],
    first: true,
    named: (file) => `plays ${file}'s taps by touch and reports its states`,
  });
}
