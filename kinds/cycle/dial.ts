// The dial of the kind cycle: clocks in rows, each a round face of twelve hours with a short hour
// hand and a long minute hand. A clock shows a time, a "?" in place of its hands, or its hands
// swapped, a wrong option of a task, which shows no time. A clock that turns hops whole hours round
// the face, past 12 to 1; the hours from a clock to another are counted on the same way, and a row
// of clocks that a "?" closes moves on by one step of them. The reading finds no answer: what a
// goal asks is the kind's.
import { divideWithRemainder } from "../../cores/arith.js";
import { array, object, pointer, string } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";

/** How a face writes its twelve hours: every number, only 12, 3, 6 and 9, or marks alone. */
export const faces = ["numbers", "quarters", "ticks"] as const;
export type Face = (typeof faces)[number];

/** The fewest and the most clocks of a dial, its rows, and the clocks of one row. */
export const minClocks = 1;
export const maxClocks = 8;
export const maxRows = 4;
export const maxInRow = 5;

/** The most characters of a clock's label. */
export const maxLabel = 24;

/** The most whole hours a clock stands turned from its start, either way: a whole turn. */
export const maxTurn = 12;

/** The fewest clocks of a row that show a time before its "?": its step is shown twice. */
export const minShown = 3;

/**
 * A clock's ID: letters and digits alone, so that the parts of its hours, gaps and hands, each the
 * ID and a tail after a hyphen, read one way.
 */
export const idPattern = "^[A-Za-z0-9]{1,12}$";

/** A time as a scene writes it, "H:MM": the hour from 1 to 12 with no zero before it. */
export const timePattern = "^(1[0-2]|[1-9]):[0-5][0-9]$";

/** A time on the hour or at half past, as a clock a goal reads shows and a goal asks. */
export const hourTimePattern = "^(1[0-2]|[1-9]):(00|30)$";

/** The text of a clock that shows no hands, the asked clock of a row. */
export const asked = "?";

/** A time: the hour, 1 to 12, and the minutes, 0 to 59. */
export type Time = readonly [hour: number, minutes: number];

export interface Clock {
  readonly id: string;
  /** The face of its own, where it differs from the dial's; null where it keeps the dial's. */
  readonly face: Face | null;
  /** The time the scene gives it; null for the clock with a "?". */
  readonly time: Time | null;
  readonly label: string | null;
  readonly swapped: boolean;
}

export interface Dial {
  readonly face: Face;
  /** The clocks in the scene's order. */
  readonly clocks: readonly Clock[];
  /** The rows the clocks stand in, top down, each its clocks' IDs from the left. */
  readonly rows: readonly (readonly string[])[];
}

/** How a clock's face writes its hours: its own way, or the dial's. */
export const faceOf = (dial: Dial, clock: Clock): Face => clock.face ?? dial.face;

/** The part of a clock: its ID. */
export const clockPart = (clock: string): string => clock;

/** The part of an hour of a clock, the number or the mark of it on the face. */
export const hourPart = (clock: string, hour: number): string => `${clock}-${hour}`;

/** The hour after an hour, round past 12 to 1. */
export const hourAfter = (hour: number): number => (hour % 12) + 1;

/** The part of the gap from an hour to the next, round past 12 to 1. */
export const gapPart = (clock: string, from: number): string =>
  `${clock}-${from}-${hourAfter(from)}`;

/** The part of a hand of a clock. */
export const handPart = (clock: string, hand: "short" | "long"): string => `${clock}-${hand}`;

/** A clock's two buttons, which hop it an hour back and an hour on. */
export type Button = "back" | "on";

/** The part of a button under a clock that turns. */
export const buttonPart = (clock: string, button: Button): string => `${clock}-${button}`;

const timeRe = new RegExp(timePattern);
const hourTimeRe = new RegExp(hourTimePattern);
const idRe = new RegExp(idPattern);

/** The time a text names, by the pattern given; undefined where it names none. */
function parseTime(value: unknown, pattern: RegExp): Time | undefined {
  if (typeof value !== "string" || value.search(pattern) === -1) return undefined;
  const [hour, minutes] = value.split(":");
  return [Number(hour), Number(minutes)];
}

/** A time on the hour or at half past, read at its place, as a goal asks one. */
export function readHourTime(value: unknown, path: string, errors: SceneError[]): Time | undefined {
  const time = parseTime(value, hourTimeRe);
  if (time === undefined) {
    errors.push({ path, message: 'a time on the hour or at half past, as "6:30"' });
  }
  return time;
}

/** A time as a scene writes it, with two digits of minutes. */
export const timeText = ([hour, minutes]: Time): string =>
  `${hour}:${minutes < 10 ? "0" : ""}${minutes}`;

export const sameTime = (a: Time, b: Time): boolean => a[0] === b[0] && a[1] === b[1];

/** Whether a time is on the hour or at half past. */
export const onTheHalf = ([, minutes]: Time): boolean => minutes === 0 || minutes === 30;

