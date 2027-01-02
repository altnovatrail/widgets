// What a state shows on the panel of dots, worked out with no DOM and moving no part of the
// drawing: the pieces shaded, each its shape filled under the lines; the line of copies kept, with
// the height the panel then asks, and the layout grown to it; what the bands checked lay; and every
// part with what it shows — a piece shaded, the number among the options chosen, how many copies
// are kept, a band checked and its sides' steps, an empty place and the stick laid there —; on a
// lattice of sticks, a stick on each place laid, the others dashed, and the tally's numbers; on a
// text, a stick on each place that holds one, the stick the learner lifted and the empty places of
// its number dashed, and each symbol by what it reads as; on a plane figure, the sides walked and
// the ladybird, the lengths the learner wrote, the side chosen to write on and the steps pushed
// out, and each side by its length; on squared paper, the halves joined and the squares they make;
// how an option of a fork reads the picture, the sides it counts, the squares it numbers, the
// sticks it moves or the stroke it draws; on a figure to draw, the lines drawn and the point the
// pencil stands at; a sheet's parts together or apart, a triangle by where its top stands with its
// height, and the lines of a ring of points; the lines a picture of angles leads on, its arcs, its
// ticks and its words; the areas a picture of areas tells, its lines and the place of its tip; the
// half circles of a figure or of a line; and, while the tutor shows the solver's work, what that
// showing tells of it: the figures shown, the answer framed or ringed, the sticks shared, the
// squares shaded and the places a move puts a stick on or takes it from.

import type { Marks } from "../../kinds/dots/anglesPlay.js";
import { bandPart, type Laid, sidePart } from "../../kinds/dots/bands.js";
import { type Copy, copiesPart } from "../../kinds/dots/copies.js";
import { linesOf as linesBetween, linksThrough } from "../../kinds/dots/degrees.js";
import { type Digits, readsAs } from "../../kinds/dots/digits.js";
import {
  apartOf,
  checks,
  chosenOf,
  drawnOf,
  heightOf,
  joinedOf,
  keptOf,
  laidPlaces,
  linksOf,
  marksAt,
  measuredOf,
  pickedOf,
  pushedOf,
  type Scene,
  type State,
  supposedOf,
  symbolsAt,
  tallyAt,
  topsOf,
  turnedAt,
  walkedOf,
  workedAt,
  writtenOf,
} from "../../kinds/dots/kind.js";
import { pointPart } from "../../kinds/dots/pieces.js";
import { edgePart, innerPart, PLANE_PART, runPart, type Way } from "../../kinds/dots/plane.js";
import type { Worked } from "../../kinds/dots/regionsPlay.js";
import type { Turned } from "../../kinds/dots/rounds.js";
import { PART_PART } from "../../kinds/dots/scaled.js";
import { boxPart, piecePart } from "../../kinds/dots/scene.js";
import { figurePart, JOINED_PART } from "../../kinds/dots/squares.js";
import type { Tallied } from "../../kinds/dots/sticks.js";
import type { Drawn as Stroke } from "../../kinds/dots/stroke.js";
import { type Supposed, supposedSticks } from "../../kinds/dots/suppose.js";
import { rectanglePart, trianglePart } from "../../kinds/dots/triangle.js";
import { type Drawn, path } from "../line/shapes.js";
import type { StagePart } from "../panel.js";
import { type AnglesHeld, anglesFigures, anglesParts, anglesTold } from "./anglesShown.js";
import { type ChecksLaid, checksLaid } from "./checked.js";
import { type CopiesLaid, copiesLaid } from "./copies.js";
import { boxParts, type Layout, type PanelPart, pathOf, pictureParts, SIZES } from "./layout.js";
import { type LaidPlane, lengthWords, type Outer, outerSupposed, planeLaid } from "./plane.js";
import { type RegionsHeld, regionsFigures, regionsParts, regionsTold } from "./regionsShown.js";
import { type RingHeld, ringFigures, ringStageParts, ringTold } from "./ring.js";
import { roundsFigures, roundsParts, roundsTold } from "./rounds.js";
import type { RoundsHeld } from "./roundsForm.js";
import { type SheetHeld, sheetFigures, sheetStageParts, sheetTold } from "./sheet.js";
import { SHOWN_PART, type Showing, type ShownLaid, shownLaid } from "./shown.js";
import { squaresLaid } from "./squares.js";
import { placeFigures, tallyWords } from "./sticks.js";
import { drawnFigures, linesOf, strokeFigures } from "./stroke.js";
import { textFigures } from "./symbols.js";
import {
  checkedLook,
  copyLabel,
  edgeLook,
  joinedLook,
  keptLook,
  type Language,
  orderLook,
  placeLook,
  planeLook,
  said,
  shortsLook,
  shownLook,
  sideLook,
  spanLook,
  spotLook,
  squareLook,
  supposedLook,
  symbolLook,
} from "./text.js";
import { type TrianglesHeld, triangleFigures, triangleStageParts } from "./triangle.js";
import type { LaidInside, LaidLength } from "./withinPlane.js";

