// What the solver's showings of solids lay, read off the scene with no search, worked out with no
// DOM: the thing of Pip's box that answers, ringed, and where the goal asks a view from a side or
// from above, that view painted faded in each grid of its side to paint or asked; and what makes a
// view, each column's tower outlined and the towers the view does not show faded. A showing is the
// scene's, so it shows whatever the state; it lies over what the learner painted or chose, so the
// drawing lets it go once it lays another version.
import { boxPart, type Scene } from "../../kinds/solids/scene.js";
import { type From, makersOf, squaresOf } from "../../kinds/solids/views.js";
import type { Box } from "../frame.js";
import type { Mark } from "../solver.js";
import { markBox as panelMarkBox } from "./showing.js";

/**
 * What a showing lays: the things of the box ringed, by their parts; for each view by its ID, the
 * squares of the answer painted faded in its grid, "<column>-<level>"; the towers outlined, by
 * their parts, as the makers of a view; and the towers faded, which the view does not show.
 */
export interface Showing {
  readonly things: readonly string[];
  readonly squares: Readonly<Record<string, readonly string[]>>;
  readonly makers: readonly string[];
  readonly faded: readonly string[];
}

/** A panel that lays the solver's showings. */
export interface Showings {
  /**
   * Lays a showing made at the state of a version, beside one made at the same version before; it
   * goes once the panel lays another version, and at clear.
   */
  shows(showing: Showing, version: number): void;
}

const none: Showing = { things: [], squares: {}, makers: [], faded: [] };

/**
 * The answer of the scene's goal: the thing of the box that answers ringed and, on a goal of a
 * view, the view painted in each grid of its side to paint or asked with "?". Refused where the
 * scene has no goal, and where no thing answers it, as the plan filled.
 */
export function answerShown(scene: Scene): Showing | "no-goal" | "no-thing" {
  const goal = scene.goal;
  if (goal === null) return "no-goal";
  if (scene.answer === null) return "no-thing";
  const rows = scene.rows;
  const squares: Record<string, readonly string[]> = {};
  if ("view" in goal && rows !== null) {
    for (const view of scene.views) {
      if (("paint" in view || "ask" in view) && view.from === goal.view) {
        squares[view.id] = squaresOf(rows, goal.view);
      }
    }
  }
  return { ...none, things: [boxPart(scene.answer.thing)], squares };
}

/**
 * The side a goal asks a view from, or that the thing answering it is: a goal of a view's own, a
 * goal of a side its answer's; none for any other.
 */
function sideOfGoal(scene: Scene): From | undefined {
  const goal = scene.goal;
  if (goal === null) return undefined;
  if ("view" in goal) return goal.view;
  if (!("side" in goal)) return undefined;
  const thing = scene.box.find((t) => t.id === scene.answer?.thing);
  return thing !== undefined && "side" in thing ? thing.side : undefined;
}

/**
 * What makes the view from a side or from above, or from the side the goal names where none is
 * given: each column's tower, and the towers the view does not show; from above every tower that
 * holds a cube. Refused where no building of towers is drawn in depth — dice, a wall, the goal of
 * a building, whose views stand for one —, and where no side is given and the goal names none.
 */
export function makersShown(
  scene: Scene,
  from: From | undefined,
): Showing | "no-building" | "no-side" {
  const rows = scene.rows;
  if (rows === null || scene.wall !== null) return "no-building";
  const side = from ?? sideOfGoal(scene);
  if (side === undefined) return "no-side";
  const made = makersOf(rows, side);
  if ("rows" in made) {
    return { ...none, makers: made.rows.flat().filter((p): p is string => p !== null) };
  }
  return {
    ...none,
    makers: [...new Set(made.columns.filter((p): p is string => p !== null))],
    faded: made.others,
  };
}

/**
 * Two showings of one version as one: what either lays, each part once, the squares of a view the
 * later's where both paint it, and a tower outlined by either faded by neither.
 */
export function joined(a: Showing, b: Showing): Showing {
  const makers = [...new Set([...a.makers, ...b.makers])];
  return {
    things: [...new Set([...a.things, ...b.things])],
    squares: { ...a.squares, ...b.squares },
    makers,
    faded: [...new Set([...a.faded, ...b.faded])].filter((p) => !makers.includes(p)),
  };
}

/** The marks a showing lays: a ring within each thing of the box that answers. */
export const showingMarks = (showing: Showing): readonly Mark[] =>
  showing.things.map((id) => ({ id, kind: "answer" }));

/**
 * The rectangle a mark is drawn on round its part's box: the answer's 4 CSS px within the ring of
 * the thing chosen, so the two stand apart on one thing; every other mark at its own distance.
 */
export function markBox(id: string, box: Box, kind: string): Box & { readonly r: number } {
  if (kind !== "answer") return panelMarkBox(id, box, kind);
  const chosen = panelMarkBox(id, box, "chosen");
  return {
    x: chosen.x + 4,
    y: chosen.y + 4,
    width: chosen.width - 8,
    height: chosen.height - 8,
    r: Math.max(2, chosen.r - 4),
  };
}
