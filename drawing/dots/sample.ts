// The sample of scene vectors that the engines' tests play in WebKit and Firefox, where Chromium
// plays every vector: a few vectors that between them still draw each thing any vector draws, so
// that an engine's own way with SVG or with a touch shows on each thing at least once, at a
// fraction of the time. The panel has no motion, so the sample is played once. What a vector draws
// is read from its scene and the taps it plays, so a new member of the scene counts here with no
// change.
import { isObject } from "../../cores/json.js";
import { dots } from "../../kinds/dots/index.js";

/** A scene vector as far as the sample reads it. */
export interface Sampled {
  readonly scene: unknown;
  readonly start?: unknown;
  readonly sequences: readonly (readonly { readonly move: unknown; readonly state?: unknown }[])[];
}

/** The vectors of the sample, by their files in `kinds/dots/vectors/`. */
export const SAMPLE: readonly string[] = [
  "dots-bands-cases.json",
  "dots-cases.json",
  "dots-loose-lines.json",
  "dots-paper-corners.json",
  "dots-plane-key.json",
  "dots-plane-total.json",
  "dots-rectangles-window.json",
  "figure-counting-dot-paper-triangles.json",
  "lengths-2-box-rectangle.json",
  "lengths-2-key-round.json",
  "matchsticks-lesson-fork.json",
  "matchsticks-lesson-key-notebook.json",
  "matchsticks-sum-answer-fix.json",
];

/** The width of the test host's iframe in CSS pixels, at which the engines play the vectors. */
export const PLAYED_AT = 640;

/**
 * The moves the panel plays by a tap with no handle of the kind's own yet: until the kind's handles
 * file names one, a tutor makes it by no call. The list is empty once every move has its handle.
 */
export const UNHANDLED: readonly string[] = [];

/**
 * What a vector draws and plays, each thing a few words: a drawing of lines, a sheet of squared
 * paper, a lattice of bands by its look or a lattice of sticks, with its empty places and the
 * tally, a point on no piece's outline — a line that bounds nothing ends there —, the row of
 * options and the line of copies, a text of digits, its signs and a box of sums, a plane figure,
 * its ticks and a side it asks; the goal by its shape or its length; and each move it plays to a
 * state — a piece shaded and one let go, a copy kept and one let go, a band checked by a tap, one
 * let go and several checked at once, a stick laid on a lattice and one on a text, a stick of a
 * text moved, a side walked, a length written and one let go, steps pushed out and brought back, a
 * choice, a choice in place of another and one let go. A vector the kind does not take, or with no
 * start, draws nothing.
 */
export function things(vector: Sampled): ReadonlySet<string> {
  const found = new Set<string>();
  if (vector.start === undefined) return found;
  const read = dots.read(vector.scene);
  if (!read.ok) return found;
  const scene = read.scene;
  const given = isObject(vector.scene) ? vector.scene : {};
  if (scene.lattice !== null) found.add(`a lattice of ${scene.lattice.look}`);
  else if (scene.sticks !== null) found.add("a lattice of sticks");
  else if (scene.digits !== null) found.add("a text of digits");
  else if (scene.plane !== null) found.add("a plane figure");
  else found.add(given.paper === undefined ? "a drawing of lines" : "a sheet of squared paper");
  if ((scene.sticks?.empty.length ?? 0) > 0) found.add("empty places");
  if (scene.tally) found.add("the tally");
  if (scene.digits?.symbols.some((symbol) => symbol.number === null)) found.add("a sign");
  if (scene.sums.length > 0) found.add("a box of sums");
  if (scene.plane?.sides.some((side) => side.ticks > 0)) found.add("ticks");
  if (scene.plane?.asked !== null && scene.plane !== null) found.add("a side asked");
  const bounding = new Set(scene.drawing.pieces.flatMap((piece) => piece.outline));
  if (scene.drawing.points.some((point) => !bounding.has(point.name))) {
    found.add("a point on no piece's outline");
  }
  if (scene.box.length > 0 || scene.sums.length > 0) found.add("Options");
  if (scene.plays.has("keep")) found.add("the line of copies");
  if (scene.goal?.of !== undefined) found.add(`goal count of ${scene.goal.of}`);
  if (scene.goal !== null && "perimeter" in scene.goal) found.add("goal perimeter");
  if (scene.goal !== null && "sideLength" in scene.goal) found.add("goal side-length");
  if (scene.goal !== null && "round" in scene.goal) found.add("goal round");
  if (scene.goal !== null && "rectangle" in scene.goal) found.add("goal rectangle");
  for (const sequence of vector.sequences) {
    let before: Record<string, unknown> = isObject(vector.start) ? vector.start : {};
    for (const step of sequence) {
      if (!isObject(step.state) || !isObject(step.move)) continue;
      const { move, state } = step;
      const picked = Array.isArray(state.picked) ? state.picked : [];
      if ("pick" in move) found.add(picked.includes(move.pick) ? "pick" : "a pick let go");
      if ("keep" in move) found.add("keep");
      if ("drop" in move) found.add("drop");
      if ("lay" in move) found.add(scene.digits === null ? "lay" : "a stick laid on a text");
      if ("move" in move) found.add("move");
      if ("walk" in move) found.add("walk");
      if (isObject(move.write)) {
        const written = Array.isArray(state.written) ? state.written : [];
        const side = typeof move.write.side === "number" ? move.write.side : 0;
        found.add(written[side - 1] === move.write.length ? "write" : "a length let go");
      }
      if (typeof move.push === "string") {
        const pushed = Array.isArray(state.pushed) ? state.pushed : [];
        found.add(pushed.includes(move.push) ? "push" : "a push brought back");
      }
      if (Array.isArray(move.check)) {
        const checked = Array.isArray(state.checked) ? state.checked : [];
        if (checked.length === 0) found.add("a check let go");
        else found.add(move.check.length === 1 ? "a check by a tap" : "a check of several bands");
      }
      if ("choose" in move) {
        if (state.chosen === null) found.add("a choice let go");
        else found.add((before.chosen ?? null) === null ? "choose" : "choose in place of another");
      }
      before = state;
    }
  }
  return found;
}
