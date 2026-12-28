// The rules of two movers on one straight road: each goes the same whole number of metres every
// minute, one way, from where it stands as the scene is given, and one may set out some minutes late.
// The minute alone is the state: where each stands and how far apart they are follow from it. A long
// road is told in kilometres and hours: its rules are the same, a kilometre for each metre and an
// hour for each minute, and only the words differ.

/** The way a mover goes along the road, drawn from left to right. */
export const ways = ["left", "right"] as const;
export type Way = (typeof ways)[number];

/**
 * A mover: how it looks, where it stands at first, in metres from the road's left end, and its pace.
 */
export interface Mover<Picture extends string = string> {
  readonly id: string;
  readonly picture: Picture;
  /** Its name in the lesson's language; the picture's where null. */
  readonly name: string | null;
  readonly at: number;
  /** The metres it goes each minute. */
  readonly speed: number;
  readonly goes: Way;
  /** The minutes it stands before it sets out. */
  readonly waits: number;
}

/** What a road is measured in: metres and minutes, or kilometres and hours. */
export const units = ["m", "km"] as const;
export type Unit = (typeof units)[number];

export interface Road<Picture extends string = string> {
  /** The road's length, in metres. */
  readonly length: number;
  readonly movers: readonly [Mover<Picture>, Mover<Picture>];
}

/** The metres a mover has gone by a minute. */
export const gone = (mover: Mover, minute: number): number =>
  mover.speed * Math.max(0, minute - mover.waits);

/** Where a mover stands at a minute, in metres from the road's left end. */
export const placeAt = (mover: Mover, minute: number): number =>
  mover.at + (mover.goes === "right" ? 1 : -1) * gone(mover, minute);

/** How far apart the two stand at a minute, in metres. */
export const gapAt = ({ movers: [a, b] }: Road, minute: number): number =>
  Math.abs(placeAt(a, minute) - placeAt(b, minute));

/**
 * Whether the two come to one place at a minute, being apart the minute before: they meet, or the
 * one behind catches up. Two who set out together from one place have not met.
 */
export const metAt = (road: Road, minute: number): boolean =>
  minute > 0 && gapAt(road, minute) === 0 && gapAt(road, minute - 1) > 0;

/** Whether both still stand on the road at a minute. */
export const onRoad = ({ length, movers }: Road, minute: number): boolean =>
  movers.every((mover) => {
    const place = placeAt(mover, minute);
    return place >= 0 && place <= length;
  });

/** The widest the gap comes to at any minute the road runs to, in metres. */
export function widestGap(road: Road): number {
  let widest = gapAt(road, 0);
  for (let minute = 1; typeof run(road, 0, minute) === "number"; minute++) {
    widest = Math.max(widest, gapAt(road, minute));
  }
  return widest;
}

/** The most minutes a road runs: an hour, as the topic's tasks need no more. */
export const maxMinutes = 60;

/**
 * The minute some minutes on, or why the road runs no further: met, the two stand at one place, and
 * the story ends there; road-ends, one of them would pass the road's end; too-long, past
 * `maxMinutes`.
 */
export function run(road: Road, minute: number, minutes: number): number | string {
  for (let at = minute; at < minute + minutes; at++) {
    if (metAt(road, at)) return "met";
    if (at >= maxMinutes) return "too-long";
    if (!onRoad(road, at + 1)) return "road-ends";
  }
  return minute + minutes;
}
