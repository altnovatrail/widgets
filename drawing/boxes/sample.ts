// The sample of scene vectors that the engines' tests play in WebKit and Firefox, where Chromium
// plays every vector: a few vectors that between them still draw each thing any vector draws, so
// that an engine's own way with SVG or with a touch shows on each thing at least once, at a
// fraction of the time. What a vector draws is read from its scene and the taps it plays, so a new
// member of the scene counts here with no change.
import { isObject } from "../../cores/json.js";
import { boxes } from "../../kinds/boxes/index.js";
import type { Scene } from "../../kinds/boxes/kind.js";
import { type AnyScene, isBag, isHeaps } from "../../kinds/boxes/modes.js";
import { maxColors } from "../../kinds/boxes/scene.js";

/** A scene vector as far as the sample reads it. */
export interface Sampled {
  readonly scene: unknown;
  readonly start?: unknown;
  readonly sequences: readonly (readonly { readonly move: unknown; readonly state?: unknown }[])[];
}

/** The vectors of the sample, by their files in `kinds/boxes/vectors/`. */
export const SAMPLE: readonly string[] = [
  "boxes-limit.json",
  "boxes-look.json",
  "boxes-sure-key.json",
  "cases.json",
  "largest-smallest-5-key.json",
  "sure-to-get-5-fork.json",
  "sure-to-get-5-key-enough.json",
  "sure-to-get-gloves.json",
  "sure-to-get-basket-three-green-bibs.json",
];

/** The width of the test host's iframe in CSS pixels, at which the engines play the vectors. */
export const PLAYED_AT = 640;

/**
 * The moves the panel plays by a tap with no handle of the kind's own yet: until the kind's handles
 * file names one, a tutor makes it by no call. The list is empty once every move has its handle.
 */
export const UNHANDLED: readonly string[] = [];

/** The balls a state holds out, all colours together; none where it is no table. */
function outCount(state: unknown): number {
  const out = isObject(state) ? state.out : undefined;
  return isObject(out)
    ? Object.values(out).reduce<number>((sum, n) => sum + (typeof n === "number" ? n : 0), 0)
    : 0;
}

/** What a move plays to a state, read off the move and the state before it. */
function played(move: Record<string, unknown>, before: Record<string, unknown>, state: unknown) {
  if ("out" in move) return "a ball out";
  if ("draw" in move) return move.draw === 1 ? "a draw" : "draws at once";
  const [name] = Object.keys(move);
  if (name !== "choose") return `a move ${name}`;
  const now = isObject(state) ? state : {};
  if (now.chosen === null) return "a choice let go";
  return (before.chosen ?? null) === null ? "choose" : "choose in place of another";
}

/**
 * What a scene lays, each thing a few words: the bag's look, each colour of its balls, a bag of the
 * most colours, the button,
 * the options, the goal by its name, and a scene only to look at.
 */
function laid(scene: Scene, found: Set<string>): void {
  found.add(`a ${scene.look}`);
  for (const { color, hand } of scene.balls) {
    found.add(`colour ${color}`);
    if (hand !== undefined) found.add("balls of a hand");
  }
  if (scene.balls.length === maxColors) found.add("the most colours");
  if (scene.draw !== null) found.add("the button");
  if (scene.options !== null) found.add("options");
  if (!scene.out && scene.draw === null && !scene.choose) found.add("no taps");
  if (scene.goal !== null) found.add(`goal ${scene.goal.asks}`);
}

/** What a scene of things shared out or of heaps lays, in the same way. */
function laidUnits(scene: Exclude<AnyScene, Scene>, found: Set<string>): void {
  found.add(`a scene of ${scene.mode}`);
  if (isHeaps(scene)) {
    if (scene.fives) found.add("buttons of five");
  } else {
    found.add(scene.things === null ? "the line of things laid" : "a hand");
    if (scene.names !== null) found.add("boxes with names");
  }
}

/**
 * What a vector draws and plays, each thing a few words, as `laid` reads its scene; and each move it
 * plays to a state — a ball out, a draw of one and of several, a choice, one in place of another
 * and one let go — and the bag emptied. A vector the kind does not take, or with no start, draws
 * nothing.
 */
export function things(vector: Sampled): ReadonlySet<string> {
  const found = new Set<string>();
  if (vector.start === undefined) return found;
  const read = boxes.read(vector.scene);
  if (!read.ok) return found;
  const { scene } = read;
  if (isBag(scene)) laid(scene, found);
  else laidUnits(scene, found);
  const all = isBag(scene) ? scene.balls.reduce((sum, { count }) => sum + count, 0) : null;
  const start = isObject(vector.start) ? vector.start.state : undefined;
  for (const sequence of vector.sequences) {
    let before: Record<string, unknown> = isObject(start) ? start : {};
    for (const step of sequence) {
      if (step.state === undefined || !isObject(step.move)) continue;
      found.add(played(step.move, before, step.state));
      if (outCount(step.state) === all) found.add("the bag emptied");
      before = isObject(step.state) ? step.state : {};
    }
  }
  return found;
}