/**
 * What a state holds, as the kind reads it: what is no piece, no copy, no band, no empty place and
 * no number counts as none; what the bands checked lay, as the kind works it out; and the tally's
 * numbers.
 */
export interface Held {
  readonly picked: readonly number[];
  readonly kept: readonly Copy[];
  readonly checked: readonly Laid[];
  readonly laid: readonly string[];
  readonly tally: readonly Tallied[];
  /** Each symbol of a text: the places that hold a stick, and what they read as. */
  readonly text: readonly { readonly held: readonly string[]; readonly reads: string | null }[];
  readonly chosen: number | string | null;
  /** The sides of a plane figure walked, by their numbers. */
  readonly walked: readonly number[];
  /** The lengths written on a plane figure's sides, one for each side, null where none is. */
  readonly written: readonly (number | null)[];
  readonly pushed: readonly Way[];
  /**
   * How many short sides each side round the part, or the figure, is said to be; none where the
   * scene plays no measure.
   */
  readonly measured: readonly (number | null)[];
  /** The outer rectangle an option reckons with; null where none is supposed. */
  readonly outer: Outer | null;
  /** The halves of squares joined, by their cells. */
  readonly joined: readonly string[];
  /** The lines of a figure drawn, and the point the pencil stands at. */
  readonly drawn: Stroke;
  /** Whether a sheet's parts stand apart, and a triangle's height is drawn. */
  readonly apart: boolean;
  readonly height: boolean;
  /** Where the top of each triangle stands along its side. */
  readonly tops: readonly number[];
  /** The lines between the points of a ring, by their parts. */
  readonly links: readonly string[];
  /** What the learner marked on a picture of angles. */
  readonly marks: Marks;
  /** What the learner did on a picture of areas: the tip's place, the lines, the areas passed on. */
  readonly worked: Worked;
  /** What the learner did with half circles: the bulges moved, the points, the lengths written. */
  readonly turned: Turned;
  /** How an option reads the picture; null where none is supposed. */
  readonly supposed: Supposed | null;
}

/**
 * Each symbol of a text at a state, or, where an option's sticks are supposed moved, as they would
 * lie then.
 */
function textOf(scene: Scene, state: State): Held["text"] {
  const supposed = supposedOf(scene, state);
  if (supposed === null || !("sticks" in supposed)) return symbolsAt(scene, state);
  const digits = scene.digits as Digits;
  // The kind reads a supposition of sticks only where each of them moves.
  const lying = supposedSticks(digits, supposed.sticks) as Exclude<
    ReturnType<typeof supposedSticks>,
    string
  >;
  return digits.symbols.map((symbol, i) => {
    const held = lying[i] as readonly string[];
    return { held, reads: readsAs(symbol, held) };
  });
}

/** The outer rectangle a state supposes, with the ends of the path it takes in. */
function outerOf(scene: Scene, state: State): Outer | null {
  const supposed = supposedOf(scene, state);
  return supposed !== null && "outer" in supposed ? outerSupposed(scene, supposed.outer) : null;
}

export const heldOf = (scene: Scene, state: State): Held => ({
  picked: pickedOf(scene, state),
  kept: keptOf(scene, state),
  checked: checks(scene, state),
  laid: laidPlaces(scene, state),
  tally: tallyAt(scene, state),
  text: textOf(scene, state),
  chosen: chosenOf(scene, state),
  walked: walkedOf(scene, state),
  written: writtenOf(scene, state),
  pushed: pushedOf(scene, state),
  measured: measuredOf(scene, state),
  outer: outerOf(scene, state),
  joined: joinedOf(scene, state),
  drawn: drawnOf(scene, state),
  apart: apartOf(scene, state),
  height: heightOf(scene, state),
  tops: topsOf(scene, state),
  links: linksOf(scene, state),
  marks: marksAt(scene, state),
  worked: workedAt(scene, state),
  turned: turnedAt(scene, state),
  supposed: supposedOf(scene, state),
});

