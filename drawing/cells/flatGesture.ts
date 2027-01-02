// What the learner's touch and keys mean on the flat panel of cells, worked out with no DOM: a tap
// that starts and ends on the same target is a tap there. A tap on a cell that holds a thing
// chooses it, where the scene plays choose, and on the cell chosen lets it go, as the rules have
// it. Where the scene steps a piece and plays no choose, a tap on a cell is the piece's step there,
// and the rules say why where it cannot go. A tap on the row of an option chooses the option, and
// on the one chosen lets it go. On a strip to fill, a tap on an arrow the learner writes chooses
// that arrow, and on the one chosen lets it go; a tap on an arrow among the options then puts that arrow
// there, the move fill, and with no arrow chosen plays nothing and says what to tap first. A tap on
// ▶ does the next arrow, and where it has none the rules say why. On a square to fill a tap on a
// cell the sheet leaves empty chooses it, and on the one chosen lets it go; a tap on a thing of
// the row of options then puts that thing there, the move fill, and with no cell chosen plays nothing and
// says what to tap first. On a board of pieces a tap on a piece chooses it, on the one chosen
// turns it, and a tap on a cell lays it there or lifts the figure that covers the cell, as
// flatPieces.ts reads them. Where the scene allows a cut, a tap near a side between two cells cuts
// it, and the rules say why where they refuse it; a tap on the copy of an option's cut, or on the
// picture of an option, chooses the option, where the options take a tap. A tap on ⟳ turns the card a quarter the way clock
// hands go, and a tap on the mirror shows the card as the mirror does. A tap near a line the paper
// folds along folds its narrower part over, a tap on a cell of the paper punches it, and on paper
// that opens fold by fold a tap on its button opens the last fold, and one on the arrow beside it
// takes the learner's last move back; paper only shown takes no tap. A tap on
// a leaf of a pile, the one on top where it lands, by the leaf's shape and not its box, chooses
// it, lifts it off, into the row where there is one, or puts it in the row, as the scene asks; on
// the place of the row filled last it takes the leaf back; on "It cannot be told" it chooses that. A tap on a clear card lays it. A cell no
// move acts on, an arrow the scene gives, a frame of the strip and a frame of a sum take no tap:
// they are the pen's to mark. The arrows of the keyboard move a cursor along the targets, in
// order, and Enter or Space taps there. The marks round the arrow, the cell or the piece chosen and
// the cursor's part are worked out here too.
import { toFill } from "../../kinds/cells/fill.js";
import type { Move, Scene } from "../../kinds/cells/kind.js";
import { OPTION, optionPart } from "../../kinds/cells/options.js";
import { MIRROR_PART, TURN_PART, UNDO_PART, UNFOLD_PART } from "../../kinds/cells/parts.js";
import { cellName, type State } from "../../kinds/cells/sheet.js";
import type { Arrow } from "../../kinds/cells/strip.js";
import type { Box, Point } from "../frame.js";
import { inBox, tappedOn } from "../panel.js";
import type { Mark } from "../solver.js";
import type { PictureTarget } from "./alonePicture.js";
import { type FlatLayout, RING } from "./flat.js";
import { mirrorMove, turnMove } from "./flatCard.js";
import { sidesAt } from "./flatCuts.js";
import { type FactorsTarget, factorsTargets, gatherInto, treeOf } from "./flatFactors.js";
import { pathOptionsOf, stepOf } from "./flatFigure.js";
import { linesTargets } from "./flatLines.js";
import { overlayOf, overlayTargets } from "./flatOverlay.js";
import {
  foldTapped,
  linesAt,
  onlyShown,
  paperAt,
  punchable,
  punchTapped,
  slantTaps,
  unfoldMove,
  unfolds,
} from "./flatPaper.js";
import { chosenRing, type Held, type PiecesAt, pieceTapped, placeTapped } from "./flatPieces.js";
import { pileOf, pileTargets } from "./flatPile.js";
import { inShape } from "./flatSight.js";
import { boxThingPart, fillOf } from "./flatSquare.js";
import { arrowPart, boxArrowPart, PLAY_PART, stripOf } from "./flatStrip.js";
import type { TapSaid } from "./text.js";

/** What a target of the tree holds beside its part and its box. */
type Unboxed<T> = T extends unknown ? Omit<T, "id" | "box"> : never;