/**
 * The time a clock shows: its own, or null for a "?" and for hands swapped, whose picture is the
 * picture of no time.
 */
export const shown = (clock: Clock): Time | null => (clock.swapped ? null : clock.time);

/**
 * Where the hands of a time on the hour or at half past point, as a child reads them: the long
 * hand at 12 or at 6, the short hand at its hour or between it and the next. It throws on any
 * other minute, whose hands point at no number: a goal asks no such time.
 */
export function hands(time: Time): { readonly long: number; readonly short: number[] } {
  if (!onTheHalf(time)) {
    throw new RangeError(`hands point at numbers on the hour and at half past: ${timeText(time)}`);
  }
  const [hour, minutes] = time;
  return minutes === 0 ? { long: 12, short: [hour] } : { long: 6, short: [hour, hourAfter(hour)] };
}

/**
 * A time turned by whole hours, on where the count is above 0 and back where it is below: after 12
 * comes 1 and before 1 comes 12, and the minutes stay, the long hand running whole turns.
 */
export function turned([hour, minutes]: Time, by: number): Time {
  return [divideWithRemainder(hour - 1 + by, 12).remainder + 1, minutes];
}

/**
 * The whole hours on from a time to another round the face, 0 to 11: the hops of the short hand
 * from the one hour to the other, past 12 to 1. The minutes are not counted.
 */
export const hoursOn = (from: Time, to: Time): number =>
  divideWithRemainder(to[0] - from[0], 12).remainder;

/** The hour of the time a clock lands on at each hop of a turn of whole hours, in turn. */
export function landings(time: Time, by: number): number[] {
  const step = by < 0 ? -1 : 1;
  const hours: number[] = [];
  for (let hop = step; step > 0 ? hop <= by : hop >= by; hop += step) {
    hours.push(turned(time, hop)[0]);
  }
  return hours;
}

/**
 * Whether a clock shows a time on the hour or at half past, as one a goal reads and one that turns
 * does: no "?", no hands swapped, no other minute.
 */
export function showsHalf(clock: Clock | undefined): boolean {
  const time = clock === undefined ? null : shown(clock);
  return time !== null && onTheHalf(time);
}

export const clockOf = (dial: Dial, id: string): Clock | undefined =>
  dial.clocks.find((clock) => clock.id === id);

/** The time a clock of the dial shows, where the reading holds that it shows one. */
export const timeShown = (dial: Dial, id: string): Time =>
  shown(clockOf(dial, id) as Clock) as Time;

/** How a row of clocks moves on, as the goal of its next time reads it. */
export interface RowStep {
  /** The last clock of the row that shows a time. */
  readonly from: string;
  /** The clock with a "?" that closes the row. */
  readonly asked: string;
  /** The whole hours on from each clock to the next, 1 to 11. */
  readonly step: number;
}

/**
 * How a row of the dial moves on, or, in words, what such a row is where this one is none: its
 * last clock, and that one alone, has a "?"; the clocks before it, so many that their step is
 * shown twice, each show a time on the hour or at half past, all with the same minutes; and the
 * whole hours on from each to the next are one count, never none. A step is counted on: a row
 * that reads as going back by 3 hours goes on by 9, and comes to the same time.
 */
export function rowStep(dial: Dial, row: readonly string[]): RowStep | string {
  const clocks = row.map((id) => clockOf(dial, id) as Clock);
  const before = clocks.slice(0, -1);
  const last = clocks.at(-1);
  if (last === undefined || last.time !== null || before.some((clock) => clock.time === null)) {
    return `a row that its one clock with a "${asked}" closes`;
  }
  if (before.length < minShown || !before.every(showsHalf)) {
    return `a row of ${minShown} clocks or more before its "${asked}", each with a time on the hour or at half past`;
  }
  const times = before.map((clock) => shown(clock) as Time);
  const [first, second] = times as [Time, Time, ...Time[]];
  const step = hoursOn(first, second);
  const kept = times.every(
    (time, i) => time[1] === first[1] && (i === 0 || hoursOn(times[i - 1] as Time, time) === step),
  );
  if (step === 0 || !kept) {
    return "a row whose clocks move on by one step of whole hours, 1 to 11";
  }
  return { from: (before.at(-1) as Clock).id, asked: last.id, step };
}

/** A clock's ID read at its place: undefined, with its error, where it is none. */
export function readId(value: unknown, path: string, errors: SceneError[]): string | undefined {
  return string(value, path, errors, idRe, "an ID of 1 to 12 letters and digits");
}

function readFace(value: unknown, path: string, errors: SceneError[]): Face | undefined {
  return string(value, path, errors, faces, `one of ${faces.join(", ")}`) as Face | undefined;
}

