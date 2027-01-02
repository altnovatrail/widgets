// A scene of a usual day and of today as moves reads it: what is told of the two days, who goes and
// what the two ends of the road are called, where the meeting stands at first, and at most one goal
// — the place they met, the clock there, the minutes on foot, or the minutes won —; or a riddle's row
// of numbers to guess among.
import { array, integer, object, pointer, string } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import { dayLong, hourOf, readTime } from "./clock.js";
import { type Days, metAt, soonerAt, unmet, walkedAt, wonOf } from "./days.js";
import { type MoverPicture, maxLabel, movers } from "./movers.js";
import { optional, readBox, readGoal, readMoves, readText } from "./reading.js";

/** The shortest and the longest way drawn, in minutes of the car's. */
export const minDrive = 4;
export const maxDrive = 60;

/** The most minutes the car is late, or the two are home sooner or later. */
export const maxOff = 120;

/** What a tap plays on two days, and their goals. */
export const daysMoves = ["meet"] as const;
export const daysGoals = ["meet", "clock", "foot", "won"] as const;

/** Where they met, when, how long the one met was on foot, or how much the car won. */
export type DaysGoal = { readonly asks: (typeof daysGoals)[number] };

export interface DaysScene {
  readonly mode: "days";
  readonly days: Days;
  readonly car: MoverPicture;
  /** Who walks towards the car today; null where nobody is drawn. */
  readonly walker: MoverPicture | null;
  /** What the home and the school are called, in the lesson's language; none, or the two. */
  readonly ends: readonly string[];
  /** Where the meeting stands at first. */
  readonly from: number;
  /** Where it was, by how much sooner they were home; null where that is not told. */
  readonly answer: number | null;
  /** Whether a tap moves the meeting. */
  readonly meet: boolean;
  readonly box: readonly number[] | null;
  readonly goal: DaysGoal | null;
}

type Input = { readonly [member: string]: unknown };
type Told = Pick<DaysScene, "days" | "car" | "walker" | "ends" | "from" | "answer">;

const pictureOf = (value: unknown, path: string, errors: SceneError[]): MoverPicture | undefined =>
  string(value, path, errors, movers, `one of ${movers.join(", ")}`) as MoverPicture | undefined;

/** Where the days told met, or an error where no whole minute of the road fits what is told. */
function answerOf(days: Days, errors: SceneError[]): number | null | undefined {
  const won = wonOf(days);
  if (won === null) return null;
  const path = "/days/sooner";
  if (won <= 0 || won % 2 !== 0) {
    errors.push({ path, message: "an even number of minutes won over the time the car set out" });
    return undefined;
  }
  const why = unmet(days, won / 2);
  if (why === undefined) return won / 2;
  const message =
    why === "not-out" ? "a meeting after the one on foot set out" : "a meeting on the road drawn";
  errors.push({ path, message });
  return undefined;
}

function readEnds(value: unknown, errors: SceneError[]): readonly string[] | undefined {
  const path = "/days/ends";
  const items = array(value, path, errors, 2, 2);
  const ends = items?.flatMap(
    (item, i) => readText(item, pointer(path, i), errors, maxLabel) ?? [],
  );
  return ends?.length === 2 ? ends : undefined;
}

