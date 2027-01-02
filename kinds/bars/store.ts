// The mode of a store that is refilled of bars: stories of takers who take one piece a day each until
// nothing is left of a store and of what comes in every day. A story told is a strip of the pieces it
// took; one the goal asks is told by its takers alone. A learner sets how many pieces come in a day,
// growth, for every story at once: the days of it are laid off the end of each strip, and what stays
// is the store, which is one for both stories at one growth alone. Then, for the last story, a learner
// sets apart so many takers who take what comes in, takers, and the rest take the store. A tap on an
// option chooses it; suppose tries a number of days of the last story, as a fork's option plays it, no
// tap. The goal, supply, asks the growth, the store at first or the days of the last story, worked out
// from the scene, whatever a move reaches; the states that meet it are listed in the proof.
import { array, integer, type Members, object, pointer } from "../../cores/json.js";
import type { Ask, Played, Read, SceneError } from "../../cores/kind.js";
import {
  asideOf,
  askedIn,
  isWhole,
  readAs,
  readAsks,
  readPlays,
  rightStates,
  soleMove,
  supposing,
} from "./asking.js";
import { answeringOf, choosing, chosenIn } from "./choice.js";
import { type TimeUnit, timeUnits } from "./job.js";
import { type Option, readLabel, readOptions } from "./scene.js";

/** The most takers of a story, the most days of one, and the most pieces a story takes or a store has. */
export const maxTakers = 30;
export const maxDays = 30;
export const maxTaken = 240;
/** The most pieces that come in a day. */
export const maxGrowth = 12;
/** The longest name of the takers: a phone writes their number and the days after it. */
export const maxTakersLabel = 14;

/** What the goal asks: the pieces that come in a day, the store at first, the days of the last story. */
export const supplyAsks = ["growth", "store", "days"] as const;
export type SupplyAsk = (typeof supplyAsks)[number];

/** A story told: its takers and its days. */
export interface Story {
  readonly who: number;
  readonly days: number;
}

/**
 * A scene of a store that is refilled as the kind reads it: `growth` the pieces that come in a day
 * and `first` the store at first, told or worked out from two stories, `told` whether the growth is
 * told; `who` the takers of the last story, `days` how long they take. `most` is the most growth a
 * learner may set. `answer` is the number the goal asks, `answering` the option whose ID it is.
 */
export interface StoreScene {
  readonly label: string;
  readonly unit: TimeUnit;
  readonly stories: readonly Story[];
  readonly growth: number;
  readonly first: number;
  readonly told: boolean;
  readonly who: number | null;
  readonly days: number | null;
  readonly grows: boolean;
  readonly most: number;
  readonly sets: boolean;
  readonly suppose: boolean;
  readonly options: readonly Option[] | null;
  readonly goal: SupplyAsk | null;
  readonly answer: number | null;
  readonly answering: string | null;
}

/** The growth set; the takers set apart; a number of days supposed; the option chosen. */
export type StoreState = {
  readonly growth?: number;
  readonly apart?: number;
  readonly supposed?: { readonly asked: number } | null;
  readonly chosen?: string | null;
};

/**
 * So many pieces more that come in a day, or fewer below 0; so many takers more set apart, or fewer;
 * a number of days supposed; a tap on an option.
 */
export type StoreMove =
  | { readonly growth: number }
  | { readonly takers: number }
  | { readonly suppose: { readonly asked: number } }
  | { readonly choose: string };

const refuse = (reason: string): Played<StoreState> => ({ ok: false, reason });

/** The pieces a story takes. */
export const takenIn = ({ who, days }: Story): number => who * days;

const countIn = (value: unknown, most: number): number =>
  isWhole(value) && value >= 0 && value <= most ? value : 0;

/** The pieces a day a state holds set; on a scene that tells the growth, the growth told. */
export function growthOf(scene: StoreScene, state: unknown): number {
  if (scene.told) return scene.growth;
  return scene.grows ? countIn((state as StoreState | null)?.growth, scene.most) : 0;
}

