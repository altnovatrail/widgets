// The kind dots: a drawing of points and straight lines, and the figures hidden in it. A learner
// taps a piece the lines cut, pick, which shades it or lets it go, so that the pieces shaded show
// one figure; taps the empty copy, keep, which keeps the pieces shaded as a copy and lets them go,
// and a copy, drop, which lets it go, as a notebook draws the figure again for each one found; and
// taps a number of Pip's box, choose, the guess of a riddle or the answer of a task. The goal asks
// how many triangles or squares the drawing holds, the big ones made of several pieces too: its
// answer is the count of count.ts, read as the scene is read, on a graph of picks alone, so that
// the key is the same whatever the scene plays, with every figure in the order a child counts
// them as its witness. A state meets it where the number chosen is the count, or where the copies
// kept are every figure of the shape asked and nothing else.
import { isObject } from "../../cores/json.js";
import type { Ask, Kind, Played, Read, SceneError } from "../../cores/kind.js";
import { byPieces, type Copy, holds, isCopy } from "./copies.js";
import { type Figure, figuresOf } from "./count.js";
import { toggled } from "./pieces.js";
import {
  maxNumber,
  type OperationName,
  operationNames,
  readScene,
  type Scene as SceneRead,
} from "./scene.js";

/** A scene of dots as the kind reads it, with the figures its goal counts; null with no goal. */
export type Scene = SceneRead & { readonly figures: readonly Figure[] | null };

/**
 * The pieces shaded, by their numbers, ascending, where the scene plays pick; the copies kept, in
 * their order, where it plays keep; and the number of the box chosen, or null, where it plays
 * choose.
 */
export type State = {
  readonly picked?: readonly number[];
  readonly kept?: readonly Copy[];
  readonly chosen?: number | null;
};

/**
 * A tap on a piece, by its number; a tap on the empty copy; a tap on a copy, by its pieces as the
 * state holds them; a tap on a number of the box.
 */
export type Move =
  | { readonly pick: number }
  | { readonly keep: { readonly [member: string]: never } }
  | { readonly drop: Copy }
  | { readonly choose: number };

const refuse = (reason: string): Played<State> => ({ ok: false, reason });

const isPiece = (scene: Scene, value: unknown): value is number =>
  typeof value === "number" &&
  Number.isInteger(value) &&
  value >= 1 &&
  value <= scene.drawing.pieces.length;

/** The pieces a list holds, ascending: what is no piece of the drawing counts as none, a piece twice once. */
const piecesOf = (scene: Scene, list: readonly unknown[]): number[] =>
  [...new Set(list.filter((piece) => isPiece(scene, piece)))].sort((a, b) => a - b);

/**
 * The pieces a state holds shaded, ascending. A state reported from outside the kind may hold
 * anything under "picked": what is no piece of the drawing counts as none, and a piece twice once.
 */
export function pickedOf(scene: Scene, state: State): number[] {
  const value: unknown = isObject(state) ? state.picked : undefined;
  return scene.plays.has("pick") && Array.isArray(value) ? piecesOf(scene, value) : [];
}

/**
 * The copies a state holds kept, in their order. From outside the kind, a copy is read as the
 * pieces shaded are, one of no piece counts as none and a copy twice once.
 */
export function keptOf(scene: Scene, state: State): Copy[] {
  const value: unknown = isObject(state) ? state.kept : undefined;
  if (!scene.plays.has("keep") || !Array.isArray(value)) return [];
  const copies: Copy[] = [];
  for (const item of value) {
    const copy = Array.isArray(item) ? piecesOf(scene, item) : [];
    if (copy.length > 0 && !holds(copies, copy)) copies.push(copy);
  }
  return copies.sort(byPieces);
}

/** The number a state holds chosen; one the box lacks counts as none. */
export function chosenOf(scene: Scene, state: State): number | null {
  const value: unknown = isObject(state) ? state.chosen : undefined;
  return scene.plays.has("choose") && scene.box.includes(value as number)
    ? (value as number)
    : null;
}

/** A state of the scene: a member for each operation it plays, so that one position is one JSON. */
function stateOf(
  scene: Scene,
  picked: readonly number[],
  kept: readonly Copy[],
  chosen: number | null,
): State {
  return {
    ...(scene.plays.has("pick") ? { picked } : {}),
    ...(scene.plays.has("keep") ? { kept } : {}),
    ...(scene.plays.has("choose") ? { chosen } : {}),
  };
}

