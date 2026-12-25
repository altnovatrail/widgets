// The solver's showings of a figure to draw in one stroke, read off how many lines meet at each
// point, with no search: the next line from where the pencil stands, or the point to set it down
// at; and the answer — the rest of the stroke where the learner's own can still be finished, or the
// whole of one from its beginning, the two points it begins and ends at, or, where one stroke does
// not draw the figure, the points of an odd number of lines, which say why.
import { drawnOf, type Scene, type State } from "../../kinds/dots/kind.js";
import {
  fewestStrokes,
  nextPoint,
  oddPoints,
  restOf,
  undrawnYet,
} from "../../kinds/dots/stroke.js";
import { NOTHING, type Showing } from "./shown.js";

/** What the goal asks of the figure; null where the scene asks nothing. */
const askedOf = (scene: Scene): "one-stroke" | "ends" | "odd" | "strokes" | null =>
  scene.goal !== null && "stroke" in scene.goal ? scene.goal.stroke : null;

/**
 * The next line of a stroke that draws the rest of the figure from the state now, or, with the
 * pencil up, the point it begins at. Refused, `no-move`, where the scene draws none, where its goal
 * is a number, the fewest strokes or the points of an odd number of lines, and where none is left:
 * the figure is drawn, or the stroke so far is stuck or can only be so.
 */
export function strokeMove(scene: Scene, state: State): Showing | string {
  const asked = askedOf(scene);
  const drawn = drawnOf(scene, state);
  const next =
    asked === "strokes" || asked === "odd" || !scene.plays.has("draw")
      ? undefined
      : nextPoint(scene.drawing, drawn);
  if (next === undefined) return "no-move";
  return drawn.pencil === null
    ? { ...NOTHING, points: [next] }
    : { ...NOTHING, stroke: { points: [drawn.pencil, next], first: drawn.lines.length + 1 } };
}

/**
 * The answer of a figure to draw: of its ends, of the points of an odd number of lines or of the
 * fewest strokes too, the number framed. Refused, `no-answer`, where no point has an odd number and
 * no row holds the 0: there is nothing to lay.
 */
export function strokeAnswer(scene: Scene, state: State): Showing | string {
  const asked = askedOf(scene);
  if (asked === null) return "no-goal";
  const { drawing } = scene;
  const odd = oddPoints(drawing);
  const row = (value: number) => (scene.box.includes(value) ? value : null);
  if (asked === "ends") return { ...NOTHING, points: odd };
  if (asked === "odd") {
    const framed = row(odd.length);
    return odd.length === 0 && framed === null ? "no-answer" : { ...NOTHING, framed, points: odd };
  }
  const fewest = fewestStrokes(drawing);
  const framed = asked === "strokes" ? row(fewest) : null;
  if (fewest > 1) return { ...NOTHING, framed, points: odd };
  const drawn = drawnOf(scene, state);
  const rest = restOf(drawing, drawn) ?? [];
  const stroke =
    rest.length > 1
      ? { points: rest, first: drawn.lines.length + 1 }
      : { points: restOf(drawing, undrawnYet) as string[], first: 1 };
  return { ...NOTHING, framed, stroke };
}