/** Whether the store is known: told, or what every story leaves once the right growth is off. */
export const isKnown = (scene: StoreScene, state: unknown): boolean =>
  growthOf(scene, state) === scene.growth;

/** The takers of the last story a state holds set apart. */
export const apartOf = (scene: StoreScene, state: unknown): number =>
  scene.sets && scene.who !== null
    ? countIn((state as StoreState | null)?.apart, scene.who - 1)
    : 0;

export const daysSupposed = (scene: StoreScene, state: unknown): number | null =>
  askedIn(scene, state);

/** A state of the scene: a member for what it plays, so that one position is one JSON. */
const stateOf = (
  scene: StoreScene,
  growth: number,
  apart: number,
  chosen: string | null,
  supposed: number | null = null,
): StoreState => ({
  ...(scene.grows ? { growth } : {}),
  ...(scene.sets ? { apart } : {}),
  ...asideOf(scene, chosen, supposed),
});

/** A count so many more, or fewer, within its bounds; or why it is refused. */
function counted(now: number, by: unknown, most: number, past: string): number | string {
  if (!isWhole(by) || by === 0 || Math.abs(by) > maxTakers) return "not-a-move";
  if (now + by < 0) return "too-few";
  return now + by > most ? past : now + by;
}

/** Plays a move on a store that is refilled; days supposed are let go by every other move. */
export function playStore(
  scene: StoreScene,
  state: StoreState,
  move: StoreMove,
): Played<StoreState> {
  const [name, value] = soleMove(move) ?? ["", null];
  const [growth, apart] = [growthOf(scene, state), apartOf(scene, state)];
  const chosen = chosenIn(scene, state);
  switch (name) {
    case "growth": {
      if (!scene.grows) return refuse("op-not-in-scene");
      const next = counted(growth, value, scene.most, "no-store");
      return typeof next === "string"
        ? refuse(next)
        : { ok: true, state: stateOf(scene, next, apart, chosen) };
    }
    case "takers": {
      if (!scene.sets || scene.who === null) return refuse("op-not-in-scene");
      const next = counted(apart, value, scene.who - 1, "no-one-left");
      return typeof next === "string"
        ? refuse(next)
        : { ok: true, state: stateOf(scene, growth, next, chosen) };
    }
    case "suppose": {
      const asked = supposing(scene, value);
      return typeof asked === "string"
        ? refuse(asked)
        : { ok: true, state: stateOf(scene, growth, apart, null, asked) };
    }
    case "choose": {
      const done = choosing(scene, chosen, value);
      return typeof done === "string"
        ? refuse(done)
        : { ok: true, state: stateOf(scene, growth, apart, done.chosen) };
    }
    default:
      return refuse("not-a-move");
  }
}

/** A piece a day more or fewer, a taker more or fewer set apart, and each option. */
export const storeMoves = (scene: StoreScene): readonly StoreMove[] => [
  ...(scene.grows ? [{ growth: 1 }, { growth: -1 }] : []),
  ...(scene.sets ? [{ takers: 1 }, { takers: -1 }] : []),
  ...(scene.options ?? []).map((option): StoreMove => ({ choose: option.id })),
];

export const storeStart = (scene: StoreScene): StoreState => stateOf(scene, 0, 0, null);

/** The state the scene's graph holds in place of one with a supposition: the same with none. */
export const storeGraphState = (scene: StoreScene, state: StoreState): StoreState =>
  daysSupposed(scene, state) === null
    ? state
    : stateOf(
        scene,
        scene.grows ? growthOf(scene, state) : 0,
        apartOf(scene, state),
        chosenIn(scene, state),
      );

