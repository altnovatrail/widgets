// The sample of scene vectors that the engines' tests play in WebKit and Firefox, where Chromium
// plays every vector: a few vectors that between them still draw each thing any vector draws, so
// that an engine's own way with SVG or with a touch shows on each thing at least once, at a
// fraction of the time. The sample is played again with its motion in every engine. What a vector
// draws is read from its scene and the taps it plays, so a new member of the scene counts here
// with no change.
import { isObject } from "../../cores/json.js";
import { countsOf } from "../../kinds/bars/counts.js";
import { bars } from "../../kinds/bars/index.js";
import type { Scene } from "../../kinds/bars/kind.js";
import { filledCount } from "./motion.js";

/** A scene vector as far as the sample reads it. */
export interface Sampled {
  readonly scene: unknown;
  readonly start?: unknown;
  readonly sequences: readonly (readonly { readonly move: unknown; readonly state?: unknown }[])[];
}

/** The vectors of the sample, by their files in `kinds/bars/vectors/`. */
export const SAMPLE: readonly string[] = [
  "bars-cases.json",
  "bars-lesson-fork.json",
  "bars-lesson-key.json",
  "bars-lesson-notebook.json",
  "bars-no-goal.json",
  "legs-and-ears-bikes-at-gate.json",
  "legs-and-ears-farm-four-friends.json",
  "legs-and-ears-rabbit-ears.json",
];

/** The width of the test host's iframe in CSS pixels, at which the engines play the vectors. */
export const PLAYED_AT = 640;

/**
 * The members of the scene's `bars` the panel does not draw yet: until it does, the engines and
 * the sample leave out every vector whose scene names one — the mode of rows, which lays a bare
 * panel. The list is empty once the panel draws them.
 */
export const UNDRAWN_SCENE: readonly string[] = ["rows"];

/**
 * The moves the panel plays by a tap with no handle of the kind's own yet: until the kind's handles
 * file names one, a tutor makes it by no call. The list is empty once every move has its handle.
 */
export const UNHANDLED: readonly string[] = ["add", "grow", "choose"];

/** Whether the panel draws every member the vector's scene names. */
export function isDrawn(vector: { readonly scene: unknown }): boolean {
  const scene = isObject(vector.scene) ? vector.scene.bars : undefined;
  return Object.keys(isObject(scene) ? scene : {}).every((name) => !UNDRAWN_SCENE.includes(name));
}

/** What a tap plays to a state, read off the move and the state before it. */
function played(move: Record<string, unknown>, before: Record<string, unknown>, state: unknown) {
  const now = isObject(state) ? state : {};
  for (const [name, one, several] of [
    ["add", "a thing added", "things added at once"],
    ["grow", "a head grown", "heads grown at once"],
  ] as const) {
    const made = move[name];
    if (isObject(made)) return made.count === 1 ? one : several;
  }
  if (now.chosen === null) return "a choice let go";
  return (before.chosen ?? null) === null ? "choose" : "choose in place of another";
}

/** What a scene lays, each thing a few words: its holders, the fence's way, the parts, the bar. */
function laid(scene: Scene, found: Set<string>): void {
  for (const group of scene.groups) {
    found.add(`holder ${group.holder ?? "none"}`);
    if (group.label !== null) found.add("a label");
    if (group.holder === "fence") {
      const open = scene.adds.some((add) => add.to === group.id);
      found.add(group.heads !== null ? "heads" : open ? "a fence things join" : "a fence closed");
    }
  }
  for (const thing of scene.things.values()) {
    found.add(thing.part === null ? "a thing with no parts" : `part ${thing.part}`);
  }
  if (scene.whole !== null) found.add(scene.fill ? "a bar that fills" : "a plain bar");
  if (scene.adds.length > 0) found.add("a button «+»");
  if (scene.grow) found.add("a button «+2»");
  if (scene.options !== null) found.add("options");
  if (scene.goal !== null) found.add(`goal ${scene.goal.asks}`);
}

/**
 * What a vector draws and plays, each thing a few words: each holder, a label, a fence closed,
 * open or over heads, each part and a thing with none, the bar plain or filling, the buttons, the
 * options and the goal by what it asks; and each tap it plays to a state — a thing added or a head
 * grown, one or several at once, a choice, one in place of another and one let go — and a thing
 * past the bar's end. A vector the kind does not take, with no start, or whose scene the panel does
 * not draw draws nothing.
 */
export function things(vector: Sampled): ReadonlySet<string> {
  const found = new Set<string>();
  if (vector.start === undefined || !isDrawn(vector)) return found;
  const read = bars.read(vector.scene);
  if (!read.ok) return found;
  const scene = read.scene;
  laid(scene, found);
  const start = isObject(vector.start) ? vector.start.state : undefined;
  for (const sequence of vector.sequences) {
    let before: Record<string, unknown> = isObject(start) ? start : {};
    for (const step of sequence) {
      if (step.state === undefined || !isObject(step.move)) continue;
      found.add(played(step.move, before, step.state));
      if (scene.whole !== null && filledCount(scene, countsOf(scene, step.state)) > scene.whole) {
        found.add("past the bar's end");
      }
      before = isObject(step.state) ? step.state : {};
    }
  }
  return found;
}
