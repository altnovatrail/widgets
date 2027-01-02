// The rules of a river whose stream carries all that is on it. A thing that floats goes with the
// stream alone; a boat rows at a pace of its own up it or down it, so many minutes, and turns round
// at once. From the water the thing stands still and the boat goes away and comes back as on a lake,
// so it is back after as many minutes as it was away, whatever the stream does; from the bank both
// are carried along. What a state says is the minute, and from where the panel looks. The stream
// runs to the right, and a place is in metres from the bridge the thing fell in at.

/** From where the river is looked at: the bank, which stands still, or the water, which does. */
export const views = ["bank", "water"] as const;
export type ViewFrom = (typeof views)[number];

/** Which way a boat rows at first: up the stream, to the left, or down it. */
export const courses = ["up", "down"] as const;
export type Course = (typeof courses)[number];

/** The most minutes a scene runs. */
export const maxRun = 60;

/** A boat: where it stands at first, and how many metres it rows each minute on still water. */
export interface Rower {
  readonly at: number;
  readonly speed: number;
  readonly goes: Course;
}

export interface Stream<Boat extends Rower = Rower> {
  /** How many metres the stream goes each minute. */
  readonly pace: number;
  /** Whether a thing floats from the bridge. */
  readonly floats: boolean;
  readonly boats: readonly Boat[];
  /** The minute every boat turns round at; null where none does. */
  readonly turns: number | null;
}

/** How far the stream has carried all that is on it. */
export const carried = ({ pace }: Pick<Stream, "pace">, minute: number): number => pace * minute;

/** Where a boat is on the water: from the place that lay under the bridge at first. */
export function rowed(boat: Rower, turns: number | null, minute: number): number {
  const away = turns === null || minute <= turns ? minute : 2 * turns - minute;
  return boat.at + (boat.goes === "down" ? 1 : -1) * boat.speed * away;
}

/** Whether all on the river are at one place. */
function together({ floats, boats, turns }: Stream, minute: number): boolean {
  const places = [...(floats ? [0] : []), ...boats.map((boat) => rowed(boat, turns, minute))];
  return places.every((place) => place === places[0]);
}

/**
 * The first minute all are at one place once they have set out and turned; undefined where no whole
 * minute brings them there.
 */
export function meetingOf(stream: Stream): number | undefined {
  for (let minute = (stream.turns ?? 0) + 1; minute <= maxRun; minute++) {
    if (together(stream, minute)) return minute;
  }
  return undefined;
}

/** How many of the minutes run the boats went out, and how many back. */
export const split = (turns: number | null, minute: number): readonly [number, number] => {
  const out = Math.min(minute, turns ?? minute);
  return [out, minute - out];
};
