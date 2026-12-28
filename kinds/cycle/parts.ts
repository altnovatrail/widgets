// The parts of a scene of cycle, each with its ID, which the widget's parts carry and a handle, a
// mark and a lesson's step name, in the scene's mode. On a dial: each clock by its ID, "A"; on a
// clock that is no clock to choose its hours, "A-9", its gaps, "A-9-10", round past 12 "A-12-1",
// and, where it shows a time, its hands, "A-short" and "A-long"; under a clock that turns its
// buttons, "A-back" and "A-on", and where it turns by both hops those of the hour before them,
// "A-back-hour" and "A-on-hour". On a wheel of days: each day by its ID, each gap to the next day,
// "mon-tue", round past the last, each sheet, "sheet-mon" or "sheet-asked", each mark of a date
// reached, "date-fri", the peg, and the buttons "back", "on" and "week" where the scene plays the
// hop. On a month's page or a strip of
// dates: each date by its number, "12", a page's headings, "head-mon", and rows of weeks,
// "week-2", the peg where the page gives a start, and the buttons. On two clocks that part: the
// clocks, "right" and "wrong" or "first" and "second", each with its hands, "wrong-long", the lines
// of their table by the hours gone, "line-0" to the last, and the buttons "back" and "on". On a
// ring: its places, "place-0" of rests by what is left over, "place-1" of last digits by their
// order, the strip of the jumps, "jumps", and the buttons, one a jump, "jump-6", or "times",
// "round", "round-10", "round-100" and "on". They follow the scene alone,
// never the layout, so a part keeps its ID on an iPad and on a phone. The cells of a wheel's strip
// of the days counted come with the state and are the panel's alone; and
// the dates of a page whose 1st a learner lays stand on the panel once it is laid.
//
// A lesson's step may hide a clock to choose of a dial by its ID — the options a tap chooses
// among —, so that a later step shows them on the same scene with every other part where it stood:
// a hidden clock keeps its room among the clocks shown, and a line of clocks hidden whole at the
// panel's bottom takes none. It may hide a mark of a date reached of a wheel, whose room stays: the
// mark says where the hops before it stop. Nothing else of cycle hides: a clock that turns or only
// shows, the days, the dates and the buttons stay whatever a step names.
import { type HiddenSection, hiddenSection } from "../hidden.js";
import {
  type Button,
  buttonPart,
  clockPart,
  gapPart,
  handPart,
  hourButtonPart,
  hourPart,
} from "./dial.js";
import { linePart } from "./drift.js";
import type { DriftScene } from "./driftScene.js";
import { type DialScene, onDrift, onPage, onRing, onWheel, type Scene } from "./kind.js";
import { datePart, headPart, weekPart } from "./page.js";
import type { PageScene } from "./pageScene.js";
import { placePart } from "./ring.js";
import { roundsOffered } from "./ringPlay.js";
import type { RingScene } from "./ringScene.js";
import {
  buttonParts as dayButtons,
  gapPart as dayGapPart,
  dayPart,
  pegPart,
  type Reached,
  reachedPart,
  sheetPart,
} from "./wheel.js";
import type { WheelScene } from "./wheelScene.js";

export type Part =
  | { readonly id: string; readonly of: "clock"; readonly clock: string }
  | { readonly id: string; readonly of: "hour"; readonly clock: string; readonly hour: number }
  | {
      readonly id: string;
      readonly of: "gap";
      readonly clock?: string;
      readonly hours?: readonly [number, number];
    }
  | {
      readonly id: string;
      readonly of: "hand";
      readonly clock: string;
      readonly hand: "short" | "long";
    }
  | { readonly id: string; readonly of: "button"; readonly clock?: string; readonly button: string }
  | {
      readonly id: string;
      readonly of:
        | "day"
        | "month"
        | "sheet"
        | "mark"
        | "peg"
        | "date"
        | "head"
        | "week"
        | "line"
        | "place"
        | "jumps";
    };

const HOURS = Array.from({ length: 12 }, (_, i) => i + 1);

/** A clock's parts, as the panel reports them: the clock, its hours, gaps and hands, its buttons. */
function clockParts(scene: DialScene, clock: string): Part[] {
  const out: Part[] = [{ id: clockPart(clock), of: "clock", clock }];
  // A clock to choose is answered whole: its hours, gaps and hands are no parts.
  if (scene.among?.includes(clock) !== true) {
    for (const hour of HOURS) out.push({ id: hourPart(clock, hour), of: "hour", clock, hour });
    for (const hour of HOURS) {
      const hours = [hour, (hour % 12) + 1] as const;
      out.push({ id: gapPart(clock, hour), of: "gap", clock, hours });
    }
    const time = scene.dial.clocks.find((c) => c.id === clock)?.time ?? null;
    if (time !== null) {
      for (const hand of ["short", "long"] as const) {
        out.push({ id: handPart(clock, hand), of: "hand", clock, hand });
      }
    }
  }
  if (scene.turning?.includes(clock) === true) {
    const ways = ["back", "on"] as const satisfies readonly Button[];
    if (scene.hours !== null) {
      for (const button of ways) {
        out.push({ id: hourButtonPart(clock, button), of: "button", clock, button });
      }
    }
    for (const button of ways) {
      out.push({ id: buttonPart(clock, button), of: "button", clock, button });
    }
  }
  return out;
}

/** The buttons a scene's hop plays on a wheel, a page or a strip: a day back and on, and a week. */
const hopButtons = (hop: { readonly week: boolean } | null): Part[] =>
  (hop === null
    ? []
    : hop.week
      ? (["back", "on", "week"] as const)
      : (["back", "on"] as const)
  ).map((button) => ({ id: dayButtons[button], of: "button", button }));

