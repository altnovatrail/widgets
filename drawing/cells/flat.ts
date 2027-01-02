// The flat panel of cells, as a lesson lays a sheet under the learner's marks, worked out with no
// DOM from the scene and the width alone: the sheet from straight above at the panel's top, its
// cells square on a hairline grid with no names of rows or columns, a thing in each cell that holds
// one, a band on each side a wall stands on; under it the strip of arrows with ▶ and the row of options,
// where the scene plays a strip, and the strips of a task's options, one under another, or the
// small copies of the sheet with an option's cut each, or the pictures of a task's options; a
// pile's row of places and "It cannot be told", or the clear cards to lay, under the sheet, or the
// cards in its line, and over the options; a cell the scene paints is a tile, and under a board of pieces the pieces lie apart, each in its slot. A
// card lies in larger cells, its mirror along its edge and ⟳ beside it. A cell's side follows the
// sheet and the width; no state moves a part but a walker and the card's squares and marks, so a
// mark keeps its place and the panel its height. A lesson's step may hide the row of options or a thing of
// it, an option and a piece: each part shown lies where it lies with nothing hidden, a part hidden
// leaves its room empty, and a section hidden at the panel's bottom, the box, the options or the
// pieces, takes none, nor its last lines hidden whole, where nothing shown lies under it.
// What a state lays over it — the arrows put, the walkers, the figures laid, the slits of the sides
// cut, a part laid over another, the card as it lies, the paper as it is folded or opened, a
// count's numbers, the ring of the cell or of the option chosen, a pile's leaves, what is seen
// through clear cards — and every part with its box and label are worked out here too; the strip's own in flatStrip.ts, the options' in flatOptions.ts,
// the cuts' in flatCuts.ts, the card's in flatCard.ts, the pictures' in flatPictures.ts, the
// paper's in flatPaper.ts, a walker's in flatFigure.ts, a wall's in flatWalls.ts, a count's in
// flatCount.ts, a tree's of factors, which has the whole panel, in flatFactors.ts, a grid's lines in
// flatLines.ts, a pile's in flatPile.ts, the clear cards' in flatOverlay.ts, a thing's in flatThings.ts, a piece's in flatPieces.ts, a square to fill's — the row of options
// of things, the frames, the "?", the things put and a cell's candidates — in flatSquare.ts.
import type { Lie } from "../../kinds/cells/card.js";
import { chosenOf } from "../../kinds/cells/choose.js";
import { CANDIDATES } from "../../kinds/cells/fill.js";
import type { Scene } from "../../kinds/cells/kind.js";
import { optionPart } from "../../kinds/cells/options.js";
import { boxPart, type Hidden, hiddenParts, UNTOLD_PART } from "../../kinds/cells/parts.js";
import { cellName, type State } from "../../kinds/cells/sheet.js";
import { type Device, device } from "../cards/picture.js";
import type { Box } from "../frame.js";
import { BOX_GAP, type BoxLaid, shownBox } from "../line/box.js";
import { type Drawn, rect } from "../line/shapes.js";
import type { StagePart } from "../panel.js";
import type { AlonePicture } from "./alonePicture.js";
import { pictureOf } from "./flatAlone.js";
import {
  CARD_SIZES,
  type CardLaid,
  cardAside,
  cardFigures,
  cardLayout,
  cardMargin,
  cardOf,
  cardParts,
  cardShown,
  resultCells,
  resultPart,
} from "./flatCard.js";
import { countedAt, countFigures } from "./flatCount.js";
import {
  type CopiesLaid,
  type CutsTold,
  copiesFigures,
  copiesLayout,
  copiesParts,
  copiesShown,
  copiesStamps,
  cuts,
  optionCuts,
  optionRing,
  partLaidLook,
  partOverFigures,
  sheetBeside,
  sidesParts,
  slitFigures,
} from "./flatCuts.js";
import {
  type FactorsLaid,
  factorsFigures,
  factorsLayout,
  factorsParts,
  factorsShown,
  treeOf,
} from "./flatFactors.js";
import {
  facesWay,
  type Gliding,
  givenWay,
  optionWalk,
  stopFigures,
  walkerParts,
  walkerStamps,
  walkersOf,
  wayFigures,
} from "./flatFigure.js";
import {
  type LinesLaid,
  linesParts as linesEndsParts,
  linesIn,
  linesLayout,
  linesShown,
} from "./flatLines.js";
import {
  chosenRow,
  type OptionsLaid,
  optionStrips,
  optionsFigures,
  optionsLayout,
  optionsParts,
  optionsShown,
  optionsStamps,
} from "./flatOptions.js";
import {
  type CardsLaid,
  cardsFigures,
  cardsLayout,
  cardsLine,
  lineCell,
  lineLeft,
  overlayOf,
  overlayParts,
  overlayShown,
  seenSaid,
} from "./flatOverlay.js";
import {
  creaseParts,
  holeShapes,
  linesParts,
  paperAt,
  paperLook,
  paperShown,
  type UnfoldLaid,
  unfoldLayout,
  unfoldParts,
  unfolds,
} from "./flatPaper.js";
import {
  marksFigures,
  optionPictures,
  type PicturesLaid,
  picturesDrawn,
  picturesLayout,
  picturesParts,
  type SheetDrawn,
} from "./flatPictures.js";
import {
  boardLaid,
  coveredBy,
  HELD_NONE,
  type Held,
  leastSide,
  PIECE_SIZES,
  type Pieces,
  type PiecesLaid,
  type PiecesTold,
  piecesFigures,
  piecesLayout,
  piecesOf,
  piecesParts,
  piecesRoom,
  piecesShown,
  shownOver,
  span,
} from "./flatPieces.js";
import {
  type PileLaid,
  pileCell,
  pileFigures,
  pileLayout,
  pileOf,
  pileParts,
  pileRing,
  pileShown,
  tableFigure,
} from "./flatPile.js";
import {
  boxStamps,
  candidatesLook,
  fillBoxLayout,
  fillOf,
  type SquareTold,
  squareAt,
  squareFigures,
  squareLabel,
  squareParts,
  squareShown,
  sumFigures,
  toldIn,
} from "./flatSquare.js";
import {
  type StripLaid,
  stripAt,
  stripFigures,
  stripLayout,
  stripOf,
  stripParts,
  stripShown,
  stripStamps,
} from "./flatStrip.js";
import { laidThings, type Stamp, thingSide, thingStamps } from "./flatThings.js";
import { wallFigures } from "./flatWalls.js";
import { colorName, flatThingName, flatWords, type Language, text } from "./text.js";