export function storeMeets(scene: StoreScene, state: StoreState): boolean {
  if (scene.goal === null || daysSupposed(scene, state) !== null) return false;
  const chosen = chosenIn(scene, state);
  if (chosen !== null) return chosen === scene.answering;
  if (!isKnown(scene, state)) return false;
  if (scene.goal === "days") return scene.sets && apartOf(scene, state) === scene.growth;
  return scene.grows;
}

/** The states that meet the goal with no option chosen. */
function rightOf(scene: StoreScene): StoreState[] {
  const aparts = scene.sets ? Array.from({ length: scene.who ?? 0 }, (_, i) => i) : [0];
  return aparts
    .map((apart) => stateOf(scene, scene.growth, apart, null))
    .filter((state) => storeMeets(scene, state));
}

/** The goal's key, a number, and what shows it: the pieces of each story, the growth, the store. */
export function storeAsk(scene: StoreScene): Ask<StoreState> {
  const { answer, growth, first, stories, days } = scene;
  if (answer === null) return { key: "fewest" };
  const shown = { taken: stories.map(takenIn), growth, store: first };
  const last: { readonly [member: string]: number } = days === null ? {} : { days };
  const witness = { ...shown, ...last, ...rightStates(rightOf(scene)) };
  return { key: "value", value: answer, witness };
}

const at = "/store";

function readStories(value: unknown, errors: SceneError[]): Story[] | undefined {
  if (value === undefined) return [];
  const path = pointer(at, "stories");
  const before = errors.length;
  const stories: Story[] = [];
  for (const [i, item] of (array(value, path, errors, 1, 2) ?? []).entries()) {
    const own = pointer(path, i);
    const members = object(item, own, errors, ["who", "days"]);
    if (members === undefined) continue;
    const who = integer(members.who, pointer(own, "who"), errors, 1, maxTakers);
    const days = integer(members.days, pointer(own, "days"), errors, 1, maxDays);
    if (who === undefined || days === undefined) continue;
    if (who * days > maxTaken) {
      errors.push({ path: own, message: `a story of ${maxTaken} pieces at most` });
    }
    stories.push({ who, days });
  }
  return errors.length > before ? undefined : stories;
}

type Filled = Pick<StoreScene, "growth" | "first" | "told">;

/** What is told of the growth and the store, each where the stories leave it open, and not else. */
function readFilled(
  members: Members,
  stories: readonly Story[],
  errors: SceneError[],
): Filled | undefined {
  const before = errors.length;
  const wants = { growth: stories.length < 2, first: stories.length < 1 };
  const read = (name: "growth" | "first", fewest: number, most: number): number | undefined => {
    const value = members[name];
    if ((value !== undefined) !== wants[name]) {
      const message = wants[name]
        ? `told, where ${name === "first" ? "no story" : "one story at most"} tells it`
        : "not told beside the stories that tell it";
      errors.push({ path: pointer(at, name), message });
      return undefined;
    }
    return value === undefined
      ? undefined
      : integer(value, pointer(at, name), errors, fewest, most);
  };
  const growth = read("growth", 0, maxGrowth);
  const first = read("first", 1, maxTaken);
  if (errors.length > before) return undefined;
  const path = pointer(at, "stories");
  const [a, b] = stories;
  if (a === undefined) return { growth: growth as number, first: first as number, told: true };
  if (b === undefined) {
    const stays = takenIn(a) - (growth as number) * a.days;
    if (stays < 1) errors.push({ path, message: "takers who take more than comes in" });
    return { growth: growth as number, first: stays, told: true };
  }
  const grown = (takenIn(a) - takenIn(b)) / (a.days - b.days);
  const stays = takenIn(a) - grown * a.days;
  if (a.days === b.days || !Number.isInteger(grown) || grown < 1 || grown > maxGrowth) {
    const message = `two stories of which the longer takes 1 to ${maxGrowth} pieces more a day of the days more`;
    errors.push({ path, message });
    return undefined;
  }
  if (stays < 1) errors.push({ path, message: "takers who take more than comes in" });
  return { growth: grown, first: stays, told: false };
}