/**
 * What the panel lays of a state under the tutor's showing: an option's reading is let go while one
 * stands, as two counts on one square, or two lots of sticks moved, read as neither; and the lines
 * of a ring shown lie with the learner's, or, a whole way to draw them, in their place, so that each
 * point counts what is seen.
 */
export function heldUnder(scene: Scene, state: State, showing: Showing | undefined): Held {
  if (showing === undefined) return heldOf(scene, state);
  const held = heldOf(scene, { ...state, supposed: null });
  if (showing.links.length === 0) return held;
  const lie = showing.drawn === null ? [...held.links, ...showing.links] : showing.links;
  const links = linesBetween(scene.ring?.wants.length ?? 0).filter((line) => lie.includes(line));
  return { ...held, links };
}

/** What a state holds of a sheet, with the length an option takes a cut for. */
const sheetHeld = ({ apart, supposed }: Held): SheetHeld => ({
  apart,
  cut: supposed !== null && "cut" in supposed ? supposed.cut : null,
});

/** What it holds of triangles, and whether an option takes the rectangle's area. */
const trianglesHeld = ({ height, tops, supposed }: Held): TrianglesHeld => ({
  height,
  tops,
  rectangle: supposed !== null && "area" in supposed,
});

/** What it holds of a ring: its lines, those of an option, and the point chosen. */
function ringHeld(l: Layout, { links, supposed }: Held, chosen: string | undefined): RingHeld {
  const lines =
    l.ring !== null && supposed !== null && "links" in supposed
      ? linksThrough(l.ring.ring, supposed.links)
      : null;
  return { links, supposed: typeof lines === "string" ? null : lines, chosen };
}

/** What it holds of a picture of angles, with an option's reading of it and the angle chosen. */
const anglesHeld = ({ marks, supposed }: Held, chosen: string | undefined): AnglesHeld => ({
  marks,
  supposed: supposed !== null && ("laid" in supposed || "equal" in supposed) ? supposed : null,
  chosen,
});

/** What it holds of a picture of areas, with an option's reading of it and the thing chosen. */
const regionsHeld = ({ worked, supposed }: Held, chosen: string | undefined): RegionsHeld => ({
  worked,
  supposed: supposed !== null && "areas" in supposed ? supposed : null,
  chosen,
});

/**
 * What it holds of a picture of half circles, with an option's reading of it and the part chosen.
 */
export const roundsHeld = (
  { turned, supposed }: Pick<Held, "turned" | "supposed">,
  chosen: string | undefined,
): RoundsHeld => ({
  turned,
  supposed: supposed !== null && ("counted" in supposed || "taken" in supposed) ? supposed : null,
  chosen,
});

/**
 * What a state lays of a sheet cut apart, of a triangle, of a ring, of angles, of areas or of half
 * circles; undefined on any other scene.
 */
function figuredLaid(
  l: Layout,
  held: Held,
  chosen: string | undefined,
  lang: Language,
): Drawn[] | undefined {
  if (l.sheet !== null) return sheetFigures(l.sheet, sheetHeld(held), lang);
  if (l.triangles !== null) return triangleFigures(l.triangles, trianglesHeld(held), lang);
  if (l.angles !== null) return anglesFigures(l.angles, anglesHeld(held, chosen));
  if (l.regions !== null) return regionsFigures(l.regions, regionsHeld(held, chosen));
  if (l.rounds !== null) return roundsFigures(l.rounds, roundsHeld(held, chosen));
  return l.ring === null ? undefined : ringFigures(l.ring, ringHeld(l, held, chosen), lang);
}

/**
 * The parts of a sheet, of a triangle, of a ring, of angles, of areas or of half circles at a
 * state, in the kind's order.
 */
const figuredParts = (
  l: Layout,
  held: Held,
  chosen: string | undefined,
  lang: Language,
): StagePart[] => [
  ...(l.sheet === null ? [] : sheetStageParts(l.sheet, sheetHeld(held), lang)),
  ...(l.triangles === null ? [] : triangleStageParts(l.triangles, trianglesHeld(held), lang)),
  ...(l.ring === null ? [] : ringStageParts(l.ring, ringHeld(l, held, chosen), lang)),
  ...(l.angles === null ? [] : anglesParts(l.angles, anglesHeld(held, chosen), lang)),
  ...(l.regions === null ? [] : regionsParts(l.regions, regionsHeld(held, chosen), lang)),
  ...(l.rounds === null ? [] : roundsParts(l.rounds, roundsHeld(held, chosen), lang)),
];

