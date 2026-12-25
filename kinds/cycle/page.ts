// The month's page and the strip of dates of the kind cycle. A page lays the dates of a month, 1
// to its length, in rows of weeks under seven columns, each headed by a day with the words the
// scene gives it, the 1st under the day the scene names, or under none until a learner lays it. A
// strip lays a few dates in a row, from its first to its last, and knows no day of the week. On
// either a date may carry a mark, a picture or a colour; lie under a blot; or be the one drawn as a
// "?"; a page hides the names of some of its columns behind a "?" too; and the peg stands on a
// date. The reading finds no answer: what a goal asks is the kind's.
import { divideWithRemainder } from "../../cores/arith.js";
import { array, integer, isObject, map, object, pointer, string } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import { type Color, colors, type Picture, pictures } from "../line/things.js";
import { type Day, maxDate, readDays, weekDays } from "./wheel.js";

/** The fewest days of a month. */
export const minLength = 28;

/** The fewest dates of a strip, a row, and the most. */
export const minStrip = 2;
export const maxStrip = 14;

/** The most dates that carry a mark, and the most under blots: two rows of weeks. */
export const maxMarks = 4;
export const maxBlots = 14;

/** The most columns whose names are hidden: one name at least is left to count the others from. */
export const maxAskDays = weekDays - 1;

/** The most days of one name a month has. */
export const maxNth = 5;

/** The most days from a date of a page to another, which the peg may stand hopped from its start. */
export const maxAway = maxDate - 1;

/** A date as the name of a member, as a mark's: its number with no zero before it. */
export const dateKeyPattern = "^([1-9]|[12][0-9]|3[01])$";

/** What a date carries: a picture of the one set, or a colour its cell is filled with. */
export type Mark =
  | { readonly date: number; readonly picture: Picture }
  | { readonly date: number; readonly color: Color };

export interface Page {
  /** The days over the columns, from the left; null on a strip, which has none. */
  readonly days: readonly Day[] | null;
  /** The day of the 1st, by its ID; null on a strip, and on a page whose 1st the scene leaves open. */
  readonly firstDay: string | null;
  /** The first date laid and the last: 1 and the month's length on a page. */
  readonly first: number;
  readonly last: number;
  /** The marks, by their dates in order. */
  readonly marks: readonly Mark[];
  /** The dates under a blot, as the scene gives them. */
  readonly blots: readonly number[];
  /** The date drawn as a "?"; null where none is. */
  readonly ask: number | null;
  /** The days whose columns are headed by a "?". */
  readonly askDays: readonly string[];
  /** The date the peg starts on; null where the page has no peg. */
  readonly start: number | null;
}

/** The part of a date: its number. */
export const datePart = (date: number): string => String(date);

/** The part of a column's heading, by its day. */
export const headPart = (day: string): string => `head-${day}`;

/** The part of a row of weeks of a page, from 1 at the top. */
export const weekPart = (week: number): string => `week-${week}`;

/** Whether a page lays a date. */
export const lays = (page: Page, date: number): boolean => date >= page.first && date <= page.last;

/**
 * Where a date stands on a month's page: its column, from 0 at the left, and its row of weeks,
 * from 1 at the top. The 1st stands under its day, and each date a column on, the next row after
 * the last column, counted by the remainder of exact arithmetic.
 */
export function placeOf(page: Page, date: number): { column: number; week: number } {
  const lead = (page.days ?? []).findIndex((day) => day.id === page.firstDay);
  const { quotient, remainder } = divideWithRemainder(lead + date - 1, weekDays);
  return { column: remainder, week: quotient + 1 };
}

/** The day a date of a month's page stands under, by its ID. */
export const dayOfDate = (page: Page, date: number): string =>
  ((page.days ?? [])[placeOf(page, date).column] as Day).id;

/** How many times a day comes in a month of so many days whose 1st is a given one, 4 or 5. */
export function timesOfDay(
  days: readonly Day[],
  length: number,
  first: string,
  day: string,
): number {
  const at = (id: string): number => days.findIndex((one) => one.id === id);
  const past = divideWithRemainder(at(day) - at(first), weekDays).remainder;
  return minLength / weekDays + (past < length - minLength ? 1 : 0);
}

/** The most rows of weeks a month of so many days takes, whatever day its 1st is. */
export const mostWeeks = (length: number): number =>
  divideWithRemainder(2 * (weekDays - 1) + length, weekDays).quotient;

