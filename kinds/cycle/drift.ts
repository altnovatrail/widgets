// The two clocks of the kind cycle that go together, one of them wrong or both: set alike at a
// time, a right one going on an hour in each hour and a wrong one so many minutes more, or less, so
// that they part further with every hour; and the table under them, a line for each hour gone from
// the start. The times are read off the hours alone, in whole minutes; the reading finds no answer:
// what a goal asks is the scene's.
import { array, integer, object, pointer } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import { type Face, hourMinutes, minutesLater, readFace, readTime, type Time } from "./dial.js";

/** The most hours the two go on from their start, a whole turn, and the fewest a table has. */
export const maxDriftHours = 12;
export const minDriftHours = 1;

/** The most minutes the wrong clock goes ahead, or falls behind, in an hour. */
export const maxDrift = 20;

/** The clocks by their IDs, which are their parts: a right one beside a wrong one, or two wrong. */
export const driftClocks = ["right", "wrong", "first", "second"] as const;
export type DriftClock = (typeof driftClocks)[number];

/** The members a scene gives the minutes by, one of the two: what the wrong clock does in an hour. */
export const driftWays = ["gains", "loses"] as const;

/** A clock of the two and how it goes. */
export interface Going {
  readonly id: DriftClock;
  readonly by: number;
}

export interface Drift {
  /** How both faces write their hours. */
  readonly face: Face;
  /** The time both clocks show at the start. */
  readonly start: Time;
  /** The two clocks, each with the minutes it goes ahead of the true time in an hour, or below 0 behind. */
  readonly clocks: readonly [Going, Going];
  /** The minutes the second of the two goes ahead of the first in an hour, below 0 where it falls behind. */
  readonly by: number;
  /** Whether the table writes the true time beside two wrong clocks. */
  readonly told: boolean;
  /** The most hours the two go on, and the lines of the table after its first. */
  readonly within: number;
}

/** The part of a line of the table, by the hours gone: 0 for the start. */
export const linePart = (hours: number): string => `line-${hours}`;

/** Whether both clocks go wrong. */
export const isPair = (drift: Drift): boolean => drift.clocks[0].by !== 0;

/** The time a clock of the two shows so many hours on from the start, or "right" the true time. */
export const driftTime = (drift: Drift, clock: DriftClock, hours: number): Time => {
  const by = drift.clocks.find((going) => going.id === clock)?.by ?? 0;
  return minutesLater(drift.start, hours * (hourMinutes + by));
};

/** The minutes the two clocks are apart after so many hours. */
export const driftApart = (drift: Drift, hours: number): number => Math.abs(drift.by) * hours;

/**
 * A line of the table: the hours gone, the true time, and what each wrong clock shows then, with
 * the minutes two wrong ones are apart.
 */
export type DriftLine = {
  readonly hours: number;
  readonly right: Time;
  readonly [member: string]: number | Time;
};

/** The lines of the table up to so many hours gone, from the first hour. */
export const driftLines = (drift: Drift, hours: number): DriftLine[] =>
  Array.from({ length: hours }, (_, i) => ({
    hours: i + 1,
    right: driftTime(drift, "right", i + 1),
    ...Object.fromEntries(drift.clocks.map(({ id }) => [id, driftTime(drift, id, i + 1)])),
    ...(isPair(drift) ? { apart: driftApart(drift, i + 1) } : {}),
  }));

/** The minutes a clock goes wrong by in an hour, given as what it gains or what it loses. */
function readWay(
  members: { readonly [name: string]: unknown },
  path: string,
  errors: SceneError[],
  message: string,
): number | undefined {
  const given = driftWays.filter((way) => members[way] !== undefined);
  const way = given[0];
  if (given.length !== 1 || way === undefined) {
    errors.push({ path, message });
    return undefined;
  }
  const minutes = integer(members[way], pointer(path, way), errors, 1, maxDrift);
  if (minutes === undefined) return undefined;
  return way === "gains" ? minutes : -minutes;
}

/** Two wrong clocks, each with its minutes in an hour, which part since the minutes differ. */
function readPair(
  value: unknown,
  path: string,
  errors: SceneError[],
): readonly [Going, Going] | undefined {
  const items = array(value, path, errors, 2, 2);
  if (items === undefined) return undefined;
  const [first, second] = items.map((item, i) => {
    const at = pointer(path, i);
    const members = object(item, at, errors, [], driftWays);
    const message = "the minutes the clock gains or loses in an hour, one of the two";
    return members === undefined ? undefined : readWay(members, at, errors, message);
  });
  if (first === undefined || second === undefined) return undefined;
  if (first === second) {
    errors.push({ path, message: "two clocks that part, their minutes in an hour not the same" });
    return undefined;
  }
  return [
    { id: "first", by: first },
    { id: "second", by: second },
  ];
}

/**
 * The two clocks read by the kind's schema: a face, a start, the hours they go, 12 where left out,
 * and the way the wrong one goes wrong, or the ways of two wrong clocks, with the true time told
 * beside them or not.
 */
export function readDrift(value: unknown, errors: SceneError[]): Drift | undefined {
  const path = "/drift";
  const members = object(
    value,
    path,
    errors,
    ["face", "start"],
    [...driftWays, "clocks", "told", "within"],
  );
  if (members === undefined) return undefined;
  const face = readFace(members.face, pointer(path, "face"), errors);
  const start = readTime(members.start, pointer(path, "start"), errors);
  const within =
    members.within === undefined
      ? maxDriftHours
      : integer(members.within, pointer(path, "within"), errors, minDriftHours, maxDriftHours);
  const clocks = readClocks(members, path, errors);
  if (face === undefined || start === undefined || within === undefined || clocks === undefined) {
    return undefined;
  }
  const by = clocks[1].by - clocks[0].by;
  return { face, start, clocks, by, told: members.told === true, within };
}

/** The two clocks as the scene gives them: one wrong beside a right one, or two wrong. */
function readClocks(
  members: { readonly [name: string]: unknown },
  path: string,
  errors: SceneError[],
): readonly [Going, Going] | undefined {
  const pair = members.clocks !== undefined;
  if (members.told !== undefined && (!pair || members.told !== true)) {
    errors.push({ path: pointer(path, "told"), message: "true, beside two clocks that go wrong" });
    return undefined;
  }
  if (pair) {
    const way = driftWays.find((name) => members[name] !== undefined);
    if (way === undefined) return readPair(members.clocks, pointer(path, "clocks"), errors);
    errors.push({ path: pointer(path, way), message: "two clocks each with its own minutes" });
    return undefined;
  }
  const message = "the minutes the wrong clock gains or loses in an hour, one of the two";
  const by = readWay(members, path, errors, message);
  if (by === undefined) return undefined;
  return [
    { id: "right", by: 0 },
    { id: "wrong", by },
  ];
}