/** How long the last takers need, or null with why they never take a whole number of days. */
function lasting(who: number, { growth, first }: Filled, errors: SceneError[]): number | null {
  const days = first / (who - growth);
  if (who > growth && Number.isInteger(days) && days <= maxDays && who * days <= maxTaken) {
    return days;
  }
  const message = `more takers than pieces that come in, who empty the store in a whole time, ${maxDays} at most, with ${maxTaken} pieces at most`;
  errors.push({ path: pointer(at, "who"), message });
  return null;
}

/** What the operations and the goal need beside them. */
function checkPlays(
  scene: Pick<StoreScene, "told" | "growth" | "who" | "grows" | "sets" | "suppose" | "goal">,
  errors: SceneError[],
): void {
  const { told, growth, who, grows, sets, suppose, goal } = scene;
  const say = (path: string, message: string) => errors.push({ path, message });
  if (grows && told) say("/operations/growth", "a growth that is not told");
  if (sets && who === null) say("/operations/takers", "who beside it");
  if (sets && !told && !grows) say("/operations/takers", "growth beside it, or a growth told");
  // With nothing to take apart the start would meet the goal.
  if (sets && growth === 0) say("/operations/takers", "a piece at least that comes in");
  if (suppose && goal !== "days") say("/operations/suppose", "a goal that asks the days beside it");
  if (goal === "days" && who === null) say("/store", "who beside a goal that asks the days");
  if (goal === "growth" && told) say("/goal/supply/of", "a growth that is not told");
}

/**
 * A scene of a store that is refilled read, or every error it names: of its form, or of its numbers —
 * stories of no one growth, a last story of no whole number of days, options none of which is the
 * answer.
 */
export function readStore(input: unknown): Read<StoreScene> {
  const errors: SceneError[] = [];
  const root = object(input, "", errors, ["store"], ["operations", "goal"]);
  const may = ["unit", "stories", "growth", "first", "who", "options"];
  const members = root && object(root.store, at, errors, ["label"], may);
  if (root === undefined || members === undefined) return { ok: false, errors };
  const label = readLabel(members.label, pointer(at, "label"), errors, maxTakersLabel);
  const unit = timeUnits.find((one) => one === (members.unit ?? "day"));
  if (unit === undefined) {
    errors.push({ path: pointer(at, "unit"), message: `one of ${timeUnits.join(", ")}` });
  }
  const stories = readStories(members.stories, errors);
  const filled = stories && readFilled(members, stories, errors);
  const who =
    members.who === undefined
      ? null
      : integer(members.who, pointer(at, "who"), errors, 1, maxTakers);
  const options =
    members.options === undefined
      ? null
      : (readOptions(members.options, errors, pointer(at, "options")) ?? null);
  const goal = readAsks(root.goal, "supply", supplyAsks, errors)?.of ?? null;
  const plays = readPlays(root.operations, ["growth", "takers", "suppose"], errors);
  if (label === undefined || unit === undefined || who === undefined) return { ok: false, errors };
  if (stories === undefined || filled === undefined) return { ok: false, errors };
  const played = {
    grows: plays.growth !== undefined,
    sets: plays.takers !== undefined,
    suppose: plays.suppose !== undefined,
  };
  checkPlays({ ...filled, who, ...played, goal }, errors);
  const days = who === null ? null : lasting(who, filled, errors);
  const answers = { growth: filled.growth, store: filled.first, days };
  const answer = goal === null ? null : answers[goal];
  const answering = answeringOf(options, answer, pointer(at, "options"), errors);
  // Past as many pieces a day as the fewest takers take nothing would be left of a store.
  const most = Math.min(maxGrowth, ...stories.map((story) => story.who - 1));
  const scene = { label, unit, stories, ...filled, who, days, ...played, most, options, goal };
  return readAs({ ...scene, answer, answering }, errors);
}
