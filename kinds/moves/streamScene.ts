// A scene of a river with its stream as moves reads it: the stream's pace, the thing that floats and
// the boats that row, when they turn, what of it the panel writes, and at most one goal — the minute
// all are together again, a look from the bank or from the water, or a number the meeting comes to —;
// or a riddle's row of numbers to guess among. The boats' own pace is drawn and never written.
import { array, integer, object, pointer, string } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import { type Picture, pictures } from "../line/things.js";
import { maxLabel } from "./movers.js";
import { optional, readBox, readGoal, readId, readMoves, readText } from "./reading.js";
import {
  type Course,
  carried,
  courses,
  maxRun,
  meetingOf,
  type Rower,
  type Stream,
  type ViewFrom,
  views,
} from "./stream.js";

/** The most metres the stream goes each minute and a boat rows, and the farthest it stands at first. */
export const maxPace = 150;
export const maxRowed = 300;
export const maxOff = 3000;

/** The most boats of a scene, and the most minutes a tap runs. */
export const maxBoats = 2;
export const maxStep = 10;

/** The pictures a boat may be; and what may float: a picture of the line's set, or a raft. */
export const boatPictures = ["boat", "ship"] as const satisfies readonly Picture[];
export const RAFT = "raft";
export const floating = [...pictures, RAFT] as const;
export type Floating = Picture | typeof RAFT;

/** What the panel writes of the river: the stream's pace, and how far from the bridge they meet. */
export const tolds = ["pace", "metres"] as const;
export type Written = (typeof tolds)[number];

/** What a tap plays on a river, and its goals. */
export const streamMoves = ["minute", "view"] as const;
export type StreamMove = (typeof streamMoves)[number];
export const streamGoals = ["meet", "seen", "finds"] as const;

/** The numbers a meeting comes to: minutes back, minutes in all, metres from the bridge, the pace. */
export const finds = ["back", "all", "metres", "pace"] as const;
export type Find = (typeof finds)[number];

/** All together; the river seen from one place at a minute or, null, at any; or a number found. */
export type StreamGoal =
  | { readonly asks: "meet" }
  | { readonly asks: "seen"; readonly view: ViewFrom; readonly minute: number | null }
  | { readonly asks: "finds"; readonly of: Find };

export interface Boat extends Rower {
  readonly id: string;
  readonly picture: (typeof boatPictures)[number];
  readonly name: string | null;
}

export interface StreamScene {
  readonly mode: "stream";
  readonly stream: Stream<Boat>;
  /** The thing that floats; null where boats alone are on the river. */
  readonly floats: Floating | null;
  /** The minute all are together at again. */
  readonly meeting: number;
  /** What the panel writes, and how many minutes a tap runs. */
  readonly told: readonly Written[];
  readonly step: number;
  /** The minute and the view the scene begins with. */
  readonly from: { readonly minute: number; readonly view: ViewFrom };
  readonly moves: readonly StreamMove[];
  readonly box: readonly number[] | null;
  readonly goal: StreamGoal | null;
}

type Input = { readonly [member: string]: unknown };
type Laid = Pick<StreamScene, "stream" | "floats" | "meeting" | "told" | "step" | "from">;

/** One name of a list, as the schema has it. */
const oneOf = <Name extends string>(
  value: unknown,
  path: string,
  errors: SceneError[],
  names: readonly Name[],
): Name | undefined =>
  string(value, path, errors, names, `one of ${names.join(", ")}`) as Name | undefined;

function readBoat(
  value: unknown,
  path: string,
  errors: SceneError[],
  taken: Set<string>,
): Boat | undefined {
  const members = object(value, path, errors, ["id", "speed", "goes"], ["picture", "name", "at"]);
  if (members === undefined) return undefined;
  const at = (name: string) => pointer(path, name);
  const id = readId(members.id, at("id"), errors, taken);
  if (id !== undefined) taken.add(id);
  const speed = integer(members.speed, at("speed"), errors, 1, maxRowed);
  const goes: Course | undefined = oneOf(members.goes, at("goes"), errors, courses);
  const picture = oneOf(members.picture ?? "boat", at("picture"), errors, boatPictures);
  const name = optional(members.name, (v) => readText(v, at("name"), errors, maxLabel));
  const place = integer(members.at ?? 0, at("at"), errors, 0, maxOff);
  return id === undefined ||
    speed === undefined ||
    goes === undefined ||
    picture === undefined ||
    name === undefined ||
    place === undefined
    ? undefined
    : { id, picture, name, at: place, speed, goes };
}

/** What the panel writes, each once; both where left out. */
function readTold(value: unknown, errors: SceneError[]): readonly Written[] | undefined {
  if (value === undefined) return tolds;
  const path = "/stream/told";
  const items = array(value, path, errors, 0, tolds.length);
  const read = items?.map((item, i) => oneOf(item, pointer(path, i), errors, tolds));
  if (read === undefined || read.includes(undefined)) return undefined;
  if (new Set(read).size === read.length) return tolds.filter((name) => read.includes(name));
  errors.push({ path, message: "each named once" });
  return undefined;
}

