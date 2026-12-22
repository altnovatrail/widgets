// A scene of the kind cycle in its mode the month's page, or the strip of dates: the dates with
// the peg; the one operation it plays — hop, the peg from date to date by whole days —; and the
// goal — weekday, the day of the week a date of a page stands under; how-many, how many dates of a
// page stand under a day; or date-after, the date so many days after a date, which a page may name
// as the n-th day of a name, the second Sunday. The reading finds the day or the date asked and
// the count from the peg's start that reaches it.
import { integer, isObject, object, pointer } from "../../cores/json.js";
import type { Read, SceneError } from "../../cores/kind.js";
import { datesOf, dayOfDate, lays, maxAway, maxNth, type Page, readDay, readPage } from "./page.js";
import { maxDate } from "./wheel.js";
import { readHop } from "./wheelScene.js";

/** The operations a page or a strip may play. */
export const pageOperationNames = ["hop"] as const;

/** The goals a page may ask, one at most, and the one a strip may. */
export const pageGoalNames = ["weekday", "date-after", "how-many"] as const;
export const stripGoalNames = ["date-after"] as const;

/**
 * The goal: the day of a date; how many dates the month has of a day; or the date so many days
 * after a date, with the day and the count that named that date where the scene gave it so, the
 * second Sunday, null where it gave the date.
 */
export type PageGoal =
  | { readonly asks: "weekday"; readonly date: number }
  | { readonly asks: "how-many"; readonly day: string }
  | {
      readonly asks: "date-after";
      readonly from: number;
      readonly days: number;
      readonly nth: { readonly day: string; readonly nth: number } | null;
    };

export interface PageScene {
  /** Whether the dates are a month's page or a strip. */
  readonly mode: "page" | "strip";
  /** The dates, a strip's as a page with no days. */
  readonly page: Page;
  /** The hop, with whether a week is hopped at once; null where the scene plays no hop. */
  readonly hop: { readonly week: boolean } | null;
  readonly goal: PageGoal | null;
  /** The day asked, by its ID; null where no day is. */
  readonly answer: string | null;
  /** The date asked; null where no date is. */
  readonly date: number | null;
  /** The days from the peg's start to the date asked; null with no such date or no peg. */
  readonly by: number | null;
}

/** What a page or a strip is called where an error names it. */
const called = (strip: boolean): string => (strip ? "the strip" : "the page");

/** The date a goal counts from, read at its place: a date, or on a page the n-th day of a name. */
function readFrom(
  value: unknown,
  path: string,
  errors: SceneError[],
  page: Page | undefined,
  strip: boolean,
): { readonly from: number; readonly nth: { day: string; nth: number } | null } | undefined {
  if (!isObject(value) || strip) {
    const from = integer(value, path, errors, page?.first ?? 1, page?.last ?? maxDate);
    return from === undefined || page === undefined ? undefined : { from, nth: null };
  }
  const members = object(value, path, errors, ["day", "nth"]);
  if (members === undefined) return undefined;
  const nth = integer(members.nth, pointer(path, "nth"), errors, 1, maxNth);
  const day = readDay(members.day, pointer(path, "day"), errors, page?.days ?? undefined);
  if (day === undefined || nth === undefined || page === undefined) return undefined;
  const from = datesOf(page, day)[nth - 1];
  if (from === undefined) {
    errors.push({ path: pointer(path, "nth"), message: "a day the month has so many of" });
    return undefined;
  }
  return { from, nth: { day, nth } };
}

function readGoal(
  value: unknown,
  errors: SceneError[],
  page: Page | undefined,
  strip: boolean,
): PageGoal | undefined {
  const path = "/goal";
  const names = strip ? stripGoalNames : pageGoalNames;
  const members = object(value, path, errors, [], names);
  if (members === undefined) return undefined;
  const given = names.filter((name) => Object.hasOwn(members, name));
  const asks = given[0];
  if (given.length !== 1 || asks === undefined) {
    errors.push({ path, message: `one goal, of ${names.join(", ")}` });
    return undefined;
  }
  const at = pointer(path, asks);
  if (asks === "weekday") {
    const asked = object(members[asks], at, errors, ["date"]);
    if (asked === undefined) return undefined;
    const lo = page?.first ?? 1;
    const date = integer(asked.date, pointer(at, "date"), errors, lo, page?.last ?? maxDate);
    return date === undefined || page === undefined ? undefined : { asks, date };
  }
  if (asks === "how-many") {
    const asked = object(members[asks], at, errors, ["day"]);
    if (asked === undefined) return undefined;
    const day = readDay(asked.day, pointer(at, "day"), errors, page?.days ?? undefined);
    return day === undefined ? undefined : { asks, day };
  }
  const counted = object(members[asks], at, errors, ["from", "days"]);
  if (counted === undefined) return undefined;
  const from = readFrom(counted.from, pointer(at, "from"), errors, page, strip);
  const days = integer(counted.days, pointer(at, "days"), errors, 1, maxAway);
  if (from === undefined || days === undefined || page === undefined) return undefined;
  if (!lays(page, from.from + days)) {
    errors.push({
      path: pointer(at, "days"),
      message: `days that end on a date of ${called(strip)}`,
    });
    return undefined;
  }
  return { asks, ...from, days };
}

/**
 * A scene of a month's page, or of a strip, read by the kind's schema, and refused where the
 * schema cannot say it: what the page refuses, as kinds/cycle/page.ts lists it; a goal's date that
 * is no date laid; the n-th day of a name where the month has fewer; days that end past the last
 * date; and, where the peg hops, a goal whose date it starts on.
 */
export function readPageScene(input: unknown): Read<PageScene> {
  const errors: SceneError[] = [];
  // A scene of the page gives page; one that gives strip alone is of the strip.
  const strip = !(isObject(input) && Object.hasOwn(input, "page"));
  const mode = strip ? "strip" : "page";
  const root = object(input, "", errors, [mode], ["operations", "goal"]);
  if (root === undefined) return { ok: false, errors };
  const page = readPage(root[mode], errors, strip);
  let hop: PageScene["hop"] | undefined = null;
  if (root.operations !== undefined) {
    const members = object(root.operations, "/operations", errors, [], pageOperationNames);
    hop = members?.hop === undefined ? null : readHop(members.hop, errors);
    if (members === undefined) hop = undefined;
  }
  const goal = root.goal === undefined ? null : readGoal(root.goal, errors, page, strip);
  if (page === undefined || hop === undefined || goal === undefined || errors.length > 0) {
    return { ok: false, errors };
  }
  const path = `/${mode}`;
  if (hop !== null && page.start === null) {
    errors.push({ path, message: 'the member "start" is missing: the date the peg hops from' });
    return { ok: false, errors };
  }
  const answer = goal?.asks === "weekday" ? dayOfDate(page, goal.date) : null;
  const date = goal?.asks === "date-after" ? goal.from + goal.days : null;
  const by = date === null || page.start === null ? null : date - page.start;
  if (hop !== null && by === 0) {
    // The peg would meet the goal with no hop made.
    errors.push({
      path: pointer(path, "start"),
      message: "a start other than the date the goal counts to",
    });
    return { ok: false, errors };
  }
  return { ok: true, scene: { mode, page, hop, goal, answer, date, by } };
}
