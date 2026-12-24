// The wheel of the kind cycle: the seven days of the week round a circle, or the twelve months of
// the year in their place, named, counted and hopped as the days are: what is said here of a day
// holds of a month, but that a wheel of the months counts no dates. The days stand the first at the
// top and on clockwise, each with the words the scene gives it; the day the scene stands on, today;
// the peg, which starts on today or on a day beside it and hops whole days round; and up to two
// torn-off sheets, one beside the day the task names — today, yesterday or tomorrow — and one
// asked, which names a date and stands by no day, its day being the answer; and up to two marks of
// dates reached on the way, each a tag beside the day its count of days comes to. The reading finds
// no answer: what a goal asks is the kind's.
import { divideWithRemainder } from "../../cores/arith.js";
import { array, integer, isObject, object, pointer, string } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";

/** The days of a wheel: a week. */
export const weekDays = 7;
/** The months of a wheel of them: a year. */
export const yearMonths = 12;

/** What the places of a wheel are, one of which a hop goes on by: its days, or its months. */
export type Unit = "day" | "month";

/**
 * The most days a goal counts, and the most the peg stands hopped from its start, either way: a
 * year's. On a wheel whose goal counts no further than a month the peg goes a month's days alone,
 * and no further than the near reach that far alone, so that its panel keeps the room of so many
 * days and no more.
 */
export const maxHops = 365;
export const monthHops = 31;
export const nearHops = 20;

/**
 * How far the peg of a wheel goes from its start, by the days its goal counts and its peg hops; on
 * a wheel of the months the near reach alone, a year and more than half of one.
 */
export function reachOf(unit: Unit, days: number, by: number): number {
  const count = Math.max(days, by, -by);
  if (unit === "month" || count <= nearHops) return nearHops;
  return count <= monthHops ? monthHops : maxHops;
}

/** The most sheets of a wheel: one beside a day and one asked. */
export const maxSheets = 2;

/** The most marks of dates reached: two months' ends lie between the dates of three. */
export const maxReached = 2;

/** The last date a sheet names: the wheel knows no month, so none is longer. */
export const maxDate = 31;

/** The most characters of a day's name, of its short name on the wheel, and of a sheet's tag. */
export const maxName = 24;
export const maxShort = 4;
export const maxTag = 12;

/** The most characters of a day's ID. */
export const maxId = 12;

/**
 * A day's ID: a letter, then letters and digits, with no hyphen, so that the gap between two days,
 * a sheet and a cell of the strip, each a name and a tail after a hyphen, read one way.
 */
export const dayPattern = `^[A-Za-z][A-Za-z0-9]{0,${maxId - 1}}$`;

/** The names no day takes: each is a part of the wheel, or the head of one. */
export const reserved = ["peg", "back", "on", "week", "sheet", "asked"] as const;

export interface Day {
  readonly id: string;
  /** The day's name in the lesson's language, as a task's option writes it. */
  readonly label: string;
  /** The name written on the wheel. */
  readonly short: string;
}

export interface Sheet {
  /** The day the sheet stands beside; null for the sheet asked, whose day is the answer. */
  readonly at: string | null;
  readonly tag: string;
  /** The date on the sheet; null where it shows none. */
  readonly day: number | null;
}

/** A mark of a date the count reaches on its way, as the same date a month on: a tag by its day. */
export interface Reached {
  /** The days it lies from today, on above 0 and back below. */
  readonly days: number;
  readonly tag: string;
  /** The day of the wheel it stands beside, found from its days. */
  readonly at: string;
}

export interface Wheel {
  readonly unit: Unit;
  /** The seven days, or the twelve months, from the top and on clockwise. */
  readonly days: readonly Day[];
  readonly today: string;
  /** The day the peg starts on: today, the day before it or the day after. */
  readonly start: string;
  readonly sheets: readonly Sheet[];
  /** The marks of dates reached, in the scene's order. */
  readonly marks: readonly Reached[];
  /** Whether the peg and the strip write the date each hop reaches. */
  readonly dates: boolean;
}

/** The part of a day: its ID. */
export const dayPart = (day: string): string => day;

/** The part of the sheet beside a day, or of the sheet asked. */
export const sheetPart = (at: string | null): string => `sheet-${at ?? "asked"}`;

/** The head of the part of a mark of a date reached, and the part, by the day it stands beside. */
const reachedHead = "date";
export const reachedPart = (at: string): string => `${reachedHead}-${at}`;

/** The part of the peg. */
export const pegPart = "peg";

/** The parts of the buttons: a day back, a day on, and a week on. */
export const buttonParts = { back: "back", on: "on", week: "week" } as const;