/** The sizes of the flat panel in CSS px, on one device. */
export interface FlatSizes {
  /** The most a cell's side is. */
  readonly cell: number;
  /** The most it is on a square to fill, whose cells hold candidates too. */
  readonly fill: number;
  /** The most it is on a square to fill of four rows or more whose scene lays no candidates. */
  readonly four: number;
  /** The side of an arrow's cell of the strip, and of ▶. */
  readonly arrow: number;
  /** The side of an arrow's cell of an option's strip, and of the square of its letter. */
  readonly option: number;
  /** The room above the sheet, at each side of the panel, under the sheet and under the panel. */
  readonly top: number;
  readonly edge: number;
  readonly gap: number;
  readonly bottom: number;
  /** The type of a count's number. */
  readonly number: number;
}

/**
 * The briefs' sizes: on a phone, whose panel is 298 wide, cells of 40, so a row of seven is 280
 * wide, and a square to fill of 3 by 3 in cells of 72, of 4 by 4 in cells of 64 where candidates
 * are laid in them and of 48 where none are, the strip's arrows and ▶ 40 by 40, an arrow of an
 * option's strip 32; on an iPad, at the test host's 640, cells of 64, a square to fill in cells of
 * 96, of four rows with no candidates of 80, arrows of 48 and an option's of 40.
 */
export const FLAT_SIZES: Readonly<Record<Device, FlatSizes>> = {
  phone: {
    ...{ cell: 40, fill: 72, four: 48, arrow: 40, option: 32 },
    ...{ top: 6, edge: 9, gap: 10, bottom: 8, number: 11 },
  },
  ipad: {
    ...{ cell: 64, fill: 96, four: 80, arrow: 48, option: 40 },
    ...{ top: 12, edge: 16, gap: 14, bottom: 14, number: 13 },
  },
};

/**
 * A board beside a strip whose runs are laid under it: the most its cell's side is, and the most the
 * board stands tall, so that the board, the strip and the runs are in sight together; no cell for
 * that smaller than a pointer's target.
 */
export const RUNS_SIZES: Readonly<
  Record<Device, { readonly cell: number; readonly tall: number }>
> = { phone: { cell: 32, tall: 224 }, ipad: { cell: 56, tall: 280 } };

/** The most a cell's side is of paper that opens fold by fold beside the pictures of the options. */
const PAPER_CELL: Readonly<Record<Device, number>> = { phone: 40, ipad: 48 };

/** The least side a pointer's target has, in CSS px. */
const TARGET = 24;

/** A cell's side is a multiple of this, in CSS px, so its half and its quarter fall on whole pixels. */
export const STEP = 8;

/** How far the ring of the cell chosen stands in from the cell's sides, and its corners' radius. */
export const RING = { inset: 2, r: 6 } as const;

/** Whether a scene is a square to fill: its cells take candidates beside their things. */
const toFill = (scene: Scene): boolean => scene.operations.some(({ op }) => op.name === "fill");

/**
 * Whether a square to fill is laid small, so that it and its row of options are in sight together
 * under a task's words: of four rows or more, on a scene that lays no candidates, which need the
 * larger cell.
 */
const fillsSmall = (scene: Scene): boolean =>
  toFill(scene) &&
  scene.sheet.rows >= 4 &&
  !scene.operations.some(({ op }) => op.name === CANDIDATES);

/**
 * The side of a cell of a scene's sheet on a panel of a width: as large as the columns leave
 * between the panel's edges, a multiple of the step, at most the device's — a square to fill its
 * larger one, or the one between where it is laid small, a board with pieces its smaller one, at
 * which the pieces are drawn too, so that the
 * slot of the longest of them fits the set's room, one beside a strip's runs one smaller still —; on a sheet too wide for a cell of one step,
 * whatever whole pixels are left. A board and its set that would stand too tall take a smaller one.
 * A sheet the learner cuts, too wide for the device's cell, takes the largest even one, since a
 * side is a target of its cell's length. No cell of a pile's table is drawn or tapped, so its side is the largest whole one that keeps the
 * table low enough; and a sheet in one line with its clear cards takes the line's.
 */
export const cellSide = (scene: Scene, width: number, pieces = piecesOf(scene)): number =>
  sidesOf(scene, width, pieces).cell;

/** The side of a cell of a scene's sheet on a panel of a width, and of a square of its pieces. */
function sidesOf(scene: Scene, width: number, pieces: Pieces | undefined): SetSides {
  const same = (cell: number): SetSides => ({ cell, square: cell });
  const on = device(width);
  const s = FLAT_SIZES[on];
  const card = cardOf(scene) !== undefined;
  // A card keeps room beside it for ⟳ and its mirror.
  const aside = card ? cardAside(on) : 0;
  const sheet = boardLaid(scene, pieces) ? (width - 2 * s.edge - aside) / scene.sheet.cols : width;
  const slots =
    pieces === undefined ? width : piecesRoom(width, on) / Math.max(1, ...pieces.pieces.map(span));
  const fits = Math.min(sheet, slots);
  if (pileOf(scene) !== undefined) {
    return same(Math.max(1, Math.min(s.cell, Math.floor(fits), pileCell(scene.sheet.rows, on))));
  }
  const cleared = overlayOf(scene);
  const inLine =
    cleared === undefined ? undefined : lineCell(cleared, scene.sheet, width - 2 * s.edge, on);
  if (inLine !== undefined) return same(inLine);
  const most = card
    ? CARD_SIZES[on].cell
    : toFill(scene)
      ? fillsSmall(scene)
        ? s.four
        : s.fill
      : pieces === undefined
        ? plainCell(scene, on)
        : PIECE_SIZES[on].cell;
  const step = cuts(scene) ? 2 : STEP;
  const side = Math.min(most, Math.floor(fits / step) * step);
  if (side < STEP) return same(Math.max(1, Math.floor(fits)));
  return pieces === undefined ? same(side) : setSide(scene, pieces, side, width, on);
}

