// The moves of the kind cycle on a wheel, of the days or of the months, and what its goal asks. A
// learner hops the peg round the wheel by whole days, a day on or back or a week at once, never
// further from its start than its reach, 20 days either way, or 31 or 365 where the goal counts past them;
// and taps a day, choose, the guess of a riddle: another tap moves the choice, and a tap on the
// day chosen lets it go. The goal's answer is read off the scene, whatever a move reaches: the day
// so many days after today or before it. A state meets the goal where the peg stands hopped by the
// very days the goal counts from its start, or, the peg at its start, where the day chosen is the
// day asked; a wrong day chosen meets none.
import { isObject } from "../../cores/json.js";
import type { Ask, Json, Played } from "../../cores/kind.js";
import { dayOf, dayPart, landings, maxHops } from "./wheel.js";
import type { WheelScene } from "./wheelScene.js";

/**
 * A member for each operation the scene plays: the whole days the peg stands hopped from its
 * start, on above 0 and back below, and the day chosen, by its ID, or null.
 */
export type WheelState = {
  readonly hops?: number;
  readonly chosen?: string | null;
};

/** A hop of the peg, by whole days on or back, or a tap on a day, by its ID. */
export type WheelMove = { readonly hop: { readonly by: number } } | { readonly choose: string };

const refuse = (reason: string): Played<WheelState> => ({ ok: false, reason });

/** Whether a value is whole days within the most given, either way. */
const isDays = (value: unknown, most: number): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= -most && value <= most;

/**
 * The days a state holds the peg hopped from its start; what is no whole days within the most,
 * and any on a scene that plays no hop, counts as none.
 */
export function pegOf(scene: WheelScene, state: unknown): number {
  const value: unknown = isObject(state) ? state.hops : undefined;
  return isDays(value, scene.reach) && scene.hop !== null ? value : 0;
}

/** The day a state holds chosen; what is no day of the wheel, or any where no tap chooses, is none. */
export function dayChosen(scene: WheelScene, state: unknown): string | null {
  const value: unknown = isObject(state) ? state.chosen : undefined;
  return typeof value === "string" && scene.choose && dayOf(scene.wheel, value) !== undefined
    ? value
    : null;
}

/** A state of the scene: a member for each operation it plays, so that one position is one JSON. */
function stateOf(scene: WheelScene, hops: number, chosen: string | null): WheelState {
  return { ...(scene.hop === null ? {} : { hops }), ...(scene.choose ? { chosen } : {}) };
}

export const wheelStart = (scene: WheelScene): WheelState => stateOf(scene, 0, null);

function hop(scene: WheelScene, state: unknown, value: unknown): Played<WheelState> {
  if (scene.hop === null) return refuse("op-not-in-scene");
  if (
    !isObject(value) ||
    Object.keys(value).length !== 1 ||
    !isDays(value.by, maxHops) ||
    value.by === 0
  ) {
    return refuse("not-a-move");
  }
  const to = pegOf(scene, state) + value.by;
  if (!isDays(to, scene.reach)) return refuse("too-far");
  return { ok: true, state: stateOf(scene, to, dayChosen(scene, state)) };
}

function choose(scene: WheelScene, state: unknown, value: unknown): Played<WheelState> {
  if (!scene.choose) return refuse("op-not-in-scene");
  if (typeof value !== "string") return refuse("not-a-move");
  if (dayOf(scene.wheel, value) === undefined) return refuse(`no-${scene.wheel.unit}`);
  const chosen = dayChosen(scene, state) === value ? null : value;
  return { ok: true, state: stateOf(scene, pegOf(scene, state), chosen) };
}

/**
 * A move on a wheel. It refuses what is no move, not-a-move; a move of an operation the scene does
 * not play, op-not-in-scene; a hop that would leave the peg further from its start than its reach,
 * either way, too-far; and a tap on no day of the wheel, no-day, or on no month of it, no-month.
 */
export function wheelPlay(scene: WheelScene, state: unknown, move: unknown): Played<WheelState> {
  if (!isObject(move) || Object.keys(move).length !== 1) return refuse("not-a-move");
  if (Object.hasOwn(move, "hop")) return hop(scene, state, move.hop);
  if (Object.hasOwn(move, "choose")) return choose(scene, state, move.choose);
  return refuse("not-a-move");
}

/**
 * The moves the solver tries: a day on and a day back, then each day to choose, from the top of
 * the wheel. It tries no week at once, which the rules take: with one, its fewest way to 12 days
 * on would be two weeks and two days back, where the count a task means walks on day by day.
 */
export function wheelMoves(scene: WheelScene): readonly WheelMove[] {
  return [
    ...(scene.hop === null ? [] : [1, -1]).map((by): WheelMove => ({ hop: { by } })),
    ...(scene.choose ? scene.wheel.days.map((day): WheelMove => ({ choose: day.id })) : []),
  ];
}

/**
 * Whether a state meets the goal. A wrong day chosen meets none. Else the peg stands hopped from
 * its start by the very days the goal counts — never the other way round to the same day, nor a
 * week short of it —, or it stands at its start and the day chosen is the day asked.
 */
export function wheelMeets(scene: WheelScene, state: unknown): boolean {
  const { goal, by, answer } = scene;
  if (goal === null) return false;
  const chosen = dayChosen(scene, state);
  if (chosen !== null && chosen !== answer) return false;
  const hops = pegOf(scene, state);
  return hops === 0 ? chosen !== null : hops === by;
}

/**
 * What a wheel's goal asks: the day, by its part, with the witness of the count — the day counted
 * from, today; the days, on above 0 and back below; the day of each in turn; the day asked; and
 * the peg's start with the hops from it that meet the goal.
 */
export function wheelAsks(scene: WheelScene): Ask<WheelState> {
  const { wheel, goal, by, answer } = scene;
  if (goal === null || by === null || answer === null) return { key: "fewest" };
  const days = goal.asks === "after" ? goal.days : -goal.days;
  const witness: { readonly [member: string]: Json } = {
    from: wheel.today,
    by: days,
    lands: landings(wheel, wheel.today, days),
    [wheel.unit]: answer,
    start: wheel.start,
    hops: by,
  };
  return { key: "parts", parts: [dayPart(answer)], witness };
}
