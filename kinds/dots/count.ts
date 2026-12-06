// The count of a drawing's figures, by the core of enumeration: every set of pieces a learner may
// shade is a state of a graph of picks alone, whatever else the scene plays, and the sets that
// make a figure of the shape asked are the states counted. The graph's order is the count in
// order — one piece, then two, then three, and among sets of one size by their first piece, then
// their next —, so the figures come as a child lists them.
import { counted } from "../../cores/enumerate.js";
import type { Kind } from "../../cores/kind.js";
import { stateGraph } from "../../cores/search.js";
import { type Drawing, figureOf, type Shape, toggled } from "./pieces.js";

/** A figure of a drawing: its pieces by their numbers, ascending, and its corners by their names. */
export interface Figure {
  readonly pieces: readonly number[];
  readonly corners: readonly string[];
}

/**
 * Every figure of the shape asked that the drawing's pieces make, by size and then by its pieces;
 * undefined where the sets of pieces pass the limit of states or of work, the kind's own.
 */
export function figuresOf(
  drawing: Drawing,
  of: Shape,
  limit: number,
  workLimit: number,
): readonly Figure[] | undefined {
  const picks: Kind<Drawing, readonly number[], number> = {
    limit,
    workLimit,
    read: (input) => ({ ok: true, scene: input as Drawing }),
    start: () => [],
    play: (_, picked, piece) => ({ ok: true, state: toggled(picked, piece) }),
    moves: (scene) => scene.pieces.map((piece) => piece.number),
    hasGoal: () => true,
    meets: (scene, picked) => figureOf(scene, picked, of) !== undefined,
    asks: () => ({ key: "count" }),
  };
  const result = stateGraph(picks, drawing, "0");
  if (!result.ok) return undefined;
  return counted(result.graph).map(({ state }) => ({
    pieces: state,
    corners: figureOf(drawing, state, of) as string[],
  }));
}
