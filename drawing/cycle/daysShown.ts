// The solver's showings on a wheel of days, a month's page and a strip of dates of cycle, worked
// out with no DOM from the scene's goal as the kind reads it, with no search, whatever the state
// and wherever the peg stands — or where the page has none. The way: each day or date the count
// lands on, in turn from the day or the date it counts from — today on a wheel, the goal's date on
// a page —, its part ringed and numbered as the peg's hop would number it; on a wheel whose strip
// folds the weeks, as the child taps them, the whole weeks first — past a month all at once, where
// the last of them lands — and the days left after them; on
// a page that asks the day of a date, the dates over it up its column, from the nearest, as a
// finger slides up to the heading, and on one that asks how many times a day comes, its dates down
// the column; on one that asks the days that come five times, the dates past four whole weeks; and
// on one whose 1st a learner lays, whose dates move with it, the headings of the days those dates
// come under, in their turn. The answer: the day asked ringed, or the date asked and, on a page,
// its column's heading, or that heading with each date under it, or the headings of the days asked.
// A number stands where a hop along the way writes its own, and is left out wherever the state
// already writes one there: the same number where the learner hopped along the way, else the
// state's own count, which keeps the place.

import {
  datePart,
  datesOf,
  dayOfDate,
  headPart,
  minLength,
  type Page,
  landings as pageLandings,
} from "../../kinds/cycle/page.js";
import type { PageScene } from "../../kinds/cycle/pageScene.js";
import { dayPart, weekDays, landings as wheelLandings } from "../../kinds/cycle/wheel.js";
import type { WheelScene } from "../../kinds/cycle/wheelScene.js";
import type { Drawn } from "../line/shapes.js";
import { words } from "../line/shapes.js";
import type { Mark } from "../solver.js";
import { dateHopBox, type PageLayout } from "./page.js";
import { type PageHeld, trailLaid } from "./pageShowing.js";
import { far, folds, gapCrossed, hopBox, ringOf, type WheelLayout, weeksIn } from "./wheel.js";
import { hopsLaid, type WheelHeld } from "./wheelShowing.js";

/** A day or a date the way lands on, by its part, and the hop that lands there, from 1. */
export interface Landed {
  readonly part: string;
  readonly hop: number;
}

/** What a showing on a wheel or a page holds: the way's landings and the parts the answer rings. */
export interface DaysShowing {
  readonly landed: readonly Landed[];
  readonly framed: readonly string[];
}

const numbered = (parts: readonly string[]): Landed[] =>
  parts.map((part, i) => ({ part, hop: i + 1 }));

/**
 * The way of a wheel's goal: each day from today, on or back, by the days it counts — or, where the
 * strip folds the weeks, today again at each whole week, or past a month at the last of them alone,
 * and the days left —; or a reason.
 */
export function wheelWay(scene: WheelScene): DaysShowing | string {
  const { goal, wheel } = scene;
  if (goal === null) return "no-goal";
  const by = goal.asks === "after" ? goal.days : -goal.days;
  const landed = numbered(wheelLandings(wheel, wheel.today, by).map(dayPart));
  if (!folds(scene)) return { landed, framed: [] };
  const last = weeksIn(goal.days) * weekDays;
  const lands = (hop: number) => hop >= last || (!far(scene) && hop % weekDays === 0);
  const whole = landed.filter(({ hop }) => lands(hop));
  return { landed: whole, framed: [] };
}

/** The answer of a wheel's goal: the day asked ringed; or a reason. */
export function wheelAnswer(scene: WheelScene): DaysShowing | string {
  if (scene.goal === null || scene.answer === null) return "no-goal";
  return { landed: [], framed: [dayPart(scene.answer)] };
}

/** The dates of a page past its four whole weeks: those of the days that come five times. */
const pastWeeks = (page: Page): readonly number[] => pageLandings(minLength, page.last - minLength);

/** The heading a date comes under once the 1st stands under a day. */
const dayUnder = (page: Page, firstDay: string | null, date: number): string =>
  headPart(dayOfDate({ ...page, firstDay }, date));

/**
 * The way of a page's or a strip's goal: each date on from the date counted from, by the days it
 * counts; of how many times a day comes, its dates down the column; of the days that come five
 * times, the dates past four whole weeks, and of the 1st the headings those dates come under; or,
 * of the day of a date, the dates over it up its column, from the nearest. A reason in place of it:
 * no goal, `no-goal`; a date in the first row, with none over it, `no-hops`.
 */