/** The marks of dates reached a step shows: every one but those its hidden parts name. */
export const shownMarks = (scene: WheelScene, hidden: readonly string[]): Reached[] =>
  scene.wheel.marks.filter((mark) => !hidden.includes(reachedPart(mark.at)));

/**
 * A wheel's parts: its days, its gaps, its sheets beside a day and then the sheet asked, the marks
 * of dates reached a step does not hide, the peg.
 */
function wheelParts(scene: WheelScene, hidden: readonly string[]): Part[] {
  const { wheel } = scene;
  const asked = wheel.sheets.find((sheet) => sheet.at === null);
  return [
    ...wheel.days.map((day): Part => ({ id: dayPart(day.id), of: wheel.unit })),
    ...wheel.days.map((day): Part => ({ id: dayGapPart(wheel, day.id), of: "gap" })),
    ...wheel.sheets.flatMap((sheet): Part[] =>
      sheet.at === null ? [] : [{ id: sheetPart(sheet.at), of: "sheet" }],
    ),
    ...(asked === undefined ? [] : [{ id: sheetPart(null), of: "sheet" } as const]),
    ...shownMarks(scene, hidden).map((mark): Part => ({ id: reachedPart(mark.at), of: "mark" })),
    { id: pegPart, of: "peg" },
    ...hopButtons(scene.hop),
  ];
}

/** A page's or a strip's parts: its dates, a page's headings and rows of weeks, the peg. */
function pageParts(scene: PageScene): Part[] {
  const { page } = scene;
  const out: Part[] = [];
  for (let date = page.first; date <= page.last; date++)
    out.push({ id: datePart(date), of: "date" });
  if (scene.mode === "page") {
    for (const day of page.days ?? []) out.push({ id: headPart(day.id), of: "head" });
    for (let week = 1; week <= scene.weeks; week++) out.push({ id: weekPart(week), of: "week" });
  }
  if (page.start !== null) out.push({ id: pegPart, of: "peg" });
  return [...out, ...hopButtons(scene.hop)];
}

/** The parts of two clocks that part: each clock with its hands, the table's lines, the buttons. */
function driftParts(scene: DriftScene): Part[] {
  const lines = Array.from({ length: scene.drift.within + 1 }, (_, hours) => linePart(hours));
  return [
    ...scene.drift.clocks.flatMap(({ id: clock }): Part[] => [
      { id: clockPart(clock), of: "clock", clock },
      ...(["short", "long"] as const).map(
        (hand): Part => ({ id: handPart(clock, hand), of: "hand", clock, hand }),
      ),
    ]),
    ...lines.map((id): Part => ({ id, of: "line" })),
    ...hopButtons(scene.hops ? { week: false } : null),
  ];
}

/** The part of the strip of the jumps made, over the places they land on. */
export const jumpsPart = "jumps";

/** The parts of the buttons of a ring: a jump by its size, whole rounds by their number. */
export const jumpPart = (by: number): string => `jump-${by}`;
export const roundPart = (rounds: number): string => (rounds === 1 ? "round" : `round-${rounds}`);

/** The buttons of a ring, in their order: a jump of each size, or the next digit, the rounds and one on. */
export function ringButtons(scene: RingScene): string[] {
  if (scene.mode === "rests") return (scene.jump?.by ?? []).map(jumpPart);
  return [
    ...(scene.writes ? ["times"] : []),
    ...roundsOffered(scene).map(roundPart),
    ...(scene.counts ? ["on"] : []),
  ];
}

/** A ring's parts: its places, the strip of its jumps where it takes any, its buttons. */
function ringParts(scene: RingScene): Part[] {
  const rests = scene.mode === "rests";
  const places = rests
    ? Array.from({ length: scene.ring.places }, (_, place) => place)
    : scene.ring.digits.map((_, i) => i + 1);
  return [
    ...places.map((place): Part => ({ id: placePart(place), of: "place" })),
    ...(rests && scene.jump !== null ? [{ id: jumpsPart, of: "jumps" } as const] : []),
    ...ringButtons(scene).map((button): Part => ({ id: button, of: "button", button })),
  ];
}

/**
 * What a step's hidden parts hide of a dial's clocks to choose, by their IDs: each clock to choose
 * named, every one where each is. A clock that is no clock to choose never hides.
 */
export const hiddenClocks = (scene: DialScene, hidden: readonly string[]): HiddenSection =>
  hiddenSection(null, (scene.among ?? []).map(clockPart), hidden);

/**
 * Every part of the scene, in the order the panel reports them: on a dial clock by clock in the
 * order of the rows, top down, each from the left, but a clock to choose the step's hidden parts
 * name; on a wheel the days, the gaps, the sheets, the marks of dates reached but one the step
 * hides, the peg and the buttons; on a page or a strip
 * the dates, the headings, the rows of weeks, the peg and the buttons; of two clocks that part the
 * clocks with their hands, the lines of the table and the buttons; of a ring the places, the strip
 * of the jumps and the buttons. Any other name hides nothing.
 */
export function parts(scene: Scene, hidden: readonly string[] = []): Part[] {
  if (onWheel(scene)) return wheelParts(scene, hidden);
  if (onPage(scene)) return pageParts(scene);
  if (onDrift(scene)) return driftParts(scene);
  if (onRing(scene)) return ringParts(scene);
  const gone = hiddenClocks(scene, hidden).members;
  return scene.dial.rows
    .flat()
    .filter((clock) => !gone.has(clockPart(clock)))
    .flatMap((clock) => clockParts(scene, clock));
}