/** The part of a cell of the strip of the days counted, from 1. */
export const countPart = (count: number): string => `count-${count}`;

const dayRe = new RegExp(dayPattern);

/** Where a day stands on the wheel, from 0 at the top; -1 for no day of it. */
const placeOf = (wheel: Pick<Wheel, "days">, day: string): number =>
  wheel.days.findIndex((other) => other.id === day);

export const dayOf = (wheel: Wheel, id: string): Day | undefined =>
  wheel.days.find((day) => day.id === id);

/**
 * The day so many days on from a day of the wheel, or back where the count is below 0: after the
 * last comes the first, counted round by the remainder of exact arithmetic.
 */
export function dayAfter(wheel: Pick<Wheel, "days">, from: string, by: number): string {
  const place = divideWithRemainder(placeOf(wheel, from) + by, wheel.days.length).remainder;
  return (wheel.days[place] as Day).id;
}

/** The part of the gap from a day to the next, round past the last to the first. */
export const gapPart = (wheel: Wheel, from: string): string =>
  `${from}-${dayAfter(wheel, from, 1)}`;

/** The day the peg lands on at each hop of a count of whole days from a day, in turn. */
export function landings(wheel: Wheel, from: string, by: number): string[] {
  const step = by < 0 ? -1 : 1;
  const days: string[] = [];
  for (let hop = step; step > 0 ? hop <= by : hop >= by; hop += step) {
    days.push(dayAfter(wheel, from, hop));
  }
  return days;
}

/**
 * The days from one day of a wheel to another beside it: 1 to the day after, -1 to the day before,
 * 0 to itself, and null to any other, which is as near one way round as it is far the other.
 */
function beside(days: readonly Day[], from: string, to: string): -1 | 0 | 1 | null {
  const place = (id: string): number => days.findIndex((day) => day.id === id);
  const on = divideWithRemainder(place(to) - place(from), days.length).remainder;
  if (on === 0) return 0;
  if (on === 1) return 1;
  return on === days.length - 1 ? -1 : null;
}

/** The days from the peg's start to today: 1 where it starts on yesterday, -1 on tomorrow. */
export const toToday = (wheel: Wheel): number => beside(wheel.days, wheel.start, wheel.today) ?? 0;

/** The sheet beside a day, and the sheet asked. */
export const sheetBeside = (wheel: Wheel): Sheet | undefined =>
  wheel.sheets.find((sheet) => sheet.at !== null);
export const sheetAsked = (wheel: Wheel): Sheet | undefined =>
  wheel.sheets.find((sheet) => sheet.at === null);

/**
 * Today's date, counted from the date on the sheet beside a day; null where no sheet gives one. It
 * is a count, not a date of a month the wheel does not know: 0 where tomorrow is the 1st.
 */
export function todayDate(wheel: Wheel): number | null {
  const sheet = sheetBeside(wheel);
  if (sheet === undefined || sheet.at === null || sheet.day === null) return null;
  return sheet.day + (beside(wheel.days, sheet.at, wheel.today) ?? 0);
}

/**
 * The date the peg stands on, so many days hopped from its start; null on a wheel whose sheet
 * gives no date, and where the count leaves 1 to 31, the dates a month may have.
 */
export function dateAt(wheel: Wheel, hops: number): number | null {
  const today = todayDate(wheel);
  if (today === null) return null;
  const date = today - toToday(wheel) + hops;
  return date >= 1 && date <= maxDate ? date : null;
}

/** A text of 1 to max characters, as the schema's maxLength counts them, read at its place. */
function readText(
  value: unknown,
  path: string,
  errors: SceneError[],
  max: number,
): string | undefined {
  const length = typeof value === "string" ? [...value].length : 0;
  if (typeof value !== "string" || length < 1 || length > max) {
    errors.push({ path, message: `a text of 1 to ${max} characters` });
    return undefined;
  }
  return value;
}

/** A day's ID read at its place: undefined, with its error, where it is none. */
function readId(value: unknown, path: string, errors: SceneError[]): string | undefined {
  const what = `an ID of a letter and up to ${maxId - 1} letters and digits more, none of ${reserved.join(", ")}`;
  const id = string(value, path, errors, dayRe, what);
  if (id !== undefined && (reserved as readonly string[]).includes(id)) {
    errors.push({ path, message: what });
    return undefined;
  }
  return id;
}

/**
 * The seven days read at their place, each with an ID and a name of its own: the days of a wheel
 * round its circle, and those of a month's page over its columns; or the twelve months of a wheel.
 */