function readStream(value: unknown, errors: SceneError[]): Laid | undefined {
  const path = "/stream";
  const may = ["floats", "turns", "told", "step", "minute", "view"];
  const members = object(value, path, errors, ["pace", "boats"], may);
  if (members === undefined) return undefined;
  const before = errors.length;
  const at = (name: string) => pointer(path, name);
  const pace = integer(members.pace, at("pace"), errors, 1, maxPace);
  const floats = optional(members.floats, (v) =>
    string(v, at("floats"), errors, floating, "a picture of the set of line, or raft"),
  );
  const taken = new Set<string>();
  const items = array(members.boats, at("boats"), errors, 1, maxBoats) ?? [];
  const boats = items.flatMap(
    (item, i) => readBoat(item, pointer(at("boats"), i), errors, taken) ?? [],
  );
  const turns = optional(members.turns, (v) => integer(v, at("turns"), errors, 1, maxRun / 2));
  const told = readTold(members.told, errors);
  const step = integer(members.step ?? 1, at("step"), errors, 1, maxStep);
  const minute = integer(members.minute ?? 0, at("minute"), errors, 0, maxRun);
  const view = oneOf(members.view ?? "bank", at("view"), errors, views);
  if (errors.length > before || pace === undefined || turns === undefined) return undefined;
  if (floats === undefined || told === undefined || step === undefined) return undefined;
  if (minute === undefined || view === undefined) return undefined;
  if (floats === null && boats.length < maxBoats) {
    errors.push({ path: at("boats"), message: "two boats where nothing floats" });
    return undefined;
  }
  const slow = boats.findIndex(({ speed }) => speed <= pace);
  if (slow >= 0) {
    const message = "a boat that rows faster than the stream goes";
    errors.push({ path: pointer(pointer(at("boats"), slow), "speed"), message });
    return undefined;
  }
  const stream = { pace, floats: floats !== null, boats, turns };
  const meeting = meetingOf(stream);
  if (meeting === undefined) {
    const message = `boats all together again at a whole minute, ${maxRun} at most`;
    errors.push({ path: at("boats"), message });
    return undefined;
  }
  if (minute > meeting) {
    errors.push({ path: at("minute"), message: "a minute no later than they meet" });
    return undefined;
  }
  return {
    stream,
    floats: floats as Floating | null,
    meeting,
    told,
    step,
    from: { minute, view },
  };
}

function readSeen(
  given: unknown,
  path: string,
  errors: SceneError[],
  meeting: number,
): StreamGoal | undefined {
  const members = object(given, path, errors, ["view"], ["minute"]);
  if (members === undefined) return undefined;
  const view = oneOf(members.view, pointer(path, "view"), errors, views);
  const minute = optional(members.minute, (v) =>
    integer(v, pointer(path, "minute"), errors, 0, meeting),
  );
  return view === undefined || minute === undefined ? undefined : { asks: "seen", view, minute };
}

function readStreamGoal(
  value: unknown,
  errors: SceneError[],
  laid: Laid | undefined,
  moves: readonly StreamMove[],
): StreamGoal | undefined {
  const goal = readGoal(value, errors, streamGoals);
  if (goal === undefined) return undefined;
  const { name, given, path } = goal;
  if (name === "finds") {
    const of = oneOf(given, path, errors, finds);
    if (of === undefined || laid === undefined) return undefined;
    const { turns, floats } = laid.stream;
    if (of === "back" ? turns !== null : of !== "metres" || floats) return { asks: "finds", of };
    const message =
      of === "back" ? "back only where the boats turn" : "metres only where something floats";
    errors.push({ path, message });
    return undefined;
  }
  const plays = name === "meet" ? "minute" : "view";
  if (!moves.includes(plays)) {
    errors.push({ path, message: `${name} only where the scene plays ${plays}` });
    return undefined;
  }
  if (name === "seen") return readSeen(given, path, errors, laid?.meeting ?? maxRun);
  if (given === true) return { asks: "meet" };
  errors.push({ path, message: "true" });
  return undefined;
}

/**
 * A scene of a river with its stream. Beyond the schema it refuses one boat alone, two boats of one
 * ID, a boat no faster than the stream, and all that are never together again at a whole minute.
 */
export function readStreamScene(input: Input, errors: SceneError[]): StreamScene | undefined {
  object(input, "", errors, ["stream"], ["box", "moves", "goal"]);
  const laid = readStream(input.stream, errors);
  const box = optional(input.box, () => readBox(input, errors));
  const moves = readMoves(input.moves, errors, streamMoves);
  const goal = optional(input.goal, (v) => readStreamGoal(v, errors, laid, moves ?? []));
  return laid === undefined || box === undefined || moves === undefined || goal === undefined
    ? undefined
    : { mode: "stream", ...laid, moves, box, goal };
}

/** The number a meeting comes to. */
export function foundOf({ stream, meeting }: StreamScene, of: Find): number {
  if (of === "pace") return stream.pace;
  if (of === "metres") return carried(stream, meeting);
  return of === "all" ? meeting : meeting - (stream.turns ?? meeting);
}
