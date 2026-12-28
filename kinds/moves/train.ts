// The rules of a train that passes a bridge, a post or another train: a train is long, so to be off
// a bridge its front goes the bridge and then the train's own length, and to be past a post, which
// has no length, its own alone. To pass another train, that comes towards it or goes the same way
// slower, the two have both lengths to go past each other. Its front stands at the bridge or the
// post as the scene is given, and it goes the same whole number of metres every second. The second
// alone is the state: how far the front has gone and how much of the train is still to get off
// follow from it.

import type { Way } from "./road.js";

/** What has a length to go over, and what has none, each first as a bridge and a post. */
export const longLooks = ["bridge", "tunnel"] as const;
export const pointLooks = ["post", "tree"] as const;
export type Look = (typeof longLooks)[number] | (typeof pointLooks)[number];

/** Another train on the rails beside. */
export interface Other {
  /** Its length, in metres, and the metres it goes each second. */
  readonly length: number;
  readonly speed: number;
  /** Towards the first train, or the same way ahead of it. */
  readonly goes: Way;
}

export interface Train {
  /** The train's own length, in metres. */
  readonly length: number;
  /** The metres it goes each second. */
  readonly speed: number;
  /** The length of the bridge or the tunnel, in metres; null for a post or a tree. */
  readonly bridge: number | null;
  /** The train it passes, in place of a bridge or a post; null for none. */
  readonly other: Other | null;
  /** What it passes, as it is drawn and named. */
  readonly look: Look;
  /** The letters a task names the place by: the two ends of the bridge, or the post; none. */
  readonly letters: readonly string[];
  /** Places on the way, in metres from where the front stands at first, from the nearest. */
  readonly places: readonly number[];
}

export type Lengths = Pick<Train, "length" | "bridge" | "other">;
export type Paced = Lengths & Pick<Train, "speed">;

/**
 * How far the front goes until the last carriage is off, in metres; past another train, how far the
 * two go by each other until they part.
 */
export const wayOf = ({ length, bridge, other }: Lengths): number =>
  length + (other?.length ?? bridge ?? 0);

/** The metres of that way gone each second: the train's pace, with another's or less it. */
export function closing({ speed, other }: Pick<Train, "speed" | "other">): number {
  if (other === null) return speed;
  return other.goes === "left" ? speed + other.speed : speed - other.speed;
}

/** The seconds until the last carriage is off. */
export const lasts = (train: Paced): number => wayOf(train) / closing(train);

/** How far the front has gone by a second, in metres. */
export const frontAt = ({ speed }: Pick<Train, "speed">, second: number): number => speed * second;

/**
 * Where another train stands at a second, its two ends from the left, in metres from where the
 * first one's front stands at first: towards it nose to nose, ahead of it nose to tail.
 */
export function otherAt({ length, speed, goes }: Other, second: number): readonly [number, number] {
  // Taken from nought, for a product with -1 would write a place of -0.
  const from = goes === "left" ? 0 - speed * second : speed * second;
  return [from, from + length];
}

/** How many metres of the two trains have gone past each other by a second. */
export const passedAt = (train: Train, second: number): number => closing(train) * second;

/** How many metres of the train are not off the bridge, or not past the post, at a second. */
export const restAt = (train: Train, second: number): number =>
  Math.min(train.length, wayOf(train) - frontAt(train, second));

/** The most seconds a train goes. */
export const maxSeconds = 60;

/** The second some seconds on, or why the train goes no further: off, its last carriage is. */
export const goOn = (train: Train, second: number, seconds: number): number | string =>
  second + seconds > lasts(train) ? "off" : second + seconds;