function readClock(value: unknown, path: string, errors: SceneError[]): Clock | undefined {
  const members = object(value, path, errors, ["id", "time"], ["face", "label", "swapped"]);
  if (members === undefined) return undefined;
  const id = readId(members.id, pointer(path, "id"), errors);
  const face =
    members.face === undefined ? null : readFace(members.face, pointer(path, "face"), errors);
  const time = members.time === asked ? null : parseTime(members.time, timeRe);
  if (time === undefined) {
    errors.push({ path: pointer(path, "time"), message: 'a time, as "9:30", or "?"' });
  }
  let label: string | null | undefined = null;
  if (members.label !== undefined) {
    // A text's length is in characters, as the schema's maxLength counts them.
    const length = typeof members.label === "string" ? [...members.label].length : 0;
    if (typeof members.label !== "string" || length < 1 || length > maxLabel) {
      errors.push({
        path: pointer(path, "label"),
        message: `a text of 1 to ${maxLabel} characters`,
      });
      label = undefined;
    } else {
      label = members.label;
    }
  }
  const swapped = members.swapped === undefined ? false : members.swapped;
  if (typeof swapped !== "boolean") {
    errors.push({ path: pointer(path, "swapped"), message: "true or false" });
    return undefined;
  }
  if (id === undefined || face === undefined || time === undefined || label === undefined) {
    return undefined;
  }
  if (swapped && time === null) {
    errors.push({ path: pointer(path, "swapped"), message: "a clock with hands to swap" });
    return undefined;
  }
  if (swapped && time !== null && sameTime(time, [12, 0])) {
    // At 12:00 both hands point at 12, so the hands swapped are the picture of 12:00 itself.
    errors.push({
      path: pointer(path, "swapped"),
      message: "a clock whose hands point apart: at 12:00 swapped hands show 12:00",
    });
    return undefined;
  }
  return { id, face, time, label, swapped };
}

function readClocks(value: unknown, path: string, errors: SceneError[]): Clock[] | undefined {
  const items = array(value, path, errors, minClocks, maxClocks);
  if (items === undefined) return undefined;
  const clocks: Clock[] = [];
  let whole = true;
  for (const [i, item] of items.entries()) {
    const clock = readClock(item, pointer(path, i), errors);
    if (clock === undefined) {
      whole = false;
    } else if (clocks.some((other) => other.id === clock.id)) {
      errors.push({ path: pointer(pointer(path, i), "id"), message: "an ID of one clock alone" });
      whole = false;
    } else {
      clocks.push(clock);
    }
  }
  return whole ? clocks : undefined;
}

/** The rows, each clock of the dial in one of them once; clocksPath is where the clocks stand. */
function readRows(
  value: unknown,
  path: string,
  errors: SceneError[],
  clocks: readonly Clock[] | undefined,
  clocksPath: string,
): string[][] | undefined {
  const items = array(value, path, errors, 1, maxRows);
  if (items === undefined) return undefined;
  const rows: string[][] = [];
  const placed = new Set<string>();
  let whole = true;
  for (const [r, item] of items.entries()) {
    const at = pointer(path, r);
    const ids = array(item, at, errors, 1, maxInRow);
    if (ids === undefined) {
      whole = false;
      continue;
    }
    const row: string[] = [];
    for (const [i, named] of ids.entries()) {
      const id = readId(named, pointer(at, i), errors);
      if (id === undefined) {
        whole = false;
      } else if (clocks !== undefined && !clocks.some((clock) => clock.id === id)) {
        errors.push({ path: pointer(at, i), message: "a clock of the dial" });
        whole = false;
      } else if (placed.has(id)) {
        errors.push({ path: pointer(at, i), message: "a clock the rows name once" });
        whole = false;
      } else {
        placed.add(id);
        row.push(id);
      }
    }
    rows.push(row);
  }
  // A clock no row names is named whatever else the rows hold wrong: it is in none of them.
  if (clocks !== undefined) {
    for (const [i, clock] of clocks.entries()) {
      if (!placed.has(clock.id)) {
        errors.push({ path: pointer(clocksPath, i), message: "a clock a row names" });
        whole = false;
      }
    }
  }
  return whole ? rows : undefined;
}

/**
 * The dial read by the kind's schema, and refused where the schema cannot say it: an ID two clocks
 * share; a clock's own face that is the dial's; hands swapped at 12:00; a row of a clock the dial lacks, or of a clock a row has named;
 * a clock no row names.
 */
export function readDial(value: unknown, errors: SceneError[]): Dial | undefined {
  const path = "/dial";
  const members = object(value, path, errors, ["face", "clocks", "rows"]);
  if (members === undefined) return undefined;
  const face = readFace(members.face, pointer(path, "face"), errors);
  const clocksPath = pointer(path, "clocks");
  const clocks = readClocks(members.clocks, clocksPath, errors);
  const rows = readRows(members.rows, pointer(path, "rows"), errors, clocks, clocksPath);
  // A clock's own face is one the dial's is not, so that a scene is written one way.
  let own = true;
  for (const [i, clock] of (clocks ?? []).entries()) {
    if (clock.face !== null && clock.face === face) {
      errors.push({
        path: pointer(pointer(clocksPath, i), "face"),
        message: "a face other than the dial's, or none",
      });
      own = false;
    }
  }
  if (face === undefined || clocks === undefined || rows === undefined || !own) return undefined;
  return { face, clocks, rows };
}
