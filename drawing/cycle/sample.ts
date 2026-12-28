// The sample of scene vectors that the engines' tests play in WebKit and Firefox, where Chromium
// plays every vector: a few vectors that between them still draw each thing any vector draws, so
// that an engine's own way with SVG or with a touch shows on each thing at least once, at a
// fraction of the time. The sample is played again with its motion in every engine. What a vector
// draws is read from its scene and the taps it plays, so a new member of the scene counts here
// with no change.
import { isObject } from "../../cores/json.js";
import { faceOf, five, hourMinutes } from "../../kinds/cycle/dial.js";
import { isPair } from "../../kinds/cycle/drift.js";
import type { DriftScene } from "../../kinds/cycle/driftScene.js";
import { cycle } from "../../kinds/cycle/index.js";
import {
  type DialScene,
  onDrift,
  onPage,
  onRing,
  onWheel,
  type Scene,
} from "../../kinds/cycle/kind.js";
import type { PageScene } from "../../kinds/cycle/pageScene.js";
import type { RingScene } from "../../kinds/cycle/ringScene.js";
import type { WheelScene } from "../../kinds/cycle/wheelScene.js";
import { far, folds } from "./wheel.js";

/** A scene vector as far as the sample reads it. */
export interface Sampled {
  readonly scene: unknown;
  readonly start?: unknown;
  readonly sequences: readonly (readonly { readonly move: unknown; readonly state?: unknown }[])[];
}

/** The vectors of the sample, by their files in `kinds/cycle/vectors/`. */
export const SAMPLE: readonly string[] = [
  "calendar-chicks-hatch-four-days.json",
  "calendar-drum-lessons-fridays.json",
  "calendar-swim-badge-five-months.json",
  "calendar-fish-feed-one-row.json",
  "calendar-hidden-names-twentieth.json",
  "clocks-fish-half-past-two.json",
  "clocks-lamb-feeds-row.json",
  "clocks-ship-at-sea-ticks.json",
  "cycle-both-box.json",
  "cycle-digits-fork.json",
  "cycle-digits-key-length.json",
  "cycle-drift-fork.json",
  "cycle-drift-right-at.json",
  "cycle-far-key.json",
  "cycle-lesson-key.json",
  "cycle-minutes-fork.json",
  "cycle-month-key.json",
  "cycle-month-three-days.json",
  "cycle-page-asked.json",
  "cycle-pair-apart.json",
  "cycle-pair-fork.json",
  "cycle-pair-hours.json",
  "cycle-ring-key-sum.json",
  "cycle-swapped.json",
  "cycle-wheel-asked-before.json",
  "cycle-wheel-hop-and-choose.json",
  "cycle-wheel-weeks-key.json",
];

/** The width of the test host's iframe in CSS pixels, at which the engines play the vectors. */
export const PLAYED_AT = 640;

/**
 * The moves the panel plays by a tap with no handle of the kind's own yet, by their names and
 * arguments: until the kind's handles file takes one, a tutor makes it by no call. The list is
 * empty once every move has its handle.
 */
export const UNHANDLED: readonly string[] = [];

/** The mode a vector's taps are played on: a dial, a wheel, a page or a strip, two clocks that part or a ring. */
type Mode = "dial" | "wheel" | "page" | "drift" | "pair" | "ring";

/** What a supposition plays, by the mode it is made in; a wheel plays none. */
const SUPPOSED: Readonly<Record<Mode, string>> = {
  dial: "a clock supposed to keep its hour",
  wheel: "",
  page: "a month supposed of a length",
  drift: "a wrong clock supposed to show a time",
  pair: "two wrong clocks supposed some minutes apart",
  ring: "an answer of a ring supposed",
};

/** What a hop of the peg plays: a week at once where the scene has it, a day, or several. */
function hopped(by: number, week: boolean, mode: Exclude<Mode, "dial">): string {
  const way = by > 0 ? "on" : "back";
  if (mode === "drift" || mode === "pair") {
    return Math.abs(by) > 1 ? "both clocks' hop of several hours" : `both clocks' hop ${way}`;
  }
  if (mode === "page") {
    if (week && by >= 7) return "a week down the dates";
    return Math.abs(by) > 1 ? "a hop of several dates" : `a date's hop ${way}`;
  }
  if (week && by >= 7) return "a week on";
  return Math.abs(by) > 1 ? "a peg's hop of several days" : `a peg's hop ${way}`;
}

/**
 * What a tap plays to a state, read off the move and the state before it; a wheel's taps — the
 * peg's, «+7» where the scene has it, and a day's — and a page's apart from a dial's.
 */
function played(
  move: Record<string, unknown>,
  before: Record<string, unknown>,
  state: unknown,
  mode: Mode,
  week: boolean,
) {
  const now = isObject(state) ? state : {};
  if (isObject(move.suppose)) return SUPPOSED[mode];
  if ("begin" in move) return "the 1st laid under a day";
  if ("times" in move) return "a last digit written";
  if (isObject(move.jump)) return "rounds" in move.jump ? "whole rounds" : "a jump round a ring";
  if (isObject(move.hop)) {
    const by = typeof move.hop.by === "number" ? move.hop.by : 0;
    if (mode !== "dial") return hopped(by, week, mode);
    if (move.hop.minutes === hourMinutes) return "a hop of an hour beside five minutes";
    return Math.abs(by) > 1 ? "a hop of several hours" : `a hop ${by > 0 ? "on" : "back"}`;
  }
  const choice = mode === "dial" ? "choose" : "a day chosen";
  if (now.chosen === null) return mode === "dial" ? "a choice let go" : "a day let go";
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
  if (scene.turning !== null) {
    const one = scene.hop === five ? "a clock that turns by five minutes" : "a clock that turns";
    found.add(scene.hours === null ? one : "a clock that turns by both hops");
  }
}