/** The rows of weeks a month's page has. */
export const weeksOf = (page: Page): number => placeOf(page, page.last).week;

/** The dates of a month's page under a day, from the top. */
export function datesOf(page: Page, day: string): number[] {
  const dates: number[] = [];
  for (let date = page.first; date <= page.last; date++) {
    if (dayOfDate(page, date) === day) dates.push(date);
  }
  return dates;
}

/** The dates the peg lands on at each hop of a count of whole days on from a date, in turn. */
export function landings(from: number, days: number): number[] {
  const dates: number[] = [];
  for (let hop = 1; hop <= days; hop++) dates.push(from + hop);
  return dates;
}

/** What a page or a strip is called where an error names it. */
const called = (strip: boolean): string => (strip ? "the strip" : "the page");

/** A date the page lays, read at its place; where its dates are not read, any date of a month. */
function readDate(
  value: unknown,
  path: string,
  errors: SceneError[],
  dates: { readonly first: number; readonly last: number } | undefined,
): number | undefined {
  return integer(value, path, errors, dates?.first ?? 1, dates?.last ?? maxDate);
}

const dateKey = new RegExp(dateKeyPattern);

function readMark(
  value: unknown,
  path: string,
  errors: SceneError[],
): { readonly picture: Picture } | { readonly color: Color } | undefined {
  if (!isObject(value)) {
    const picture = string(value, path, errors, pictures, "a picture of the set, or a colour");
    return picture === undefined ? undefined : { picture: picture as Picture };
  }
  const members = object(value, path, errors, ["color"]);
  if (members === undefined) return undefined;
  const color = string(members.color, pointer(path, "color"), errors, colors, "a colour");
  return color === undefined ? undefined : { color: color as Color };
}

function readMarks(
  value: unknown,
  path: string,
  errors: SceneError[],
  dates: { readonly first: number; readonly last: number } | undefined,
  strip: boolean,
): Mark[] | undefined {
  const members = map(value, path, errors);
  if (members === undefined) return undefined;
  const names = Object.keys(members);
  if (names.length > maxMarks) {
    errors.push({ path, message: `${maxMarks} marks at most` });
    return undefined;
  }
  const marks: Mark[] = [];
  let whole = true;
  for (const name of names) {
    const at = pointer(path, name);
    const date = name.search(dateKey) === -1 ? undefined : Number(name);
    const mark = readMark(members[name], at, errors);
    if (date === undefined || (dates !== undefined && (date < dates.first || date > dates.last))) {
      errors.push({ path: at, message: `a date of ${called(strip)}` });
      whole = false;
    } else if (mark === undefined) {
      whole = false;
    } else {
      marks.push({ date, ...mark });
    }
  }
  return whole ? marks.sort((a, b) => a.date - b.date) : undefined;
}

function readBlots(
  value: unknown,
  path: string,
  errors: SceneError[],
  dates: { readonly first: number; readonly last: number } | undefined,
): number[] | undefined {
  const items = array(value, path, errors, 0, maxBlots);
  if (items === undefined) return undefined;
  const blots: number[] = [];
  let whole = true;
  for (const [i, item] of items.entries()) {
    const date = readDate(item, pointer(path, i), errors, dates);
    if (date === undefined) {
      whole = false;
    } else if (blots.includes(date)) {
      errors.push({ path: pointer(path, i), message: "a date under one blot alone" });
      whole = false;
    } else {
      blots.push(date);
    }
  }
  return whole ? blots : undefined;
}

/** A day of the page named at its place. */
export function readDay(
  value: unknown,
  path: string,
  errors: SceneError[],
  days: readonly Day[] | undefined,
): string | undefined {
  if (typeof value !== "string" || days?.some((day) => day.id === value) === false) {
    errors.push({ path, message: "a day of the page" });
    return undefined;
  }
  return days === undefined ? undefined : value;
}

/** A list of days of the page, each named once, so many at most. */
export function readDayList(
  value: unknown,
  path: string,
  errors: SceneError[],
  days: readonly Day[] | undefined,
  { most, twice }: { readonly most: number; readonly twice: string },
): string[] | undefined {
  const items = array(value, path, errors, 0, most);
  if (items === undefined) return undefined;
  const named: string[] = [];
  let whole = true;
  for (const [i, item] of items.entries()) {
    const day = readDay(item, pointer(path, i), errors, days);
    if (day === undefined) {
      whole = false;
    } else if (named.includes(day)) {
      errors.push({ path: pointer(path, i), message: twice });
      whole = false;
    } else {
      named.push(day);
    }
  }
  return whole ? named : undefined;
}