export function readDays(
  value: unknown,
  path: string,
  errors: SceneError[],
  unit: Unit = "day",
): Day[] | undefined {
  const count = unit === "day" ? weekDays : yearMonths;
  const items = array(value, path, errors, count, count);
  if (items === undefined) return undefined;
  const days: Day[] = [];
  let whole = true;
  for (const [i, item] of items.entries()) {
    const at = pointer(path, i);
    const members = object(item, at, errors, ["id", "label", "short"]);
    if (members === undefined) {
      whole = false;
      continue;
    }
    const id = readId(members.id, pointer(at, "id"), errors);
    const label = readText(members.label, pointer(at, "label"), errors, maxName);
    const short = readText(members.short, pointer(at, "short"), errors, maxShort);
    if (id === undefined || label === undefined || short === undefined) {
      whole = false;
    } else if (days.some((other) => other.id === id)) {
      errors.push({ path: pointer(at, "id"), message: `an ID of one ${unit} alone` });
      whole = false;
    } else if (days.some((other) => other.label === label)) {
      // A task's option names a day by its label, so two days of one label would answer alike.
      errors.push({ path: pointer(at, "label"), message: `a name of one ${unit} alone` });
      whole = false;
    } else {
      days.push({ id, label, short });
    }
  }
  return whole ? days : undefined;
}

/** Whether a value read as a wheel is one of the months: it gives them. */
export const givesMonths = (value: unknown): boolean =>
  isObject(value) && Object.hasOwn(value, "months");

/** A day of the wheel named at its place; with near, one that is today or beside it. */
function readDay(
  value: unknown,
  path: string,
  errors: SceneError[],
  days: readonly Day[] | undefined,
  near?: string,
): string | undefined {
  if (typeof value !== "string" || days?.some((day) => day.id === value) === false) {
    errors.push({ path, message: `a ${unitOf(days)} of the wheel` });
    return undefined;
  }
  if (days === undefined) return undefined;
  if (near !== undefined && beside(days, near, value) === null) {
    const unit = unitOf(days);
    errors.push({ path, message: `today, the ${unit} before it or the ${unit} after` });
    return undefined;
  }
  return value;
}

/** What places read are: months where there are twelve. */
const unitOf = (days: readonly Day[] | undefined): Unit =>
  days?.length === yearMonths ? "month" : "day";

function readSheet(
  value: unknown,
  path: string,
  errors: SceneError[],
  days: readonly Day[] | undefined,
  today: string | undefined,
): Sheet | undefined {
  const members = object(value, path, errors, ["tag"], ["at", "day"]);
  if (members === undefined) return undefined;
  const tag = readText(members.tag, pointer(path, "tag"), errors, maxTag);
  const day =
    members.day === undefined
      ? null
      : integer(members.day, pointer(path, "day"), errors, 1, maxDate);
  if (members.at === undefined && unitOf(days) === "month") {
    // A date tells no months, so a wheel of them has no sheet asked.
    errors.push({ path, message: "a sheet beside a month" });
    return undefined;
  }
  if (members.at === undefined) {
    if (members.day === undefined) {
      errors.push({ path, message: "the date of a sheet that stands beside no day" });
      return undefined;
    }
    return tag === undefined || day === undefined ? undefined : { at: null, tag, day };
  }
  // With no today to stand near, the day is held to the wheel alone: today's own error is named.
  const at = readDay(members.at, pointer(path, "at"), errors, days, today);
  if (tag === undefined || day === undefined || at === undefined || today === undefined) {
    return undefined;
  }
  return { at, tag, day };
}

function readSheets(
  value: unknown,
  path: string,
  errors: SceneError[],
  days: readonly Day[] | undefined,
  today: string | undefined,
): Sheet[] | undefined {
  const items = array(value, path, errors, 1, maxSheets);
  if (items === undefined) return undefined;
  const sheets: Sheet[] = [];
  let whole = true;
  for (const [i, item] of items.entries()) {
    const sheet = readSheet(item, pointer(path, i), errors, days, today);
    if (sheet === undefined) {
      whole = false;
    } else if (sheets.some((other) => (other.at === null) === (sheet.at === null))) {
      const one = sheet.at === null ? "one sheet asked" : "one sheet beside a day";
      errors.push({ path: pointer(path, i), message: `${one}, and no more` });
      whole = false;
    } else {
      sheets.push(sheet);
    }
  }
  if (!whole) return undefined;
  // The sheet asked names a date alone: the days to it are counted from the other sheet's date.
  const asked = sheets.findIndex((sheet) => sheet.at === null);
  if (asked !== -1 && !sheets.some((sheet) => sheet.at !== null && sheet.day !== null)) {
    errors.push({
      path: pointer(path, asked),
      message: "a sheet beside a day with its date, which the date asked is counted from",
    });
    return undefined;
  }
  return sheets;
}

