// The kind sums: a wall of number bricks with Pip's box of number cards under it. A tap on a brick
// to fill, then on a card, puts the card's number there, fill; a tap on a card with no brick chosen
// chooses it, choose, the guess of a riddle, another card moving the choice and the one chosen
// letting it go. Undo is the shell's. The goal value asks the number on the "?", the goal fill the
// wall filled.
import { isObject } from "../../cores/json.js";
import type { Ask, Kind, Played, Read } from "../../cores/kind.js";
import { readScene, type Scene } from "./scene.js";
import type { Place } from "./wall.js";
import { toFill } from "./wall.js";

export type { Scene } from "./scene.js";

/**
 * Where the scene has Pip's box: the number in each brick filled, by its part, in the bricks'
 * order, so that two orders of the same fills are one JSON; the card chosen, by its number, or
 * null. A scene with no box plays nothing, and its state is {}.
 */
export type State = {
  readonly filled?: { readonly [brick: string]: number };
  readonly chosen?: number | null;
};

/** A number of the box put into a brick, by the brick's part; or a card chosen by its number. */
export type Move =
  | { readonly fill: { readonly at: string; readonly number: number } }
  | { readonly choose: number };

const refuse = (reason: string): Played<State> => ({ ok: false, reason });

/**
 * The number in each brick a state fills, by the brick's index; from outside, a brick that is none
 * to fill, or a number the box lacks, counts as not filled.
 */
export function filledOf(scene: Scene, state: State): ReadonlyMap<number, number> {
  const value: unknown = isObject(state) ? state.filled : undefined;
  const filled = new Map<number, number>();
  if (!isObject(value)) return filled;
  scene.bricks.forEach((brick, index) => {
    const number = value[brick.id];
    if (toFill(brick) && typeof number === "number" && scene.box?.includes(number) === true) {
      filled.set(index, number);
    }
  });
  return filled;
}

/** The card a state holds chosen; a number the box lacks counts as none. */
export function chosenOf(scene: Scene, state: State): number | null {
  const value: unknown = isObject(state) ? state.chosen : undefined;
  return typeof value === "number" && scene.box?.includes(value) === true ? value : null;
}

/** A state of the scene: the fills in the bricks' order, and the card chosen, where it has a box. */
function stateOf(scene: Scene, filled: ReadonlyMap<number, number>, chosen: number | null): State {
  if (scene.box === null) return {};
  const fills: Record<string, number> = {};
  scene.bricks.forEach((brick, index) => {
    const number = filled.get(index);
    if (number !== undefined) fills[brick.id] = number;
  });
  return { filled: fills, chosen };
}

function fill(scene: Scene, state: State, value: unknown): Played<State> {
  if (
    !isObject(value) ||
    Object.keys(value).length !== 2 ||
    typeof value.at !== "string" ||
    typeof value.number !== "number"
  ) {
    return refuse("not-a-move");
  }
  const index = scene.bricks.findIndex((brick) => brick.id === value.at);
  if (index < 0) return refuse("no-place");
  if (!toFill(scene.bricks[index] as Place)) return refuse("given");
  if (scene.box?.includes(value.number) !== true) return refuse("not-in-box");
  const filled = new Map(filledOf(scene, state));
  filled.set(index, value.number);
  return { ok: true, state: stateOf(scene, filled, chosenOf(scene, state)) };
}

function play(scene: Scene, state: State, played: Move): Played<State> {
  const m: unknown = played;
  if (!isObject(m) || Object.keys(m).length !== 1) return refuse("not-a-move");
  const named = Object.hasOwn(m, "fill") ? "fill" : Object.hasOwn(m, "choose") ? "choose" : null;
  if (named === null) return refuse("not-a-move");
  if (scene.box === null) return refuse("op-not-in-scene");
  if (named === "fill") return fill(scene, state, m.fill);
  if (typeof m.choose !== "number") return refuse("not-a-move");
  if (!scene.box.includes(m.choose)) return refuse("not-in-box");
  const chosen = chosenOf(scene, state) === m.choose ? null : m.choose;
  return { ok: true, state: stateOf(scene, filledOf(scene, state), chosen) };
}

/** Whether a state meets the scene's goal; never for a scene with none. */
function meets(scene: Scene, state: State): boolean {
  const goal = scene.goal;
  if (goal === null) return false;
  const filled = filledOf(scene, state);
  if (goal.asks === "fill") {
    return [...goal.filling].every(([index, number]) => filled.get(index) === number);
  }
  const put = filled.get(goal.at);
  return put === undefined ? chosenOf(scene, state) === goal.answer : put === goal.answer;
}

/**
 * The kind sums with its limits of states and of work. It refuses what is no move, not-a-move; a
 * move on a scene with no box, op-not-in-scene; a brick the wall lacks, no-place, or one it gives a
 * number, given; a number the box lacks, not-in-box.
 */
export function sumsKind(limit: number, workLimit: number): Kind<Scene, State, Move> {
  return {
    limit,
    workLimit,

    read: (input: unknown): Read<Scene> => readScene(input),

    start: (scene: Scene): State => stateOf(scene, new Map(), null),

    // The kind's moves draw nothing at random, so it reads nothing of the version or the seed.
    play,

    // The fills of the "?" with each number of the box but the one there, then the choice of each
    // number: every fill of every brick would make the box's numbers and one more to the power of
    // the bricks to fill, past the limits on a wall of three rows. A goal's key is read off the
    // scene by the core of constraints, so the graph serves a hint towards the "?" alone.
    moves(scene: Scene, state: State): readonly Move[] {
      const numbers = [...new Set(scene.box ?? [])];
      const asked = scene.asked;
      const put = asked === null ? undefined : filledOf(scene, state).get(asked);
      const fills =
        asked === null
          ? []
          : numbers
              .filter((number) => number !== put)
              .map(
                (number): Move => ({
                  fill: { at: (scene.bricks[asked] as Place).id, number },
                }),
              );
      return [...fills, ...numbers.map((number): Move => ({ choose: number }))];
    },

    hasGoal: (scene: Scene) => scene.goal !== null,

    meets,

    asks: (scene: Scene): Ask<State> => {
      const goal = scene.goal;
      if (goal === null) return { key: "fewest" };
      return goal.asks === "value"
        ? { key: "value", value: goal.answer, witness: goal.witness }
        : { key: "values", values: [...goal.filling.values()], witness: goal.witness };
    },
  };
}