/**
 * What a scene of a wheel draws: the wheel, its months, a sheet with no date, its sheet asked, its dates, a peg
 * that hops and «+7».
 */
function wheelThings(scene: WheelScene, found: Set<string>): void {
  found.add("a wheel");
  if (scene.wheel.sheets.some((sheet) => sheet.day === null)) found.add("a sheet with no date");
  if (scene.wheel.sheets.some((sheet) => sheet.at === null)) found.add("a sheet asked");
  if (scene.wheel.dates) found.add("dates on the wheel");
  if (scene.wheel.unit === "month") found.add("the months");
  if (far(scene)) found.add("all the weeks of a count past a month in one cell");
  else if (folds(scene)) found.add("the weeks of a long count folded");
  if (scene.wheel.marks.length > 0) found.add("a mark of a date reached");
  if (scene.hop !== null) found.add(scene.hop.week ? "the buttons with «+7»" : "the buttons");
  if (scene.choose) found.add("a day to choose");
}

/**
 * What a scene of a page or a strip draws: the page or the strip, a picture or a colour on a date,
 * a blot, a date asked, a name hidden, the peg and the buttons under the dates.
 */
function pageThings(scene: PageScene, found: Set<string>): void {
  const { page } = scene;
  found.add(scene.mode === "strip" ? "a strip of dates" : "a month's page");
  for (const mark of page.marks) found.add("picture" in mark ? "a picture on a date" : "a colour");
  if (page.blots.length > 0) found.add("a blot");
  if (page.ask !== null) found.add("a date asked");
  if (page.askDays.length > 0) found.add("a name hidden");
  if (scene.hop !== null)
    found.add(scene.hop.week ? "«+7» under the dates" : "«±1» under the dates");
  if (scene.begins) found.add("headings to lay the 1st under");
}

/** What two clocks that part draw: their faces, the table, the buttons. */
function driftThings(scene: DriftScene, found: Set<string>): void {
  found.add(isPair(scene.drift) ? "two wrong clocks" : "two clocks that part");
  if (scene.drift.told) found.add("the true time told");
  if (scene.hops) found.add("the buttons of two clocks");
}

/** What a ring draws: its places of rests or of last digits, and its buttons. */
function ringThings(scene: RingScene, found: Set<string>): void {
  found.add(scene.mode === "rests" ? "a ring of rests" : "a ring of last digits");
}

/** The mode of a scene, with what it draws added to the things found. */
function sceneThings(scene: Scene, found: Set<string>): Mode {
  if (onWheel(scene)) {
    wheelThings(scene, found);
    return "wheel";
  }
  if (onPage(scene)) {
    pageThings(scene, found);
    return "page";
  }
  if (onDrift(scene)) {
    driftThings(scene, found);
    return isPair(scene.drift) ? "pair" : "drift";
  }
  if (onRing(scene)) {
    ringThings(scene, found);
    return "ring";
  }
  dialThings(scene, found);
  return "dial";
}

/**
 * What a vector draws and plays, each thing a few words: on a dial each face, a "?", hands
 * swapped, a label, a clock to choose and one that turns, by the hour, by five minutes or by both;
 * on a wheel the wheel, a sheet with no date, a sheet asked, dates, the weeks folded, a mark of a
 * date reached, its buttons and a day to choose; on a page or a strip what its
 * dates show, its buttons and its headings to tap; of two clocks that part the two, one wrong or
 * both, the true time told and their buttons; of a ring its rests or its last digits; the goal by
 * what it asks; and each tap it plays to a state — a clock supposed to keep its hour, a wrong clock
 * at a time, a month of a length, a hop on, back or of several hours, days or dates, a week on or
 * down the dates, the 1st laid, a choice, a choice in place of another and one let go. A vector the
 * kind does not take, or with no start, draws nothing.
 */
export function things(vector: Sampled): ReadonlySet<string> {
  const found = new Set<string>();
  if (vector.start === undefined) return found;
  const read = cycle.read(vector.scene);
  if (!read.ok) return found;
  const scene = read.scene;
  const mode = sceneThings(scene, found);
  const week = (onWheel(scene) || onPage(scene)) && scene.hop?.week === true;
  if (scene.goal !== null) found.add(`goal ${scene.goal.asks}`);
  for (const sequence of vector.sequences) {
    const start = isObject(vector.start) ? vector.start.state : undefined;
    let before: Record<string, unknown> = isObject(start) ? start : {};
    for (const step of sequence) {
      if (step.state === undefined || !isObject(step.move)) continue;
      found.add(played(step.move, before, step.state, mode, week));
      before = isObject(step.state) ? step.state : {};
    }
  }
  return found;
}
