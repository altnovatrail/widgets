// What the learner's touch and keys mean on the panel of dots, with no DOM: a touch that starts and
// ends on the same target is a tap there, and each target plays one move. A piece, anywhere in its
// shape, plays pick, which shades it or lets it go, where the layout lets a finger tap every piece;
// a band, anywhere in its shape, plays check of that band alone, which lays its sides and corners
// in place of any band checked before, or lets it go where it is the one checked, where the layout
// lets a finger tap every band; an empty place of sticks, anywhere in its band, plays lay, where
// the layout lets a finger tap every place, and a place laid says why it is refused; a stick of a
// digit lifts, where the scene plays move and the layout lets a finger tap every place, a tap on it
// again puts it back with no move, and while it is lifted an empty place of its number plays move,
// and where a stick goes across the text one of any digit, or a plus or a minus, whose whole square
// is one target; a side of a plane figure, where the layout lets a finger tap every side, plays
// walk along it till the ladybird has gone all round; is chosen, where the scene plays write and
// the picture does not give its length, a tap on it again lets it go, and a number among the
// options then plays write of that number on the side chosen, or says that a side, or the walk,
// comes first; a side of a figure drawn to scale, or of the part of it the scene names, is chosen
// so by its band or by its number's place, where the scene plays measure, and a number then plays
// measure of it, any other side saying that the part has it not; and, where the scene plays push
// and neither of the two, a step of a staircase plays push of its way, and a long or a tall side
// says that a step is wanted; a side's length takes the tap of its side, and a side inside the
// figure says that it is not on the edge; a half of a square on squared paper is chosen, a tap on
// it again lets it go, and a tap on another half plays join of the two, where one joined, or a
// square that is no half, says so; a thing among the options plays choose, where the scene plays
// it; the empty copy plays keep, and a copy kept plays drop, which lets it go; a point of a figure
// to draw, by a square about it, plays draw, where the squares of all of them hold a finger; on a picture of
// angles a stretch of a line plays prolong or tick, and an angle is chosen, by its arc or its number,
// for the angle it is carried to or the number that is written on it, which says that an angle comes
// first; on a picture of areas a place of a tip's line plays slide, and a point, or a piece, is chosen for
// the one it is joined to by a line, or its area passed on to. A point of any other drawing, a stretch
// of a line, a band's side, a stick the scene gives, a cell, the row of options and the line of
// copies take no tap: they are the pen's, and so are a sign's sticks and a text's empty places but
// those of the number of the stick lifted. The arrows move a cursor along the targets in the
// panel's order, top to bottom — the pieces, the bands, the empty places or the text's places, the
// sides, the box, the copies —, and Enter or Space taps there. What the panel says after a tap is
// the part it acted on as it stands, or, where the rules refuse the move, why.

import { anglePart } from "../../kinds/dots/angles.js";
import { bulgePart, hollowPart } from "../../kinds/dots/arcs.js";
import { bandPart } from "../../kinds/dots/bands.js";
import { copiesPart, copyPart, newCopyPart } from "../../kinds/dots/copies.js";
import type { Layout as Lying } from "../../kinds/dots/digits.js";
import { type Move, type Scene, walkFirst } from "../../kinds/dots/kind.js";
import { inside, pointPart, stretchPart } from "../../kinds/dots/pieces.js";
import { edgePart, innerPart, PLANE_PART } from "../../kinds/dots/plane.js";
import { areaPart } from "../../kinds/dots/regions.js";
import { turnedOf } from "../../kinds/dots/rounds.js";
import { boxPart, piecePart } from "../../kinds/dots/scene.js";
import { APART_BUTTON, cutPart, SHEET_PART } from "../../kinds/dots/sheet.js";
import { figurePart, JOINED_PART } from "../../kinds/dots/squares.js";
import type { Supposed } from "../../kinds/dots/suppose.js";
import { HEIGHT_BUTTON, HEIGHT_PART, rectanglePart, topPart } from "../../kinds/dots/triangle.js";
import type { Box, Point } from "../frame.js";
import { cursorSaid, inBox, type StagePart, tappedOn } from "../panel.js";
import { anglesTargets } from "./anglesShown.js";
import type { CopiesLaid } from "./copies.js";
import type { Layout } from "./layout.js";
import { isSpare, type LaidEdge, type LaidPlane } from "./plane.js";
import { regionsTargets } from "./regionsShown.js";
import type { LaidRing } from "./ring.js";
import { roundsReasons, roundsTargets } from "./rounds.js";
import type { RoundsHeld } from "./roundsForm.js";
import type { LaidSquares } from "./squares.js";
import { textTargets } from "./symbols.js";
import { type Language, refusal } from "./text.js";

