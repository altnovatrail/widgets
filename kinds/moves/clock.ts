// Times of a day as moves reads them from a scene and writes them, in whole minutes from midnight.
import type { SceneError } from "../../cores/kind.js";

/** The minutes of an hour. */
export const hourMinutes = 60;

/** The minutes of a day, the first after its last. */
export const dayLong = 24 * hourMinutes;

/** A time as a scene gives it: its hour with no nought before it, then its minutes, "8:05". */
export const timePattern = /^([0-9]|1[0-9]|2[0-3]):[0-5][0-9]$/;

/** A time in minutes from midnight; undefined, an error added, where it is none. */
export function readTime(value: unknown, path: string, errors: SceneError[]): number | undefined {
  if (typeof value !== "string" || !timePattern.test(value)) {
    errors.push({ path, message: 'a time of day, as "8:05" or "14:00"' });
    return undefined;
  }
  const [hour, minute] = value.split(":").map(Number) as [number, number];
  return hour * hourMinutes + minute;
}

/** The hour and the minutes of a time. */
export const hourOf = (time: number): readonly [number, number] => [
  Math.floor(time / hourMinutes),
  time % hourMinutes,
];

/** A time as the panel and a witness write it, "13:54". */
export function timeWritten(time: number): string {
  const [hour, minute] = hourOf(time);
  return `${hour}:${String(minute).padStart(2, "0")}`;
}