export function pageWay(scene: PageScene): DaysShowing | string {
  const { goal, page, answer } = scene;
  if (goal === null) return "no-goal";
  if (goal.asks === "date-after") {
    return { landed: numbered(pageLandings(goal.from, goal.days).map(datePart)), framed: [] };
  }
  if (goal.asks === "how-many") {
    return { landed: numbered(datesOf(page, goal.day).map(datePart)), framed: [] };
  }
  if (goal.asks === "five-times") {
    return { landed: numbered(pastWeeks(page).map(datePart)), framed: [] };
  }
  if (goal.asks === "first") {
    const heads = pastWeeks(page).map((date) => dayUnder(page, answer, date));
    return { landed: numbered(heads), framed: [] };
  }
  const up = datesOf(page, answer ?? dayOfDate(page, goal.date))
    .filter((date) => date < goal.date)
    .reverse();
  return up.length === 0 ? "no-hops" : { landed: numbered(up.map(datePart)), framed: [] };
}

/**
 * The answer of a page's or a strip's goal: the date asked and, on a page, its column's heading; of
 * how many times a day comes, its heading and each of its dates; of the days that come five times
 * their headings, and of the 1st its day's.
 */
export function pageAnswer(scene: PageScene): DaysShowing | string {
  const { goal, page, mode } = scene;
  if (goal === null) return "no-goal";
  if (goal.asks === "how-many") {
    return { landed: [], framed: [headPart(goal.day), ...datesOf(page, goal.day).map(datePart)] };
  }
  if (goal.asks === "five-times") {
    const heads = pastWeeks(page).map((date) => headPart(dayOfDate(page, date)));
    return { landed: [], framed: heads };
  }
  if (goal.asks === "first") {
    return { landed: [], framed: scene.answer === null ? [] : [headPart(scene.answer)] };
  }
  const date = goal.asks === "weekday" ? goal.date : scene.date;
  if (date === null) return "no-goal";
  const heading = mode === "page" ? [headPart(dayOfDate(page, date))] : [];
  return { landed: [], framed: [datePart(date), ...heading] };
}

/** The marks a showing lays: each day or date of the way ringed once, each part of the answer. */
export function daysMarks(showing: DaysShowing): Mark[] {
  const way = [...new Set(showing.landed.map((landed) => landed.part))];
  return [
    ...way.map((id) => ({ id, kind: "way" })),
    ...showing.framed.map((id) => ({ id, kind: "answer" })),
  ];
}

/**
 * What a showing lays on a wheel: each number of the way out from the wheel beside the gap a hop
 * along it crosses, on the ring of its lap — where a hop of the state writes no number —, and the
 * marks. Where the strip folds the weeks the last whole week alone writes its number, at the gap
 * back into today, and the days left go on round from it.
 */
export function wheelShownLaid(
  scene: WheelScene,
  l: WheelLayout,
  held: WheelHeld,
  showing: DaysShowing,
): { readonly figures: readonly Drawn[]; readonly marks: readonly Mark[] } {
  const back = scene.goal?.asks === "before";
  const taken = new Set(hopsLaid(scene, l, held).map((hop) => `${hop.gap} ${hop.ring}`));
  const least = folds(scene) ? weeksIn(scene.goal?.days ?? 0) * weekDays : 0;
  const figures = showing.landed.flatMap((landed) => {
    if (landed.hop < least) return [];
    const gap = gapCrossed(scene, l, landed.part, !back);
    const ring = ringOf(l, landed.hop);
    if (taken.has(`${gap.from} ${ring}`)) return [];
    const text = String(landed.hop);
    const box = hopBox(l.centre, l.rings[ring] as number, gap.angle, text, l.hopSize);
    return [words("way-hop", box.x + box.width / 2, box.y + box.height / 2, l.hopSize, text)];
  });
  return { figures, marks: daysMarks(showing) };
}

/**
 * What a showing lays on a page or a strip: each number of the way at the right of its date's
 * top, where the state's trail writes none, and the marks. A date the panel lacks lays no number.
 */
export function pageShownLaid(
  scene: PageScene,
  l: PageLayout,
  held: PageHeld,
  showing: DaysShowing,
): { readonly figures: readonly Drawn[]; readonly marks: readonly Mark[] } {
  const taken = new Set(trailLaid(scene, l, held).map((t) => datePart(t.date)));
  const laid = new Set(l.dates.map((d) => datePart(d.date)));
  const figures = showing.landed.flatMap((landed) => {
    if (taken.has(landed.part) || !laid.has(landed.part)) return [];
    const text = String(landed.hop);
    const box = dateHopBox(l, Number(landed.part), text);
    return [words("way-hop", box.x + box.width / 2, box.y + box.height / 2, l.hopSize, text)];
  });
  return { figures, marks: daysMarks(showing) };
}
