// The sample of scene vectors that the engines' tests play in WebKit and Firefox, where Chromium
// plays every vector: a few vectors that between them still draw each thing any vector draws, so
// that an engine's own way with SVG or with a touch shows on each thing at least once, at a
// fraction of the time. The sample is played again with its motion in every engine. What a vector
// draws is read from its scene and the taps it plays, so a new member of the scene counts here
// with no change.
import { isObject } from "../../cores/json.js";
import { faceOf } from "../../kinds/cycle/dial.js";
import { cycle } from "../../kinds/cycle/index.js";
import { type DialScene, onPage, onWheel } from "../../kinds/cycle/kind.js";
import type { WheelScene } from "../../kinds/cycle/wheelScene.js";

/** A scene vector as far as the sample reads it. */
export interface Sampled {
  readonly scene: unknown;
  readonly start?: unknown;
  readonly sequences: readonly (readonly { readonly move: unknown; readonly state?: unknown }[])[];
}

/** The vectors of the sample, by their files in `kinds/cycle/vectors/`. */
export const SAMPLE: readonly string[] = [
  "calendar-trip-second-sheet.json",
  "clocks-bean-soak-earlier.json",
  "clocks-fish-half-past-two.json",
  "clocks-lamb-feeds-row.json",
  "clocks-ship-at-sea-ticks.json",
  "cycle-lesson-key.json",
  "cycle-swapped.json",
  "cycle-wheel-asked-before.json",
  "cycle-wheel-key.json",
];

/** The width of the test host's iframe in CSS pixels, at which the engines play the vectors. */
export const PLAYED_AT = 640;

/**
 * The members of the scene the panel does not draw yet: until it does, the engines and the sample
 * leave out every vector whose scene names one — a month's page and a strip of dates, which lay a
 * bare panel. The list is empty once the panel draws them.
 */
export const UNDRAWN_SCENE: readonly string[] = ["page", "strip"];

/**
 * The moves the panel plays by a tap with no handle of the kind's own yet, by their names and
 * arguments: a dial's hop and choice have theirs, a wheel's — the peg's hop by days alone and a day
 * chosen — not yet, so a tutor makes them by no call. The list is empty once every move has its
 * handle.
 */
export const UNHANDLED: readonly string[] = ["hop {by}", "choose {day}"];

/** Whether the panel draws every member the vector's scene names. */
export const isDrawn = (vector: { readonly scene: unknown }): boolean =>
  Object.keys(isObject(vector.scene) ? vector.scene : {}).every(
    (name) => !UNDRAWN_SCENE.includes(name),
  );

/**
 * What a tap plays to a state, read off the move and the state before it; a wheel's taps — the
 * peg's, «+7» where the scene has it, and a day's — apart from a dial's.
 */
function played(
  move: Record<string, unknown>,
  before: Record<string, unknown>,
  state: unknown,
  peg: { readonly week: boolean } | null,
) {
  const now = isObject(state) ? state : {};
  if (isObject(move.hop)) {
    const by = typeof move.hop.by === "number" ? move.hop.by : 0;
    const way = by > 0 ? "on" : "back";
    if (peg === null) return Math.abs(by) > 1 ? "a hop of several hours" : `a hop ${way}`;
    if (peg.week && by >= 7) return "a week on";
    return Math.abs(by) > 1 ? "a peg's hop of several days" : `a peg's hop ${way}`;
  }
  const choice = peg === null ? "choose" : "a day chosen";
  if (now.chosen === null) return peg === null ? "a choice let go" : "a day let go";
  return (before.chosen ?? null) === null ? choice : `${choice} in place of another`;
}

/** What a scene of a dial draws: each face, a "?", hands swapped, a label, the clocks to choose and to turn. */
function dialThings(scene: DialScene, found: Set<string>): void {
  for (const clock of scene.dial.clocks) {
    found.add(`face ${faceOf(scene.dial, clock)}`);
    if (clock.time === null) found.add('a "?"');
    if (clock.swapped) found.add("hands swapped");
    if (clock.label !== null) found.add("a label");
  }
  if (scene.among !== null) found.add("a clock to choose");
  if (scene.turning !== null) found.add("a clock that turns");
}

/** What a scene of a wheel draws: the wheel, its sheet asked, its dates, a peg that hops and «+7». */
function wheelThings(scene: WheelScene, found: Set<string>): void {
  found.add("a wheel");
  if (scene.wheel.sheets.some((sheet) => sheet.at === null)) found.add("a sheet asked");
  if (scene.wheel.dates) found.add("dates on the wheel");
  if (scene.hop !== null) found.add(scene.hop.week ? "the buttons with «+7»" : "the buttons");
  if (scene.choose) found.add("a day to choose");
}

/**
 * What a vector draws and plays, each thing a few words: on a dial each face, a "?", hands
 * swapped, a label, a clock to choose and one that turns; on a wheel the wheel, a sheet asked,
 * dates, its buttons and a day to choose; the goal by what it asks; and each tap it plays to a
 * state — a hop on, back or of several hours or days, a week on, a choice, a choice in place of
 * another and one let go. A vector the kind does not take, with no start, or whose scene the panel
 * does not draw draws nothing.
 */
export function things(vector: Sampled): ReadonlySet<string> {
  const found = new Set<string>();
  if (vector.start === undefined || !isDrawn(vector)) return found;
  const read = cycle.read(vector.scene);
  if (!read.ok || onPage(read.scene)) return found;
  const scene = read.scene;
  const peg = onWheel(scene) ? { week: scene.hop?.week === true } : null;
  if (onWheel(scene)) wheelThings(scene, found);
  else dialThings(scene, found);
  if (scene.goal !== null) found.add(`goal ${scene.goal.asks}`);
  for (const sequence of vector.sequences) {
    const start = isObject(vector.start) ? vector.start.state : undefined;
    let before: Record<string, unknown> = isObject(start) ? start : {};
    for (const step of sequence) {
      if (step.state === undefined || !isObject(step.move)) continue;
      found.add(played(step.move, before, step.state, peg));
      before = isObject(step.state) ? step.state : {};
    }
  }
  return found;
}
