// The sample of scene vectors that the engines' tests play in WebKit and Firefox, where Chromium
// plays every vector: a few vectors that between them still draw each thing any vector draws, so
// that an engine's own way with SVG or with a touch shows on each thing at least once, at a
// fraction of the time. What a vector draws is read from its scene and the moves it plays, so a new
// member of the scene counts here with no change.
import { isObject } from "../../cores/json.js";
import { games } from "../../kinds/games/index.js";
import { ANY, buttonTakes, playsGame } from "../../kinds/games/scene.js";

/** A scene vector as far as the sample reads it. */
export interface Sampled {
  readonly scene: unknown;
  readonly start?: unknown;
  readonly sequences: readonly (readonly { readonly move: unknown; readonly state?: unknown }[])[];
}

/** The vectors of the sample, by their files in `kinds/games/vectors/`. */
export const SAMPLE: readonly string[] = [
  "games-fork-10.json",
  "games-give-20.json",
  "games-heap-36.json",
  "games-heaps-largest.json",
  "games-heaps-named.json",
  "games-look.json",
  "games-loses-game.json",
  "games-other-starts.json",
  "games-picture.json",
  "games-strip-bad.json",
];

/** The width of the test host's iframe in CSS pixels, at which the engines play the vectors. */
export const PLAYED_AT = 640;

/**
 * The moves the panel plays by a tap with no handle of the kind's own yet: until the kind's handles
 * file names one, a tutor makes it by no call. The list is empty once every move has its handle.
 */
export const UNHANDLED: readonly string[] = [];

/** The state's end, where a sequence plays the game to it: who took the last. */
const ended = (state: unknown): string | undefined => {
  if (!isObject(state) || !["0", "0,0"].includes(String(state.left))) return undefined;
  return state.turn === "other" ? "the last taken by the learner" : "the last taken by the other";
};

/**
 * What a vector draws and plays, each thing a few words: a heap of one row or more, two so, or a
 * strip, with a table or none; how the things look; how many buttons; what the last one brings and
 * who begins; the goal by its name; the game's end; a scene with nothing to tap; and each move it plays to a
 * state. A vector the kind does not take, or with no start, draws nothing.
 */
export function things(vector: Sampled): ReadonlySet<string> {
  const found = new Set<string>();
  if (vector.start === undefined) return found;
  const read = games.read(vector.scene);
  if (!read.ok) return found;
  const { scene } = read;
  const { board, plays, rule } = scene;
  if (board.of === "strip") found.add("a strip");
  else if (board.of === "heaps") {
    found.add(Math.max(...board.counts) > 10 ? "two heaps of rows" : "two heaps of one row");
    found.add(rule.take === ANY ? "any number at a time" : "two heaps by numbers");
  } else {
    found.add(board.count > 15 ? "a heap of rows" : "a heap of one row");
    if (board.table !== null) found.add(board.table > 15 ? "a table of rows" : "a table");
  }
  found.add(`the look ${Object.keys(scene.thing)[0]}`);
  if (plays.has("take")) {
    const buttons = buttonTakes(scene).length;
    found.add(buttons === 0 ? "one button for the things tapped" : `${buttons} buttons`);
  }
  if (playsGame(scene)) found.add(`the last one ${rule.last}`);
  if (scene.starts === "other") found.add("the opponent begins");
  if (scene.goal !== null) found.add(`goal ${scene.goal.asks}`);
  if (games.moves(scene, games.start(scene)).length === 0) found.add("nothing to tap");
  for (const { move, state } of vector.sequences.flat()) {
    if (state === undefined || !isObject(move)) continue;
    found.add(`the move ${Object.keys(move)[0] ?? ""}`);
    const end = ended(state);
    if (end !== undefined) found.add(end);
  }
  return found;
}
