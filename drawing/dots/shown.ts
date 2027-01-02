// The solver's showings on the panel of dots, worked out with no DOM from the scene's goal, read as
// the kind reads it, with no search: the figures the count lists, of a size or all of them in the
// count's order, and the answer — every figure, or on a lattice the bands that are the shape, and
// the count in the row of options. The figures are a line of copies of their own, in the solver's
// green, laid under all the state lays, past a hairline, so that no copy of the learner's is
// covered and no part above moves: the panel asks the line's height while the showing stands. The
// showings of sticks and of digits, read in stickShown.ts, are laid here too, within the drawing:
// the squares shaded under the sticks, the sticks shared ringed, and a stick in green on each place
// one goes to, with a ghost on each place one leaves; and so are those of a plane figure, a length
// on its side and a staircase's steps pushed, and the count of a figure on squared paper; and of a
// figure to draw the lines a stroke draws, numbered, and its points ringed.

import { bandPart } from "../../kinds/dots/bands.js";
import type { Copy } from "../../kinds/dots/copies.js";
import type { Scene } from "../../kinds/dots/kind.js";
import type { Way } from "../../kinds/dots/plane.js";
import type { Worked } from "../../kinds/dots/regionsPlay.js";
import type { Turned } from "../../kinds/dots/rounds.js";
import { boxPart } from "../../kinds/dots/scene.js";
import type { Square } from "../../kinds/dots/sticks.js";
import { type Box, boxAround } from "../frame.js";
import { BOX_EDGE, BOX_GAP } from "../line/box.js";
import { type Drawn, rect } from "../line/shapes.js";
import type { Mark } from "../solver.js";
import { anglesShown } from "./anglesShown.js";
import { bySize, placesLaid } from "./copies.js";
import { copiesRoom, type Layout, SIZES } from "./layout.js";
import { planeShown } from "./plane.js";
import { regionsShown } from "./regionsShown.js";
import { linksShown, ringSum } from "./ring.js";
import { roundsShown } from "./rounds.js";
import { sheetShown } from "./sheet.js";
import { answerFigures, countFigures } from "./squares.js";
import { placeFigures, type Span } from "./sticks.js";
import { ringFigures, strokeFigures } from "./stroke.js";
import type { Language } from "./text.js";
import { type AreaShown, triangleShown } from "./triangle.js";

/**
 * What the tutor shows: figures by their pieces, the thing of the box framed, bands ringed; on
 * sticks and digits the sticks shared, the squares shaded and the sticks a move or a row lays; on
 * a plane figure lengths of its sides, its steps pushed, how many short sides each side is and the
 * lengths of what lies inside; on a figure to draw, a stroke and points of it.
 */
export interface Showing {
  /** The figures shown, each by its pieces, in the count's order. */
  readonly figures: readonly Copy[];
  /** The thing of the row of options framed as the answer, a number or a sum's ID; null where none is. */
  readonly framed: number | string | null;
  /** The bands that are the shape asked, by their IDs in the scene's order. */
  readonly bands: readonly string[];
  /** The sticks ringed as a side of two squares, by their places. */
  readonly shared: readonly string[];
  /** The squares shaded, each by its cells, small ones first. */
  readonly squares: readonly Square[];
  /** The places a stick goes to, laid in green: a row continued, a stick's new place, one laid. */
  readonly put: readonly string[];
  /** The places a stick leaves, laid as a ghost. */
  readonly left: readonly string[];
  /** Lengths written on the sides of a plane figure, each by its side's number, in their order. */
  readonly lengths: readonly { readonly side: number; readonly length: number }[];
  /** The ways whose steps a staircase shows pushed out. */
  readonly pushed: readonly Way[];
  /**
   * How many short sides each side round the part, or the figure, is, in order; none where not
   * shown.
   */
  readonly shorts: readonly number[];
  /** Whether the lengths of the rectangles inside a figure the picture leaves blank are shown. */
  readonly inside: true | null;
  /** The figures on squared paper whose area is shown, by their numbers. */
  readonly areas: readonly number[];
  /** Whether the halves of a figure's squares are shown two by two, where they alone are asked. */
  readonly squared: true | null;
  /**
   * A stroke by the points it passes, and the number of its first line; null where none is shown.
   */
  readonly stroke: { readonly points: readonly string[]; readonly first: number } | null;
  /** The points of a figure to draw that are ringed, by their names. */
  readonly points: readonly string[];
  /** The lines of a ring of points shown, by their parts: the next one, or a whole way to draw them. */
  readonly links: readonly string[];
  /** Whether those lines are a whole way, laid in place of the learner's. */
  readonly drawn: true | null;
  /** The area of a triangle's picture tinted; null where none is. */
  readonly area: AreaShown | null;
  /**
   * Whether the answer of a sheet, a triangle, a ring or a picture of angles, of areas or of half
   * circles is worked out on it, or, of what is done there one by one, the next of them alone.
   */
  readonly worked: true | "next" | null;
}