export interface StateLaid {
  /**
   * What the drawing lays under the lines: the pieces shaded, each its shape; under a plane figure,
   * the trail along the sides walked and the rectangle its steps make.
   */
  readonly shaded: readonly Drawn[];
  /**
   * Each empty place, a stick where one is laid and dashed where none is, and the tally's numbers;
   * or a text's sticks, the one lifted on its disc and its number's empty places dashed.
   */
  readonly sticks: readonly Drawn[];
  /** The place of a text whose stick the learner lifted for the next tap; none while undefined. */
  readonly lifted: string | undefined;
  /**
   * Over a plane figure, the lengths written on its sides, the places for them and the "?" still
   * asked, the steps pushed out and the ladybird; over a figure on squared paper, the halves joined,
   * the squares made and an option's count; over a figure to draw, the lines drawn, its points and
   * the numbers of an option's stroke; or a sheet cut apart, a triangle in its rectangle, a ring of
   * points, lines with angles marked, a picture of areas or one of half circles, whole.
   */
  readonly lengths: readonly Drawn[];
  /**
   * The side of a plane figure the learner chose to write a length on next, or a number, or the
   * half of a square or the point of a ring chosen to be joined, or the angle chosen to be carried or
   * written on, or the piece whose area is passed on, or the half circle or the dividing point;
   * none while undefined.
   */
  readonly side: string | undefined;
  /** The line of copies; null where the scene keeps none. */
  readonly copies: CopiesLaid | null;
  /** What the bands checked lay. */
  readonly checks: ChecksLaid;
  /**
   * The height the panel asks: the layout's, or, where the scene keeps copies, which lie last, to
   * the foot of their last line and the room under it; so a layout grown to a state's copies gives
   * the same.
   */
  readonly height: number;
}

/**
 * The sticks a state lays: on a lattice, a stick on each empty place laid, the others dashed, and
 * the tally's numbers; on a text, its sticks, the one lifted and its number's empty places.
 */
function sticksLaid(l: Layout, held: Held, lifted: string | undefined): Drawn[] {
  const s = l.sticks;
  if (s !== null) {
    return [
      ...s.places
        .filter((place) => !place.given)
        .flatMap((place) => placeFigures(s, place, held.laid.includes(place.name))),
      ...tallyWords(s, held.tally),
    ];
  }
  const lying = held.text.map((symbol) => symbol.held);
  return l.text === null ? [] : textFigures(l.text, lying, lifted, held.supposed !== null);
}

/**
 * What a state lays over the layout, with the stick of a text the learner lifted, the side of a
 * plane figure or the half of a square chosen: none where no tap acts on it at this width, so a panel
 * narrowed under one shows none it cannot act on. Words of a picture are in the text language.
 */
export function stateLaid(
  l: Layout,
  held: Held,
  chosen?: string,
  lang: Language = "en",
): StateLaid {
  const copies = copiesLaid(l, held.kept);
  const lifted = l.moves ? chosen : undefined;
  const says = l.plane?.taps.has("measure") === true;
  const angled = l.angles?.taps.has("carry") === true || l.angles?.taps.has("fill") === true;
  const passes = l.regions?.taps.has("link") === true || l.regions?.taps.has("pass") === true;
  const turns = (l.rounds?.taps.size ?? 0) > 0;
  const joins = l.squares?.joins === true || l.ring?.links === true || angled || passes || turns;
  const side = says || l.plane?.taps.has("write") === true || joins ? chosen : undefined;
  const { supposed } = held;
  const counted = supposed !== null && "sides" in supposed ? supposed.sides : [];
  const halves = supposed !== null && "halves" in supposed ? supposed.halves : null;
  const stroke =
    l.stroke === null || supposed === null || !("stroke" in supposed)
      ? null
      : strokeFigures(l.stroke, supposed.stroke, 1, " supposed");
  const figure =
    l.stroke === null ? null : [...drawnFigures(l.stroke, held.drawn), ...(stroke?.over ?? [])];
  const number = l.plane?.edges.find((edge) => edgePart(edge.number) === side)?.number;
  const plane =
    l.plane === null
      ? null
      : planeLaid(l.plane, { ...held, counted, chosen: number, said: says ? chosen : undefined });
  return {
    lengths:
      plane?.over ??
      figure ??
      figuredLaid(l, held, side, lang) ??
      (l.squares === null ? [] : squaresLaid(l.squares, held.joined, halves)),
    side,
    shaded: [
      ...l.pieces
        .filter((piece) => held.picked.includes(piece.number))
        .map((piece) => path("shaded", pathOf(piece.shape, true))),
      ...(plane?.under ?? []),
      ...(stroke?.under ?? []),
    ],
    sticks: sticksLaid(l, held, lifted),
    lifted,
    copies,
    checks: checksLaid(l, held.checked),
    height: copies === null ? l.base : copies.box.y + copies.box.height + SIZES[l.device].top,
  };
}

