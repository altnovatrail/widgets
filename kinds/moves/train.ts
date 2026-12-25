// The rules of a train that passes a bridge or a post: a train is long, so to be off a bridge its
// front goes the bridge and then the train's own length, and to be past a post, which has no length,
// its own alone. Its front stands at the bridge or the post as the scene is given, and it goes the
// same whole number of metres every second. The second alone is the state: how far the front has
// gone and how much of the train is still to get off follow from it.

/** What has a length to go over, and what has none, each first as a bridge and a post. */
export const longLooks = ["bridge", "tunnel"] as const;
export const pointLooks = ["post", "tree"] as const;
export type Look = (typeof longLooks)[number] | (typeof pointLooks)[number];

export interface Train {
  /** The train's own length, in metres. */
  readonly length: number;
  /** The metres it goes each second. */
  readonly speed: number;
  /** The length of the bridge or the tunnel, in metres; null for a post or a tree. */
  readonly bridge: number | null;
  /** What it passes, as it is drawn and named. */
  readonly look: Look;
  /** The letters a task names the place by: the two ends of the bridge, or the post; none. */
  readonly letters: readonly string[];
  /** Places on the way, in metres from where the front stands at first, from the nearest. */
  readonly places: readonly number[];
}

type Lengths = Pick<Train, "length" | "bridge">;

/** How far the front goes until the last carriage is off, in metres. */
export const wayOf = ({ length, bridge }: Lengths): number => length + (bridge ?? 0);

/** The seconds until the last carriage is off. */
export const lasts = (train: Lengths & Pick<Train, "speed">): number => wayOf(train) / train.speed;

/** How far the front has gone by a second, in metres. */
export const frontAt = ({ speed }: Train, second: number): number => speed * second;

/** How many metres of the train are not off the bridge, or not past the post, at a second. */
export const restAt = (train: Train, second: number): number =>
  Math.min(train.length, wayOf(train) - frontAt(train, second));

/** The most seconds a train goes. */
export const maxSeconds = 60;

/** The second some seconds on, or why the train goes no further: off, its last carriage is. */
export const goOn = (train: Train, second: number, seconds: number): number | string =>
  second + seconds > lasts(train) ? "off" : second + seconds;
