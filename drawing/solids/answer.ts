// What the solver's showings of solids lay, read off the scene with no search, worked out with no
// DOM: the thing among the options that answers, ringed, and where the goal asks a view from a side
// or from above, that view painted faded in each grid of its side to paint or asked, where it asks
// the plan, each square's number, and where it asks the dots across from a face, the dots on the
// flat face asked, or the squares of a net asked and across from it, or those to fold, outlined,
// and so are the cubes of a painted block it counts, the button that saws it and the square of a
// track it names; and what makes a view, each column's tower outlined and the towers the view does
// not show faded. What the showings of the count lay is counting.ts's. A showing is the scene's, so
// it shows whatever the state; it lies over what the learner painted, wrote or chose, so the
// drawing lets it go once it lays another version.
import { blockCube, layerPart } from "../../kinds/solids/block.js";
import { towersOf } from "../../kinds/solids/count.js";
import { netPart } from "../../kinds/solids/net.js";
import { paintedOf, sawPart } from "../../kinds/solids/paint.js";
import { boxPart, type Scene } from "../../kinds/solids/scene.js";
import { trackSquare } from "../../kinds/solids/track.js";
import { type From, makersOf, squaresOf } from "../../kinds/solids/views.js";
import type { Box } from "../frame.js";
import type { Mark } from "../solver.js";
import { markBox as panelMarkBox } from "./showing.js";

/**
 * What a showing lays: the things of the box ringed, by their parts; for each view by its ID, the
 * squares of the answer painted faded in its grid, "<column>-<level>"; the towers outlined, by
 * their parts, as the makers of a view, or the squares of a net across from each other or to fold,
 * or the layers of a block to lift, its cubes counted by their paint, its button, or a square of a
 * track; the towers faded, which the view does not show; the number of each square of the plan, by
 * its tower's part; the dots of a flat face, by its ID; the cubes brought out beside their
 * building, by their parts; and the number each cube is counted as, by its part.
 */
export interface Showing {
  readonly things: readonly string[];
  readonly squares: Readonly<Record<string, readonly string[]>>;
  readonly makers: readonly string[];
  readonly faded: readonly string[];
  readonly plan: Readonly<Record<string, number>>;
  readonly dots: Readonly<Record<string, number>>;
  readonly out: readonly string[];
  readonly counted: Readonly<Record<string, number>>;
}

/** A panel that lays the solver's showings. */
export interface Showings {
  /**
   * Lays a showing made at the state of a version, beside one made at the same version before; it
   * goes once the panel lays another version, and at clear.
   */
  shows(showing: Showing, version: number): void;
}

/** A showing that lays nothing, which each showing lays its own beside. */
export const none: Showing = {
  things: [],
  squares: {},
  makers: [],
  faded: [],
  plan: {},
  dots: {},
  out: [],
  counted: {},
};

/**
 * The answer of the scene's goal: the thing of the box that answers ringed; on a goal of a view,
 * the view painted in each grid of its side to paint or asked with "?"; on a goal of the dots
 * across from a face, those dots on the flat face asked, or, on a net, that square and the one
 * across from it outlined; and on the goals no thing answers, each tower's height on its square of
 * the plan, or the layers to lift, the squares to fold, the button to saw by or the square to roll
 * to outlined; the cubes counted by their paint and the square a face of the die is asked on are
 * outlined beside the card. Refused where the scene has no goal.
 */
export function answerShown(scene: Scene): Showing | "no-goal" {
  const { goal, rows, answer } = scene;
  if (goal === null) return "no-goal";
  if ("lifted" in goal) return { ...none, makers: goal.lifted.map(layerPart) };
  if ("folded" in goal) return { ...none, makers: goal.folded.map(netPart) };
  if ("sawn" in goal) return { ...none, makers: [sawPart] };
  if ("square" in goal) return { ...none, makers: [trackSquare(goal.square)] };
  // The goal of the plan has no thing that answers it either: its answer is its squares written.
  if (answer === null) return { ...none, plan: rows === null ? {} : towersOf(rows) };
  const squares: Record<string, readonly string[]> = {};
  if ("view" in goal && rows !== null) {
    for (const view of scene.views) {
      if (("paint" in view || "ask" in view) && view.from === goal.view) {
        squares[view.id] = squaresOf(rows, goal.view);
      }
    }
  }
  const dots = "opposite" in goal && answer.value !== null ? { [goal.opposite]: answer.value } : {};
  const makers = outlinedBy(scene, goal, answer.thing);
  return { ...none, things: [boxPart(answer.thing)], squares, dots, makers };
}

/** What the answer outlines on the figure beside its thing among the options. */
function outlinedBy(scene: Scene, goal: NonNullable<Scene["goal"]>, thing: string): string[] {
  const { block, net } = scene;
  if ("opposite" in goal && net !== null) return [netPart(goal.opposite), netPart(thing)];
  if ("lands" in goal) return [trackSquare(goal.lands.square)];
  if (!("painted" in goal) || block === null) return [];
  return block.cubes
    .filter((c) => paintedOf(block, block.paint, c).length === goal.painted)
    .map(blockCube);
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
 * holds a cube; on the plan given, the drawing lays them on the towers' squares. Refused where no
 * building of towers is laid — dice, a wall, the goal of a building, whose views stand for one —,
 * and where no side is given and the goal names none.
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
 * Two showings of one version as one: what either lays, each part once, the squares of a view, a
 * square's number, a face's dots and a cube's number the later's where both lay one, and a tower
 * outlined by either faded by neither.
 */
export function joined(a: Showing, b: Showing): Showing {
  const makers = [...new Set([...a.makers, ...b.makers])];
  return {
    things: [...new Set([...a.things, ...b.things])],
    squares: { ...a.squares, ...b.squares },
    makers,
    faded: [...new Set([...a.faded, ...b.faded])].filter((p) => !makers.includes(p)),
    plan: { ...a.plan, ...b.plan },
    dots: { ...a.dots, ...b.dots },
    out: [...new Set([...a.out, ...b.out])],
    counted: { ...a.counted, ...b.counted },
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