/**
 * What a tap lands on: its part, the box the keys' cursor and the tests take it by — a piece's or
 * a band's largest upright square, a place's band's box, a number's cell, a copy's place —, a
 * piece's or a band's shape, or a place's or a side's band, which a touch lands in, the room of a
 * side's length, which it lands in as well, and the move it plays, or
 * the stick of a text it lifts or puts back or the side of a plane figure it chooses or lets go,
 * which is no move, or why it acts on nothing yet, as the rules' refusal is said.
 */
export interface Target {
  readonly id: string;
  readonly box: Box;
  readonly shape?: readonly Point[];
  readonly also?: Box;
  readonly move?: Move;
  readonly lift?: string;
  readonly refused?: string;
}

/**
 * What a tap may land on, in the keys' order: the pieces, where the layout lets a finger tap them;
 * the bands, where it lets a finger tap them; the empty places of sticks, laid or not, top to
 * bottom and left to right, where it lets a finger tap them; the sticks of a text's digits and,
 * while one is lifted, the empty places of its number, symbol by symbol, where it lets a finger tap
 * them; the sides of a plane figure, as sideTargets says; the squares of a figure on squared paper,
 * as squareTargets says; the points of a figure to draw, where it lets a finger tap them; the
 * button that draws a sheet's parts apart; the places a triangle's top slides to and the button that
 * draws its height; the points of a ring, as pointTargets says; the angles and the sides of a
 * picture of angles, as anglesTargets says; what regionsTargets says of a picture of areas, and
 * roundsTargets of half circles; the things among the options, where the scene plays choose or, by
 * those sides and angles, write, measure or fill; and the places of the line of copies, the empty
 * copy first. A text's targets read where its sticks lie at the state; a figure's, the sides
 * walked, the halves joined or the stretches led on, and the things' write, the side chosen.
 */
export function targets(
  scene: Scene,
  l: Layout,
  copies: CopiesLaid | null,
  lying: Lying = [],
  lifted?: string,
  walked: readonly number[] = [],
  joined: readonly string[] = [],
  led: readonly string[] = [],
  turned: RoundsHeld["turned"] = turnedOf(scene.rounds, scene.plays, scene.box, {}),
): readonly Target[] {
  return [
    ...(l.picks
      ? l.pieces.map((piece) => ({
          id: piecePart(piece.number),
          box: piece.square,
          shape: piece.shape,
          move: { pick: piece.number },
        }))
      : []),
    ...(l.checks
      ? (l.lattice?.bands ?? []).map((b) => ({
          id: bandPart(b.id),
          box: b.square,
          shape: b.corners,
          move: { check: [b.id] },
        }))
      : []),
    // A place laid stays a target, so a tap there says why no stick is laid twice.
    ...(l.lays
      ? (l.sticks?.places ?? [])
          .filter((place) => !place.given)
          .map((place) => ({
            id: place.name,
            box: place.box,
            shape: place.band,
            move: { lay: place.name },
          }))
      : []),
    ...(l.moves ? textTargets(scene, l.text, lying, lifted) : []),
    ...(l.plane === null ? [] : sideTargets(scene, l.plane, walked)),
    ...(l.squares?.joins === true ? squareTargets(l.squares, joined, lifted) : []),
    // Every point stays a target, so a tap where the pencil cannot go says why.
    ...(l.stroke?.draws === true
      ? l.stroke.nodes.map((node) => ({
          id: pointPart(node.name),
          box: node.target,
          move: { draw: node.name },
        }))
      : []),
    ...buttonTargets(l),
    ...(l.ring?.links === true ? pointTargets(l.ring, lifted) : []),
    ...(l.angles === null ? [] : anglesTargets(l.angles, led, lifted)),
    ...(l.regions === null ? [] : regionsTargets(l.regions, lifted)),
    ...(l.rounds === null
      ? []
      : roundsTargets(l.rounds, { turned, supposed: null, chosen: lifted }, l.items)),
    ...(scene.plays.has("choose")
      ? l.items
          .filter((item) => !ofSide(scene, item.thing))
          .map((item) => ({
            id: boxPart(item.thing),
            box: item.box,
            move: { choose: item.thing },
          }))
      : []),
    ...(l.plane?.taps.has("write") === true
      ? l.items.map((item) => writeTarget(item, lifted, walkFirst(scene, walked)))
      : []),
    ...(l.plane?.taps.has("measure") === true
      ? l.items
          .filter((item) => scene.sideNumbers === null || ofSide(scene, item.thing))
          .map((item) => measureTarget(item, lifted))
      : []),
    ...(l.angles?.taps.has("fill") === true ? l.items.map((item) => fillTarget(item, lifted)) : []),
    ...(copies?.places ?? []).map((place) => ({
      id: place.id,
      box: place.box,
      move: place.copy === null ? { keep: {} } : { drop: place.copy },
    })),
  ];
}