/**
 * What a tap lands on, by its part: a side a cut may part, by its name, a cell that holds a thing,
 * a leaf of a tree of factors to put in a tray, and the tray, a cell the piece may step to, a cell of a square to fill, by its name, a thing among the options, by
 * its ID, an arrow of the strip the learner writes, by its item's place from
 * 1, ▶, an arrow among the options, the row of an option, by the option's ID, a cell of a board that
 * pieces are laid on, by its index, a piece, by its place among the pieces, or a part whose move
 * the target holds — ⟳ and the mirror of the card, a line the paper folds along, a cell of the
 * paper, the button that opens a fold, a leaf of a pile, a place of its row, "It cannot be told", a clear card —,
 * or the arrow that takes the last move back, by the shell and no move of the kind. A leaf and a
 * slanting line are tapped within their shape, a convex polygon within its box.
 */
export type Target = {
  readonly id: string;
  readonly box: Box;
  readonly shape?: readonly Point[];
} & (
  | { readonly side: string }
  | { readonly cell: string }
  | { readonly step: string }
  | { readonly blank: string }
  | { readonly put: string }
  | { readonly place: number }
  | { readonly piece: number }
  | { readonly option: string }
  | { readonly arrow: number }
  | { readonly play: true }
  | { readonly boxed: Arrow }
  | Unboxed<FactorsTarget>
  | Unboxed<PictureTarget>
  | { readonly back: true }
);

/**
 * What a tap may land on at a state, in the keys' order, which is the order they lie in: the sides
 * a cut may part, where the scene allows a cut, and the lines the paper folds along, first, so that
 * a tap near a side or a line acts on it whatever the cell under it does; the cells that hold a
 * thing, in reading order, where the scene plays choose, or, where it steps a piece and plays no
 * choose, every cell but a hole, as where pieces are laid on it, or each cell of the paper while it
 * is folded; where it fills a square and steps no piece, each cell the sheet leaves empty; the
 * mirror and ⟳ of the card; the things among the options; then, where it plays a strip, the arrows the learner
 * writes, ▶, and the arrows among the options, ▶ never on a strip only shown; then the rows of the
 * options, the copies of their cuts or their pictures, where the options take a tap; then the pieces, each by its slot and its
 * letter. With no state the paper takes no tap. A thing of the row of options, an option or a piece a
 * lesson's step hides takes none.
 */
