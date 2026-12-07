// The solver's showings on the panel of dots, worked out with no DOM from the scene's goal, read
// as the kind reads it, with no search: the figures the count lists, of a size or all of them in
// the count's order, and the answer — every figure, or on a lattice the bands that are the shape,
// and the count in Pip's box. The figures are a line of copies of their own, in the solver's green,
// laid under all the state lays, past a hairline, so that no copy of the learner's is covered and
// no part above moves: the panel asks the line's height while the showing stands.

import { bandPart } from "../../kinds/dots/bands.js";
import type { Copy } from "../../kinds/dots/copies.js";
import type { Scene } from "../../kinds/dots/kind.js";
import { boxPart } from "../../kinds/dots/scene.js";
import type { Box } from "../frame.js";
import { BOX_EDGE, BOX_GAP } from "../line/box.js";
import { type Drawn, rect } from "../line/shapes.js";
import type { Mark } from "../solver.js";
import { bySize, placesLaid } from "./copies.js";
import { copiesRoom, type Layout, SIZES } from "./layout.js";

/** What the tutor shows: figures by their pieces, the count framed in the box, bands ringed. */
export interface Showing {
  /** The figures shown, each by its pieces, in the count's order. */
  readonly figures: readonly Copy[];
  /** The number of Pip's box framed as the answer; null where none is. */
  readonly count: number | null;
  /** The bands that are the shape asked, by their IDs in the scene's order. */
  readonly bands: readonly string[];
}

/** The part of the line of figures shown. */
export const SHOWN_PART = "shown";

/**
 * The figures of the goal's count made of so many pieces, or every one where no size is given, in
 * the count's order. Refused where the scene has no goal, `no-goal`; where its goal counts no
 * figures of a drawing, `no-drawing`; and where no figure is of that size, `no-figure`.
 */
export function figuresShown(scene: Scene, size: unknown): Showing | string {
  if (scene.goal === null) return "no-goal";
  if (scene.figures === null) return "no-drawing";
  const figures = scene.figures
    .map((figure) => figure.pieces)
    .filter((pieces) => size === undefined || pieces.length === size);
  if (figures.length === 0) return "no-figure";
  return { figures, count: null, bands: [] };
}

/**
 * The answer: every figure of the count and the count, or the bands that are the shape and their
 * count; the count framed only where the box holds it. Refused where the scene has no goal,
 * `no-goal`, and where its goal counts neither figures of a drawing nor bands, `no-drawing`.
 */
export function answerShown(scene: Scene): Showing | string {
  if (scene.goal === null) return "no-goal";
  const { figures, counted } = scene;
  if (figures === null && counted === null) return "no-drawing";
  const shown = figures?.map((figure) => figure.pieces) ?? [];
  const bands = counted ?? [];
  const count = figures === null ? bands.length : shown.length;
  return { figures: shown, count: scene.box.includes(count) ? count : null, bands };
}

/** Two showings of one version together: the figures of both, each once in the count's order. */
export function joined(before: Showing, showing: Showing): Showing {
  const figures = [...before.figures];
  for (const figure of showing.figures) {
    if (!figures.some((one) => one.join() === figure.join())) figures.push(figure);
  }
  return {
    figures: figures.sort(bySize),
    count: showing.count ?? before.count,
    bands: [...new Set([...before.bands, ...showing.bands])],
  };
}

export interface ShownLaid {
  readonly showing: Showing;
  /** The line of figures, its hairline first; none where no figure is shown. */
  readonly figures: readonly Drawn[];
  /** The box round the line of figures; null where none is shown. */
  readonly box: Box | null;
  /** The marks of the answer: the count framed, each band ringed along its shape. */
  readonly marks: readonly Mark[];
  /** The panel's height with the line of figures under what the state lays. */
  readonly height: number;
}

/**
 * What a showing lays on a panel whose state lays it to a height: under it a hairline and the line
 * of figures, which grows the panel, and the marks of the answer.
 */
export function shownLaid(l: Layout, height: number, showing: Showing): ShownLaid {
  const marks: Mark[] = [
    ...(showing.count === null ? [] : [{ id: boxPart(showing.count), kind: "answer" }]),
    ...showing.bands.map((band) => ({ id: bandPart(band), kind: "answer" })),
  ];
  const s = SIZES[l.device];
  const room = copiesRoom(s, l.width, height + BOX_GAP);
  const line = showing.figures.length === 0 ? null : placesLaid(l, room, showing.figures, "shown");
  if (line === null) return { showing, figures: [], box: null, marks, height };
  const hair = rect("hair", BOX_EDGE + 7, height - 0.5, l.width - 2 * (BOX_EDGE + 7), 1);
  return {
    showing,
    figures: [hair, ...line.figures],
    box: line.box,
    marks,
    height: line.box.y + line.box.height + s.top,
  };
}
