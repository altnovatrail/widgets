// The kind dots: a drawing of points and straight lines, and the figures hidden in it. A learner
// taps a piece the lines cut, pick, which shades it or lets it go, so that the pieces shaded show
// one figure; and taps a number of Pip's box, choose, the guess of a riddle or the answer of a
// task. The goal asks how many triangles or squares the drawing holds, the big ones made of
// several pieces too: its answer is the count of count.ts, read as the scene is read, on a graph
// of picks alone, so that the key is the same whatever the scene plays, with every figure in the
// order a child counts them as its witness. A state meets it where the number chosen is the count.
import { isObject } from "../../cores/json.js";
import type { Ask, Kind, Played, Read, SceneError } from "../../cores/kind.js";
import { type Figure, figuresOf } from "./count.js";
import { toggled } from "./pieces.js";
import { maxNumber, readScene, type Scene as SceneRead } from "./scene.js";

/** A scene of dots as the kind reads it, with the figures its goal counts; null with no goal. */
export type Scene = SceneRead & { readonly figures: readonly Figure[] | null };

/**
 * The pieces shaded, by their numbers, ascending, where the scene plays pick; and the number of
 * the box chosen, or null, where it plays choose.
 */
export type State = {
  readonly picked?: readonly number[];
  readonly chosen?: number | null;
};

/** A tap on a piece, by its number; a tap on a number of the box. */
export type Move = { readonly pick: number } | { readonly choose: number };

const refuse = (reason: string): Played<State> => ({ ok: false, reason });

const isPiece = (scene: Scene, value: unknown): value is number =>
  typeof value === "number" &&
  Number.isInteger(value) &&
  value >= 1 &&
  value <= scene.drawing.pieces.length;

/**
 * The pieces a state holds shaded, ascending. A state reported from outside the kind may hold
 * anything under "picked": what is no piece of the drawing counts as none, and a piece twice once.
 */
export function pickedOf(scene: Scene, state: State): number[] {
  const value: unknown = isObject(state) ? state.picked : undefined;
  if (!scene.plays.has("pick") || !Array.isArray(value)) return [];
  return [...new Set(value.filter((piece) => isPiece(scene, piece)))].sort((a, b) => a - b);
}

/** The number a state holds chosen; one the box lacks counts as none. */
export function chosenOf(scene: Scene, state: State): number | null {
  const value: unknown = isObject(state) ? state.chosen : undefined;
  return scene.plays.has("choose") && scene.box.includes(value as number)
    ? (value as number)
    : null;
}

/** A state of the scene: a member for each operation it plays, so that one position is one JSON. */
function stateOf(scene: Scene, picked: readonly number[], chosen: number | null): State {
  return {
    ...(scene.plays.has("pick") ? { picked } : {}),
    ...(scene.plays.has("choose") ? { chosen } : {}),
  };
}

function play(scene: Scene, state: State, move: Move): Played<State> {
  const m: unknown = move;
  if (!isObject(m) || Object.keys(m).length !== 1) return refuse("not-a-move");
  if ("pick" in m) {
    if (!scene.plays.has("pick")) return refuse("op-not-in-scene");
    if (!isPiece(scene, m.pick)) return refuse("no-piece");
    return {
      ok: true,
      state: stateOf(scene, toggled(pickedOf(scene, state), m.pick), chosenOf(scene, state)),
    };
  }
  if ("choose" in m) {
    if (!scene.plays.has("choose")) return refuse("op-not-in-scene");
    if (!scene.box.includes(m.choose as number)) return refuse("not-in-box");
    const chosen = chosenOf(scene, state) === m.choose ? null : (m.choose as number);
    return { ok: true, state: stateOf(scene, pickedOf(scene, state), chosen) };
  }
  return refuse("not-a-move");
}

function asks(scene: Scene): Ask<State> {
  const { figures } = scene;
  if (figures === null) return { key: "fewest" };
  return {
    key: "value",
    value: figures.length,
    witness: { figures: figures.map(({ pieces, corners }) => ({ pieces, corners })) },
  };
}

/**
 * The kind dots with its limits of states and of work, which hold the scene's own graph and the
 * graph of picks the count reads alike. It refuses what is no move, not-a-move; a pick or a choice
 * on a scene that plays none, op-not-in-scene; a pick of no piece of the drawing, no-piece; and a
 * choice of a number the box lacks, not-in-box. A piece picked again is let go, and so is the
 * number chosen.
 */
export function dotsKind(limit: number, workLimit: number): Kind<Scene, State, Move> {
  return {
    limit,
    workLimit,

    read(input: unknown): Read<Scene> {
      const read = readScene(input);
      if (!read.ok) return read;
      const { drawing, box, goal } = read.scene;
      if (goal === null) return { ok: true, scene: { ...read.scene, figures: null } };
      const refused = (error: SceneError): Read<Scene> => ({ ok: false, errors: [error] });
      const figures = figuresOf(drawing, goal.of, limit, workLimit);
      if (figures === undefined) {
        return refused({
          path: "/goal/count",
          message: "a drawing whose sets of pieces the kind's limits hold, as the count reads each",
        });
      }
      if (box.length > 0 && figures.length > maxNumber) {
        // No box can hold such a count, so the scene is told that, not that its box lacks it.
        return refused({
          path: "/box",
          message: `no box beside a count past ${maxNumber}, the greatest number a box holds`,
        });
      }
      if (box.length > 0 && !box.includes(figures.length)) {
        return refused({ path: "/box", message: "a box that holds the count" });
      }
      return { ok: true, scene: { ...read.scene, figures } };
    },

    start: (scene: Scene): State => stateOf(scene, [], null),

    // The kind's moves draw nothing at random, so it reads nothing of the version or the seed.
    play,

    // Each piece in the order of the numbers, then each number of the box in its order.
    moves(scene: Scene): readonly Move[] {
      return [
        ...(scene.plays.has("pick")
          ? scene.drawing.pieces.map((piece): Move => ({ pick: piece.number }))
          : []),
        ...(scene.plays.has("choose") ? scene.box.map((number): Move => ({ choose: number })) : []),
      ];
    },

    hasGoal: (scene: Scene) => scene.goal !== null,

    meets: (scene: Scene, state: State) =>
      scene.figures !== null && chosenOf(scene, state) === scene.figures.length,

    asks,
  };
}