export function targets(
  scene: Scene,
  l: FlatLayout,
  state?: State,
  held?: Held,
): readonly Target[] {
  const { sheet } = scene;
  if (l.picture !== null) return l.picture.targets(state);
  const tree = treeOf(scene);
  if (tree !== undefined && l.factors !== null) {
    return factorsTargets(scene, tree, l.factors, state, held?.tree);
  }
  if (l.lines !== null) return linesTargets(l.lines);
  const chooses = scene.operations.some(({ op }) => op.name === "choose");
  const filled = chooses ? [...(sheet.holds?.keys() ?? [])].sort((a, b) => a - b) : [];
  const chosen = filled.flatMap((at): Target[] => {
    const box = l.cells[at];
    const cell = cellName(sheet, at);
    return box === undefined ? [] : [{ id: cell, box, cell }];
  });
  // A cell's tap is one move: the choice of its thing where the scene plays choose, else the step.
  const stepped =
    chooses || stepOf(scene) === undefined
      ? []
      : l.cells.flatMap((box, at): Target[] => {
          const step = cellName(sheet, at);
          return sheet.holes.has(at) ? [] : [{ id: step, box, step }];
        });
  // A cell's tap is the next step of the finger's way, which the kind allows beside no choice or step.
  const walked =
    pathOptionsOf(scene) === undefined
      ? []
      : l.cells.flatMap((box, at): Target[] => {
          const to = cellName(sheet, at);
          return sheet.holes.has(at) ? [] : [{ id: to, box, plays: { path: { to } } }];
        });
  // A cell of a square to fill is chosen by a tap, where the piece's step does not take the tap.
  const fills = fillOf(scene);
  const blanks =
    fills === undefined || stepped.length > 0
      ? []
      : l.cells.flatMap((box, at): Target[] => {
          const blank = cellName(sheet, at);
          return toFill(sheet, at) ? [{ id: blank, box, blank }] : [];
        });
  const puts = (fills?.box ?? []).flatMap((put, i): Target[] => {
    const box = l.fillBox?.cells[i];
    const id = boxThingPart(put);
    return box === undefined || l.veiled.has(id) ? [] : [{ id, box, put }];
  });
  // A cell's tap on a board of pieces lays the piece chosen or lifts a figure, where no other move
  // of the scene takes it.
  const places =
    l.pieces?.lays === true && chosen.length + stepped.length + blanks.length === 0
      ? l.cells.flatMap((box, place): Target[] =>
          sheet.holes.has(place) ? [] : [{ id: cellName(sheet, place), box, place }],
        )
      : [];
  const sides = sidesAt(scene, l.cells).map(
    ({ name, box }): Target => ({ id: name, box, side: name }),
  );
  const paper = state === undefined || onlyShown(scene) ? undefined : paperAt(scene, state);
  const folds = (paper === undefined ? [] : linesAt(paper, l.cells)).flatMap(
    ({ line, box }): Target[] => {
      const plays = paper === undefined ? undefined : foldTapped(scene, paper, line.name);
      return plays === undefined ? [] : [{ id: line.name, box, plays }];
    },
  );
  const aslant = paper === undefined || state === undefined ? [] : slantTaps(scene, state, l.cells);
  const punches = (
    paper === undefined || state === undefined ? [] : punchable(scene, state, paper)
  ).flatMap((at): Target[] => {
    const box = l.cells[at];
    return paper === undefined || box === undefined
      ? []
      : [{ id: cellName(sheet, at), box, plays: punchTapped(paper, at) }];
  });
  const card: Target[] =
    l.card === null
      ? []
      : [
          ...(l.card.mirror === null
            ? []
            : [
                {
                  id: MIRROR_PART,
                  box: l.card.mirror.box,
                  plays: mirrorMove(l.card.mirror.edge),
                },
              ]),
          { id: TURN_PART, box: l.card.turn, plays: turnMove },
        ];
  // Rows and cuts that take no tap are followed by the finger, and chosen by nothing; a picture that
  // takes none is tapped by a learner who answers there, so the rules refuse it and the panel says why.
  const tapped = scene.options?.untapped !== true;
  const rows = [
    ...(tapped ? (l.options?.rows ?? []) : []).map(
      (row): Target => ({ id: optionPart(row.id), box: row.box, option: row.id }),
    ),
    ...(tapped ? (l.copies?.copies ?? []) : []).map(
      ({ cut, box }): Target => ({ id: optionPart(cut.id), box, option: cut.id }),
    ),
    ...(l.pictures?.copies ?? []).map(
      ({ of, box }): Target => ({ id: optionPart(of.id), box, option: of.id }),
    ),
    ...(tapped || l.pieces?.lays === true ? (l.pieces?.slots ?? []) : []).flatMap(
      ({ piece, box }, at): Target[] =>
        l.veiled.has(piece.part) ? [] : [{ id: piece.part, box, piece: at }],
    ),
  ];
  const heaped = pileOf(scene);
  const cleared = overlayOf(scene);
  const layers = [
    ...(heaped === undefined || l.pile === null ? [] : pileTargets(heaped, l.pile, state)),
    ...(cleared === undefined || l.cards === null ? [] : overlayTargets(cleared, l.cards, state)),
    ...(l.unfold === null ? [] : [{ id: UNFOLD_PART, box: l.unfold.box, move: unfoldMove }]),
  ].map(({ move, ...target }): Target => ({ ...target, plays: move }));
  const back: Target[] =
    l.unfold === null ? [] : [{ id: UNDO_PART, box: l.unfold.back, back: true }];
  const cells = [
    ...[
      ...sides,
      ...folds,
      ...aslant,
      ...chosen,
      ...blanks,
      ...stepped,
      ...walked,
      ...places,
      ...punches,
    ],
    ...[...card, ...puts, ...layers, ...back],
  ];
  const options = stripOf(scene);
  const laid = l.strip;
  if (options === undefined || laid === null) return [...cells, ...rows];
  const written = laid.items.flatMap((item, i): Target[] =>
    options.items[i] === null ? [{ id: arrowPart(item.at), box: item.box, arrow: item.at }] : [],
  );
  const boxed = (options.box ?? []).flatMap((arrow, i): Target[] => {
    const box = laid.box?.cells[i];
    const id = boxArrowPart(arrow);
    return box === undefined || l.veiled.has(id) ? [] : [{ id, box, boxed: arrow }];
  });
  const play: Target[] = laid.plays ? [{ id: PLAY_PART, box: laid.play, play: true }] : [];
  return [...cells, ...written, ...play, ...boxed, ...rows];
}

