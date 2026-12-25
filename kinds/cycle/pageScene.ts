// A scene of the kind cycle in its mode the month's page, or the strip of dates: the dates with
// the peg; the one operation it plays — hop, the peg from date to date by whole days; begin, on a
// page, the 1st laid under a day, the dates following it; or suppose, on a page, the month taken
// for one of another length, a fork's option —; and the goal — weekday, the day of the week a date
// of a page stands under; how-many, how many dates of a page stand under a day; date-after, the
// date so many days after a date, which a page may name as the n-th day of a name, the second
// Sunday; five-times, the days a page has five times; or first, the day of the 1st, told by days
// that come five times and days that come four. The reading finds the day, the days or the date
// asked and the count from the peg's start that reaches it.
import { integer, isObject, object, pointer } from "../../cores/json.js";
import type { Read, SceneError } from "../../cores/kind.js";
import {
  datesOf,
  dayOfDate,
  lays,
  maxAway,
  maxNth,
  minLength,
  mostWeeks,
  type Page,
  readDay,
  readDayList,
  readPage,
  timesOfDay,
  weeksOf,
} from "./page.js";
import { maxDate, weekDays } from "./wheel.js";
import { readHop } from "./wheelScene.js";

/** The operations a page may play, one at most, and the one a strip may. */
export const pageOperationNames = ["hop", "begin", "suppose"] as const;
export const stripOperationNames = ["hop"] as const;

/** The goals a page may ask, one at most, and the one a strip may. */
export const pageGoalNames = ["weekday", "date-after", "how-many", "five-times", "first"] as const;
export const stripGoalNames = ["date-after"] as const;

/** How many times a day of a goal first comes in the month, by the name of its list. */
export const timesNames = { five: maxNth, four: maxNth - 1 } as const;

/**
 * The goal: the day of a date; how many dates the month has of a day; the days it has five times;
 * the day of the 1st, by the days that come five times and those that come four; or the date so
 * many days after a date, with the day and the count that named that date where the scene gave it
 * so, the second Sunday, null where it gave the date.
 */
export type PageGoal =
  | { readonly asks: "weekday"; readonly date: number }
  | { readonly asks: "how-many"; readonly day: string }
  | { readonly asks: "five-times" }
  | { readonly asks: "first"; readonly five: readonly string[]; readonly four: readonly string[] }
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
  /** Whether a learner lays the 1st under a day; the page's own day of the 1st is then its start. */
  readonly begins: boolean;
  /** Whether the month may be supposed to have another length. */
  readonly supposes: boolean;
  /** The rows of weeks the page keeps room for, whatever a move lays; 0 on a strip. */
  readonly weeks: number;
  readonly goal: PageGoal | null;
  /** The day asked, by its ID: of a date, or of the 1st; null where no one day is. */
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

/**
 * The goal first, read at its place: the days that come five times and those that come four, one of
 * either at least and none in both, which leave the 1st one day alone.
 */
function readFirst(
  value: unknown,
  at: string,
  errors: SceneError[],
  page: Page | undefined,
): PageGoal | undefined {
  const members = object(value, at, errors, [], ["five", "four"]);
  if (members === undefined) return undefined;
  const list = (name: keyof typeof timesNames): string[] | undefined =>
    members[name] === undefined
      ? []
      : readDayList(members[name], pointer(at, name), errors, page?.days ?? undefined, {
          most: weekDays,
          twice: "a day named once",
        });
  const five = list("five");
  const four = list("four");
  if (five === undefined || four === undefined || page === undefined) return undefined;
  const goal = { asks: "first", five, four } as const;
  if (firstsOf(page, goal).length !== 1) {
    errors.push({
      path: at,
      message: "days that come five times, or four, in a month whose 1st they leave one day alone",
    });
    return undefined;
  }
  return goal;
}