/** The most a cell's side is on a sheet with no card, no pieces and nothing to fill. */
function plainCell(scene: Scene, on: Device): number {
  if (unfolds(scene) && optionPictures(scene) !== undefined) return PAPER_CELL[on];
  if (stripOf(scene)?.runs !== true) return FLAT_SIZES[on].cell;
  const { cell, tall } = RUNS_SIZES[on];
  return Math.min(cell, Math.max(TARGET, Math.floor(tall / scene.sheet.rows / STEP) * STEP));
}

/** How much smaller a cell's side is taken, in CSS px, for a set that then lies in a line less. */
const LINE_LESS = 4;

/** The least side of a piece's square where the pieces are drawn smaller than the board's cells. */
const LEAST_SQUARE = 14;

/** The side of a cell of a board, and of a square of the pieces under it. */
interface SetSides {
  readonly cell: number;
  readonly square: number;
}

/**
 * A cell's side for a board and its set: the side given, or, where the two would stand taller than
 * the device's `tall`, the largest smaller one that keeps them within it, else the one they stand
 * lowest at; then a side a little smaller yet, `LINE_LESS` at most, where the set lies in a line
 * less at it: a line of slots costs far more of the panel than those pixels. Even, so that a piece
 * in its slot's middle falls on whole pixels. The pieces are drawn at the cell's side too, but on a
 * scene that lays them in one line, where that line may ask a smaller one.
 */
function setSide(scene: Scene, pieces: Pieces, side: number, width: number, on: Device): SetSides {
  const { tall } = PIECE_SIZES[on];
  const least = leastSide(scene, pieces);
  const s = FLAT_SIZES[on];
  const rows = boardLaid(scene, pieces) ? scene.sheet.rows : 0;
  const laid = (at: number, square = at): PiecesLaid =>
    piecesLayout(pieces, width, s.top + (rows === 0 ? 0 : rows * at + s.gap), square, on, at);
  const height = (at: number, square = at): number => laid(at, square).bottom + s.bottom;
  let lowest = { side, height: height(side) };
  for (let at = side - 2; at >= least && lowest.height > tall; at -= 2) {
    const stands = height(at);
    if (stands < lowest.height) lowest = { side: at, height: stands };
  }
  const lines = slotLines(laid(lowest.side));
  if (scene.piecesLine === true && lines > 1) {
    const inOne = (from: number, to: number): number | undefined => {
      for (let at = from; at >= to; at -= 2) if (slotLines(laid(at)) === 1) return at;
      return undefined;
    };
    // One line at one side is best: a piece as large as the place it is held against.
    const both = inOne(lowest.side - 2, least);
    if (both !== undefined) return { cell: both, square: both };
    const square = inOne(least - 2, LEAST_SQUARE);
    if (square !== undefined) {
      let cell = side;
      while (cell - 2 >= least && height(cell, square) > PIECE_SIZES[on].line) cell -= 2;
      return { cell, square };
    }
  }
  for (let at = lowest.side - 2; at >= Math.max(least, lowest.side - LINE_LESS); at -= 2) {
    if (slotLines(laid(at)) < lines) return { cell: at, square: at };
  }
  return { cell: lowest.side, square: lowest.side };
}

/** The lines a set's slots lie in: those of one line stand on one level. */
const slotLines = ({ slots }: PiecesLaid): number =>
  new Set(slots.map(({ slot }) => slot.y + slot.height)).size;

/** The square of each cell the scene paints, a tile of its colour. */
function tileFigures(scene: Scene, cells: readonly Box[]): readonly Drawn[] {
  return [...scene.sheet.marks].flatMap(([cell, mark]) => {
    const box = cells[cell];
    return box === undefined || mark.color === undefined
      ? []
      : [rect(`flat-tile ${mark.color}`, box.x, box.y, box.width, box.height)];
  });
}