/**
 * Whether the rules or the panel may refuse a tap on the scene, so that the panel keeps a line of
 * words under it whose room stays while nothing is said: a board that pieces are laid on, a walker
 * a tap steps, the finger's way, or a strip — one only shown too, which keeps the room of the strip ▶ plays, so that
 * a lesson's step that shows it in place of playing it moves nothing —, a pile a tap lifts off or
 * puts in a row, clear cards, paper that opens fold by fold, or pictures of the options that take
 * no tap.
 */
export const refusesTap = (scene: Scene, l: FlatLayout): boolean =>
  l.pieces?.lays === true ||
  l.strip !== null ||
  l.cards !== null ||
  l.factors !== null ||
  l.picture !== null ||
  (unfolds(scene) && !onlyShown(scene)) ||
  (l.pictures !== null && scene.options?.untapped === true) ||
  (l.pile !== null && (pileOf(scene)?.lift === true || pileOf(scene)?.row === true)) ||
  pathOptionsOf(scene) !== undefined ||
  targets(scene, l).some((t) => "step" in t);

/** Whether the scene has an arrow of the strip for the learner to write, which a tap chooses. */
export const writes = (scene: Scene, l: FlatLayout): boolean =>
  targets(scene, l).some((t) => "arrow" in t);

/** Whether the scene has a cell of a square for the learner to fill, which a tap chooses. */
export const fills = (scene: Scene, l: FlatLayout): boolean =>
  targets(scene, l).some((t) => "blank" in t);

/** Whether the scene has a leaf of a tree for the learner to put in a tray, which a tap chooses. */
export const gathers = (scene: Scene): boolean => (treeOf(scene)?.trays ?? 0) > 0;

/** Whether a point of the stage lies on a target: in its box, and in its shape where it has one. */
export const onTarget = (target: Target, p: Point): boolean =>
  inBox(p, target.box) && (target.shape === undefined || inShape(target.shape, p));

/** The target under a point of the stage, if any, at a state where one is given. */
export const hit = (
  scene: Scene,
  l: FlatLayout,
  p: Point,
  state?: State,
  held?: Held,
): Target | undefined => targets(scene, l, state, held).find((target) => onTarget(target, p));

/**
 * What a tap does: the move it plays, if any, the arrow of the strip left chosen after it, by its
 * place, the cell of a square left chosen, by its name, or the leaf of a tree, by its part, and, where the tap plays nothing, what the
 * panel says — that an arrow, a cell or a piece is
 * chosen, that one has to be chosen first, how a piece is turned, or that it passes the board —;
 * of a tap of the pieces, what the panel holds of them after it, and the part it speaks of.
 */
export interface Tap {
  readonly move?: Move;
  readonly arrow: number | null;
  readonly blank?: string;
  readonly said?: TapSaid;
  readonly held?: Held;
  readonly about?: string;
}

/**
 * What a tap on a target does, with an arrow of the strip chosen, by its place, or none, and a cell
 * of a square chosen, by its name, or none. A move lets the arrow or the cell chosen go, as every
 * new state does. A tap on a piece or
 * on a cell of its board is read by the scene, the state and what the panel holds of the pieces,
 * and does nothing where they are not given.
 */