/** A showing that lays nothing, which each showing fills in. */
export const NOTHING: Showing = {
  figures: [],
  framed: null,
  bands: [],
  shared: [],
  squares: [],
  put: [],
  left: [],
  lengths: [],
  pushed: [],
  shorts: [],
  inside: null,
  areas: [],
  squared: null,
  stroke: null,
  points: [],
  links: [],
  drawn: null,
  area: null,
  worked: null,
};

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
  return { ...NOTHING, figures };
}

/**
 * The answer on a drawing or on bands: every figure of the count and the count, or the bands that
 * are the shape and their count; the count framed only where the box holds it. Refused where the
 * scene has no goal, `no-goal`, and where its goal counts neither figures of a drawing nor bands,
 * `no-drawing`.
 */
export function answerShown(scene: Scene): Showing | string {
  if (scene.goal === null) return "no-goal";
  const { figures, counted } = scene;
  if (figures === null && counted === null) return "no-drawing";
  const shown = figures?.map((figure) => figure.pieces) ?? [];
  const bands = counted ?? [];
  const count = figures === null ? bands.length : shown.length;
  return { ...NOTHING, figures: shown, framed: scene.box.includes(count) ? count : null, bands };
}

/** The members of two lists, each once, the first's order kept. */
const both = <T>(a: readonly T[], b: readonly T[], key: (one: T) => string = String): T[] => {
  const seen = new Set(a.map(key));
  return [...a, ...b.filter((one) => !seen.has(key(one)))];
};

/**
 * Two strokes shown at one version: both draw the rest of the figure from its state, so the shorter
 * is where the longer begins, and the longer is kept.
 */
const longer = (a: Showing["stroke"], b: Showing["stroke"]): Showing["stroke"] =>
  (b?.points.length ?? 0) > (a?.points.length ?? 0) ? b : a;

/** Two showings of one version together: what both lay, each once, the figures in the count's order. */
export function joined(before: Showing, showing: Showing): Showing {
  const byJoin = (one: readonly unknown[]) => one.join();
  return {
    figures: both(before.figures, showing.figures, byJoin).sort(bySize),
    framed: showing.framed ?? before.framed,
    bands: both(before.bands, showing.bands),
    shared: both(before.shared, showing.shared),
    squares: both(before.squares, showing.squares, byJoin).sort((a, b) => a.length - b.length),
    put: both(before.put, showing.put),
    left: both(before.left, showing.left),
    lengths: both(before.lengths, showing.lengths, ({ side }) => String(side)),
    pushed: both(before.pushed, showing.pushed),
    shorts: showing.shorts.length > 0 ? showing.shorts : before.shorts,
    inside: showing.inside ?? before.inside,
    areas: both(before.areas, showing.areas),
    squared: showing.squared ?? before.squared,
    stroke: longer(before.stroke, showing.stroke),
    points: both(before.points, showing.points),
    // A whole way shown holds the next line, too.
    links:
      [before, showing].find((one) => one.drawn !== null)?.links ??
      both(before.links, showing.links),
    drawn: showing.drawn ?? before.drawn,
    area: showing.area ?? before.area,
    worked: showing.worked ?? before.worked,
  };
}

export interface ShownLaid {
  readonly showing: Showing;
  /** The line of figures, its hairline first; none where no figure is shown. */
  readonly figures: readonly Drawn[];
  /** The squares shaded, laid under the sticks, or the band of a stroke, under its lines. */
  readonly under: readonly Drawn[];
  /**
   * The sticks a showing puts, in green, and the ghosts of those it moves, laid over the sticks; or
   * the lengths and the steps pushed, over a plane figure, or the count of one on squared paper, or
   * the numbers of a stroke's lines and the points ringed.
   */
  readonly over: readonly Drawn[];
  /** The box round the line of figures; null where none is shown. */
  readonly box: Box | null;
  /** The marks of the answer — the thing framed, each band ringed along its shape — and the sticks shared. */
  readonly marks: readonly Mark[];
  /** The panel's height with the line of figures under what the state lays. */
  readonly height: number;
}

/** The look a figure of a stick takes under a showing: the solver's green, or a ghost's dashes. */
const restyled = (drawn: readonly Drawn[], look: string): Drawn[] =>
  drawn.map((one) => ({ ...one, look: `${one.look} ${look}` }));

/**
 * What a showing of sticks or digits lays within the drawing: under the sticks each square shaded,
 * inset by half a band so that its sides still show; over them a stick in green on each place one
 * goes to and the dashed outline of one, in green, on each place one leaves. A place or a cell the
 * panel does not lay lays nothing.
 */
