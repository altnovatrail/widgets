// The moves of the kind cycle on a month's page and on a strip of dates, and what its goal asks. A
// learner hops the peg from date to date by whole days, a day on or back or a week at once, a row
// down the page, never off the dates laid. Or a tap lays the 1st of a page under a day, begin, the
// dates following it, and another moves it; or a fork's option takes the month for one of
// another length, suppose, whose dates past it, or past the month's own, are the option's mistake.
// The goal's answer is read off the scene, whatever a move reaches: the day a date stands under,
// how many dates stand under a day, the days that come five times, the day of the 1st, or the date
// so many days after a date. A state meets a goal of a date where the peg stands on the date asked,
// and the goal of the 1st where the 1st stands under its day; any other goal is met by no state,
// since no move of its page names a day or a number.
import { isObject } from "../../cores/json.js";
import type { Ask, Json, Played } from "../../cores/kind.js";
import {
  datesOf,
  landings,
  lays,
  maxAway,
  maxNth,
  minLength,
  type Page,
  placeOf,
  timesOfDay,
} from "./page.js";
import type { PageScene } from "./pageScene.js";
import { dayPart, maxDate, maxHops } from "./wheel.js";

/**
 * A member for the operation the scene plays: the whole days the peg stands hopped from its start,
 * on above 0 and back below; the day the 1st stands under, by its ID, or null while it stands under
 * none; or the days the month is supposed to have, or null.
 */
export type PageState = {
  readonly hops?: number;
  readonly first?: string | null;
  readonly supposed?: number | null;
};

/** A hop of the peg by whole days, the 1st laid under a day, or the month supposed so many days long. */
export type PageMove =
  | { readonly hop: { readonly by: number } }
  | { readonly begin: string }
  | { readonly suppose: { readonly length: number } };

const refuse = (reason: string): Played<PageState> => ({ ok: false, reason });

const isWhole = (value: unknown, most: number): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= -most && value <= most;

/**
 * The days a state holds the peg hopped from its start; what is no whole days, what would stand
 * the peg off the dates laid, and any on a scene that plays no hop, counts as none.
 */
export function pageHops(scene: PageScene, state: unknown): number {
  const { page, hop } = scene;
  const value: unknown = isObject(state) ? state.hops : undefined;
  if (hop === null || page.start === null || !isWhole(value, maxAway)) return 0;
  return lays(page, page.start + value) ? value : 0;
}

/** The date the peg stands on; null where the page has no peg. */
export const pegDate = (scene: PageScene, state: unknown): number | null =>
  scene.page.start === null ? null : scene.page.start + pageHops(scene, state);

/** The day a state holds the 1st under; what is no day of the page counts as none. */
export function firstOf(scene: PageScene, state: unknown): string | null {
  if (!scene.begins) return scene.page.firstDay;
  const value: unknown = isObject(state) ? state.first : undefined;
  return scene.page.days?.some((day) => day.id === value) === true ? (value as string) : null;
}

/** The days a state supposes the month to have; what no month has counts as none. */
export function lengthSupposed(scene: PageScene, state: unknown): number | null {
  const value: unknown = isObject(state) ? state.supposed : undefined;
  return scene.supposes && isLength(value) ? value : null;
}

const isLength = (value: unknown): value is number => isWhole(value, maxDate) && value >= minLength;

export function pageStart(scene: PageScene): PageState {
  if (scene.begins) return { first: scene.page.firstDay };
  if (scene.supposes) return { supposed: null };
  return scene.hop === null ? {} : { hops: 0 };
}

/** The state with no month of another length supposed, which the scene's graph holds in its place. */
export const pageGraphState = (scene: PageScene, state: PageState): PageState =>
  scene.supposes ? pageStart(scene) : state;

/** The 1st laid under a day of the page; laid where it stands it stays. */
function begin(scene: PageScene, value: unknown): Played<PageState> {
  if (!scene.begins) return refuse("op-not-in-scene");
  if (typeof value !== "string") return refuse("not-a-move");
  if (scene.page.days?.some((day) => day.id === value) !== true) return refuse("no-day");
  return { ok: true, state: { first: value } };
}

/** The month supposed to have so many days, as many as some month has. */
function suppose(scene: PageScene, value: unknown): Played<PageState> {
  if (!scene.supposes) return refuse("op-not-in-scene");
  if (!isObject(value) || Object.keys(value).length !== 1 || !isLength(value.length)) {
    return refuse("not-a-move");
  }
  return { ok: true, state: { supposed: value.length } };
}

/**
 * A move on a page or a strip. It refuses what is no move, not-a-move; a move of an operation the
 * scene does not play, or a tap that chooses, op-not-in-scene; the 1st laid under no day of the
 * page, no-day; and a hop that would leave the peg before the first date laid or past the last,
 * off-page.
 */