export function tapOn(
  target: Target,
  arrow: number | null,
  at?: PiecesAt,
  blank: string | null = null,
): Tap {
  if ("piece" in target || "place" in target) {
    if (at === undefined) return { arrow };
    return {
      ...("piece" in target ? pieceTapped(at, target.piece) : placeTapped(at, target.place)),
      arrow,
    };
  }
  if ("side" in target) return { move: { cut: { side: target.side } }, arrow: null };
  if ("plays" in target) return { move: target.plays, arrow: null };
  if ("cell" in target) return { move: { choose: { cell: target.cell } }, arrow: null };
  if ("step" in target) return { move: { step: { to: target.step } }, arrow: null };
  if ("option" in target) return { move: { [OPTION]: target.option }, arrow: null };
  // The shell takes the learner's last move back, by the drawing: no move of the kind does.
  if ("back" in target) return { arrow: null };
  if ("play" in target) return { move: { strip: {} }, arrow: null };
  if ("blank" in target) {
    return target.blank === blank
      ? { arrow: null }
      : { arrow: null, blank: target.blank, said: "fill-picked" };
  }
  if ("leaf" in target) {
    return target.id === blank
      ? { arrow: null }
      : { arrow: null, blank: target.id, said: "leaf-picked" };
  }
  if ("tray" in target) {
    return blank === null
      ? { arrow: null, said: "leaf-first" }
      : { move: gatherInto(blank, target.tray.primes), arrow: null };
  }
  if ("put" in target) {
    return blank === null
      ? { arrow: null, said: "fill-first" }
      : { move: { fill: { at: blank, thing: target.put } }, arrow: null };
  }
  if ("arrow" in target) {
    return target.arrow === arrow ? { arrow: null } : { arrow: target.arrow, said: "picked" };
  }
  if (arrow === null) return { arrow: null, said: "first" };
  return { move: { strip: { fill: { at: arrow, arrow: target.boxed } } }, arrow: null };
}

/** What the panel holds while a tap is read: the state, and of the pieces what no state keeps. */
export interface Holding {
  readonly state: State;
  readonly held: Held;
}

/** What a tap of the pieces is read by on a layout, where it lays pieces and the holding is given. */
export const piecesAt = (
  scene: Scene,
  l: FlatLayout,
  holding: Holding | undefined,
): PiecesAt | undefined =>
  l.pieces === null || holding === undefined ? undefined : { scene, laid: l.pieces, ...holding };

/** The tap of a touch pressed at one point of the stage and lifted at another; none off a target. */
export function tap(
  scene: Scene,
  l: FlatLayout,
  from: Point,
  to: Point,
  arrow: number | null,
  holding?: Holding,
  blank: string | null = null,
): Tap | undefined {
  const target = tappedOn(targets(scene, l, holding?.state, holding?.held), from, to, onTarget);
  return target === undefined
    ? undefined
    : tapOn(target, arrow, piecesAt(scene, l, holding), blank);
}

/** How far the keys' cursor stands out from its part, and its corners' radius, in CSS px. */
export const MARK = { out: 2, r: 8 } as const;

/**
 * The marks the panel lays over its parts, the last over the others: the arrow of the strip
 * chosen, the part chosen — a piece, or a cell of a square to fill —, by its ID, and the part the
 * keys' cursor stands on.
 */
export function flatMarks(
  arrow: number | null,
  cursor: string | undefined,
  picked?: string,
): readonly Mark[] {
  return [
    ...(arrow === null ? [] : [{ id: arrowPart(arrow), kind: "picked" }]),
    ...(picked === undefined ? [] : [{ id: picked, kind: "picked" }]),
    ...(cursor === undefined ? [] : [{ id: cursor, kind: "cursor" }]),
  ];
}

/**
 * The box of a mark on a part of the panel. The arrow chosen is ringed inside its cell, as the cell
 * chosen is, so that the cursor round the same arrow stands clear of it; the cursor stands a step
 * out of the part's box, and never past the panel's sides, so that one on a part at the edge is not
 * cut. A piece is marked round its slot and its letter, the tap's target, not round its squares,
 * which a turn moves: the piece chosen is ringed as an option chosen is.
 */
export function markBox(mark: Mark, part: Box, l: FlatLayout): Box & { readonly r: number } {
  const slot = l.pieces?.slots.find(({ piece }) => piece.part === mark.id)?.box;
  if (mark.kind === "picked" && slot !== undefined) return chosenRing(slot);
  const box = slot ?? part;
  if (mark.kind === "picked") {
    return {
      x: box.x + RING.inset,
      y: box.y + RING.inset,
      width: box.width - 2 * RING.inset,
      height: box.height - 2 * RING.inset,
      r: RING.r,
    };
  }
  const x0 = Math.max(1, box.x - MARK.out);
  const y0 = Math.max(1, box.y - MARK.out);
  const x1 = Math.min(l.width - 1, box.x + box.width + MARK.out);
  const y1 = Math.min(l.height - 1, box.y + box.height + MARK.out);
  return { x: x0, y: y0, width: x1 - x0, height: y1 - y0, r: MARK.r };
}