export interface FlatLayout {
  readonly device: Device;
  readonly width: number;
  readonly height: number;
  /** A cell's side, and the side a thing is drawn at in it. */
  readonly side: number;
  readonly thing: number;
  /** The sheet, at the panel's top; of no size where the panel lays pieces with no board. */
  readonly sheet: Box;
  /** Each cell's square, by the cell's index, a hole's too; none where the panel lays no board. */
  readonly cells: readonly Box[];
  /** The strip under the sheet, where the scene plays one. */
  readonly strip: StripLaid | null;
  /** The row of options of things under the sheet, where the scene fills its cells. */
  readonly fillBox: BoxLaid | null;
  /** The rows of the options' strips under them, where every option of the scene sets a strip. */
  readonly options: OptionsLaid | null;
  /** The copies of the sheet under it, where every option of the scene sets a cut. */
  readonly copies: CopiesLaid | null;
  /** The pictures of the options under the sheet, where every option of the scene shows a sheet. */
  readonly pictures: PicturesLaid | null;
  /** The card's mirror and ⟳ about the sheet, where the scene allows the card. */
  readonly card: CardLaid | null;
  /** The pile's leaves on the sheet, its row of places and "It cannot be told", where it has one. */
  readonly pile: PileLaid | null;
  /** The tree with its row of primes and its trays, the cells of the sheet, where the scene has one. */
  readonly factors: FactorsLaid | null;
  /** The ends of the grid's lines and the tables of their pairs, where the scene has them chosen. */
  readonly lines: LinesLaid | null;
  /** The picture that takes the whole panel, where one of the scene's operations has one of its own. */
  readonly picture: AlonePicture | null;
  /** The clear cards to lay under the sheet, where the scene allows them. */
  readonly cards: CardsLaid | null;
  /** The button under the sheet that opens a fold, where the scene's paper opens fold by fold. */
  readonly unfold: UnfoldLaid | null;
  /**
   * The pieces under them all, where the scene has pieces, each in its slot by its place, those a
   * lesson's step hides too, which the panel draws and reports none of.
   */
  readonly pieces: PiecesLaid | null;
  /**
   * The parts a lesson's step hides of the row of options, the options and the pieces, by their IDs, which
   * the panel neither draws nor reports, nor takes a tap on: the strip's box and the row of options of
   * things above are as the step shows them, the box's lines down to its last with a thing shown,
   * and the options' rows, copies and pictures only those shown.
   */
  readonly veiled: ReadonlySet<string>;
  /**
   * How many of the figures, at their head, are the cells' squares: a showing tints the parts of
   * the sheet over them and under the tiles, the walls and all else.
   */
  readonly ground: number;
  /**
   * What the panel draws that no state changes, back to front: each cell's square but a hole's, a
   * tile's over it, the walls' bands, the dots and bands of nodes and sides, the frames of a sum,
   * the frames of the strip's arrows, the hairlines of the row of options, the frames of the options' arrows, the pictures of
   * the options, the mirror and ⟳, and the pieces' letters; none of the card's own squares, which
   * the state lays as the card lies.
   */
  readonly figures: readonly Drawn[];
  /**
   * The things in their cells, the things among the options, the signs of nodes and sides, the arrows
   * the scene gives, the options' letters and the signs and holes of their pictures, over them.
   */
  readonly stamps: readonly Stamp[];
}

/**
 * Where a section's room ends with only some of its members shown: its bottom less the room under
 * the last one shown; its own bottom where it has none; null where it shows none.
 */
function shownEnd(bottom: number, all: readonly Box[], shown: readonly Box[]): number | null {
  if (all.length === 0) return bottom;
  if (shown.length === 0) return null;
  const end = (boxes: readonly Box[]) => Math.max(...boxes.map((b) => b.y + b.height));
  return bottom - (end(all) - end(shown));
}

/**
 * The row of options as the step shows it: whole where something shown lies under it, so that it moves
 * nothing, but null where the step hides every thing; else cut to its lines with a thing shown, or
 * null where none is.
 */
function boxAsShown(
  laid: BoxLaid | null,
  items: readonly string[],
  veiled: Hidden,
  under: boolean,
): BoxLaid | null {
  if (laid === null) return null;
  if (under) return veiled.box.whole ? null : laid;
  return shownBox(laid, (i) => !veiled.ids.has(boxPart(items[i] ?? "")));
}

/**
 * The panel of a scene whose one operation has it whole, a tree of factors or the lines of a grid:
 * the kind allows no other beside them, and a lesson's step hides no part of them. Undefined for
 * any other scene. A picture of an operation's own is laid the same way, on no cells.
 */
function aloneLayout(scene: Scene, width: number): FlatLayout | undefined {
  const on = device(width);
  const s = FLAT_SIZES[on];
  const tree = treeOf(scene);
  const lined = linesIn(scene);
  const factors = tree === undefined ? null : factorsLayout(tree, width, on, s);
  const lines = lined === undefined ? null : linesLayout(lined, scene.sheet, width, on, s);
  const picture = pictureOf(scene, width, on, s);
  const laid = factors ?? lines ?? picture;
  if (laid === null) return undefined;
  const { cols } = scene.sheet;
  const grid = lines?.sheet;
  const side = lines?.side ?? 0;
  const cells =
    grid === undefined
      ? (factors?.trays ?? [])
      : Array.from(
          { length: scene.sheet.rows * cols },
          (_, i): Box => ({
            x: grid.x + (i % cols) * side,
            y: grid.y + Math.floor(i / cols) * side,
            width: side,
            height: side,
          }),
        );
  const ground =
    grid === undefined ? [] : cells.map((c) => rect("flat-cell", c.x, c.y, c.width, c.height));
  return {
    device: on,
    width,
    height: laid.bottom + s.bottom,
    side,
    thing: thingSide(side),
    sheet: grid ?? { x: 0, y: 0, width: 0, height: 0 },
    cells,
    ...{ strip: null, fillBox: null, options: null, copies: null, pictures: null, card: null },
    ...{ pile: null, cards: null, unfold: null, pieces: null },
    factors,
    lines,
    picture,
    veiled: new Set(),
    ground: ground.length,
    figures: [
      ...ground,
      ...(lines === null ? [] : tileFigures(scene, cells)),
      ...(factors === null ? [] : factorsFigures(factors)),
    ],
    stamps: [],
  };
}

/**
 * The panel laid for a scene at a width, without the parts a lesson's step hides, by their IDs, of
 * the row of options, the options and the pieces: each part shown lies where it would with nothing hidden.
 */