/**
 * The marks of dates reached, read at their place: each by its days from today, which find the day
 * it stands beside, so that a tag never stands by a wrong day. One day holds one tag, a sheet's or
 * a mark's: two would lie one over the other.
 */
function readMarks(
  value: unknown,
  path: string,
  errors: SceneError[],
  days: readonly Day[] | undefined,
  today: string | undefined,
  sheets: readonly Sheet[] | undefined,
): Reached[] | undefined {
  const items = array(value, path, errors, 1, maxReached);
  if (items === undefined) return undefined;
  const marks: Reached[] = [];
  let whole = true;
  for (const [i, item] of items.entries()) {
    const at = pointer(path, i);
    const members = object(item, at, errors, ["days", "tag"]);
    const tag =
      members === undefined ? undefined : readText(members.tag, pointer(at, "tag"), errors, maxTag);
    const count =
      members === undefined
        ? undefined
        : integer(members.days, pointer(at, "days"), errors, -maxHops, maxHops);
    if (count === 0) {
      errors.push({ path: pointer(at, "days"), message: "days on from today or back, not none" });
      whole = false;
      continue;
    }
    if (tag === undefined || count === undefined || days === undefined || today === undefined) {
      whole = false;
      continue;
    }
    const day = dayAfter({ days }, today, count);
    const taken =
      sheets?.some((sheet) => sheet.at === day) === true || marks.some((mark) => mark.at === day);
    if (taken) {
      errors.push({
        path: pointer(at, "days"),
        message: "a day beside which no sheet and no other mark stands",
      });
      whole = false;
    } else {
      marks.push({ days: count, tag, at: day });
    }
  }
  // Its gap to the next day would have a mark's name.
  if (days?.some((day) => day.id === reachedHead) === true) {
    errors.push({ path, message: `a wheel with no day of the ID ${reachedHead}` });
    return undefined;
  }
  return whole ? marks : undefined;
}

/**
 * The wheel read by the kind's schema, and refused where the schema cannot say it: an ID or a name
 * two days share; a today, a start or a sheet's day that is no day of the wheel; a start, or a
 * sheet, further from today than the day before it or the day after; two sheets beside days, or
 * two asked; a sheet asked with no dated sheet beside a day to count from, or whose date is
 * today's; dates to write with no such sheet; and a mark of a date reached beside a day that has a
 * sheet or another mark. A wheel of the months, which gives them in place of the days, has no sheet
 * asked, no dates and no marks.
 */
export function readWheel(value: unknown, errors: SceneError[]): Wheel | undefined {
  const path = "/wheel";
  const unit = givesMonths(value) ? "month" : "day";
  const places = `${unit}s`;
  const members = object(
    value,
    path,
    errors,
    [places, "today"],
    ["start", "sheets", ...(unit === "day" ? ["dates", "marks"] : [])],
  );
  if (members === undefined) return undefined;
  const days = readDays(members[places], pointer(path, places), errors, unit);
  const today = readDay(members.today, pointer(path, "today"), errors, days);
  const start =
    members.start === undefined
      ? today
      : readDay(members.start, pointer(path, "start"), errors, days, today);
  const sheets =
    members.sheets === undefined
      ? []
      : readSheets(members.sheets, pointer(path, "sheets"), errors, days, today);
  const dates = members.dates === undefined ? false : members.dates;
  if (typeof dates !== "boolean") {
    errors.push({ path: pointer(path, "dates"), message: "true or false" });
    return undefined;
  }
  const marks =
    members.marks === undefined
      ? []
      : readMarks(members.marks, pointer(path, "marks"), errors, days, today, sheets);
  if (
    days === undefined ||
    today === undefined ||
    start === undefined ||
    sheets === undefined ||
    marks === undefined
  ) {
    return undefined;
  }
  const wheel: Wheel = { unit, days, today, start, sheets, marks, dates };
  if (dates && todayDate(wheel) === null) {
    errors.push({
      path: pointer(path, "dates"),
      message: "a sheet beside a day with its date, which the dates are counted from",
    });
    return undefined;
  }
  // Any other date of a month is a day the peg can hop to, whichever way a goal counts to it.
  const asked = sheets.findIndex((sheet) => sheet.at === null);
  if (asked !== -1 && sheets[asked]?.day === todayDate(wheel)) {
    errors.push({
      path: pointer(pointer(pointer(path, "sheets"), asked), "day"),
      message: "a date other than today's, after it or before",
    });
    return undefined;
  }
  return wheel;
}