/** The days the 1st of a page's month may be, by the days that come five times and four. */
function firstsOf(page: Page, goal: Extract<PageGoal, { asks: "first" }>): string[] {
  const days = page.days ?? [];
  const names = Object.keys(timesNames) as (keyof typeof timesNames)[];
  return days
    .map((day) => day.id)
    .filter((first) =>
      names.every((name) =>
        goal[name].every((day) => timesOfDay(days, page.last, first, day) === timesNames[name]),
      ),
    );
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
  if (asks === "first") return readFirst(members[asks], at, errors, page);
  if (asks === "five-times") {
    if (object(members[asks], at, errors, []) === undefined || page === undefined) return undefined;
    if (page.last > minLength) return { asks };
    errors.push({ path: at, message: `a month longer than ${minLength} days, four whole weeks` });
    return undefined;
  }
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

/** What a page or a strip plays, one operation at most. */
type Operations = Pick<PageScene, "hop" | "begins" | "supposes">;

function readOperations(
  value: unknown,
  errors: SceneError[],
  strip: boolean,
): Operations | undefined {
  const at = "/operations";
  const names = strip ? stripOperationNames : pageOperationNames;
  const members = object(value, at, errors, [], names);
  if (members === undefined) return undefined;
  const given = names.filter((name) => members[name] !== undefined);
  if (given.length > 1) {
    errors.push({ path: at, message: `one operation, of ${names.join(", ")}` });
    return undefined;
  }
  const none = { hop: null, begins: false, supposes: false };
  const name = given[0];
  if (name === undefined) return none;
  if (name === "hop") {
    const hop = readHop(members.hop, errors);
    return hop === undefined ? undefined : { ...none, hop };
  }
  if (object(members[name], pointer(at, name), errors, []) === undefined) return undefined;
  return { ...none, begins: name === "begin", supposes: name === "suppose" };
}

/** What a page a learner lays the 1st of has none of: names hidden, which a tap names, and a peg. */
const unbegun = { askDays: "no day hidden", start: "no peg" } as const;

/**
 * What a page and its goal cannot be, by whether a learner lays the 1st: with it a page has no
 * column hidden and no peg, and asks the day of the 1st alone, which its own 1st is not; without it
 * a page gives its 1st, and never asks it.
 */
function refuseBegun(
  page: Page,
  { begins }: Operations,
  goal: PageGoal | null,
  errors: SceneError[],
): void {
  if (!begins) {
    if (page.days !== null && page.firstDay === null) {
      errors.push({
        path: "/page",
        message: 'the member "first" is missing: the day of the 1st, or the operation begin',
      });
    }
    if (goal?.asks === "first") {
      errors.push({
        path: "/goal/first",
        message: "the operation begin, which lays the 1st under a day",
      });
    }
    return;
  }
  for (const member of ["askDays", "start"] as const) {
    if (member === "start" ? page.start === null : page.askDays.length === 0) continue;
    errors.push({
      path: pointer("/page", member),
      message: `${unbegun[member]} on a page whose 1st a tap lays`,
    });
  }
  if (goal !== null && goal.asks !== "first") {
    errors.push({
      path: pointer("/goal", goal.asks),
      message: "the goal first, as the dates move with the 1st",
    });
  }
  if (goal?.asks === "first" && firstsOf(page, goal)[0] === page.firstDay) {
    errors.push({ path: "/page/first", message: "a day other than the one the goal asks" });
  }
}

/** The rows of weeks a page keeps room for: the most any move of it lays. */
function weeksKept(page: Page, { begins, supposes }: Operations): number {
  if (page.days === null) return 0;
  if (begins) return mostWeeks(page.last);
  return weeksOf(supposes ? { ...page, last: maxDate } : page);
}

/** The day a goal of a page asks: a date's, or the 1st's; null where it asks no one day. */
function dayAsked(page: Page, goal: PageGoal | null): string | null {
  if (goal?.asks === "weekday") return dayOfDate(page, goal.date);
  return goal?.asks === "first" ? (firstsOf(page, goal)[0] ?? null) : null;
}

/**
 * A scene of a month's page, or of a strip, read by the kind's schema, and refused where the
 * schema cannot say it: what the page refuses, as kinds/cycle/page.ts lists it; a goal's date that
 * is no date laid; the n-th day of a name where the month has fewer; days that end past the last
 * date; the days that come five times in a month of 28; days that come five times, or four, that
 * leave the 1st no day or more than one, or the day it starts under; and, where the peg hops, a
 * goal whose date it starts on. A page with no 1st and no operation begin, the goal first without
 * it, and what stands beside it, are refused as the schema refuses them.
 */
export function readPageScene(input: unknown): Read<PageScene> {
  const errors: SceneError[] = [];
  // A scene of the page gives page; one that gives strip alone is of the strip.
  const strip = !(isObject(input) && Object.hasOwn(input, "page"));
  const mode = strip ? "strip" : "page";
  const root = object(input, "", errors, [mode], ["operations", "goal"]);
  if (root === undefined) return { ok: false, errors };
  const page = readPage(root[mode], errors, strip);
  const operations =
    root.operations === undefined
      ? { hop: null, begins: false, supposes: false }
      : readOperations(root.operations, errors, strip);
  // A goal reads the days of the dates, which a page with no 1st has none of.
  const dated = operations?.begins === true || strip || page?.firstDay !== null ? page : undefined;
  const goal = root.goal === undefined ? null : readGoal(root.goal, errors, dated, strip);
  if (page !== undefined && operations !== undefined) {
    refuseBegun(page, operations, goal ?? null, errors);
  }
  if (page === undefined || operations === undefined || goal === undefined || errors.length > 0) {
    return { ok: false, errors };
  }
  const { hop } = operations;
  const path = `/${mode}`;
  if (hop !== null && page.start === null) {
    errors.push({ path, message: 'the member "start" is missing: the date the peg hops from' });
    return { ok: false, errors };
  }
  const answer = dayAsked(page, goal);
  const weeks = weeksKept(page, operations);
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
  return { ok: true, scene: { mode, page, ...operations, weeks, goal, answer, date, by } };
}