export function flatLayout(
  scene: Scene,
  width: number,
  hidden: readonly string[] = [],
): FlatLayout {
  const alone = aloneLayout(scene, width);
  if (alone !== undefined) return alone;
  const veiled = hiddenParts(scene, hidden);
  const shows = (id: string) => !veiled.ids.has(id);
  const on = device(width);
  const s = FLAT_SIZES[on];
  const { holes } = scene.sheet;
  const set = piecesOf(scene);
  // Pieces with no board lie at the panel's top, where the sheet would.
  const board = boardLaid(scene, set);
  const [rows, cols] = board ? [scene.sheet.rows, scene.sheet.cols] : [0, 0];
  const { cell, square } = sidesOf(scene, width, set);
  const card = cardOf(scene);
  const cleared = overlayOf(scene);
  const heaped = pileOf(scene);
  // The copies of an option's cut lie under the sheet, or beside it where that stands too tall, the
  // sheet smaller for them where nothing else makes it low enough,
  // where the options set cuts, not strips; a scene that plays more than a cut keeps them under it.
  const cut = optionCuts(scene);
  const beside =
    cut === undefined || !scene.operations.every(({ op }) => op.name === "cut")
      ? undefined
      : sheetBeside(
          cut,
          scene.sheet,
          { side: cell, top: s.top, gap: s.gap },
          width,
          width - 2 * s.edge,
          s.bottom,
          on,
        );
  const side = beside?.side ?? cell;
  const thing = thingSide(side);
  // The clear cards in one line with the sheet, where the panel holds them so.
  const lined =
    cleared !== undefined && lineCell(cleared, scene.sheet, width - 2 * s.edge, on) !== undefined;
  const sheet: Box = {
    x:
      lined && cleared !== undefined
        ? lineLeft(cleared, scene.sheet, side, width, on)
        : (beside?.left ?? Math.floor((width - cols * side) / 2)),
    y: s.top + (card === undefined ? 0 : cardMargin(card, on, "top")),
    width: cols * side,
    height: rows * side,
  };
  const laidCard = card === undefined ? null : cardLayout(card, sheet, on);
  const cells = Array.from(
    { length: rows * cols },
    (_, i): Box => ({
      x: sheet.x + (i % cols) * side,
      y: sheet.y + Math.floor(i / cols) * side,
      width: side,
      height: side,
    }),
  );
  // The card's squares lie as the state says, so the layout lays none of them; nor the colours
  // seen through clear cards, which the state says too. A pile's sheet is a bare table.
  const ground =
    heaped !== undefined
      ? [tableFigure(sheet)]
      : card === undefined
        ? cells.flatMap((c, i) => (holes.has(i) ? [] : [rect("flat-cell", c.x, c.y, side, side)]))
        : [];
  const under = sheet.y + sheet.height + (card === undefined ? 0 : cardMargin(card, on, "bottom"));
  const options = stripOf(scene);
  const strip =
    options === undefined ? null : stripLayout(options, width, under + s.gap, s.arrow, s.edge);
  const played = options === undefined || strip === null ? undefined : { options, strip };
  // The row of options of things lies under the sheet, where a strip's box would: the two never stand together.
  const fillBox =
    strip === null ? fillBoxLayout(scene, width, under, on === "phone" && fillsSmall(scene)) : null;
  // The options' rows lie under the strip and its box, or under the sheet where there is none.
  const offered = optionStrips(scene);
  const atop = strip === null ? (fillBox?.bottom ?? under) : (strip.box?.bottom ?? strip.bottom);
  // A pile's row and "It cannot be told", or the clear cards, lie under the sheet, the options
  // under them.
  const untoldHidden = !shows(UNTOLD_PART);
  const pile =
    heaped === undefined
      ? null
      : pileLayout(heaped, cells, cols, width, atop + s.gap, on, untoldHidden);
  const cards =
    cleared === undefined
      ? null
      : lined
        ? cardsLine(cleared, scene.sheet, sheet, side, on)
        : cardsLayout(cleared, scene.sheet, sheet, width, s.gap, width - 2 * s.edge, on);
  const unfold = unfoldLayout(scene, width, atop + s.gap, on);
  // The kind lays a pile and clear cards each alone, and paper with neither, so at most one of
  // them takes room.
  const layered =
    pile !== null && (pile.places.length > 0 || pile.untold !== null)
      ? pile.bottom
      : (cards?.bottom ?? unfold?.bottom);
  const above = layered ?? atop;
  const told =
    offered === undefined
      ? undefined
      : { offered, laid: optionsLayout(offered, width, above + s.gap, s.option, s.edge) };
  const copies =
    cut === undefined
      ? null
      : (beside?.laid ??
        copiesLayout(cut, scene.sheet, width, above + s.gap, width - 2 * s.edge, on));
  // The pictures of the options, cards under the card, where the options show sheets.
  const shown = optionPictures(scene);
  const pictures =
    shown === undefined
      ? null
      : picturesLayout(
          shown,
          scene.sheet,
          width,
          above + s.gap,
          width - 2 * s.edge,
          on,
          unfolds(scene),
        );
  // What the nodes and sides carry, where no card lays them as it lies.
  const marked: SheetDrawn =
    card === undefined ? marksFigures(scene.sheet, cells) : { figures: [], stamps: [] };
  // The row of options keeps its own room under it; the sheet, a strip with no box, the options' rows, the
  // copies and the pictures take the panel's.
  const plain =
    strip?.box?.bottom ?? fillBox?.bottom ?? (layered ?? strip?.bottom ?? under) + s.bottom;
  const below = told?.laid.bottom ?? copies?.bottom ?? pictures?.bottom;
  const rowed = below === undefined ? plain : below + s.bottom;
  const laid =
    set === undefined
      ? null
      : piecesLayout(set, width, board ? rowed - s.bottom + s.gap : s.top, square, on, side);
  // What the step shows, each where it lies with nothing hidden; the panel ends under the lowest
  // section that shows something.
  const optionRows = (told?.laid.rows ?? []).filter((row) => shows(optionPart(row.id)));
  const cuts = (copies?.copies ?? []).filter(({ cut: option }) => shows(optionPart(option.id)));
  const pictured = (pictures?.copies ?? []).filter(({ of }) => shows(optionPart(of.id)));
  const piecesEnd =
    laid === null
      ? null
      : shownEnd(
          laid.bottom,
          laid.slots.map((slot) => slot.box),
          laid.slots.filter(({ piece }) => shows(piece.part)).map((slot) => slot.box),
        );
  const optionsEnd =
    below === undefined
      ? null
      : shownEnd(
          below,
          [
            ...(told?.laid.rows ?? []).map((row) => row.box),
            ...(copies?.copies ?? []).map((copy) => copy.box),
            ...(pictures?.copies ?? []).map((copy) => copy.box),
          ],
          [...optionRows.map((row) => row.box), ...[...cuts, ...pictured].map((copy) => copy.box)],
        );
  const beneath = piecesEnd !== null || optionsEnd !== null;
  const boxItems = stripOf(scene)?.box ?? fillOf(scene)?.box ?? [];
  const boxShown = boxAsShown(strip?.box ?? fillBox, boxItems, veiled, beneath);
  const boxShows = (i: number) => shows(boxPart(boxItems[i] ?? ""));
  // A box hidden whole, with nothing shown under it, ends the panel as no box would: under the
  // strip's arrows, or under the sheet.
  const boxed = strip?.box ?? fillBox;
  const bare =
    boxed === null ? plain : (strip === null ? under : boxed.rule.y - BOX_GAP) + s.bottom;
  const lowest =
    piecesEnd !== null
      ? piecesEnd + s.bottom
      : optionsEnd !== null
        ? // Copies beside the sheet may end above its foot.
          Math.max(under, optionsEnd) + s.bottom
        : (boxShown?.bottom ?? bare);
  // The button that opens a fold lies under a strip's box or a fill's, where the scene has both.
  const height = unfold === null ? lowest : Math.max(lowest, unfold.bottom + s.bottom);
  const stripShown = strip === null ? null : { ...strip, box: boxShown };
  const fillShown = strip === null ? boxShown : null;
  const toldShown =
    told === undefined
      ? undefined
      : {
          offered: told.offered.filter(({ id }) => shows(optionPart(id))),
          laid: { ...told.laid, rows: optionRows },
        };
  const copiesShown = copies === null ? null : { ...copies, copies: cuts };
  const picturesShown = pictures === null ? null : { ...pictures, copies: pictured };
  const pictureDrawn: SheetDrawn =
    picturesShown === null ? { figures: [], stamps: [] } : picturesDrawn(picturesShown);
  const playedShown =
    played === undefined || stripShown === null ? undefined : { ...played, strip: stripShown };
  return {
    device: on,
    width,
    height,
    side,
    thing,
    sheet,
    cells,
    strip: stripShown,
    fillBox: fillShown,
    options: toldShown?.laid ?? null,
    copies: copiesShown,
    pictures: picturesShown,
    card: laidCard,
    pile,
    cards,
    ...{ factors: null, lines: null, picture: null },
    unfold,
    pieces: laid,
    veiled: veiled.ids,
    ground: ground.length,
    figures: [
      ...ground,
      ...(card === undefined && cleared === undefined ? tileFigures(scene, cells) : []),
      ...wallFigures(scene.sheet, cells, sheet),
      ...marked.figures,
      ...squareFigures(scene.sheet, cells, fillShown, boxShows),
      ...(playedShown === undefined
        ? []
        : stripFigures(playedShown.options, playedShown.strip, boxShows)),
      ...(toldShown === undefined ? [] : optionsFigures(toldShown.offered, toldShown.laid)),
      ...(copiesShown === null ? [] : copiesFigures(scene.sheet, copiesShown)),
      ...pictureDrawn.figures,
      ...(laidCard === null ? [] : cardFigures(laidCard)),
      ...(pile === null ? [] : pileFigures(pile)),
      ...(cards === null ? [] : cardsFigures(cards)),
      ...(laid === null ? [] : piecesFigures(laid, shows)),
    ],
    stamps: [
      ...(facesWay(scene) ? [] : thingStamps(scene.sheet, cells, thing)),
      ...boxStamps(scene.sheet, scene, fillShown, boxShows),
      ...marked.stamps,
      ...(playedShown === undefined
        ? []
        : stripStamps(playedShown.options, playedShown.strip, boxShows)),
      ...(toldShown === undefined ? [] : optionsStamps(toldShown.offered, toldShown.laid)),
      ...(copiesShown === null ? [] : copiesStamps(scene.sheet, copiesShown)),
      ...pictureDrawn.stamps,
    ],
  };
}

