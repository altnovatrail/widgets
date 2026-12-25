// A scene of a train as moves reads it: the train's length and pace, the bridge it passes or a post,
// places on its way to pick one among, and at most one goal — its last carriage off, or a length the
// panel asks and does not write. The last carriage is off at a whole second, so that what a tap
// runs and the log writes comes to it exactly.
import { array, integer, object, pointer, string } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import { optional, readGoal, readLog, readMoves } from "./reading.js";
import { lasts, maxSeconds, type Train, wayOf } from "./train.js";

/** The longest way of a train's front, in metres, and the most of them it goes each second. */
export const maxWay = 10_000;
export const maxPace = 1000;

/** How many times the bridge may be as long as the train, or the train as the bridge. */
export const maxTimes = 8;

/** How many places a scene marks: the fewest and the most; and the share of the road between two. */
export const minPlaces = 2;
export const maxPlaces = 4;
export const placesApart = 9;

/** What a tap plays on a train, and its goals. */
export const trainMoves = ["second"] as const;
export const trainGoals = ["off", "length"] as const;

/** What has a length on the panel. */
export const longs = ["bridge", "train"] as const;
export type Long = (typeof longs)[number];

/** The last carriage off; or how long the bridge or the train is, which the panel does not write. */
export type TrainGoal = { readonly asks: "off" } | { readonly asks: "length"; readonly of: Long };

export interface TrainScene {
  readonly mode: "train";
  readonly train: Train;
  /** Whether a tap runs a second. */
  readonly second: boolean;
  readonly log: number;
  readonly goal: TrainGoal | null;
}

/** The metres drawn: from the last carriage at first to the front once the train is off. */
export const drawnOf = (train: Train): number => train.length + wayOf(train);

function readPlaces(
  value: unknown,
  errors: SceneError[],
  train: Omit<Train, "places">,
): readonly number[] | undefined {
  const path = "/train/places";
  const all = { ...train, places: [] };
  const items = array(value, path, errors, minPlaces, maxPlaces);
  if (items === undefined) return undefined;
  const read = items.map((item, i) => integer(item, pointer(path, i), errors, 1, wayOf(all)));
  const places = read.filter((place) => place !== undefined).sort((a, b) => a - b);
  if (places.length < items.length) return undefined;
  const near = places.some((place, i) => {
    return i > 0 && (place - (places[i - 1] as number)) * placesApart < drawnOf(all);
  });
  if (!near) return places;
  errors.push({
    path,
    message: `places at least a ${placesApart}th of the road drawn from one another`,
  });
  return undefined;
}

function readTrain(value: unknown, errors: SceneError[]): Train | undefined {
  const members = object(value, "/train", errors, ["length", "speed"], ["bridge", "places"]);
  if (members === undefined) return undefined;
  const length = integer(members.length, "/train/length", errors, 1, maxWay);
  const speed = integer(members.speed, "/train/speed", errors, 1, maxPace);
  const bridge = optional(members.bridge, (v) => integer(v, "/train/bridge", errors, 1, maxWay));
  if (length === undefined || speed === undefined || bridge === undefined) return undefined;
  const told = { length, speed, bridge };
  const all = { ...told, places: [] };
  if (bridge !== null && Math.max(bridge, length) > maxTimes * Math.min(bridge, length)) {
    errors.push({
      path: "/train/bridge",
      message: `a bridge and a train neither over ${maxTimes} times as long as the other`,
    });
  }
  if (wayOf(all) > maxWay) {
    errors.push({ path: "/train", message: `a way of at most ${maxWay} metres` });
  }
  if (!Number.isInteger(lasts(all)) || lasts(all) > maxSeconds) {
    errors.push({
      path: "/train/speed",
      message: `the last carriage off at a whole second, ${maxSeconds} at most`,
    });
  }
  const places = optional(members.places, (v) => readPlaces(v, errors, told));
  return places === undefined ? undefined : { ...told, places: places ?? [] };
}

function readTrainGoal(
  value: unknown,
  errors: SceneError[],
  train: Train | undefined,
  plays: boolean,
): TrainGoal | undefined {
  const goal = readGoal(value, errors, trainGoals);
  if (goal === undefined) return undefined;
  const { name, given, path } = goal;
  if (name === "off") {
    if (given !== true) errors.push({ path, message: "true" });
    else if (!plays) errors.push({ path, message: "off only where the scene plays second" });
    else return { asks: "off" };
    return undefined;
  }
  const of = string(given, path, errors, longs, `one of ${longs.join(", ")}`) as Long | undefined;
  if (of === "bridge" && train?.bridge === null) {
    errors.push({ path, message: "a bridge, where the train passes a post" });
    return undefined;
  }
  return of === undefined ? undefined : { asks: "length", of };
}

/**
 * A scene of a train. Beyond the schema it refuses a last carriage that is off between two seconds
 * or past a minute, a bridge and a train too unlike in length to be drawn on one scale, a way too
 * long, places off the way or too near each other to be tapped, and the length of a bridge asked of
 * a post.
 */
export function readTrainScene(
  input: { readonly [member: string]: unknown },
  errors: SceneError[],
): TrainScene | undefined {
  object(input, "", errors, ["train"], ["moves", "log", "goal"]);
  const train = readTrain(input.train, errors);
  const moves = readMoves(input.moves, errors, trainMoves);
  const plays = moves !== undefined && moves.length > 0;
  const goal = optional(input.goal, (v) => readTrainGoal(v, errors, train, plays));
  const log = readLog(input.log, errors, 0);
  return train === undefined || moves === undefined || goal === undefined || log === undefined
    ? undefined
    : { mode: "train", train, second: plays, log, goal };
}