/** Whether a thing of the row is a number the scene lists for the sides, beside those that answer. */
const ofSide = (scene: Scene, thing: number | string): boolean =>
  scene.sideNumbers?.includes(thing as number) === true;

/** The buttons a panel lays, and the places a triangle's top slides to, but where it hides them. */
const buttonTargets = ({ sheet, triangles }: Layout): Target[] => [
  ...(sheet?.button ? [{ id: APART_BUTTON, box: sheet.button.box, move: { apart: {} } }] : []),
  // The place the top stands at stays a target, so a tap there says so.
  ...(triangles?.places ?? []).flatMap(({ at, target }) =>
    target === null ? [] : [{ id: topPart(at), box: target, move: { slide: at } }],
  ),
  ...(triangles?.button
    ? [{ id: HEIGHT_BUTTON, box: triangles.button.box, move: { height: {} } }]
    : []),
];

/**
 * The points of a ring a finger taps: one chosen for the next tap, or let go, or, beside one chosen,
 * joined to it by a line, or parted from it where one lies.
 */
const pointTargets = (ring: LaidRing, chosen: string | undefined): Target[] =>
  ring.points.map(({ name, target: box }): Target => {
    const id = pointPart(name);
    if (chosen === undefined || chosen === id) return { id, box, lift: id };
    const [from, to] = [chosen.slice("point:".length), name];
    return { id, box, move: { link: [from, to] } };
  });

/** The number of the side a part names, `side-2`; undefined for any other part. */
const sideOf = (part: string | undefined): number | undefined =>
  part?.startsWith("side-") === true ? Number(part.slice("side-".length)) : undefined;

/**
 * The squares of a figure on squared paper a finger taps, each by its whole cell: a half chosen for
 * the next tap, or let go, or, beside one chosen, joined to it; a half joined already and a square
 * that is no half, each saying so. A cell the figure leaves out takes no tap.
 */
function squareTargets(
  squares: LaidSquares,
  joined: readonly string[],
  chosen: string | undefined,
): readonly Target[] {
  return squares.cells
    .filter((cell) => cell.of !== "none")
    .map(({ id, of, box }): Target => {
      if (of !== "half") return { id, box, refused: "no-half" };
      if (joined.includes(id)) return { id, box, refused: "joined" };
      return chosen === undefined || chosen === id
        ? { id, box, lift: id }
        : { id, box, move: { join: [chosen, id] } };
    });
}

/**
 * The sides of a plane figure a finger taps, each by its band and the room of its length: every one
 * where the scene plays walk, until the ladybird has gone all round, and after that too where no
 * length is written, so that a tap says why she goes no further; then, or where the scene plays no
 * walk, the sides the picture leaves to the learner, chosen for a length, with the sides given
 * among them after a walk, whose taps say so; or, of a staircase, every side, its steps pushed and
 * its long and tall sides saying that a step is wanted. A side inside the figure comes after those
 * of the edge, its tap saying that it is not one of them.
 */
