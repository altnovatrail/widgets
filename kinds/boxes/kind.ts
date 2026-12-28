// The kind boxes in its mode of the bag: a bag of balls by colours and a table with a box for each colour. A learner taps
// a row of the bag, out, and a ball of that colour, chosen by the child, goes to its box — the
// unluckiest handful acted out —; taps the button, draw, and the bag gives the ball that keeps what
// the goal wants farthest away; or taps an option, choose, the guess of a riddle or the answer of
// a task, another tap moving the choice and a tap on the option chosen letting it go. Undo is the
// shell's. The goal unlucky asks the most balls the table can hold without what is wanted; sure,
// the fewest balls drawn that hold it whatever the bag gives, the value of the bag's game.
import { isObject } from "../../cores/json.js";
import type { Ask, Kind, Played, Read } from "../../cores/kind.js";
import { drawn, holds, type Out, sureKey, tableOf, taken } from "./bag.js";
import { type BallName, ballName, maxBalls, readScene, type Scene } from "./scene.js";

export type { Out } from "./bag.js";
export { holds, taken } from "./bag.js";
export type { Scene } from "./scene.js";

/**
 * The balls out, where the scene plays out or draw, so that two orders of the same balls are one
 * JSON; the option chosen, by its ID, or null, where it plays choose.
 */
export type State = {
  readonly out?: Out;
  readonly chosen?: string | null;
};

/**
 * A tap on a row of the bag, by the name of its balls, a colour or a hand of one, "black-left"; n balls drawn without looking, one by a tap on the
 * button; or a tap on an option, by its ID.
 */
export type Move =
  { readonly out: string } | { readonly draw: number } | { readonly choose: string };

const refuse = (reason: string): Played<State> => ({ ok: false, reason });

/**
 * The balls a state holds out, by their names; from outside, a table no taps reach — no object, a
 * colour the bag lacks, or a count that is no whole number from 1 to the colour's balls — counts as
 * none out.
 */
export function outOf(scene: Scene, state: State): ReadonlyMap<BallName, number> {
  const value: unknown = isObject(state) ? state.out : undefined;
  const out = new Map<BallName, number>();
  if (!isObject(value)) return out;
  for (const [name, count] of Object.entries(value)) {
    const balls = scene.balls.find((ball) => ballName(ball) === name);
    if (
      balls === undefined ||
      typeof count !== "number" ||
      !Number.isInteger(count) ||
      count < 1 ||
      count > balls.count
    ) {
      return new Map();
    }
    out.set(name, count);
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
function stateOf(scene: Scene, out: ReadonlyMap<BallName, number>, chosen: string | null): State {
  return {
    ...(scene.out || scene.draw !== null ? { out: tableOf(scene, out) } : {}),
    ...(scene.choose ? { chosen } : {}),
  };
}

/** The balls still in the bag. */
const left = (scene: Scene, out: ReadonlyMap<BallName, number>): number =>
  scene.balls.reduce((sum, ball) => sum + ball.count, 0) - taken(out);

function takeOut(scene: Scene, state: State, name: unknown): Played<State> {
  if (!scene.out) return refuse("op-not-in-scene");
  if (typeof name !== "string") return refuse("not-a-move");
  const balls = scene.balls.find((ball) => ballName(ball) === name);
  if (balls === undefined) return refuse("no-colour");
  const out = new Map(outOf(scene, state));
  const count = out.get(name) ?? 0;
  if (count >= balls.count) return refuse("none-left");
  out.set(name, count + 1);
  return { ok: true, state: stateOf(scene, out, chosenOf(scene, state)) };
}

function draw(scene: Scene, state: State, n: unknown): Played<State> {
  if (scene.draw === null) return refuse("op-not-in-scene");
  if (typeof n !== "number" || !Number.isInteger(n) || n < 1 || n > maxBalls) {
    return refuse("not-a-move");
  }
  const out = outOf(scene, state);
  if (left(scene, out) < n) return refuse("empty");
  // A scene that plays draw has a goal, and every bag its schema takes is within the core's limits.
  const after = drawn(scene, out, n) as ReadonlyMap<BallName, number>;
  return { ok: true, state: stateOf(scene, after, chosenOf(scene, state)) };
}

function play(scene: Scene, state: State, played: Move): Played<State> {
  const m: unknown = played;
  if (!isObject(m) || Object.keys(m).length !== 1) return refuse("not-a-move");
  if (Object.hasOwn(m, "out")) return takeOut(scene, state, m.out);
  if (Object.hasOwn(m, "draw")) return draw(scene, state, m.draw);
  if (!Object.hasOwn(m, "choose")) return refuse("not-a-move");
  if (!scene.choose) return refuse("op-not-in-scene");
  if (typeof m.choose !== "string") return refuse("not-a-move");
  if (scene.options?.some((option) => option.id === m.choose) !== true) {
    return refuse("no-option");
  }
  const chosen = chosenOf(scene, state) === m.choose ? null : m.choose;
  return { ok: true, state: stateOf(scene, outOf(scene, state), chosen) };
}

// unlucky: the most balls out over the states its taps reach, by the core of enumeration; sure:
// the value of the bag's game, by the core of games, whatever the scene's taps play. Its end holds
// the table the bag's line leaves, so that it meets the goal on a scene with no table of its own,
// and no option chosen.
function asks(scene: Scene): Ask<State> {
  if (scene.goal === null) return { key: "fewest" };
  if (scene.goal.asks === "unlucky") {
    return { key: "max", measure: (state) => taken(outOf(scene, state)) };
  }
  const end = (out: ReadonlyMap<BallName, number>): State => ({
    out: tableOf(scene, out),
    ...(scene.choose ? { chosen: null } : {}),
  });
  return { key: "game", game: sureKey(scene, end) };
}

/**
 * The bag's rules with the kind's limits of states and of work. It refuses what is no move, not-a-move; a
 * move the scene does not play, op-not-in-scene; a colour the bag lacks, no-colour, or has no more
 * of in it, none-left; a draw of more balls than the bag holds, empty; a tap on an option the scene
 * does not lay, no-option.
 */
export function boxesKind(limit: number, workLimit: number): Kind<Scene, State, Move> {
  return {
    limit,
    workLimit,

    read: (input: unknown): Read<Scene> => readScene(input),

    start: (scene: Scene): State => stateOf(scene, new Map(), null),

    // The bag answers by the goal, never at random, so the kind reads nothing of the version or
    // the seed.
    play,

    // Each colour with balls still in the bag, in the scene's order; the draw of one ball while
    // any is left; then each option.
    moves(scene: Scene, state: State): readonly Move[] {
      const out = outOf(scene, state);
      const rows = scene.out
        ? scene.balls.filter((ball) => (out.get(ballName(ball)) ?? 0) < ball.count)
        : [];
      const draws: Move[] = scene.draw !== null && left(scene, out) > 0 ? [{ draw: 1 }] : [];
      return [
        ...rows.map((ball): Move => ({ out: ballName(ball) })),
        ...draws,
        ...(scene.choose ? (scene.options ?? []) : []).map(
          (option): Move => ({ choose: option.id }),
        ),
      ];
    },

    hasGoal: (scene: Scene) => scene.goal !== null,

    // unlucky: the table still lacks what is wanted, so that its key is the most balls it holds
    // so; sure: the table holds it.
    meets(scene: Scene, state: State): boolean {
      if (scene.goal === null) return false;
      const has = holds(scene.goal.want, outOf(scene, state));
      return scene.goal.asks === "sure" ? has : !has;
    },

    asks,
  };
}
