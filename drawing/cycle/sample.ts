// The sample of scene vectors that the engines' tests play in WebKit and Firefox, where Chromium
// plays every vector: a few vectors that between them still draw each thing any vector draws, so
// that an engine's own way with SVG or with a touch shows on each thing at least once, at a
// fraction of the time. The sample is played again with its motion in every engine. What a vector
// draws is read from its scene and the taps it plays, so a new member of the scene counts here
// with no change.
import { isObject } from "../../cores/json.js";
import { faceOf } from "../../kinds/cycle/dial.js";
import { cycle } from "../../kinds/cycle/index.js";
import { onDial } from "./layout.js";

/** A scene vector as far as the sample reads it. */
export interface Sampled {
  readonly scene: unknown;
  readonly start?: unknown;
  readonly sequences: readonly (readonly { readonly move: unknown; readonly state?: unknown }[])[];
}

/** The vectors of the sample, by their files in `kinds/cycle/vectors/`. */
export const SAMPLE: readonly string[] = [
  "clocks-bean-soak-earlier.json",
  "clocks-fish-half-past-two.json",
  "clocks-lamb-feeds-row.json",
  "clocks-ship-at-sea-ticks.json",
  "cycle-lesson-key.json",
  "cycle-swapped.json",
];

/** The width of the test host's iframe in CSS pixels, at which the engines play the vectors. */
export const PLAYED_AT = 640;

/**
 * The members of the scene the panel does not draw yet: until it does, the engines and the sample
 * leave out every vector whose scene names one — the wheel of days, a month's page and a strip of
 * dates, which lay a bare panel. The list is empty once the panel draws them.
 */
export const UNDRAWN_SCENE: readonly string[] = ["wheel", "page", "strip"];

/**
 * The moves the panel plays by a tap with no handle of the kind's own yet: until the kind's handles
 * file names one, a tutor makes it by no call. The list is empty once every move has its handle.
 */
export const UNHANDLED: readonly string[] = ["hop", "choose"];

/** Whether the panel draws every member the vector's scene names. */
export const isDrawn = (vector: { readonly scene: unknown }): boolean =>
  Object.keys(isObject(vector.scene) ? vector.scene : {}).every(
    (name) => !UNDRAWN_SCENE.includes(name),
  );

/** What a tap plays to a state, read off the move and the state before it. */
function played(move: Record<string, unknown>, before: Record<string, unknown>, state: unknown) {
  const now = isObject(state) ? state : {};
  if (isObject(move.hop)) {
    const by = typeof move.hop.by === "number" ? move.hop.by : 0;
    return Math.abs(by) > 1 ? "a hop of several hours" : `a hop ${by > 0 ? "on" : "back"}`;
  }
  if (now.chosen === null) return "a choice let go";
  return (before.chosen ?? null) === null ? "choose" : "choose in place of another";
}

/**
 * What a vector draws and plays, each thing a few words: each face, a "?", hands swapped, a label,
 * a clock to choose and one that turns; the goal by what it asks; and each tap it plays to a
 * state — a hop on, back or of several hours, a choice, a choice in place of another and one let
 * go. A vector the kind does not take, with no start, or whose scene the panel does not draw draws
 * nothing.
 */
export function things(vector: Sampled): ReadonlySet<string> {
  const found = new Set<string>();
  if (vector.start === undefined || !isDrawn(vector)) return found;
  const read = cycle.read(vector.scene);
  if (!read.ok || !onDial(read.scene)) return found;
  const scene = read.scene;
  for (const clock of scene.dial.clocks) {
    found.add(`face ${faceOf(scene.dial, clock)}`);
    if (clock.time === null) found.add('a "?"');
    if (clock.swapped) found.add("hands swapped");
    if (clock.label !== null) found.add("a label");
  }
  if (scene.among !== null) found.add("a clock to choose");
  if (scene.turning !== null) found.add("a clock that turns");
  if (scene.goal !== null) found.add(`goal ${scene.goal.asks}`);
  for (const sequence of vector.sequences) {
    const start = isObject(vector.start) ? vector.start.state : undefined;
    let before: Record<string, unknown> = isObject(start) ? start : {};
    for (const step of sequence) {
      if (step.state === undefined || !isObject(step.move)) continue;
      found.add(played(step.move, before, step.state));
      before = isObject(step.state) ? step.state : {};
    }
  }
  return found;
}