/**
 * The layout grown, or shrunk back, to the height a state's copies take, and the line of figures a
 * showing lays under them; the same layout where its height is that already, so a state that keeps
 * the line's count lays the panel as it stood.
 */
export function sized(l: Layout, scene: Scene, state: State, showing?: Showing): Layout {
  const laid = stateLaid(l, heldOf(scene, state)).height;
  const height = showing === undefined ? laid : shownLaid(l, laid, showing).height;
  return height === l.height ? l : { ...l, height };
}

/**
 * What the tutor's showing says on the parts under it, each part once: the thing framed and the
 * bands ringed "answer", a stick ringed "shared", each cell of a square shaded, each place a stick
 * goes to or leaves, a side by the length or the number shown on it, a rectangle inside by its
 * lengths, the figure by the steps shown pushed, and a line of a stroke by its number.
 */
function toldLooks(
  told: ShownLaid | undefined,
  {
    plane,
    stroke,
    sheet,
    ring,
    angles,
    regions,
    rounds,
  }: Pick<Layout, "plane" | "stroke" | "sheet" | "ring" | "angles" | "regions" | "rounds">,
  held: Held,
  lang: Language,
): Map<string, string> {
  const w = said(lang);
  const says = new Map<string, string>();
  if (told === undefined) return says;
  for (const { id, kind } of told.marks) says.set(id, kind === "shared" ? w.shared : w.answer);
  for (const cell of told.showing.squares.flat()) says.set(cell, w.inSquare);
  for (const place of told.showing.left) says.set(place, w.leaves);
  for (const place of told.showing.put) says.set(place, w.goes);
  for (const { side, length } of told.showing.lengths) {
    if (plane?.edges[side - 1]?.label.width === 0) continue;
    says.set(edgePart(side), `${w.answer}: ${lengthWords(length, plane?.unit ?? null)}`);
  }
  for (const [i, shorts] of told.showing.shorts.entries()) {
    const side = plane?.within.measures[i];
    if (side !== undefined) says.set(side.id, `${w.answer}: ${shortsLook(shorts, lang)}`);
  }
  if (told.showing.inside !== null) {
    for (const one of plane?.within.inside ?? []) {
      const look = spanLook(insideSpan(one, false, plane?.unit ?? null), lang);
      if (look !== "") says.set(one.id, `${w.answer}: ${look}`);
    }
  }
  if (told.showing.pushed.length > 0) says.set(PLANE_PART, planeLook(told.showing.pushed, lang));
  if (told.showing.area !== null) {
    const { of } = told.showing.area;
    // What the height cuts off is no part of its own: the rectangle it lies in says it.
    for (const [i] of told.showing.area.tops.entries()) {
      says.set(of === "triangle" ? trianglePart(i + 1) : rectanglePart(i + 1), w.answer);
    }
  }
  if (told.showing.worked !== null) {
    const words = [
      ...(sheet === null ? [] : sheetTold(sheet, lang)),
      ...(ring === null ? [] : ringTold(ring, lang)),
      ...(angles === null ? [] : anglesTold(angles, lang)),
      ...(regions === null
        ? []
        : regionsTold(regions, held.worked, told.showing.worked === "next", lang)),
      ...(rounds === null
        ? []
        : roundsTold(rounds, roundsHeld(held, undefined), told.showing.worked === "next", lang)),
    ];
    for (const [id, look] of words) says.set(id, look);
  }
  if (told.showing.squared !== null) says.set(figurePart(1), w.answer);
  for (const figure of told.showing.areas) says.set(figurePart(figure), w.answer);
  for (const point of told.showing.points) says.set(pointPart(point), w.answer);
  if (stroke !== null && told.showing.stroke !== null) {
    const { points, first } = told.showing.stroke;
    for (const { line, order } of linesOf(stroke.lines, points)) {
      says.set(line.id, `${w.answer}: ${orderLook(first + order, lang)}`);
    }
  }
  return says;
}