/** The dates a strip lays, its first and its last, read at their places. */
function readStripDates(
  members: Readonly<Record<string, unknown>>,
  path: string,
  errors: SceneError[],
): { readonly first: number; readonly last: number } | undefined {
  const first = integer(members.first, pointer(path, "first"), errors, 1, maxDate);
  const last = integer(members.last, pointer(path, "last"), errors, 1, maxDate);
  if (first === undefined || last === undefined) return undefined;
  const count = last - first + 1;
  if (count < minStrip || count > maxStrip) {
    errors.push({
      path: pointer(path, "last"),
      message: `a last date ${minStrip - 1} to ${maxStrip - 1} days after the first: a strip of ${minStrip} to ${maxStrip} dates`,
    });
    return undefined;
  }
  return { first, last };
}

/** The members a page and a strip must give, and those each may. */
const needed = { page: ["days", "length"], strip: ["first", "last"] } as const;
const dated = ["marks", "blots", "ask", "start"] as const;
const pageOwn = ["first", ...dated, "askDays"] as const;
export const pageMemberNames = [...needed.page, ...pageOwn] as const;
export const stripMemberNames = [...needed.strip, ...dated] as const;

/**
 * A month's page, or a strip of dates, read by the kind's schema, and refused where the schema
 * cannot say it: an ID or a name two days share; a day of the 1st, or a day hidden, that is no day
 * of the page; a strip of fewer than 2 dates or more than 14; a mark, a blot, a date asked or a
 * start that is no date laid; and a date that is two of marked, blotted and asked.
 */
export function readPage(value: unknown, errors: SceneError[], strip: boolean): Page | undefined {
  const path = strip ? "/strip" : "/page";
  const members = object(
    value,
    path,
    errors,
    strip ? needed.strip : needed.page,
    strip ? dated : pageOwn,
  );
  if (members === undefined) return undefined;
  const days = strip ? undefined : readDays(members.days, pointer(path, "days"), errors);
  // A page may leave its 1st open, for a learner to lay: the scene says whether one may.
  const firstDay =
    strip || members.first === undefined
      ? null
      : readDay(members.first, pointer(path, "first"), errors, days);
  const length = strip
    ? undefined
    : integer(members.length, pointer(path, "length"), errors, minLength, maxDate);
  const dates = strip
    ? readStripDates(members, path, errors)
    : length === undefined
      ? undefined
      : { first: 1, last: length };
  const marks =
    members.marks === undefined
      ? []
      : readMarks(members.marks, pointer(path, "marks"), errors, dates, strip);
  const blots =
    members.blots === undefined
      ? []
      : readBlots(members.blots, pointer(path, "blots"), errors, dates);
  const ask =
    members.ask === undefined || members.ask === null
      ? null
      : readDate(members.ask, pointer(path, "ask"), errors, dates);
  const askDays =
    members.askDays === undefined
      ? []
      : readDayList(members.askDays, pointer(path, "askDays"), errors, days, {
          most: maxAskDays,
          twice: "a day hidden once",
        });
  const start =
    members.start === undefined
      ? null
      : readDate(members.start, pointer(path, "start"), errors, dates);
  if (
    dates === undefined ||
    marks === undefined ||
    blots === undefined ||
    ask === undefined ||
    askDays === undefined ||
    start === undefined ||
    firstDay === undefined ||
    (!strip && days === undefined)
  ) {
    return undefined;
  }
  // A date is drawn one way: its number, with a mark on it or none, a blot, or a "?".
  const marked = (date: number): boolean => marks.some((mark) => mark.date === date);
  const twice = blots.findIndex(marked);
  if (twice !== -1) {
    errors.push({
      path: pointer(pointer(path, "blots"), twice),
      message: "a date with no mark on it",
    });
    return undefined;
  }
  if (ask !== null && (marked(ask) || blots.includes(ask))) {
    errors.push({ path: pointer(path, "ask"), message: "a date with no mark and no blot on it" });
    return undefined;
  }
  return {
    days: days ?? null,
    firstDay,
    ...dates,
    marks,
    blots,
    ask,
    askDays,
    start,
  };
}
