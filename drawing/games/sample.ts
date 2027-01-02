// The sample of scene vectors that the engines' tests play in WebKit and Firefox, where Chromium
// plays every vector: a few vectors that between them still draw each thing any vector draws, so
// that an engine's own way with SVG or with a touch shows on each thing at least once, at a
// fraction of the time. What a vector draws is read from its scene and the moves it plays, so a new
// member of the scene counts here with no change.
import { isObject } from "../../cores/json.js";
import { games } from "../../kinds/games/index.js";
import { isPlaces } from "../../kinds/games/modes.js";
import { free } from "../../kinds/games/places.js";
import type { PlacesState } from "../../kinds/games/placesKind.js";
import type { PlacesScene } from "../../kinds/games/placesScene.js";
import { ANY, buttonTakes, playsGame, type Scene } from "../../kinds/games/scene.js";

/** A scene vector as far as the sample reads it. */
export interface Sampled {
  readonly scene: unknown;
  readonly start?: unknown;
  readonly sequences: readonly (readonly { readonly move: unknown; readonly state?: unknown }[])[];
}

/** The vectors of the sample, by their files in `kinds/games/vectors/`. */
export const SAMPLE: readonly string[] = [
  "games-6-fork.json",
  "games-6-key-first.json",
  "games-6-key-partner.json",
  "games-fork-10.json",
  "games-give-20.json",
  "games-heap-36.json",
  "games-heaps-largest.json",
  "games-heaps-named.json",
  "games-look.json",
  "games-loses-game.json",
  "games-other-starts.json",
  "games-picture.json",
  "games-places-largest.json",
  "games-places-row-partners.json",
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

/** What a scene on one count draws. */
function onCount(scene: Scene): readonly string[] {
  const { board, goal, plays, rule, starts, thing } = scene;
  const found: string[] = [];
  if (board.of === "strip") found.push("a strip");
  else if (board.of === "heaps") {
    found.push(Math.max(...board.counts) > 10 ? "two heaps of rows" : "two heaps of one row");
    found.push(rule.take === ANY ? "any number at a time" : "two heaps by numbers");
  } else {
    found.push(board.count > 15 ? "a heap of rows" : "a heap of one row");
    if (board.table !== null) found.push(board.table > 15 ? "a table of rows" : "a table");
  }
  found.push(`the look ${Object.keys(thing)[0]}`);
  if (plays.has("take")) {
    const buttons = buttonTakes(scene).length;
    found.push(buttons === 0 ? "one button for the things tapped" : `${buttons} buttons`);
  }
  if (playsGame(scene)) found.push(`the last one ${rule.last}`);
  if (starts === "other") found.push("the opponent begins");
  if (goal !== null) found.push(`goal ${goal.asks}`);
  return found;
}

/** What a scene on places draws. */
function onPlaces({ ground, goal, plays }: PlacesScene): readonly string[] {
  return [
    `places in a ${ground.places.of}`,
    ...(ground.covered.length > 0 ? ["squares covered before"] : []),
    ...(plays.has("partner") ? [`partners in a ${ground.places.of}`] : []),
    ...(ground.starts === "other" ? ["the opponent covers first"] : []),
    ...(goal === null ? [] : [`places, goal ${goal.asks}`]),
  ];
}

/** The end of a game on places, where a state is one: nothing is left to cover. */
function placesEnd(scene: PlacesScene, state: unknown): string | undefined {
  const { child, other, turn } = state as PlacesState;
  if (turn === undefined) return undefined;
  const covered = [...(child ?? []), ...(other ?? [])];
  if (free(scene.ground.places, covered).length > 0) return undefined;
  return turn === "other" ? "the last square covered by the learner" : "covered by the other";
}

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
  for (const thing of isPlaces(scene) ? onPlaces(scene) : onCount(scene)) found.add(thing);
  if (games.moves(scene, games.start(scene)).length === 0) found.add("nothing to tap");
  for (const { move, state } of vector.sequences.flat()) {
    if (state === undefined || !isObject(move)) continue;
    found.add(`the move ${Object.keys(move)[0] ?? ""}`);
    const end = isPlaces(scene) ? placesEnd(scene, state) : ended(state);
    if (end !== undefined) found.add(end);
  }
  return found;
}