/**
 * The lengths of a rectangle inside, in words, those the picture gives or those it leaves blank.
 */
const insideSpan = (one: LaidInside, given: boolean, unit: string | null) => {
  const said = (length: LaidLength | undefined) =>
    length === undefined || length.given !== given ? null : lengthWords(length.length, unit);
  return { across: said(one.lengths.across), down: said(one.lengths.down) };
};

/**
 * What the parts within a plane figure show: a side by the number of short ones it is said to be,
 * and, one inside, that it is chosen; the part by the way round it the picture tells; a rectangle by
 * its lengths; a strip of the path by its width; and the figure by the outer rectangle an option reckons with.
 */
function withinLooks(
  plane: LaidPlane | null,
  held: Held,
  chosen: string | undefined,
  lang: Language,
): [string, string][] {
  if (plane === null) return [];
  const { within, unit } = plane;
  const w = said(lang);
  const inner = plane.inner.map((side) => innerPart(side.number));
  return [
    ...within.measures.flatMap(({ id }, i): [string, string][] => {
      const shorts = held.measured[i] ?? null;
      return shorts === null ? [] : [[id, shortsLook(shorts, lang)]];
    }),
    ...(chosen !== undefined && inner.includes(chosen)
      ? [[chosen, w.chosen] as [string, string]]
      : []),
    ...(within.told === null ? [] : [[PART_PART, within.told.lines.join(" ")] as [string, string]]),
    ...within.inside.map((one): [string, string] => [
      one.id,
      spanLook(insideSpan(one, true, unit), lang),
    ]),
    ...(within.path?.strips ?? []).map(({ id }): [string, string] => [
      id,
      lengthWords(within.path?.width as number, unit),
    ]),
    ...(held.outer === null
      ? []
      : [
          [
            PLANE_PART,
            `${w.counted}: ${spanLook(
              {
                across: lengthWords(held.outer.lengths[0], unit),
                down: lengthWords(held.outer.lengths[1], unit),
              },
              lang,
            )}`,
          ] as [string, string],
        ]),
  ];
}

/**
 * What the parts of a figure on squared paper show: each cell that it is whole or a half, a half
 * joined or chosen, the tray how many squares it holds, and the figure how an option takes its halves.
 */
function squaresLooks(
  l: Layout,
  held: Held,
  chosen: string | undefined,
  lang: Language,
): [string, string][] {
  if (l.squares === null) return [];
  const { supposed } = held;
  return [
    ...l.squares.cells.map((cell): [string, string] => [
      cell.id,
      squareLook(cell.of, held.joined.includes(cell.id), chosen === cell.id, lang),
    ]),
    ...(l.squares.tray === null
      ? []
      : [[JOINED_PART, joinedLook(held.joined.length / 2, lang)] as [string, string]]),
    ...(supposed !== null && "halves" in supposed
      ? [[figurePart(1), supposedLook(supposed.halves, lang)] as [string, string]]
      : []),
  ];
}

/**
 * What the parts of a figure to draw show: a line drawn, the point the pencil stands at, and each
 * line of an option's stroke by its number.
 */
function strokeLooks(l: Layout, held: Held, lang: Language): [string, string][] {
  if (l.stroke === null) return [];
  const w = said(lang);
  const { supposed, drawn } = held;
  return [
    ...drawn.lines.map((id): [string, string] => [id, w.drawn]),
    ...(drawn.pencil === null ? [] : [[pointPart(drawn.pencil), w.pencil] as [string, string]]),
    ...(supposed !== null && "stroke" in supposed
      ? linesOf(l.stroke.lines, supposed.stroke).map(({ line, order }): [string, string] => [
          line.id,
          orderLook(order + 1, lang),
        ])
      : []),
  ];
}

/**
 * Every part with what it shows of the state, in the panel's order: the layout's parts, a piece
 * "shaded", a band checked with its square corners and the corner ringed, each side of it by its
 * steps and the side ringed, and a number of the box "chosen"; then the line of copies, how many it
 * keeps, its empty copy and each copy kept, by its pieces. Where the tutor shows the solver's work,
 * each part under it says so too — the answer, a stick shared, a cell of a square shown, a stick's
 * place a move puts it on or takes it from —, and the line of figures shown, last, says each
 * figure by its pieces.
 */