/** The strip a scene plays with where the panel lays it and where a state stands on it. */
function stripOn(scene: Scene, state: State, l: FlatLayout) {
  const options = stripOf(scene);
  return options === undefined || l.strip === null
    ? undefined
    : { options, laid: l.strip, at: stripAt(scene.sheet, options, state) };
}

/** What a state lays over the panel: stamps over the layout's, then figures over them all. */
export interface FlatShown {
  /**
   * The card as it lies, its squares, tiles, dots and bands, and its signs, under all else the
   * state lays: the drawing turns it as a whole while it moves. Empty where there is no card.
   */
  readonly card: SheetDrawn;
  /**
   * The arrows put on the strip, ▶, the things put on a square, a cell's candidates and the "?",
   * and the walkers.
   */
  readonly stamps: readonly Stamp[];
  /** The holes of the paper, over its back where it lies folded. */
  readonly holes: readonly Stamp[];
  /** The finger's way, which lies on the cells under the things. */
  readonly way: readonly Drawn[];
  /**
   * The things in the cells, under all the layout stamps, where a figure of the scene faces a way:
   * the one it stands on goes to its cell's corner. Empty on any other scene, whose layout lays
   * them.
   */
  readonly things: readonly Stamp[];
  /**
   * What lies on the sheet over its cells, as the state has it, under the things and the marks: a
   * pile's leaves lying, from the bottom up, and each leaf of its row; what is seen through the
   * clear cards laid, and each card still to lay; the tree of factors and what its trays hold; the
   * lines chosen, with the rectangle between them. Empty where the scene has none of them.
   */
  readonly laid: SheetDrawn;
  /**
   * The paper as it is folded, the slits of the sides cut, the ring of the option chosen, of the row
   * of the option walked and of the cell its walk stops before, the
   * pieces in their slots and on the board, a part of the sheet laid over another, the sums of a
   * square's frames, which no state changes but a thing put would hide, the ring of a cell's
   * candidates, a count's numbers and the ring of the cell chosen.
   */
  readonly figures: readonly Drawn[];
}