/** Whether the copies are every figure the goal counts and nothing else; never of a count of 0. */
const everyFigure = (figures: readonly Figure[], kept: readonly Copy[]): boolean =>
  figures.length > 0 &&
  kept.length === figures.length &&
  figures.every((figure) => holds(kept, figure.pieces));

/**
 * Whether the solver keeps at the state: the copies kept are the first figures of the count in
 * order, and the pieces shaded the next. It keeps no other copy and drops none, so that the
 * scene's graph grows by the figures counted, not by every set of copies. The graph's distance of
 * a state is then the taps left along the count in order, not the fewest: a figure shaded out of
 * that order reads as farther, so the kind's handles show no distance and no outcome of a move.
 */
function keepsNext(scene: Scene, state: State): boolean {
  const { figures } = scene;
  if (figures === null || !scene.plays.has("keep")) return false;
  const kept = keptOf(scene, state);
  const next = figures[kept.length];
  return (
    next !== undefined &&
    figures.slice(0, kept.length).every((figure) => holds(kept, figure.pieces)) &&
    isCopy(next.pieces, pickedOf(scene, state))
  );
}

/** The operation a move is of, by its one member's name: a copy let go is of keep. */
function operationOf(name: string | undefined): OperationName | undefined {
  const operation = name === "drop" ? "keep" : name;
  return operationNames.find((known) => known === operation);
}

function play(scene: Scene, state: State, move: Move): Played<State> {
  const m: unknown = move;
  if (!isObject(m) || Object.keys(m).length !== 1) return refuse("not-a-move");
  const operation = operationOf(Object.keys(m)[0]);
  if (operation === undefined) return refuse("not-a-move");
  if (!scene.plays.has(operation)) return refuse("op-not-in-scene");
  const picked = pickedOf(scene, state);
  const kept = keptOf(scene, state);
  const chosen = chosenOf(scene, state);
  if ("pick" in m) {
    if (!isPiece(scene, m.pick)) return refuse("no-piece");
    return { ok: true, state: stateOf(scene, toggled(picked, m.pick), kept, chosen) };
  }
  if ("keep" in m) {
    if (!isObject(m.keep) || Object.keys(m.keep).length > 0) return refuse("not-a-move");
    if (picked.length === 0) return refuse("none-picked");
    if (holds(kept, picked)) return refuse("kept");
    return { ok: true, state: stateOf(scene, [], [...kept, picked].sort(byPieces), chosen) };
  }
  if ("drop" in m) {
    const copy: unknown = m.drop;
    const left = kept.filter((one) => !(Array.isArray(copy) && isCopy(one, copy)));
    if (left.length === kept.length) return refuse("no-copy");
    return { ok: true, state: stateOf(scene, picked, left, chosen) };
  }
  if (!scene.box.includes(m.choose as number)) return refuse("not-in-box");
  return {
    ok: true,
    state: stateOf(scene, picked, kept, chosen === m.choose ? null : (m.choose as number)),
  };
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
 * graph of picks the count reads alike. It refuses what is no move, not-a-move; a move of an
 * operation the scene does not play, op-not-in-scene, a copy let go being of the operation keep;
 * a pick of no piece of the drawing, no-piece; a copy kept of no piece shaded, none-picked, or of
 * the pieces of a copy kept already, kept; a copy let go that the state does not hold, no-copy;
 * and a choice of a number the box lacks, not-in-box. A piece picked again is let go, and so is
 * the number chosen.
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

    start: (scene: Scene): State => stateOf(scene, [], [], null),

    // The kind's moves draw nothing at random, so it reads nothing of the version or the seed.
    play,

    // Each piece in the order of the numbers; the copy of the next figure of the count in order,
    // where the pieces shaded are it; then each number of the box in its order. No copy is let go.
    moves(scene: Scene, state: State): readonly Move[] {
      return [
        ...(scene.plays.has("pick")
          ? scene.drawing.pieces.map((piece): Move => ({ pick: piece.number }))
          : []),
        ...(keepsNext(scene, state) ? [{ keep: {} } as Move] : []),
        ...(scene.plays.has("choose") ? scene.box.map((number): Move => ({ choose: number })) : []),
      ];
    },

    hasGoal: (scene: Scene) => scene.goal !== null,

    meets: (scene: Scene, state: State) =>
      scene.figures !== null &&
      (chosenOf(scene, state) === scene.figures.length ||
        everyFigure(scene.figures, keptOf(scene, state))),

    asks,
  };
}