function sideTargets(scene: Scene, plane: LaidPlane, walked: readonly number[]): readonly Target[] {
  const { taps } = plane;
  if (taps.has("measure")) return measuredTargets(scene, plane);
  const target = (edge: LaidEdge, does: Pick<Target, "move" | "lift" | "refused">): Target => ({
    id: edgePart(edge.number),
    box: edge.box,
    shape: edge.band,
    // Nothing stands in the room of a length that may go unwritten, which may lie inside the figure.
    ...(edge.label.width > 0 && !isSpare(scene, edge) ? { also: edge.label } : {}),
    ...does,
  });
  const inner = plane.inner.map(
    ({ number, box, band: shape }): Target => ({
      id: innerPart(number),
      box,
      shape,
      refused: "inside",
    }),
  );
  if (taps.has("walk") && (walkFirst(scene, walked) || !taps.has("write"))) {
    return [...plane.edges.map((edge) => target(edge, { move: { walk: edge.number } })), ...inner];
  }
  if (taps.has("write")) {
    const edges = plane.edges.flatMap((edge) => {
      if (typeof edge.length !== "number") {
        return [target(edge, { lift: edgePart(edge.number) })];
      }
      return taps.has("walk") ? [target(edge, { refused: "given" })] : [];
    });
    return [...edges, ...inner];
  }
  if (!taps.has("push")) return [];
  return plane.edges.map((edge) =>
    target(edge, edge.step === null ? { refused: "no-step" } : { move: { push: edge.step } }),
  );
}

/**
 * The sides of a figure a learner says by the short ones, each by its number's place and its band,
 * chosen for a number, those round the part first, as a short band of another side may cross their
 * places; then every other side, its tap saying that the part has it not, or, where the scene names
 * no part, that it is inside.
 */
function measuredTargets(scene: Scene, plane: LaidPlane): readonly Target[] {
  const { measures } = plane.within;
  const sides = [
    ...plane.edges.map((edge) => ({ ...edge, id: edgePart(edge.number) })),
    ...plane.inner.map((side) => ({ ...side, id: innerPart(side.number) })),
  ];
  const refused = scene.plane?.part ? "not-in-part" : "inside";
  return [
    ...measures.map(({ id, box }) => {
      const side = sides.find((one) => one.id === id) as (typeof sides)[number];
      return { id, box, shape: side.band, also: box, lift: id };
    }),
    ...sides
      .filter(({ id }) => !measures.some((one) => one.id === id))
      .map(({ id, box, band: shape }) => ({ id, box, shape, refused })),
  ];
}

/**
 * A number among the options that says the side chosen by the short ones, or says that a side comes
 * first.
 */
function measureTarget(
  item: { readonly thing: number | string; readonly box: Box },
  side: string | undefined,
): Target {
  const at = { id: boxPart(item.thing), box: item.box };
  return side === undefined
    ? { ...at, refused: "side-first" }
    : { ...at, move: { measure: { side, shorts: item.thing as number } } };
}

/** A number among the options that is written on the angle chosen, or says that an angle comes first. */
function fillTarget(
  item: { readonly thing: number | string; readonly box: Box },
  angle: string | undefined,
): Target {
  const at = { id: boxPart(item.thing), box: item.box };
  return angle === undefined
    ? { ...at, refused: "corner-first" }
    : {
        ...at,
        move: { fill: { at: angle.slice("angle:".length), degrees: item.thing as number } },
      };
}

/**
 * A number among the options that writes its length on the side chosen, or says what comes first:
 * the walk all round, where the scene waits for it, or a side.
 */
function writeTarget(
  item: { readonly thing: number | string; readonly box: Box },
  lifted: string | undefined,
  waits: boolean,
): Target {
  const side = sideOf(lifted);
  const id = boxPart(item.thing);
  if (waits) return { id, box: item.box, refused: "walk-first" };
  return side === undefined
    ? { id, box: item.box, refused: "no-side" }
    : { id, box: item.box, move: { write: { side, length: item.thing as number } } };
}

/**
 * Whether a point of the stage lies on a target: within a piece's or a band's shape, or a side's
 * band or the room of its length, or within the box of any other.
 */
export const holds = (target: Target, p: Point): boolean =>
  target.shape === undefined
    ? inBox(p, target.box)
    : inside(p, target.shape) || (target.also !== undefined && inBox(p, target.also));

/** The target under a point of the stage, if any. */
export const hit = (list: readonly Target[], p: Point): Target | undefined =>
  list.find((target) => holds(target, p));

/** The target a touch pressed at one point of the stage and lifted at another taps; none off one. */
export const tap = (list: readonly Target[], from: Point, to: Point): Target | undefined =>
  tappedOn(list, from, to, holds);

/** The part of a side of a picture of angles, by its two points. */
const sidePart = (side: string): string => stretchPart(side[0] as string, side[1] as string);

