// A scene of a train as moves reads it: the train's length and pace, the bridge it passes or a post,
// or a tunnel or a tree in their place, or another train on the rails beside, the letters a task
// names it by, places on its way to pick one among, and at most one goal — its last carriage off,
// or a length the panel asks and does not write; or, for a riddle's guess, a row of numbers in
// place of the button, the log and the goal. The last carriage is off at a whole second, so that
// what a tap runs and the log writes comes to it exactly.
import { array, integer, object, pointer, string } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import { optional, readBox, readGoal, readLog, readMoves, readText } from "./reading.js";
import { ways } from "./road.js";
import {
  frontAt,
  type Look,
  lasts,
  longLooks,
  maxSeconds,
  type Other,
  otherAt,
  type Paced,
  pointLooks,
  type Train,
  wayOf,
} from "./train.js";

/** The longest way of a train's front, in metres, and the most of them it goes each second. */
export const maxWay = 10_000;
export const maxPace = 1000;

/** How many times the bridge or another train may be as long as the train, or the train as it. */
export const maxTimes = 8;

/** The least share of the road drawn that either of two trains takes. */
export const leastShare = 12;

/** How many places a scene marks: the fewest and the most; and the share of the road between two. */
export const minPlaces = 2;
export const maxPlaces = 4;
export const placesApart = 8;

/** What a tap plays on a train, and its goals. */
export const trainMoves = ["second"] as const;
export const trainGoals = ["off", "length"] as const;

/** What has a length on the panel. */
export const longs = ["bridge", "train", "other"] as const;
export type Long = (typeof longs)[number];

/**
 * The last carriage off, or the two trains apart; or how long the bridge or a train is, which the
 * panel does not write.
 */
export type TrainGoal = { readonly asks: "off" } | { readonly asks: "length"; readonly of: Long };

export interface TrainScene {
  readonly mode: "train";
  readonly train: Train;
  /** The numbers a riddle's guess is chosen among, in place of the button, the log and the goal. */
  readonly box: readonly number[] | null;
  /** Whether a tap runs a second. */
  readonly second: boolean;
  readonly log: number;
  readonly goal: TrainGoal | null;
}

/**
 * The metres drawn, from one to another counted from where the front stands at first: from the last
 * carriage at first to the front once the train is off, and all of another train's way.
 */
export function drawnOf(train: Paced): readonly [number, number] {
  const { length, other } = train;
  if (other === null) return [-length, wayOf(train)];
  const all = lasts(train);
  const ends = [-length, frontAt(train, all), ...otherAt(other, 0), ...otherAt(other, all)];
  return [Math.min(...ends), Math.max(...ends)];
}

function readPlaces(
  value: unknown,
  errors: SceneError[],
  train: Paced,
): readonly number[] | undefined {
  const path = "/train/places";
  const items = array(value, path, errors, minPlaces, maxPlaces);
  if (items === undefined) return undefined;
  const read = items.map((item, i) => integer(item, pointer(path, i), errors, 1, wayOf(train)));
  const places = read.filter((place) => place !== undefined).sort((a, b) => a - b);
  if (places.length < items.length) return undefined;
  const [from, to] = drawnOf(train);
  const near = places.some((place, i) => {
    return i > 0 && (place - (places[i - 1] as number)) * placesApart < to - from;
  });
  if (!near) return places;
  errors.push({
    path,
    message: `places at least an ${placesApart}th of the road drawn from one another`,
  });
  return undefined;
}

/** The letters of what the train passes: one at each end of a bridge, one at a post. */
function readLetters(
  value: unknown,
  errors: SceneError[],
  count: number,
): readonly string[] | undefined {
  const path = "/train/letters";
  const items = array(value, path, errors, count, count);
  if (items === undefined) return undefined;
  const letters = items.flatMap((item, i) => readText(item, pointer(path, i), errors, 1) ?? []);
  if (letters.length < items.length) return undefined;
  if (new Set(letters).size === letters.length) return letters;
  errors.push({ path, message: "two different letters" });
  return undefined;
}

/** Another train beside the first: its length, its pace and the way it goes. */
function readOther(
  value: unknown,
  errors: SceneError[],
  speed: number | undefined,
): Other | undefined {
  const path = "/train/other";
  const members = object(value, path, errors, ["length", "speed", "goes"], []);
  if (members === undefined) return undefined;
  const at = (name: string) => pointer(path, name);
  const length = integer(members.length, at("length"), errors, 1, maxWay);
  const pace = integer(members.speed, at("speed"), errors, 1, maxPace);
  const goes = string(members.goes, at("goes"), errors, ways, `one of ${ways.join(", ")}`) as
    | Other["goes"]
    | undefined;
  if (length === undefined || pace === undefined || goes === undefined) return undefined;
  if (goes === "left" || speed === undefined || pace < speed) return { length, speed: pace, goes };
  errors.push({ path: at("speed"), message: "a pace less than that of the train that passes it" });
  return undefined;
}

