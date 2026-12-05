// The kind solids: a building of cubes and its views. A learner paints the squares of a view's grid
// the scene gives to paint, a tap a square at a time, and chooses a picture of Pip's box by a tap;
// the goal asks which picture shows the building from a side or from above, read off the scene with
// no search, and a state meets it where that picture is chosen or a grid of that side is painted
// as the view shows. The state graph is every way of painting the grids, with the picture chosen,
// which the search core still lays and holds within the kind's limits, so that a hint leads to the
// answer from wherever the learner is.
import { isObject } from "../../cores/json.js";
import type { Ask, Kind, Played, Read } from "../../cores/kind.js";
import { boxPart, readScene, type Scene } from "./scene.js";
import { bySquare, gridOf, squareName, squaresOf } from "./views.js";

export type { Scene } from "./scene.js";

/** The squares painted on each grid to paint, by its view's ID; the thing chosen; the eye. */
export type State = {
  readonly painted: { readonly [view: string]: readonly string[] };
  readonly chosen: string | null;
  /** Where the building is drawn from: the front, as a scene lays it. */
  readonly eye: "front";
};

/** A tap on a square of a grid to paint, by the square's part, or on a thing of Pip's box. */
export type Move = { readonly paint: string } | { readonly choose: string };

const refuse = (reason: string): Played<State> => ({ ok: false, reason });

/** The views to paint, each with the squares of its grid in the order a state lists them. */
function grids(scene: Scene): { readonly id: string; readonly squares: readonly string[] }[] {
  return scene.views.flatMap((view) => {
    if (!("paint" in view)) return [];
    const { columns, levels } = gridOf(scene.rows, view.from);
    const squares: string[] = [];
    for (let column = 1; column <= columns; column++) {
      for (let level = 1; level <= levels; level++) squares.push(squareName(column, level));
    }
    return [{ id: view.id, squares }];
  });
}

/** The square's part, "view-<id>-<column>-<level>", read into its view and its square. */
const squarePart = /^view-(.+)-([1-9])-([1-9])$/;

/**
 * Whether a state is one of the scene's: a list for each grid to paint and no other, each of its
 * grid's squares, once each and in order; a thing of the box or none; and the eye at the front.
 */
function isState(scene: Scene, state: unknown): state is State {
  if (!isObject(state) || Object.keys(state).length !== 3 || state.eye !== "front") return false;
  const { painted, chosen } = state;
  if (chosen !== null && !scene.box.some((thing) => thing.id === chosen)) return false;
  if (!isObject(painted)) return false;
  const all = grids(scene);
  if (Object.keys(painted).length !== all.length) return false;
  return all.every(({ id, squares }) => {
    const list = painted[id];
    return (
      Array.isArray(list) &&
      list.every(
        (square, i) =>
          typeof square === "string" &&
          squares.includes(square) &&
          (i === 0 || bySquare(list[i - 1] as string, square) < 0),
      )
    );
  });
}

/** The kind solids with its limits of states and of work. */
export function solidsKind(limit: number, workLimit: number): Kind<Scene, State, Move> {
  return {
    limit,
    workLimit,

    read: (input: unknown): Read<Scene> => readScene(input),

    start: (scene: Scene): State => ({
      painted: Object.fromEntries(grids(scene).map(({ id }) => [id, []])),
      chosen: null,
      eye: "front",
    }),

    /**
     * A tap on a square of a grid to paint paints it, and on a painted one empties it; a tap on a
     * thing of the box chooses it, another in its place, and the one chosen again lets it go. It
     * refuses what is no tap, not-a-move; a state that is none of the scene's, not-a-state; a
     * square of no view or past its grid, no-part; a square of a view not given to paint,
     * not-to-paint; and a thing the box lacks, not-in-box. The kind draws nothing at random.
     */
    play(scene: Scene, state: State, move: Move): Played<State> {
      const m: unknown = move;
      if (!isObject(m) || Object.keys(m).length !== 1) return refuse("not-a-move");
      const [name] = Object.keys(m);
      const value = m[name as string];
      if ((name !== "paint" && name !== "choose") || typeof value !== "string") {
        return refuse("not-a-move");
      }
      if (!isState(scene, state)) return refuse("not-a-state");
      if (name === "choose") {
        if (!scene.box.some((thing) => thing.id === value)) return refuse("not-in-box");
        return { ok: true, state: { ...state, chosen: state.chosen === value ? null : value } };
      }
      const [, id, column, level] = squarePart.exec(value) ?? [];
      const view = scene.views.find((v) => v.id === id);
      if (view === undefined) return refuse("no-part");
      if (!("paint" in view)) return refuse("not-to-paint");
      const square = `${column}-${level}`;
      const grid = grids(scene).find((g) => g.id === id);
      if (grid === undefined || !grid.squares.includes(square)) return refuse("no-part");
      const list = state.painted[view.id] ?? [];
      const next = list.includes(square)
        ? list.filter((s) => s !== square)
        : [...list, square].sort(bySquare);
      return { ok: true, state: { ...state, painted: { ...state.painted, [view.id]: next } } };
    },

    moves: (scene: Scene): readonly Move[] => [
      ...grids(scene).flatMap(({ id, squares }) =>
        squares.map((square) => ({ paint: `view-${id}-${square}` })),
      ),
      ...scene.box.map((thing) => ({ choose: thing.id })),
    ],

    hasGoal: (scene: Scene) => scene.goal !== null,

    meets(scene: Scene, state: State): boolean {
      const { answer, goal } = scene;
      if (answer === null || goal === null || !isState(scene, state)) return false;
      if (state.chosen === answer.thing) return true;
      const shown = JSON.stringify(squaresOf(scene.rows, goal.view));
      return scene.views.some(
        (view) =>
          "paint" in view &&
          view.from === goal.view &&
          JSON.stringify(state.painted[view.id]) === shown,
      );
    },

    asks(scene: Scene): Ask<State> {
      const { answer } = scene;
      if (answer === null) return { key: "fewest" };
      return { key: "parts", parts: [boxPart(answer.thing)], witness: answer.witness };
    },
  };
}
