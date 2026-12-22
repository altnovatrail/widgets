// The moves of the kind cycle on a month's page and on a strip of dates, and what its goal asks. A
// learner hops the peg from date to date by whole days, a day on or back or a week at once, a row
// down the page, never off the dates laid. The goal's answer is read off the scene, whatever a
// move reaches: the day a date stands under, how many dates stand under a day, or the date so
// many days after a date. A state meets a goal of a date where the peg stands on the date asked; a
// goal of a day or of how many is met by no state, since no move of a page names a day or a number.
import { isObject } from "../../cores/json.js";
import type { Ask, Json, Played } from "../../cores/kind.js";
import { datesOf, landings, lays, maxAway, placeOf } from "./page.js";
import type { PageScene } from "./pageScene.js";
import { dayPart, maxHops } from "./wheel.js";

/** The whole days the peg stands hopped from its start, on above 0 and back below, where it hops. */
export type PageState = { readonly hops?: number };

/** A hop of the peg, by whole days on or back. */
export type PageMove = { readonly hop: { readonly by: number } };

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

export const pageStart = (scene: PageScene): PageState => (scene.hop === null ? {} : { hops: 0 });

/**
 * A move on a page or a strip. It refuses what is no move, not-a-move; a move of an operation the
 * scene does not play, the hop or a tap that chooses, op-not-in-scene; and a hop that would leave
 * the peg before the first date laid or past the last, off-page.
 */
export function pagePlay(scene: PageScene, state: unknown, move: unknown): Played<PageState> {
  if (!isObject(move) || Object.keys(move).length !== 1) return refuse("not-a-move");
  if (Object.hasOwn(move, "choose")) return refuse("op-not-in-scene");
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
 * as on a wheel: its fewest way to a date is as many hops as the days to it.
 */
export function pageMoves(scene: PageScene): readonly PageMove[] {
  return (scene.hop === null ? [] : [1, -1]).map((by) => ({ hop: { by } }));
}

/** Whether a state meets the goal: the peg, where it hops, stands on the date asked. */
export function pageMeets(scene: PageScene, state: unknown): boolean {
  return scene.hop !== null && scene.by !== null && pageHops(scene, state) === scene.by;
}

/**
 * What a goal of a page asks. The day of a date, by the day's part, with the witness of the look
 * up the column: the date, its row of weeks, the dates over it from the nearest up, and the day.
 * How many dates stand under a day, a number, with the witness of the day and those dates down its
 * column. Or the date after a date, a number, with the witness of the count: the date counted from — and
 * where the scene names it as the n-th day of a name, that day, the count and its dates up to it —,
 * the days, the date of each in turn, the date asked, and, where the page has a peg, its start
 * with the hops from it that meet the goal.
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