export function shownParts(
  l: Layout,
  held: Held,
  laid: StateLaid,
  lang: Language,
  told?: ShownLaid,
): StagePart[] {
  const w = said(lang);
  const looks = new Map<string, string>([
    ...held.picked.map((piece): [string, string] => [piecePart(piece), w.shaded]),
    ...(l.sticks?.places ?? [])
      .filter((place) => !place.given)
      .map((place): [string, string] => [
        place.name,
        placeLook(held.laid.includes(place.name), lang),
      ]),
    ...(l.text?.symbols ?? []).flatMap((symbol, i): [string, string][] => {
      const at = held.text[i];
      return [
        [symbol.id, symbolLook(at?.reads ?? null, symbol.number !== null, lang)],
        ...symbol.spots.map((spot): [string, string] => [
          spot.part,
          spotLook(
            at?.held.includes(spot.place) ?? false,
            spot.given,
            spot.part === laid.lifted,
            lang,
          ),
        ]),
      ];
    }),
    ...(held.chosen === null ? [] : [[boxPart(held.chosen), w.chosen] as [string, string]]),
    ...(l.plane === null
      ? []
      : [
          [PLANE_PART, planeLook(held.pushed, lang)] as [string, string],
          ...l.plane.edges.map((edge, i): [string, string] => {
            const written = held.written[i] ?? null;
            const unit = l.plane?.unit ?? null;
            const look = edgeLook(
              {
                given: typeof edge.length === "number" ? lengthWords(edge.length, unit) : null,
                asked: edge.length === "?",
                written: written === null ? null : lengthWords(written, unit),
              },
              edge.ticks,
              {
                walked: held.walked.includes(edge.number),
                chosen: laid.side === edgePart(edge.number),
              },
              lang,
            );
            return [edgePart(edge.number), look];
          }),
        ]),
    ...(l.plane?.runs ?? []).map((run): [string, string] => [
      runPart(run.number),
      lengthWords(run.length, l.plane?.unit ?? null),
    ]),
    ...squaresLooks(l, held, laid.side, lang),
    ...strokeLooks(l, held, lang),
    ...held.checked.flatMap((laid): [string, string][] => [
      [bandPart(laid.band), checkedLook(laid, lang)],
      ...laid.sides.map((side, i): [string, string] => {
        const ringed = laid.breaks !== null && "side" in laid.breaks && laid.breaks.side === i + 1;
        return [sidePart(laid.band, i + 1), sideLook(side, ringed, lang)];
      }),
    ]),
  ]);
  const counted = held.supposed !== null && "sides" in held.supposed ? held.supposed.sides : [];
  const more = [
    ...counted.map((id) => [id, w.counted] as const),
    ...withinLooks(l.plane, held, laid.side, lang).filter(([, look]) => look !== ""),
    ...toldLooks(told, l, held, lang),
  ];
  for (const [id, says] of more) {
    const look = looks.get(id);
    looks.set(id, look === undefined || look === "" ? says : `${look}; ${says}`);
  }
  const figures = told?.box ?? null;
  const looked = (parts: readonly PanelPart[]): StagePart[] =>
    parts.map((part) => ({ ...part, look: looks.get(part.id) ?? "" }));
  // A picture that says more of itself by the state joins what a showing says of a part to it.
  const figured = figuredParts(l, held, laid.side, lang).map((part) => {
    const told = looks.get(part.id) ?? "";
    return { ...part, look: [part.look, told].filter((one) => one !== "").join("; ") };
  });
  return [
    ...looked(pictureParts(l, lang)),
    ...figured,
    ...looked(boxParts(l, lang)),
    ...(laid.copies === null
      ? []
      : [
          {
            id: copiesPart,
            label: w.copies,
            look: keptLook(held.kept.length, lang),
            box: laid.copies.box,
          },
          ...laid.copies.places.map((place) => ({
            id: place.id,
            label: place.copy === null ? w.empty : copyLabel(place.copy, lang),
            look: "",
            box: place.box,
          })),
        ]),
    ...(told === undefined || figures === null
      ? []
      : [
          {
            id: SHOWN_PART,
            label: w.shown,
            look: shownLook(told.showing.figures, lang),
            box: figures,
          },
        ]),
  ];
}
