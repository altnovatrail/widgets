// What a state shows on the panel of dots, worked out with no DOM and moving no part of the
// drawing: the pieces shaded, each its shape filled under the lines; the line of copies kept, with
// the height the panel then asks, and the layout grown to it; what the bands checked lay; and
// every part with what it shows — a piece shaded, the number among the options chosen, how many copies
// are kept, a band checked and its sides' steps, an empty place and the stick laid there —; on a
// lattice of sticks, a stick on each place laid, the others dashed, and the tally's numbers; on a
// text, a stick on each place that holds one, the stick the learner lifted and the empty places of
// its number dashed, and each symbol by what it reads as; on a plane figure, the sides walked and
// the ladybird, the lengths the learner wrote, the side chosen to write on and the steps pushed out,
// and each side by its length; on squared paper, the halves joined and the squares they make; how an
// option of a fork reads the picture, the sides it counts, the squares it numbers or the sticks it
// moves; and,
// while the tutor shows the solver's work,
// what that showing tells of it: the figures shown, the answer framed or ringed, the sticks
// shared, the squares shaded and the places a move puts a stick on or takes it from.

import { bandPart, type Laid, sidePart } from "../../kinds/dots/bands.js";
import { type Copy, copiesPart } from "../../kinds/dots/copies.js";
import { type Digits, readsAs } from "../../kinds/dots/digits.js";
import {
  checks,
  chosenOf,
  joinedOf,
  keptOf,
  laidPlaces,
  pickedOf,
  pushedOf,
  type Scene,
  type State,
  supposedOf,
  symbolsAt,
  tallyAt,
  walkedOf,
  writtenOf,
} from "../../kinds/dots/kind.js";
import { edgePart, PLANE_PART, runPart, type Way } from "../../kinds/dots/plane.js";
import { boxPart, piecePart } from "../../kinds/dots/scene.js";
import { figurePart, JOINED_PART } from "../../kinds/dots/squares.js";
import type { Tallied } from "../../kinds/dots/sticks.js";
import { type Supposed, supposedSticks } from "../../kinds/dots/suppose.js";
import { type Drawn, path } from "../line/shapes.js";
import type { StagePart } from "../panel.js";
import { type ChecksLaid, checksLaid } from "./checked.js";
import { type CopiesLaid, copiesLaid } from "./copies.js";
import { type Layout, panelParts, pathOf, SIZES } from "./layout.js";
import { type LaidPlane, lengthWords, planeLaid } from "./plane.js";
import { SHOWN_PART, type Showing, type ShownLaid, shownLaid } from "./shown.js";
import { squaresLaid } from "./squares.js";
import { placeFigures, tallyWords } from "./sticks.js";
import { textFigures } from "./symbols.js";
import {
  checkedLook,
  copyLabel,
  edgeLook,
  joinedLook,
  keptLook,
  type Language,
  placeLook,
  planeLook,
  said,
  shownLook,
  sideLook,
  spotLook,
  squareLook,
  supposedLook,
  symbolLook,
} from "./text.js";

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
  /** The halves of squares joined, by their cells. */
  readonly joined: readonly string[];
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
  joined: joinedOf(scene, state),
  supposed: supposedOf(scene, state),
});

/**
 * What the panel lays of a state under the tutor's showing: an option's reading is let go while one
 * stands, as two counts on one square, or two lots of sticks moved, read as neither.
 */
export const heldUnder = (scene: Scene, state: State, showing: Showing | undefined): Held =>
  heldOf(scene, showing === undefined ? state : { ...state, supposed: null });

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
   * the squares made and an option's count.
   */
  readonly lengths: readonly Drawn[];
  /**
   * The side of a plane figure the learner chose to write a length on next, or the half of a square
   * chosen to be joined; none while undefined.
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
 * narrowed under one shows none it cannot act on.
 */
export function stateLaid(l: Layout, held: Held, chosen?: string): StateLaid {
  const copies = copiesLaid(l, held.kept);
  const lifted = l.moves ? chosen : undefined;
  const side =
    l.plane?.taps.has("write") === true || l.squares?.joins === true ? chosen : undefined;
  const { supposed } = held;
  const counted = supposed !== null && "sides" in supposed ? supposed.sides : [];
  const halves = supposed !== null && "halves" in supposed ? supposed.halves : null;
  const number = l.plane?.edges.find((edge) => edgePart(edge.number) === side)?.number;
  const plane = l.plane === null ? null : planeLaid(l.plane, { ...held, counted, chosen: number });
  return {
    lengths: plane?.over ?? (l.squares === null ? [] : squaresLaid(l.squares, held.joined, halves)),
    side,
    shaded: [
      ...l.pieces
        .filter((piece) => held.picked.includes(piece.number))
        .map((piece) => path("shaded", pathOf(piece.shape, true))),
      ...(plane?.under ?? []),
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
 * goes to or leaves, a side by the length shown on it, and the figure by the steps shown pushed.
 */
function toldLooks(
  told: ShownLaid | undefined,
  plane: LaidPlane | null,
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
  if (told.showing.pushed.length > 0) says.set(PLANE_PART, planeLook(told.showing.pushed, lang));
  if (told.showing.squared !== null) says.set(figurePart(1), w.answer);
  for (const figure of told.showing.areas) says.set(figurePart(figure), w.answer);
  return says;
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
    ...toldLooks(told, l.plane, lang),
  ];
  for (const [id, says] of more) {
    const look = looks.get(id);
    looks.set(id, look === undefined || look === "" ? says : `${look}; ${says}`);
  }
  const figures = told?.box ?? null;
  return [
    ...panelParts(l, lang).map((part) => ({ ...part, look: looks.get(part.id) ?? "" })),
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
