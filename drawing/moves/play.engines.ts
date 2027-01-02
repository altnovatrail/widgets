// What the engines' tests of moves share: the scene vectors with a start, a move made by touch on
// the parts the widget reports — water by two taps, where it comes from and where it goes, a way by
// a tap on its log, minutes by a tap on the button each, riders and things by a tap each and then
// the button, two numbers of a board or two colours of beads by a tap each, and by a call what no one
// gesture makes, as a fork's option plays it —, and the plays of the vectors, split into shares, as every kind's are in
// `drawing/play.engines.ts`: each vector played at once with reduced motion, and the sample again
// with its motion.
import { isObject } from "../../cores/json.ts";
import { moves } from "../../kinds/moves/index.ts";
import type { Move, State } from "../../kinds/moves/kind.ts";
import { tilePart } from "../../kinds/moves/parts.ts";
import type { BoardScene } from "../../kinds/moves/scene.ts";
import { messages, parts as partsOf, statesSent } from "../../template/harness.ts";
import {
  byHandle,
  click,
  namedIn,
  type Played,
  playable,
  stillPlays,
  type Tab,
} from "../play.engines.ts";
import { placesOf, type Tiles, wipeAlong } from "./board.ts";
import { movedParts, states } from "./gesture.ts";
import { MOST_MS } from "./motion.ts";
import { panelOf } from "./own.ts";
import { isOwn, type OwnScene } from "./ownPanel.ts";
import { SAMPLE } from "./sample.ts";
import { onSides, type Stage, sidesAt, takenBy, walk } from "./sides.ts";
import { placeParts } from "./sidesShown.ts";

export type Vector = Played<unknown, Move>;

/** The scene vectors of moves with a start, by their files' names. */
export const vectors = playable<Vector>(new URL("../../kinds/moves/vectors/", import.meta.url));

/** The scene vector of a file. */
export const named = namedIn(vectors);

/**
 * The places of the two a move wipes, the first of those alike, where the moves the widget has told
 * leave them, each of which took the first of those alike too.
 */
function wipedIn(scene: BoardScene, made: readonly Move[], move: Move): readonly string[] {
  if (!("wipe" in move)) return [];
  const from: Tiles = { at: scene.numbers, wiped: null };
  const now = wipeAlong(from, made, scene.sum).at(-1) as Tiles;
  return placesOf(now, move.wipe).map((place) => tilePart(place + 1));
}

/**
 * The riders or the things a move takes, the first of those alike that stand where it takes them
 * from: all stand where the moves the widget has told since it opened leave them, each of which took
 * the first of those alike too.
 */
async function takenIn(page: Tab, input: unknown, move: Move): Promise<readonly string[]> {
  const read = moves.read(input);
  if (!read.ok || (!onSides(read.scene) && read.scene.mode !== "board")) return [];
  const { scene } = read;
  const made = (await messages(page)).flatMap(({ method, params }) => {
    const event = params?.event as { readonly move?: Move } | undefined;
    return method === "state" && event?.move !== undefined ? [event.move] : [];
  });
  if (scene.mode === "board") return wipedIn(scene, made, move);
  const stage = walk(scene, sidesAt(scene, moves.start(scene)), made).at(-1) as Stage;
  return takenBy(scene, stage, move).map((place) => placeParts(scene)[place] as string);
}

/** How many states a move is made by: a stream's minutes one, on whatever scene they are given. */
const taps = (move: Move, scene?: unknown): number =>
  isObject(scene) && "stream" in scene ? 1 : states(move);

/** The call of the handle that makes a move no one gesture does, on a scene of its own files. */
function callOf(move: Move): readonly [string, unknown] {
  if ("rest" in move) return ["rest", move.rest];
  if ("meet" in move) return ["meet", { minutes: move.meet }];
  return ["minute", { minutes: (move as { minute: number }).minute }];
}

/**
 * A move on beads, on two days or on a river with its stream: by taps on the parts it lands on
 * where a tap makes it from the state the widget last told, else, as a fork's option or the tutor
 * makes it, by its handle.
 */
async function touchOwn(page: Tab, scene: OwnScene, move: Move): Promise<void> {
  const last = (await statesSent(page)).at(-1)?.params?.state as State | undefined;
  const seen = { scene, state: last ?? moves.start(scene) };
  const panel = panelOf(scene);
  const ids = panel.moved(seen, move);
  const does = panel.act(seen, ids.at(-1) as string, ids.length > 1 ? ids[0] : undefined, "en");
  if (!("move" in does) || JSON.stringify(does.move) !== JSON.stringify(move)) {
    await byHandle(page, ...callOf(move));
    return;
  }
  const at = await partsOf(page);
  for (const id of ids) await click(page, at.get(id));
}

/**
 * A move as the learner makes it. Nothing a tap lands on moves with the state but the riders, each
 * tapped once, so the boxes of the parts are read once for all the taps of a move.
 */
export async function touch(page: Tab, vector: Vector, move: Move): Promise<void> {
  const read = moves.read(vector.scene);
  if (read.ok && isOwn(read.scene)) {
    await touchOwn(page, read.scene, move);
    return;
  }
  const at = await partsOf(page);
  for (const id of await takenIn(page, vector.scene, move)) await click(page, at.get(id));
  for (let i = 0; i < states(move); i++) {
    for (const id of movedParts({ move })) {
      const part = at.get(id);
      if (part === undefined)
        throw new Error(`${JSON.stringify(vector.scene).slice(0, 80)}: no part ${id}`);
      await click(page, part);
    }
  }
}

/**
 * The plays of the panel: how long a vector's plays take, as a count; the files of the shares,
 * `vectors-<n>.engines.test.ts` beside this module, in order; and the plays of a share of the scene
 * vectors, in Chromium every one, in WebKit and Firefox the sample `SAMPLE`, and the sample again
 * with its motion in every engine, the clock run past the longest after each move.
 */
export const { weight, shares, playShare } = stillPlays(import.meta.url, {
  kind: "moves",
  vectors,
  sample: SAMPLE,
  touch,
  taps,
  run: MOST_MS + 200,
});