/** What a scene of two trains may not give beside the other, and whether both are seen. */
function checkOther(
  members: { readonly [member: string]: unknown },
  train: Paced,
  errors: SceneError[],
): void {
  for (const name of ["bridge", "look", "letters", "places"]) {
    if (members[name] !== undefined) {
      errors.push({ path: `/train/${name}`, message: `no ${name} beside another train` });
    }
  }
  const [from, to] = drawnOf(train);
  const shorter = Math.min(train.length, train.other?.length ?? 0);
  if (to - from > leastShare * shorter) {
    errors.push({
      path: "/train/other",
      message: `two trains each at least a ${leastShare}th of the road they go`,
    });
  }
}

function readTrain(value: unknown, errors: SceneError[]): Train | undefined {
  const members = object(
    value,
    "/train",
    errors,
    ["length", "speed"],
    ["bridge", "other", "look", "letters", "places"],
  );
  if (members === undefined) return undefined;
  const length = integer(members.length, "/train/length", errors, 1, maxWay);
  const speed = integer(members.speed, "/train/speed", errors, 1, maxPace);
  const bridge = optional(members.bridge, (v) => integer(v, "/train/bridge", errors, 1, maxWay));
  const other = optional(members.other, (v) => readOther(v, errors, speed));
  if (length === undefined || speed === undefined || bridge === undefined || other === undefined) {
    return undefined;
  }
  const told = { length, speed, bridge, other };
  if (bridge !== null && Math.max(bridge, length) > maxTimes * Math.min(bridge, length)) {
    errors.push({
      path: "/train/bridge",
      message: `a bridge and a train neither over ${maxTimes} times as long as the other`,
    });
  }
  if (other !== null) checkOther(members, told, errors);
  if (Math.max(wayOf(told), ...drawnOf(told)) > maxWay) {
    errors.push({ path: "/train", message: `a way of at most ${maxWay} metres` });
  }
  if (!Number.isInteger(lasts(told)) || lasts(told) > maxSeconds) {
    errors.push({
      path: "/train/speed",
      message: `the last carriage off at a whole second, ${maxSeconds} at most`,
    });
  }
  const places = optional(members.places, (v) => readPlaces(v, errors, told));
  const looks: readonly Look[] = bridge === null ? pointLooks : longLooks;
  const look = string(
    members.look ?? looks[0],
    "/train/look",
    errors,
    looks,
    `one of ${looks.join(", ")}`,
  ) as Look | undefined;
  const letters = optional(members.letters, (v) => readLetters(v, errors, bridge === null ? 1 : 2));
  return places === undefined || look === undefined || letters === undefined
    ? undefined
    : { ...told, look, letters: letters ?? [], places: places ?? [] };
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
  if (of === "other" && train?.other === null) {
    errors.push({ path, message: "another train, where the train passes one" });
    return undefined;
  }
  if (of === "bridge" && train?.bridge === null) {
    errors.push({ path, message: "a bridge, where the train passes a post" });
    return undefined;
  }
  return of === undefined ? undefined : { asks: "length", of };
}

/**
 * A scene of a train. Beyond the schema it refuses a last carriage that is off between two seconds
 * or past a minute, a bridge and a train too unlike in length to be drawn on one scale, a way too
 * long, places off the way or too near each other to be tapped, one letter twice, the length of a
 * bridge asked of a post, and a number twice in a riddle's row; and of two trains anything of a
 * bridge or a post beside the other, one the same way that is no slower, and one too short to be
 * seen on the road the two go.
 */
export function readTrainScene(
  input: { readonly [member: string]: unknown },
  errors: SceneError[],
): TrainScene | undefined {
  object(input, "", errors, ["train"], ["box", "moves", "log", "goal"]);
  const train = readTrain(input.train, errors);
  const box = optional(input.box, () => readBox(input, errors));
  const moves = readMoves(input.moves, errors, trainMoves);
  const plays = moves !== undefined && moves.length > 0;
  const goal = optional(input.goal, (v) => readTrainGoal(v, errors, train, plays));
  const log = readLog(input.log, errors, 0);
  return train === undefined ||
    box === undefined ||
    moves === undefined ||
    goal === undefined ||
    log === undefined
    ? undefined
    : { mode: "train", train, box, second: plays, log, goal };
}