export function pagePlay(scene: PageScene, state: unknown, move: unknown): Played<PageState> {
  if (!isObject(move) || Object.keys(move).length !== 1) return refuse("not-a-move");
  if (Object.hasOwn(move, "choose")) return refuse("op-not-in-scene");
  if (Object.hasOwn(move, "begin")) return begin(scene, move.begin);
  if (Object.hasOwn(move, "suppose")) return suppose(scene, move.suppose);
  if (!Object.hasOwn(move, "hop")) return refuse("not-a-move");
  const { page, hop } = scene;
  if (hop === null || page.start === null) return refuse("op-not-in-scene");
  const value = move.hop;
  if (
    !isObject(value) ||
    Object.keys(value).length !== 1 ||
    !isWhole(value.by, maxHops) ||
    value.by === 0
  ) {
    return refuse("not-a-move");
  }
  const hops = pageHops(scene, state) + value.by;
  if (!lays(page, page.start + hops)) return refuse("off-page");
  return { ok: true, state: { hops } };
}

/**
 * The moves the solver tries: a day on and a day back, and no week at once, which the rules take,
 * as on a wheel: its fewest way to a date is as many hops as the days to it. Or the 1st under each
 * day, from the left. A supposition is no way to a goal, so it tries none.
 */
export function pageMoves(scene: PageScene): readonly PageMove[] {
  if (scene.begins) return (scene.page.days ?? []).map((day) => ({ begin: day.id }));
  return (scene.hop === null ? [] : [1, -1]).map((by) => ({ hop: { by } }));
}

/** Whether a state meets the goal: the peg stands on the date asked, or the 1st under its day. */
export function pageMeets(scene: PageScene, state: unknown): boolean {
  if (scene.begins) return scene.answer !== null && firstOf(scene, state) === scene.answer;
  return scene.hop !== null && scene.by !== null && pageHops(scene, state) === scene.by;
}

/** The dates past four whole weeks of a page, and the days they stand under, which come five times. */
const pastWeeks = (page: Page): { readonly over: number[]; readonly days: string[] } => {
  const days = page.days ?? [];
  const first = page.firstDay ?? "";
  return {
    over: landings(minLength, page.last - minLength),
    days: days
      .map((day) => day.id)
      .filter((day) => timesOfDay(days, page.last, first, day) === maxNth),
  };
};

/**
 * What a goal of a page asks. The day of a date, by the day's part, with the witness of the look
 * up the column: the date, its row of weeks, the dates over it from the nearest up, and the day.
 * How many dates stand under a day, a number, with the witness of the day and those dates down its
 * column. The days that come five times, by their parts, with the witness of the dates past four
 * whole weeks and each day with its dates. The day of the 1st, by its part, with the witness of the
 * dates past four weeks and the days that then come five times, from the left. Or the date after a
 * date, a number, with the witness of the count: the date counted from — and where the scene names
 * it as the n-th day of a name, that day, the count and its dates up to it —, the days, the date of
 * each in turn, the date asked, and, where the page has a peg, its start with the hops from it that
 * meet the goal.
 */
export function pageAsks(scene: PageScene): Ask<PageState> {
  const { page, goal, answer, date, by } = scene;
  if (goal?.asks === "weekday" && answer !== null) {
    const over = datesOf(page, answer).filter((other) => other < goal.date);
    const witness: { readonly [member: string]: Json } = {
      date: goal.date,
      week: placeOf(page, goal.date).week,
      up: over.reverse(),
      day: answer,
    };
    return { key: "parts", parts: [dayPart(answer)], witness };
  }
  if (goal?.asks === "how-many") {
    const dates = datesOf(page, goal.day);
    return { key: "value", value: dates.length, witness: { day: goal.day, dates } };
  }
  if (goal?.asks === "five-times") {
    const { over, days } = pastWeeks(page);
    const witness = { over, days: days.map((day) => ({ day, dates: datesOf(page, day) })) };
    return { key: "parts", parts: days.map(dayPart), witness };
  }
  if (goal?.asks === "first" && answer !== null) {
    const { over, days } = pastWeeks({ ...page, firstDay: answer });
    return { key: "parts", parts: [dayPart(answer)], witness: { first: answer, over, five: days } };
  }
  if (goal?.asks === "date-after" && date !== null) {
    const { from, days, nth } = goal;
    const witness: { readonly [member: string]: Json } = {
      from,
      ...(nth === null ? {} : { ...nth, dates: datesOf(page, nth.day).slice(0, nth.nth) }),
      by: days,
      lands: landings(from, days),
      date,
      ...(by === null ? {} : { start: page.start, hops: by }),
    };
    return { key: "value", value: date, witness };
  }
  return { key: "fewest" };
}