/**
 * What a state of a scene lays over its panel, with what the panel holds of the pieces — the piece
 * chosen and how each lies in its slot —, what the tutor's showings of a square lay in its cells,
 * the share of an option's walk its motion has run, 0 to 1, and the walker that glides, in the
 * language of the few words it writes.
 */
export function flatShown(
  scene: Scene,
  state: State,
  l: FlatLayout,
  held: Held = HELD_NONE,
  told: SquareTold = {},
  walked = 1,
  gliding?: Gliding,
  lang: Language = "en",
): FlatShown {
  const { sheet } = scene;
  const strip = stripOn(scene, state, l);
  const chosen = l.cells[chosenOf(sheet, state) ?? -1];
  const walk = optionWalk(scene, state, walked);
  const paper = paperShown(scene, state, l.cells);
  const pictures = (l.pictures?.copies ?? []).map(({ of, box }) => ({ id: of.id, box }));
  const square = squareShown(scene, squareAt(scene, state), l.cells, l.thing, l.device, told);
  const heaped = pileOf(scene);
  const cleared = overlayOf(scene);
  const pile = heaped === undefined || l.pile === null ? undefined : { heaped, laid: l.pile };
  const walkers = walkersOf(scene, state, walked);
  const tree = treeOf(scene);
  const laid: SheetDrawn =
    tree !== undefined && l.factors !== null
      ? { figures: factorsShown(tree, l.factors, state, held.tree), stamps: [] }
      : l.lines !== null
        ? { figures: linesShown(sheet, l.lines, state, lang), stamps: [] }
        : pile !== undefined
          ? { figures: pileShown(pile.heaped, pile.laid, state), stamps: [] }
          : cleared !== undefined && l.cards !== null
            ? overlayShown(sheet, cleared, state, l.cells, l.cards)
            : { figures: [], stamps: [] };
  return {
    card: l.card === null ? { figures: [], stamps: [] } : cardShown(scene, state, l.cells),
    way: wayFigures(scene, state, l.cells, walked, gliding),
    things: facesWay(scene) ? thingStamps(sheet, l.cells, l.thing, givenWay(walkers, gliding)) : [],
    laid,
    stamps: [
      ...(strip === undefined ? [] : stripShown(strip.at, strip.laid)),
      ...square.stamps,
      ...walkerStamps(sheet, walkers, l.cells, l.thing, gliding),
    ],
    holes: paper.stamps,
    figures: [
      ...paper.figures,
      ...slitFigures(sheet, state, l.cells),
      ...(l.options === null ? [] : optionsShown(chosenRow(scene, state), l.options, walk?.id)),
      ...stopFigures(walk, l.cells),
      ...(l.copies === null ? [] : copiesShown(scene, state, l.copies)),
      ...optionRing(scene, state, pictures),
      ...(l.pieces === null
        ? []
        : piecesShown(scene, state, l.pieces, l.cells, held, (part) => !l.veiled.has(part))),
      ...partOverFigures(scene, state, l.cells),
      ...sumFigures(sheet, l.cells, FLAT_SIZES[l.device].number),
      ...square.figures,
      ...(pile === undefined ? [] : pileRing(pile.heaped, pile.laid, state)),
      ...countFigures(countedAt(sheet, state), l.cells, FLAT_SIZES[l.device].number),
      ...(chosen === undefined
        ? []
        : [
            rect(
              "flat-chosen",
              chosen.x + RING.inset,
              chosen.y + RING.inset,
              chosen.width - 2 * RING.inset,
              chosen.height - 2 * RING.inset,
              RING.r,
            ),
          ]),
    ],
  };
}

/**
 * Every part of the panel in its order, with its box, its label in the text language and what
 * it shows of the state: each cell by its name, its label what it holds — a thing's name, a tile of
 * its colour, "empty", "hole" —, its look that it is chosen, its number in a count and the piece
 * that covers it or that the tutor shows over it, the part the tutor tints it in, and what the
 * tutor shows of a square in it — the lines of the "?", the things left, the filling —; each thing by
 * the part a key names, its box its cell's, its look what its part is laid over; each side a tap
 * cuts, by its name, its look that it is cut; a square's frames, its rows and its columns, a row's
 * and a column's label what it holds as the state fills it, and the row of options of things; then the strip's parts, the
 * options' rows or copies — a copy's look that the tutor shows it the answer —, the card the tutor
 * shows faded as the goal lays it, the walkers and the pieces, as the panel holds them. `from` is
 * the state a lesson's step laid, past which no move of paper is taken back.
 */
