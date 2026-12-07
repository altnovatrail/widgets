// The sample of scene vectors that the engines' tests play in WebKit and Firefox, where Chromium
// plays every vector: a few vectors that between them still draw each thing any vector draws, so
// that an engine's own way with SVG or with a touch shows on each thing at least once, at a
// fraction of the time. What a vector draws is read from its scene and the taps it plays, so a new
// member of the scene counts here with no change.
import { isObject } from "../../cores/json.js";
import { tree } from "../../kinds/tree/index.js";
import type { Scene } from "../../kinds/tree/kind.js";
import { isTag } from "./layout.js";

/** A scene vector as far as the sample reads it. */
export interface Sampled {
  readonly scene: unknown;
  readonly start?: unknown;
  readonly sequences: readonly (readonly { readonly move: unknown; readonly state?: unknown }[])[];
}

/** The vectors of the sample, by their files in `kinds/tree/vectors/`. */
export const SAMPLE: readonly string[] = [
  "enumeration-bus-ship-rocket-shelf.json",
  "enumeration-castle-tree-house.json",
  "enumeration-missing-drawing-log-rock.json",
  "enumeration-paper-masks.json",
  "enumeration-two-of-five-stickers.json",
  "tree-cases.json",
  "tree-lesson-riddle.json",
  "tree-look.json",
];

/** The width of the test host's iframe in CSS pixels, at which the engines play the vectors. */
export const PLAYED_AT = 640;

/**
 * The members of the scene the panel does not draw yet: until it does, the engines and the sample
 * leave out every vector whose scene names one — the coins, which lay a bare panel. The list is
 * empty once the panel draws them.
 */
export const UNDRAWN_SCENE: readonly string[] = ["coins"];

/**
 * The moves the panel plays by a tap with no handle of the kind's own yet: until the kind's handles
 * file names one, a tutor makes it by no call. The list is empty once every move has its handle.
 */
export const UNHANDLED: readonly string[] = ["grow", "choose"];

/**
 * The moves no tap makes, which the engines make by the kind's handle once its handles file names
 * it — a fork's grow-all, which a lesson's fork plays by its view —: until then they leave out every
 * vector that plays one. The list is empty once each has its handle.
 */
export const UNTAPPED: readonly string[] = ["grow-all"];

/** Whether the panel draws every member the vector's scene names. */
export const isDrawn = (vector: { readonly scene: unknown }): boolean =>
  Object.keys(isObject(vector.scene) ? vector.scene : {}).every(
    (name) => !UNDRAWN_SCENE.includes(name),
  );

/** Whether the engines play a vector: its scene drawn, and none of its moves one no tap makes yet. */
export const isPlayed = (vector: Sampled): boolean =>
  isDrawn(vector) &&
  vector.sequences.every((sequence) =>
    sequence.every(
      ({ move }) => !isObject(move) || Object.keys(move).every((op) => !UNTAPPED.includes(op)),
    ),
  );

/** What a tap plays to a state, read off the move and the state before it. */
function played(move: Record<string, unknown>, before: Record<string, unknown>, state: unknown) {
  if ("grow" in move) return "grow";
  const now = isObject(state) ? state : {};
  if (now.chosen === null) return "a choice let go";
  return (before.chosen ?? null) === null ? "choose" : "choose in place of another";
}

/**
 * What a scene lays, each thing a few words: its choices — levels, one group or a map's roads —, a
 * label, each look of a thing, a friend's name under its picture, the ways and the order of one
 * group, the leaves joined, tick cells, the root alone or grown, options and those with pictures,
 * the goal by what it asks.
 */
function laid(scene: Scene, found: Set<string>): void {
  if (scene.roads !== null) found.add("a map's roads");
  else if (scene.group !== null)
    found.add(`one group of ${scene.group.ways}, order ${scene.order}`);
  else found.add(`levels ${scene.levels.length}`);
  if (scene.levels.some((level) => level.label !== null)) found.add("a label");
  for (const thing of scene.things.values()) {
    if (isTag(thing)) found.add("a name tag");
    else if ("picture" in thing) found.add(thing.name === undefined ? "a picture" : "a friend");
    else found.add("shape" in thing ? "a shape" : "a bead");
  }
  if (scene.ticks) found.add("tick cells");
  found.add(scene.grown.includes("root") ? "the root grown" : "the root alone");
  if (scene.options !== null) found.add("options");
  if (scene.options?.some((option) => option.things !== undefined)) found.add("an option's things");
  if (scene.goal !== null) found.add(`goal ${String(scene.goal.ways ?? "coins")}`);
}

/**
 * What a vector draws and plays, each thing a few words, as `laid` reads its scene; and each tap it
 * plays to a state — a grow, a choice, one in place of another and one let go. A vector the
 * kind does not take, with no start, or that the engines do not play draws nothing.
 */
export function things(vector: Sampled): ReadonlySet<string> {
  const found = new Set<string>();
  if (vector.start === undefined || !isPlayed(vector)) return found;
  const read = tree.read(vector.scene);
  if (!read.ok) return found;
  laid(read.scene, found);
  const start = isObject(vector.start) ? vector.start.state : undefined;
  for (const sequence of vector.sequences) {
    let before: Record<string, unknown> = isObject(start) ? start : {};
    for (const step of sequence) {
      if (step.state === undefined || !isObject(step.move)) continue;
      found.add(played(step.move, before, step.state));
      before = isObject(step.state) ? step.state : {};
    }
  }
  return found;
}