/** The parts a move acts on, by their IDs: a lesson's next tap marks them. */
export function movedParts(stage: { readonly move: Move }): readonly string[] {
  const { move } = stage;
  if ("pick" in move) return [piecePart(move.pick)];
  if ("choose" in move) return [boxPart(move.choose)];
  if ("keep" in move) return [newCopyPart];
  if ("check" in move) return move.check.map(bandPart);
  if ("lay" in move) return [move.lay];
  if ("move" in move) return [move.move.from, move.move.to];
  if ("walk" in move) return [edgePart(move.walk)];
  if ("write" in move) return [edgePart(move.write.side), boxPart(move.write.length)];
  if ("measure" in move) return [move.measure.side, boxPart(move.measure.shorts)];
  if ("push" in move) return [PLANE_PART];
  if ("join" in move) return move.join;
  if ("draw" in move) return [pointPart(move.draw)];
  if ("apart" in move) return [APART_BUTTON];
  if ("height" in move) return [HEIGHT_BUTTON];
  if ("slide" in move) return [topPart(move.slide)];
  if ("link" in move) return move.link.map(pointPart);
  if ("prolong" in move) return [sidePart(move.prolong)];
  if ("tick" in move) return [sidePart(move.tick)];
  if ("carry" in move) return [anglePart(move.carry.from), anglePart(move.carry.to)];
  if ("fill" in move) return [anglePart(move.fill.at), boxPart(move.fill.degrees)];
  if ("pass" in move) return [areaPart(move.pass.from), areaPart(move.pass.to)];
  if ("fit" in move) return [bulgePart(move.fit.bulge), hollowPart(move.fit.hollow)];
  if ("back" in move) return [bulgePart(move.back)];
  if ("shift" in move) return [move.shift.dot];
  if ("arc" in move) return [move.arc.at, boxPart(move.arc.pi)];
  if ("suppose" in move) return supposedParts(move.suppose);
  return "drop" in move ? [copyPart(move.drop)] : [];
}

/**
 * The parts an option's reading is of: the sides it counts, the figure whose outer rectangle or
 * halves it takes, each stick's places, the points the stroke passes or the lines join, the cut whose
 * length it says or the rectangle whose area, the angle it lays others in or the sides it takes for
 * equal, or the figures whose areas it adds and takes away, the half circles it counts, or the
 * sides of a line whose half circles it takes a length for.
 */
function supposedParts(supposed: Supposed): readonly string[] {
  if ("sides" in supposed) return supposed.sides;
  if ("outer" in supposed) return [PLANE_PART];
  if ("halves" in supposed) return [figurePart(1)];
  if ("stroke" in supposed) return [...new Set(supposed.stroke)].map(pointPart);
  if ("links" in supposed) return [...new Set(supposed.links.flat())].map(pointPart);
  if ("cut" in supposed) return [cutPart(1)];
  if ("area" in supposed) return [rectanglePart(1)];
  if ("laid" in supposed) return [anglePart(supposed.laid.in)];
  if ("equal" in supposed) return supposed.equal.map(sidePart);
  if ("areas" in supposed) {
    return [...supposed.areas.add, ...(supposed.areas.less ?? [])].map(areaPart);
  }
  if ("counted" in supposed) {
    const { bulges, hollows } = supposed.counted;
    return [...bulges.map(bulgePart), ...hollows.map(hollowPart)];
  }
  if ("taken" in supposed) {
    return Object.entries(supposed.taken).flatMap(([side, lengths]) =>
      lengths.map((_, i) => `${side}-${i + 1}`),
    );
  }
  return supposed.sticks.flatMap((stick) =>
    "from" in stick ? [stick.from, stick.to] : [stick.to],
  );
}

/**
 * What the panel says after a tap: why, where the rules refused its move; else the part it acted
 * on as it stands now, by its label and its look — a piece shaded or let go, a band checked, a
 * number chosen, a stick lifted —, or, for a copy kept or let go, the line of copies and how many
 * it keeps, or, for a stick moved, the symbol it was put on and what that reads as.
 */
export function tapSaid(
  target: Target,
  parts: readonly Pick<StagePart, "id" | "label" | "look">[],
  refused: string | undefined,
  lang: Language,
): string {
  if (refused !== undefined) return refusal(refused, lang);
  return saidOf(target)
    .map((id) => cursorSaid(parts.find((part) => part.id === id)))
    .join("; ");
}

/** The symbol a place of a text is of, by its part: `s1` of `s1:top`. */
const symbolOf = (place: string): string => place.slice(0, place.indexOf(":"));