export function flatParts(
  scene: Scene,
  state: State,
  l: FlatLayout,
  lang: Language,
  held: Held = HELD_NONE,
  told?: PiecesTold & CutsTold & SquareTold & { readonly key?: string; readonly result?: Lie },
  from?: State,
): readonly StagePart[] {
  const { sheet } = scene;
  const tree = treeOf(scene);
  if (l.picture !== null) return l.picture.parts(state, lang);
  if (tree !== undefined && l.factors !== null) {
    return factorsParts(scene, tree, l.factors, state, lang, held.tree);
  }
  const w = flatWords(lang);
  const named = (id: string): string => {
    const look = sheet.things?.get(id);
    return look === undefined ? id : flatThingName(look, lang);
  };
  const counted = countedAt(sheet, state);
  const chosen = chosenOf(sheet, state);
  const walk = optionWalk(scene, state);
  const square = squareAt(scene, state);
  // What the tutor's showings of a square lay in a cell, in its words, in place of what the state's
  // candidates there say, as they lie in place of them.
  const laidIn = toldIn(square?.filled ?? new Map(), told ?? {});
  const squareTold = new Map<number, string[]>();
  const tell = (cell: number, said: string) =>
    squareTold.set(cell, [...(squareTold.get(cell) ?? []), said]);
  for (const cell of told?.lines ?? []) tell(cell, w.inLines);
  for (const [cell, ids] of laidIn.left) tell(cell, w.candidates(ids.map(named)));
  for (const [cell, id] of laidIn.filling) tell(cell, w.shownThing(named(id)));
  const ownCandidates = (cell: number): string | undefined =>
    laidIn.left.has(cell) || laidIn.filling.has(cell)
      ? undefined
      : candidatesLook(sheet, square, cell, lang);
  const cleared = overlayOf(scene);
  const holds = (cell: number): string => {
    if (cleared !== undefined) return seenSaid(sheet, cleared, state, cell, lang);
    if (sheet.holes.has(cell)) return text(lang).hole;
    const thing = sheet.things?.get(sheet.holds?.get(cell) ?? "");
    if (thing !== undefined) return flatThingName(thing, lang);
    const asked = squareLabel(sheet, square, cell, lang);
    if (asked !== undefined) return asked;
    const color = sheet.marks.get(cell)?.color;
    return color === undefined ? w.empty : w.tile(colorName(color, lang));
  };
  const covered = coveredBy(scene, state, l.pieces);
  const shown = shownOver(sheet, l.pieces, told);
  const paper = paperAt(scene, state);
  const shapes = paper === undefined ? undefined : holeShapes(scene, state);
  const sheetParts = (): StagePart[] =>
    l.cells.map((box, i): StagePart => {
      const n = counted.get(i);
      const under = covered.get(i);
      const faded = shown.get(i);
      const tint = told?.tints?.[i] ?? -1;
      const left = ownCandidates(i);
      return {
        id: cellName(sheet, i),
        label: holds(i),
        look: [
          ...(i === chosen ? [w.chosen] : []),
          ...(i === walk?.stop ? [w.stopsBefore] : []),
          ...(left === undefined ? [] : [left]),
          ...(n === undefined ? [] : [String(n)]),
          ...(under === undefined ? [] : [w.under(under)]),
          ...(faded === undefined ? [] : [w.shownUnder(faded)]),
          ...(tint < 0 ? [] : [w.inPart(tint)]),
          ...(squareTold.get(i) ?? []),
          ...paperLook(paper, i, lang, !unfolds(scene), shapes?.get(i)),
        ].join(", "),
        box,
      };
    });
  // A pile's table has no cells to name: its leaves are its parts.
  const cells =
    l.pile !== null
      ? []
      : l.card === null
        ? sheetParts()
        : cardParts(scene, state, l.cells, l.card, lang);
  const lie = told?.result;
  const result = lie === undefined ? undefined : resultAt(scene, l);
  const laidOn = partLaidLook(scene, state, lang);
  const things = laidThings(sheet, l.cells).map(
    (t): StagePart => ({
      id: t.part,
      label: flatThingName(t.thing, lang),
      look: laidOn.get(t.part) ?? "",
      box: t.box,
      ...(t.outline === undefined ? {} : { outline: t.outline }),
    }),
  );
  const strip = stripOn(scene, state, l);
  const offered = optionStrips(scene);
  // A section's parts the step hides, which the layout lays none of or keeps by their place.
  const unveiled = (section: readonly StagePart[]) => section.filter((p) => !l.veiled.has(p.id));
  return [
    ...cells,
    ...things,
    ...linesParts(paper, l.cells, lang),
    ...sidesParts(scene, state, l.cells, lang),
    ...unveiled(squareParts(scene, l.cells, l.fillBox, lang, told?.boxed, square)),
    ...(strip === undefined ? [] : unveiled(stripParts(strip.options, strip.at, strip.laid, lang))),
    ...layerParts(scene, state, l, lang, told?.key, from),
    ...(offered === undefined || l.options === null
      ? []
      : optionsParts(
          offered.filter(({ id }) => !l.veiled.has(optionPart(id))),
          l.options,
          chosenRow(scene, state),
          lang,
          walk,
        )),
    ...(l.copies === null ? [] : copiesParts(scene, state, l.copies, lang, told?.key)),
    ...(l.pictures === null ? [] : picturesParts(scene, state, l.pictures, lang, told?.key)),
    ...(result === undefined || lie === undefined ? [] : [resultPart(result, lie, lang)]),
    ...walkerParts(sheet, walkersOf(scene, state), l.cells, l.thing, lang),
    ...(l.pieces === null ? [] : unveiled(piecesParts(scene, state, l.pieces, lang, held, told))),
  ];
}

/**
 * The parts of a pile, its leaves, the places of its row and "It cannot be told", or of the clear
 * cards, each card to lay, with the part the tutor shows the answer; or, of paper that opens fold by
 * fold, its slanting lines, its button and its arrow back; or the lines of a grid and their tables.
 */
function layerParts(
  scene: Scene,
  state: State,
  l: FlatLayout,
  lang: Language,
  answer: string | undefined,
  from: State | undefined,
): readonly StagePart[] {
  const heaped = pileOf(scene);
  const cleared = overlayOf(scene);
  return [
    ...(heaped === undefined || l.pile === null
      ? []
      : pileParts(heaped, l.pile, state, lang, answer)),
    ...(cleared === undefined || l.cards === null
      ? []
      : overlayParts(cleared, l.cards, state, lang)),
    ...(l.lines === null ? [] : linesEndsParts(scene.sheet, l.lines, state, lang)),
    ...creaseParts(scene, state, l.cells, lang),
    ...unfoldParts(scene, state, l.unfold, lang, from),
  ];
}

/** The squares of the card the solver's result lays faded beside it; none where there is no card. */
export function resultAt(scene: Scene, l: FlatLayout): readonly Box[] | undefined {
  return l.card === null
    ? undefined
    : resultCells(l.card, l.sheet, scene.sheet.cols, l.width, l.device, FLAT_SIZES[l.device].edge);
}