function sticksShown(l: Layout, showing: Showing): { under: Drawn[]; over: Drawn[] } {
  const s = l.sticks;
  const cells = new Map((s?.cells ?? []).map((cell) => [cell.id, cell] as const));
  const under = showing.squares.flatMap((square) => {
    const corners = square.flatMap((id) => {
      const cell = cells.get(id);
      return cell === undefined ? [] : [cell.at];
    });
    if (s === null || corners.length === 0) return [];
    const box = boxAround(corners, 0);
    const [x, y] = [box.x + s.half, box.y + s.half];
    return [
      rect(
        "square-shown",
        x,
        y,
        box.width + s.pitch - 2 * s.half,
        box.height + s.pitch - 2 * s.half,
        4,
      ),
    ];
  });
  const spans = new Map<string, Span>([
    ...(s?.places ?? []).map((place) => [place.name, place] as const),
    ...(l.text?.spots ?? []).map((spot) => [spot.part, spot] as const),
  ]);
  const sizes = s ?? l.text;
  const over = (names: readonly string[], lying: boolean, look: string): Drawn[] =>
    names.flatMap((name) => {
      const span = spans.get(name);
      return sizes === null || span === undefined
        ? []
        : restyled(placeFigures(sizes, span, lying), look);
    });
  return {
    under,
    over: [...over(showing.left, false, "ghost"), ...over(showing.put, true, "shown")],
  };
}

/**
 * What of the panel a showing is laid over: whether a sheet's parts stand apart, the stretches of a
 * picture of angles led on, what a learner did on a picture of areas or with half circles, and the
 * language.
 */
export interface Seen {
  readonly apart: boolean;
  readonly led?: readonly string[];
  readonly areas?: Worked;
  readonly turned?: Turned;
  readonly lang: Language;
}

/** A sheet laid whole, in English. */
const WHOLE: Seen = { apart: false, lang: "en" };

/** What a showing lays within the drawing, under the sticks and over all the state lays there. */
function withinDrawing(
  l: Layout,
  showing: Showing,
  { apart, led, areas: held, turned, lang }: Seen,
): { under: Drawn[]; over: Drawn[] } {
  const worked = showing.worked !== null;
  if (l.sheet !== null) return { under: [], over: worked ? sheetShown(l.sheet, apart) : [] };
  if (l.triangles !== null) {
    const { area } = showing;
    return { under: [], over: area === null ? [] : triangleShown(l.triangles, area) };
  }
  if (l.angles !== null) return { under: [], over: worked ? anglesShown(l.angles, led ?? []) : [] };
  if (l.regions !== null) {
    const over = worked && held ? regionsShown(l.regions, held, showing.worked === "next") : [];
    return { under: [], over };
  }
  if (l.rounds !== null) {
    const held = turned && { turned, supposed: null, chosen: undefined };
    const over = worked && held ? roundsShown(l.rounds, held, showing.worked === "next") : [];
    return { under: [], over };
  }
  if (l.ring !== null) {
    return {
      under: linksShown(l.ring, showing.links),
      over: worked ? ringSum(l.ring, lang) : [],
    };
  }
  if (l.plane !== null) {
    const { lengths, pushed, shorts, inside } = showing;
    return { under: [], over: planeShown(l.plane, lengths, pushed, shorts, inside === true) };
  }
  if (l.stroke !== null) {
    const { stroke, points } = showing;
    const laid =
      stroke === null
        ? { under: [], over: [] }
        : strokeFigures(l.stroke, stroke.points, stroke.first, " shown");
    return { under: [...laid.under], over: [...laid.over, ...ringFigures(l.stroke, points)] };
  }
  if (l.squares === null) return sticksShown(l, showing);
  const { areas, squared } = showing;
  const pairs = squared === null ? [] : countFigures(l.squares, 1, "in-twos", false, " shown");
  return { under: [], over: [...pairs, ...answerFigures(l.squares, areas)] };
}

/**
 * What a showing lays on a panel whose state lays it to a height: under it a hairline and the line
 * of figures, which grows the panel; within the drawing the squares, the sticks put and their
 * ghosts; and the marks of the answer and of the sticks shared.
 */
export function shownLaid(
  l: Layout,
  height: number,
  showing: Showing,
  seen: Seen = WHOLE,
): ShownLaid {
  const marks: Mark[] = [
    ...(showing.framed === null ? [] : [{ id: boxPart(showing.framed), kind: "answer" }]),
    ...showing.bands.map((band) => ({ id: bandPart(band), kind: "answer" })),
    ...showing.shared.map((place) => ({ id: place, kind: "shared" })),
  ];
  const { under, over } = withinDrawing(l, showing, seen);
  const s = SIZES[l.device];
  const room = copiesRoom(s, l.width, height + BOX_GAP);
  const line = showing.figures.length === 0 ? null : placesLaid(l, room, showing.figures, "shown");
  if (line === null) return { showing, figures: [], under, over, box: null, marks, height };
  const hair = rect("hair", BOX_EDGE + 7, height - 0.5, l.width - 2 * (BOX_EDGE + 7), 1);
  return {
    showing,
    figures: [hair, ...line.figures],
    under,
    over,
    box: line.box,
    marks,
    height: line.box.y + line.box.height + s.top,
  };
}