/**
 * The parts whose words follow a tap: the line of copies; the symbol a stick was moved to, and the
 * one it was lifted from where that is another digit of its number; the side a length was written
 * on, or a number; the figure whose steps were pushed; the tray of the squares made; the sheet whose
 * parts were drawn apart, the height drawn and the two points joined; the angle carried and the one it
 * was carried to, or the one a number was written on; the two pieces an area was passed between;
 * the bulge moved or taken back, the dividing point moved, or the half circle a length was written
 * on; or the part tapped.
 */
function saidOf(target: Target): string[] {
  const { move } = target;
  if (move === undefined) return [target.id];
  if ("keep" in move || "drop" in move) return [copiesPart];
  if ("write" in move) return [edgePart(move.write.side)];
  if ("measure" in move) return [move.measure.side];
  if ("push" in move) return [PLANE_PART];
  if ("join" in move) return [JOINED_PART];
  if ("apart" in move) return [SHEET_PART];
  if ("height" in move) return [HEIGHT_PART];
  if ("link" in move) return move.link.map(pointPart);
  if ("carry" in move) return [anglePart(move.carry.from), anglePart(move.carry.to)];
  if ("fill" in move) return [anglePart(move.fill.at)];
  if ("pass" in move) return [areaPart(move.pass.from), areaPart(move.pass.to)];
  if ("fit" in move) return [bulgePart(move.fit.bulge)];
  if ("back" in move) return [bulgePart(move.back)];
  if ("shift" in move) return [move.shift.dot];
  if ("arc" in move) return [move.arc.at];
  if (!("move" in move)) return [target.id];
  const [to, from] = [symbolOf(move.move.to), symbolOf(move.move.from)];
  return from === to ? [to] : [to, from];
}

/** Whether a tap moves a stick across the text, where a sign may refuse it. */
export const crossed = (l: Pick<Layout, "moves" | "text"> | undefined): boolean =>
  l?.moves === true && l.text?.across === true;

/**
 * The words a tap on a scene may bring to the line under the panel, by what the scene plays and what
 * the layout lets a finger tap at its width, whatever the state.
 */
export function refusalWords(
  scene: Scene,
  l:
    | Pick<
        Layout,
        | "lays"
        | "plane"
        | "moves"
        | "text"
        | "squares"
        | "stroke"
        | "triangles"
        | "angles"
        | "regions"
        | "rounds"
      >
    | undefined,
  lang: Language,
): readonly string[] {
  const taps = l?.plane?.taps;
  const [walk, write] = [taps?.has("walk") === true, taps?.has("write") === true];
  const others = scene.plane?.part ? "not-in-part" : l?.plane?.inner.length ? "inside" : undefined;
  const reasons = [
    ...(scene.plays.has("keep") ? ["none-picked", "kept"] : []),
    ...(l?.lays === true ? ["taken"] : []),
    ...(walk ? ["not-next", write ? "walk-first" : "walked-round"] : []),
    ...(write ? ["no-side"] : []),
    ...(walk && write ? ["given"] : []),
    ...(taps?.has("measure") === true ? ["side-first", ...(others ? [others] : [])] : []),
    ...(taps?.has("push") === true ? ["no-step"] : []),
    ...((walk || write) && l?.plane?.inner.length ? ["inside"] : []),
    ...(l?.squares?.joins === true ? ["no-half", "joined"] : []),
    ...(l?.stroke?.draws === true ? ["here", "no-line", "drawn", "whole"] : []),
    ...(crossed(l) ? ["last-stick", "equals-stays"] : []),
    ...(l?.triangles?.places.length ? ["there"] : []),
    ...(l?.angles?.taps.has("prolong") === true ? ["nothing-ahead", "led"] : []),
    ...(l?.angles?.taps.has("carry") === true ? ["no-angle", "not-equal", "known"] : []),
    ...(l?.angles?.taps.has("fill") === true ? ["corner-first", "known"] : []),
    ...(l?.regions?.taps.has("slide") === true ? ["there"] : []),
    ...(l?.regions?.taps.has("link") === true ? ["line-there"] : []),
    ...(l?.regions?.taps.has("link") === true && scene.regions?.shares ? ["crosses"] : []),
    ...(l?.regions?.taps.has("pass") === true ? ["no-base", "no-area", "has-area"] : []),
    ...roundsReasons(l?.rounds),
  ];
  return reasons.length === 0
    ? []
    : [...reasons, "not-a-move"].map((reason) => refusal(reason, lang));
}