function readDays(value: unknown, errors: SceneError[], plays: boolean): Told | undefined {
  const path = "/days";
  const may = ["usual", "walks", "late", "sooner", "car", "walker", "ends", "meet"];
  const members = object(value, path, errors, ["way"], may);
  if (members === undefined) return undefined;
  const at = (name: string) => pointer(path, name);
  const way = integer(members.way, at("way"), errors, minDrive, maxDrive);
  const usual = optional(members.usual, (v) => readTime(v, at("usual"), errors));
  const walks = optional(members.walks, (v) => readTime(v, at("walks"), errors));
  const late = integer(members.late ?? 0, at("late"), errors, 0, maxOff);
  const sooner = optional(members.sooner, (v) => integer(v, at("sooner"), errors, -maxOff, maxOff));
  const car = pictureOf(members.car ?? "car", at("car"), errors);
  const walker = optional(members.walker, (v) => pictureOf(v, at("walker"), errors));
  const ends = optional(members.ends, (v) => readEnds(v, errors));
  const given = optional(members.meet, (v) =>
    integer(v, at("meet"), errors, 0, (way ?? maxDrive) - 1),
  );
  if (way === undefined || usual === undefined || walks === undefined || late === undefined) {
    return undefined;
  }
  if (sooner === undefined || car === undefined || walker === undefined) return undefined;
  if (ends === undefined || given === undefined) return undefined;
  const days: Days = { usual, walks, late, sooner, way };
  if (walks !== null && (usual === null || walks >= usual + late)) {
    errors.push({ path: at("walks"), message: "a time before the car would be at the school" });
    return undefined;
  }
  // The meeting may be at the school or a minute short of the home, all on one day's clock.
  if (usual !== null && (usual + late - way + 1 < 0 || usual + late >= dayLong)) {
    errors.push({ path: at("usual"), message: "a time whose meetings are all on one day" });
    return undefined;
  }
  if (given !== null && unmet(days, given) !== undefined) {
    errors.push({ path: at("meet"), message: "a meeting after the one on foot set out" });
    return undefined;
  }
  const answer = answerOf(days, errors);
  if (answer === undefined) return undefined;
  // A picture nobody plays stands at what is told; where a tap moves the place it is to be found.
  const from = given ?? (plays ? 0 : (answer ?? 0));
  const feet = walker ?? (walks === null ? null : "girl");
  return { days, car, walker: feet, ends: ends ?? [], from, answer };
}

function readDaysGoal(
  value: unknown,
  errors: SceneError[],
  told: Told | undefined,
  plays: boolean,
): DaysGoal | undefined {
  const goal = readGoal(value, errors, daysGoals);
  if (goal === undefined) return undefined;
  const { name, given, path } = goal;
  if (given !== true) {
    errors.push({ path, message: "true" });
    return undefined;
  }
  if (told === undefined) return undefined;
  const wants = {
    meet: plays ? null : "meet only where the scene plays meet",
    clock: told.days.usual === null ? "clock only where the usual time is told" : null,
    foot: told.days.walks === null ? "foot only where it is told when the walk began" : null,
    won: null,
  }[name];
  const message = told.answer === null ? "a goal only where it is told how much sooner" : wants;
  if (message === null) return { asks: name };
  errors.push({ path, message });
  return undefined;
}

/**
 * A scene of two days. Beyond the schema it refuses minutes won that are odd or none, a meeting off
 * the road drawn or before the one on foot has set out, and a goal what is told does not lead to.
 */
export function readDaysScene(input: Input, errors: SceneError[]): DaysScene | undefined {
  object(input, "", errors, ["days"], ["box", "moves", "goal"]);
  const moves = readMoves(input.moves, errors, daysMoves);
  const plays = moves !== undefined && moves.length > 0;
  const told = readDays(input.days, errors, plays);
  const box = optional(input.box, () => readBox(input, errors));
  const goal = optional(input.goal, (v) => readDaysGoal(v, errors, told, plays));
  return told === undefined || box === undefined || moves === undefined || goal === undefined
    ? undefined
    : { mode: "days", ...told, meet: plays, box, goal };
}

/** What a goal of two days comes to where they met: a number, or an hour and its minutes. */
export function daysKey({ days, answer, goal }: DaysScene): number | readonly number[] {
  const meet = answer as number;
  if (goal?.asks === "clock") return hourOf(metAt(days, meet) as number);
  if (goal?.asks === "foot") return walkedAt(days, meet) as number;
  return goal?.asks === "won" ? soonerAt(days, meet) + days.late : meet;
}
