// The two clocks of the kind cycle that go together, one of them wrong: both set alike at a time,
// the right one going on an hour in each hour and the wrong one so many minutes more, or less, so
// that they part further with every hour; and the table under them, a line for each hour gone from
// the start. The times are read off the hours alone, in whole minutes; the reading finds no answer:
// what a goal asks is the scene's.
import { integer, object, pointer } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import { type Face, hourMinutes, minutesLater, readFace, readTime, type Time } from "./dial.js";

/** The most hours the two go on from their start, a whole turn, and the fewest a table has. */
export const maxDriftHours = 12;
export const minDriftHours = 1;

/** The most minutes the wrong clock goes ahead, or falls behind, in an hour. */
export const maxDrift = 20;

/** The two clocks, by their IDs, which are their parts: the right one, then the wrong one. */
export const driftClocks = ["right", "wrong"] as const;
export type DriftClock = (typeof driftClocks)[number];

/** The members a scene gives the minutes by, one of the two: what the wrong clock does in an hour. */
export const driftWays = ["gains", "loses"] as const;

export interface Drift {
  /** How both faces write their hours. */
  readonly face: Face;
  /** The time both clocks show at the start. */
  readonly start: Time;
  /** The minutes the wrong clock goes ahead of the right one in an hour, below 0 where it falls behind. */
  readonly by: number;
  /** The most hours the two go on, and the lines of the table after its first. */
  readonly within: number;
}

/** The part of a line of the table, by the hours gone: 0 for the start. */
export const linePart = (hours: number): string => `line-${hours}`;

/** The time a clock of the two shows so many hours on from the start. */
export const driftTime = (drift: Drift, clock: DriftClock, hours: number): Time =>
  minutesLater(drift.start, hours * (hourMinutes + (clock === "wrong" ? drift.by : 0)));

/** A line of the table: the hours gone, and what each clock shows then. */
export type DriftLine = {
  readonly hours: number;
  readonly right: Time;
  readonly wrong: Time;
};

/** The lines of the table up to so many hours gone, from the first hour. */
export const driftLines = (drift: Drift, hours: number): DriftLine[] =>
  Array.from({ length: hours }, (_, i) => ({
    hours: i + 1,
    right: driftTime(drift, "right", i + 1),
    wrong: driftTime(drift, "wrong", i + 1),
  }));

/**
 * The two clocks read by the kind's schema: a face, a start, the hours they go, 12 where left out,
 * and one of the two ways the wrong one goes wrong.
 */
export function readDrift(value: unknown, errors: SceneError[]): Drift | undefined {
  const path = "/drift";
  const members = object(value, path, errors, ["face", "start"], [...driftWays, "within"]);
  if (members === undefined) return undefined;
  const face = readFace(members.face, pointer(path, "face"), errors);
  const start = readTime(members.start, pointer(path, "start"), errors);
  const within =
    members.within === undefined
      ? maxDriftHours
      : integer(members.within, pointer(path, "within"), errors, minDriftHours, maxDriftHours);
  const given = driftWays.filter((way) => members[way] !== undefined);
  const way = given[0];
  if (given.length !== 1 || way === undefined) {
    errors.push({
      path,
      message: "the minutes the wrong clock gains or loses in an hour, one of the two",
    });
    return undefined;
  }
  const minutes = integer(members[way], pointer(path, way), errors, 1, maxDrift);
  if (face === undefined || start === undefined || within === undefined || minutes === undefined) {
    return undefined;
  }
  return { face, start, by: way === "gains" ? minutes : -minutes, within };
}
