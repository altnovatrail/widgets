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
  "figure-counting-dot-paper-triangles.json",
  "matchsticks-lesson-key-notebook.json",
];

/** The width of the test host's iframe in CSS pixels, at which the engines play the vectors. */
export const PLAYED_AT = 640;

/**
 * The members of the scene the panel does not draw yet: until it does, the engines and the sample
 * leave out every vector whose scene names one — the digits and signs of sticks, whose panel is
 * Pip's box alone. The list is empty once the panel draws them.
 */
export const UNDRAWN_SCENE: readonly string[] = ["text"];

/**
 * The moves the panel plays by a tap with no handle of the kind's own yet: until the kind's handles
 * file names one, a tutor makes it by no call — a stick laid. The list is empty once every move
 * has its handle.
 */
export const UNHANDLED: readonly string[] = ["lay"];

/** Whether the panel draws every member the vector's scene names. */
export const isDrawn = (vector: { readonly scene: unknown }): boolean =>
  Object.keys(isObject(vector.scene) ? vector.scene : {}).every(
    (name) => !UNDRAWN_SCENE.includes(name),
  );

/**
 * What a vector draws and plays, each thing a few words: a drawing of lines, a sheet of squared
 * paper, a lattice of bands by its look or a lattice of sticks, with its empty places and the
 * tally, a point on no piece's outline — a line that bounds nothing ends there —, Pip's box and
 * the line of copies; the goal by its shape; and each move it plays to a state — a piece shaded and
 * one let go, a copy kept and one let go, a band checked by a tap, one let go and several checked
 * at once, a stick laid, a choice, a choice in place of another and one let go. A
 * vector the kind does not take, with no start, or whose scene the panel does not draw draws
 * nothing.
 */
export function things(vector: Sampled): ReadonlySet<string> {
  const found = new Set<string>();
  if (vector.start === undefined || !isDrawn(vector)) return found;
  const read = dots.read(vector.scene);
  if (!read.ok) return found;
  const scene = read.scene;
  const given = isObject(vector.scene) ? vector.scene : {};
  if (scene.lattice !== null) found.add(`a lattice of ${scene.lattice.look}`);
  else if (scene.sticks !== null) found.add("a lattice of sticks");
  else found.add(given.paper === undefined ? "a drawing of lines" : "a sheet of squared paper");
  if ((scene.sticks?.empty.length ?? 0) > 0) found.add("empty places");
  if (scene.tally) found.add("the tally");
  const bounding = new Set(scene.drawing.pieces.flatMap((piece) => piece.outline));
  if (scene.drawing.points.some((point) => !bounding.has(point.name))) {
    found.add("a point on no piece's outline");
  }
  if (scene.box.length > 0) found.add("Pip's box");
  if (scene.plays.has("keep")) found.add("the line of copies");
  if (scene.goal?.of !== undefined) found.add(`goal count of ${scene.goal.of}`);
  for (const sequence of vector.sequences) {
    let before: Record<string, unknown> = isObject(vector.start) ? vector.start : {};
    for (const step of sequence) {
      if (!isObject(step.state) || !isObject(step.move)) continue;
      const { move, state } = step;
      const picked = Array.isArray(state.picked) ? state.picked : [];
      if ("pick" in move) found.add(picked.includes(move.pick) ? "pick" : "a pick let go");
      if ("keep" in move) found.add("keep");
      if ("drop" in move) found.add("drop");
      if ("lay" in move) found.add("lay");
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
