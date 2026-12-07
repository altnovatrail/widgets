// The kind boxes: a bag of balls by colours and a table with a box for each colour. A learner taps
// a row of the bag, out, and a ball of that colour, chosen by the child, goes to its box — the
// unluckiest handful acted out —; or taps an option, choose, the guess of a riddle or the answer
// of a task, another tap moving the choice and a tap on the option chosen letting it go. Undo is
// the shell's. The goal unlucky asks the most balls the table can hold without what is wanted.
import { isObject } from "../../cores/json.js";
import type { Ask, Kind, Played, Read } from "../../cores/kind.js";
import { type Color, readScene, type Scene, type Want } from "./scene.js";

export type { Scene } from "./scene.js";

/** How many balls of each colour are out, the colours in the scene's order, none out left out. */
export type Out = { readonly [color: string]: number };

/**
 * The balls out, where the scene plays out, so that two orders of the same balls are one JSON; the
 * option chosen, by its ID, or null, where it plays choose.
 */
export type State = {
  readonly out?: Out;
  readonly chosen?: string | null;
};

/** A tap on a row of the bag, by its colour, or on an option, by its ID. */
export type Move = { readonly out: string } | { readonly choose: string };

const refuse = (reason: string): Played<State> => ({ ok: false, reason });

/**
 * The balls a state holds out, by colour; from outside, a table no taps reach — no object, a
 * colour the bag lacks, or a count that is no whole number from 1 to the colour's balls — counts as
 * none out.
 */
export function outOf(scene: Scene, state: State): ReadonlyMap<Color, number> {
  const value: unknown = isObject(state) ? state.out : undefined;
  const out = new Map<Color, number>();
  if (!isObject(value)) return out;
  for (const [color, count] of Object.entries(value)) {
    const balls = scene.balls.find((ball) => ball.color === color);
    if (
      balls === undefined ||
      typeof count !== "number" ||
      !Number.isInteger(count) ||
      count < 1 ||
      count > balls.count
    ) {
      return new Map();
    }
    out.set(balls.color, count);
  }
  return out;
}

/** The option a state holds chosen; one the scene does not lay counts as none. */
export function chosenOf(scene: Scene, state: State): string | null {
  const value: unknown = isObject(state) ? state.chosen : undefined;
  return typeof value === "string" && scene.options?.some((option) => option.id === value) === true
    ? value
    : null;
}

/** A state of the scene: a member for what it plays, so that one position is one JSON. */
function stateOf(scene: Scene, out: ReadonlyMap<Color, number>, chosen: string | null): State {
  const table: Record<string, number> = {};
  for (const ball of scene.balls) {
    const count = out.get(ball.color) ?? 0;
    if (count > 0) table[ball.color] = count;
  }
  return {
    ...(scene.out ? { out: table } : {}),
    ...(scene.choose ? { chosen } : {}),
  };
}

/** The balls out in all. */
export const taken = (out: ReadonlyMap<Color, number>): number =>
  [...out.values()].reduce((sum, count) => sum + count, 0);

/** Whether the table holds what the child wants. */
export function holds(want: Want, out: ReadonlyMap<Color, number>): boolean {
  if ("each" in want) return want.each.every((color) => (out.get(color) ?? 0) >= 1);
  if (want.of !== null) return (out.get(want.of) ?? 0) >= want.k;
  return [...out.values()].some((count) => count >= want.k);
}

function takeOut(scene: Scene, state: State, color: unknown): Played<State> {
  if (!scene.out) return refuse("op-not-in-scene");
  if (typeof color !== "string") return refuse("not-a-move");
  const balls = scene.balls.find((ball) => ball.color === color);
  if (balls === undefined) return refuse("no-colour");
  const out = new Map(outOf(scene, state));
  const count = out.get(balls.color) ?? 0;
  if (count >= balls.count) return refuse("none-left");
  out.set(balls.color, count + 1);
  return { ok: true, state: stateOf(scene, out, chosenOf(scene, state)) };
}

function play(scene: Scene, state: State, played: Move): Played<State> {
  const m: unknown = played;
  if (!isObject(m) || Object.keys(m).length !== 1) return refuse("not-a-move");
  if (Object.hasOwn(m, "out")) return takeOut(scene, state, m.out);
  if (!Object.hasOwn(m, "choose")) return refuse("not-a-move");
  if (!scene.choose) return refuse("op-not-in-scene");
  if (typeof m.choose !== "string") return refuse("not-a-move");
  if (scene.options?.some((option) => option.id === m.choose) !== true) {
    return refuse("no-option");
  }
  const chosen = chosenOf(scene, state) === m.choose ? null : m.choose;
  return { ok: true, state: stateOf(scene, outOf(scene, state), chosen) };
}

/**
 * The kind boxes with its limits of states and of work. It refuses what is no move, not-a-move; a
 * move the scene does not play, op-not-in-scene; a colour the bag lacks, no-colour, or has no more
 * of in it, none-left; a tap on an option the scene does not lay, no-option.
 */
export function boxesKind(limit: number, workLimit: number): Kind<Scene, State, Move> {
  return {
    limit,
    workLimit,

    read: (input: unknown): Read<Scene> => readScene(input),

    start: (scene: Scene): State => stateOf(scene, new Map(), null),

    // The kind's moves draw nothing at random, so it reads nothing of the version or the seed.
    play,

    // Each colour with balls still in the bag, in the scene's order; then each option.
    moves(scene: Scene, state: State): readonly Move[] {
      const out = outOf(scene, state);
      const colors = scene.out
        ? scene.balls.filter((ball) => (out.get(ball.color) ?? 0) < ball.count)
        : [];
      return [
        ...colors.map((ball): Move => ({ out: ball.color })),
        ...(scene.choose ? (scene.options ?? []) : []).map(
          (option): Move => ({ choose: option.id }),
        ),
      ];
    },

    hasGoal: (scene: Scene) => scene.goal !== null,

    // unlucky: the table still lacks what is wanted, so that its key is the most balls it holds so.
    meets: (scene: Scene, state: State): boolean =>
      scene.goal !== null && !holds(scene.goal.unlucky, outOf(scene, state)),

    asks: (scene: Scene): Ask<State> =>
      scene.goal === null
        ? { key: "fewest" }
        : { key: "max", measure: (state) => taken(outOf(scene, state)) },
  };
}
