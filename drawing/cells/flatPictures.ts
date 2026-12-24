// Pictures of a sheet on the flat panel of cells, worked out with no DOM: "which picture shows the
// card turned". A sheet drawn as a picture is its squares, each in its colour or a quarter of it in
// a colour, a triangle from the square's side to its middle, the shapes in squares in their colours,
// the dots and the bands of its nodes and sides, its signs and the holes punched in it; the card lays its own sheet so as it
// lies, and a task's options that each show a sheet lie under it as small cards, each with its
// letter under it, the picture and its letter its option's part and a tap's target. A picture's
// label says what it shows, square by square and mark by mark, so a screen reader tells the cards
// apart as the eye does.
import {
  type Lie,
  laidCell,
  laidMark,
  laidPlace,
  laidSide,
  upright,
} from "../../kinds/cells/card.js";
import type { Scene } from "../../kinds/cells/kind.js";
import { chosenOption, optionPart } from "../../kinds/cells/options.js";
import { quarterColor, quarterSides } from "../../kinds/cells/quarter.js";
import {
  type CellSign,
  cellName,
  type PlaceMark,
  type Sheet,
  type State,
  signLies,
} from "../../kinds/cells/sheet.js";
import type { Device } from "../cards/picture.js";
import type { Box } from "../frame.js";
import { type Drawn, path, rect, words } from "../line/shapes.js";
import type { StagePart } from "../panel.js";
import { type Copies, copiesOf, fewestLines } from "./flatCuts.js";
import { optionLetters } from "./flatOptions.js";
import { LETTER_TYPE } from "./flatPieces.js";
import { dotFigure, holeStamp, signStamp } from "./flatSigns.js";
import { inMiddle, type Stamp } from "./flatThings.js";
import { colorName, flatWords, type Language, signLiesSaid } from "./text.js";

/** A sheet drawn: its squares, tiles, bands and dots, and its signs and holes, scaled to boxes. */
export interface SheetDrawn {
  readonly figures: readonly Drawn[];
  readonly stamps: readonly Stamp[];
}

/** How large a sign is at a node or a side, as a share of a cell's side. */
export const SIGN_SHARE = 0.56;

/** How wide a band of a side's colour is, as a share of a cell's side, and the least it is. */
export const BAND = { share: 0.12, least: 3 } as const;

/** Whether a lie is the sheet as given, which a sheet of any size may take. */
const isUpright = (lie: Lie): boolean => lie.turn === 0 && !lie.mirrored;

/**
 * Where a cell of the sheet lies as the card lies, by its index; a sheet that is no card lies
 * upright, and its cells keep their places.
 */
export const cellAt = (sheet: Sheet, lie: Lie, cell: number): number =>
  isUpright(lie) ? cell : laidCell(sheet.cols, lie, cell);

/** The point of a node or a side on the stage, by its name, as the sheet lies on its cells. */
export function placeOn(
  sheet: Sheet,
  lie: Lie,
  name: string,
  cells: readonly Box[],
): readonly [number, number] {
  const [x, y] = laidPlace(sheet.cols, lie, name);
  const side = cells[0]?.width ?? 0;
  return [(cells[0]?.x ?? 0) + (x / 2) * side, (cells[0]?.y ?? 0) + (y / 2) * side];
}

/**
 * How far a letter at the sheet's edge stands in from it, as a share of a cell's side: a word laid
 * along the middle line of a card of 2 by 2 reads at its left, its middle and its right, on the
 * card, as the brief of the lesson of mirrors and turns of grade 2 lays it.
 */
export const LETTER_IN = 0.35;

/**
 * Where a mark of a node or a side is drawn on the stage as the sheet lies: at its point, but a
 * letter on the sheet's edge stands in from the edge, so that it is written on the sheet.
 */
export function markOn(
  sheet: Sheet,
  lie: Lie,
  name: string,
  mark: PlaceMark,
  cells: readonly Box[],
): readonly [number, number] {
  const [x, y] = placeOn(sheet, lie, name, cells);
  if (mark.letter === undefined) return [x, y];
  const [px, py] = laidPlace(sheet.cols, lie, name);
  const step = LETTER_IN * (cells[0]?.width ?? 0);
  const inward = (p: number, n: number): number => (p === 0 ? step : p === 2 * n ? -step : 0);
  return [x + inward(px, sheet.cols), y + inward(py, sheet.rows)];
}

/** Each mark of a node, then of a side, in the sheet's order, by its place's name. */
export const placeMarks = (sheet: Sheet): readonly (readonly [string, PlaceMark])[] => [
  ...(sheet.nodeMarks ?? []),
  ...(sheet.sideMarks ?? []),
];

/** The square a sign or a dot's part takes about a point: at least 24 CSS px, as a target is. */
export function aboutPoint([x, y]: readonly [number, number], side: number): Box {
  return { x: x - side / 2, y: y - side / 2, width: side, height: side };
}

/** A side's band of its colour along it, about its middle, as long as a cell. */
function sideBand(
  down: boolean,
  [x, y]: readonly [number, number],
  color: string,
  side: number,
): Drawn {
  const wide = Math.max(BAND.least, Math.round(side * BAND.share));
  return down
    ? rect(`flat-band ${color}`, x - wide / 2, y - side / 2, wide, side)
    : rect(`flat-band ${color}`, x - side / 2, y - wide / 2, side, wide);
}

/** Whether a place's name is a node's, "v<k>:h<k>", and not a side's. */
export const isNode = (name: string): boolean => name.includes(":h");

/**
 * Whether a side, laid by a lie, runs down: a side "v<k>:<row>" runs down as the sheet lies
 * upright, one "h<k>:<col>" across, and a quarter or three quarters lay each the other way.
 */
const runsDown = (name: string, lie: Lie): boolean => name.startsWith("v") === (lie.turn % 2 === 0);

/**
 * What the nodes and sides of a sheet carry, laid as the card lies on the squares of its cells:
 * each side's band of its colour along it, each node's dot of its colour, and each sign at its node
 * or side, turned with the card.
 */
export function marksFigures(sheet: Sheet, cells: readonly Box[], lie: Lie = upright): SheetDrawn {
  const side = cells[0]?.width ?? 0;
  const marks = placeMarks(sheet).map(([name, mark]) => ({
    name,
    mark: laidMark(lie, mark),
    point: placeOn(sheet, lie, name, cells),
    // A letter stands in from the sheet's edge; a dot or a band beside it stays on its place.
    at: markOn(sheet, lie, name, mark, cells),
  }));
  const bands = marks.flatMap(({ name, mark, point }) =>
    mark.color === undefined || isNode(name)
      ? []
      : [sideBand(runsDown(name, lie), point, mark.color, side)],
  );
  const dots = marks.flatMap(({ name, mark, point: [x, y] }) =>
    mark.color === undefined || !isNode(name) ? [] : [dotFigure(mark.color, x, y, side)],
  );
  const signs = marks.flatMap(({ mark, at }) =>
    mark.sign === undefined && mark.letter === undefined
      ? []
      : [signStamp(mark, aboutPoint(at, side * SIGN_SHARE))],
  );
  return { figures: [...bands, ...dots], stamps: signs };
}

/** The corners of a square's side, clockwise, by the side: top, right, bottom, left. */
function sideCorners(
  side: number,
  b: Box,
): readonly [readonly [number, number], readonly [number, number]] {
  const [x0, y0, x1, y1] = [b.x, b.y, b.x + b.width, b.y + b.height];
  if (side === 0)
    return [
      [x0, y0],
      [x1, y0],
    ];
  if (side === 1)
    return [
      [x1, y0],
      [x1, y1],
    ];
  if (side === 2)
    return [
      [x1, y1],
      [x0, y1],
    ];
  return [
    [x0, y1],
    [x0, y0],
  ];
}

/** A quarter of a square in a colour, by its side: the triangle from that side to the middle. */
export function quarterFigure(color: string, side: number, b: Box): Drawn {
  const [[ax, ay], [bx, by]] = sideCorners(side, b);
  const [cx, cy] = [b.x + b.width / 2, b.y + b.height / 2];
  return path(`flat-quarter ${color}`, `M${ax} ${ay} L${bx} ${by} L${cx} ${cy} Z`);
}

/** How far a tile's colour stands in from its square's side, half its edge, in CSS px. */
const EDGE = 0.5;

/**
 * A square's colours, by its quarters' — top, right, bottom, left —: a tile where all four are one
 * colour, else each quarter in a colour.
 */
export function colouredSquare(
  quarters: readonly (string | undefined)[],
  b: Box,
): readonly Drawn[] {
  const [first] = quarters;
  if (first !== undefined && quarters.length === 4 && quarters.every((q) => q === first)) {
    return [rect(`flat-tile ${first}`, b.x, b.y, b.width, b.height)];
  }
  // A tile's edge is the paper's, half a pixel in from the square's: a quarter beside it ends there.
  const inner = {
    x: b.x + EDGE,
    y: b.y + EDGE,
    width: b.width - 2 * EDGE,
    height: b.height - 2 * EDGE,
  };
  return quarters.flatMap((color, side) =>
    color === undefined ? [] : [quarterFigure(color, side, inner)],
  );
}

/** The colours of a cell's quarters by the side each faces — top, right, bottom, left — as the card lies. */
export function laidQuarters(
  sheet: Sheet,
  lie: Lie,
  cell: number,
): readonly (string | undefined)[] {
  const quarters: (string | undefined)[] = [undefined, undefined, undefined, undefined];
  for (let q = 0; q < 4; q++) quarters[laidSide(lie, q)] = quarterColor(sheet, cell * 4 + q);
  return quarters;
}

/** How large a shape in a square is, as a share of the square's side. */
export const CELL_SIGN_SHARE = 0.72;

/** A shape in a square, of its colour, in the square's middle. */
export const cellSignStamp = (sign: CellSign, square: Box): Stamp => ({
  ...signStamp(sign, inMiddle(square, square.width * CELL_SIGN_SHARE)),
  look: `flat-sign ${sign.sign} ${sign.color}`,
});

/**
 * A sheet drawn on the squares of its cells as given, laid as the card lies: each cell's square but
 * a hole's, on the square of the cell it lies on now, its colour a tile over it, or each quarter's
 * a triangle, each turned with the card; what its nodes and sides carry; each shape in a square,
 * turned with the card; and each hole a punch made, of its shape.
 */
export function sheetFigures(sheet: Sheet, cells: readonly Box[], lie: Lie = upright): SheetDrawn {
  const side = cells[0]?.width ?? 0;
  const at = (cell: number): Box | undefined => cells[cellAt(sheet, lie, cell)];
  const squares: Drawn[] = [];
  const tiles: Drawn[] = [];
  for (let cell = 0; cell < sheet.rows * sheet.cols; cell++) {
    const box = at(cell);
    if (box === undefined || sheet.holes.has(cell)) continue;
    squares.push(rect("flat-cell", box.x, box.y, box.width, box.height));
    const square = { x: box.x, y: box.y, width: side, height: side };
    tiles.push(...colouredSquare(laidQuarters(sheet, lie, cell), square));
  }
  const shapes = [...(sheet.signs ?? [])].flatMap(([cell, sign]) => {
    const box = at(cell);
    return box === undefined ? [] : [cellSignStamp(laidMark(lie, sign), box)];
  });
  const marks = marksFigures(sheet, cells, lie);
  const holes = [...(sheet.punches ?? [])].flatMap(([cell, mark]) => {
    const box = at(cell);
    return box === undefined ? [] : [holeStamp(mark, box)];
  });
  return {
    figures: [...squares, ...tiles, ...marks.figures],
    stamps: [...marks.stamps, ...shapes, ...holes],
  };
}

/** An option that shows a sheet: its ID, its letter, and the sheet. */
export interface OptionPicture {
  readonly id: string;
  readonly letter: string;
  readonly sheet: Sheet;
}

/**
 * The pictures of a scene's options, in the options' order, where every option shows a sheet and
 * sets no operation; undefined where the scene has no options or one of them is another kind.
 */
export function optionPictures(scene: Scene): readonly OptionPicture[] | undefined {
  const options = scene.options;
  if (options === undefined) return undefined;
  const letters = optionLetters(options.ids);
  const pictures = options.ids.flatMap((id, i): OptionPicture[] => {
    const sheet = options.sheets?.get(id);
    const sets = options.sets.get(id)?.size ?? 0;
    return sheet === undefined || sets > 0 ? [] : [{ id, letter: letters[i] as string, sheet }];
  });
  return pictures.length === options.ids.length && pictures.length > 0 ? pictures : undefined;
}

/**
 * The sizes of the pictures in CSS px, on one device, as the lesson of mirrors and
 * turns measures them: a cell of 28 on a phone, so four cards of 2 by 2 lie in one line 260 wide, and 40 on an
 * iPad; the least a cell shrinks to so that the pictures lie in fewer lines; the room of a letter
 * under a card; the gaps between cards and lines.
 */
export const PICTURE_SIZES: Readonly<
  Record<
    Device,
    {
      readonly cell: number;
      readonly least: number;
      readonly letter: number;
      readonly pad: number;
      readonly gap: number;
      readonly line: number;
    }
  >
> = {
  phone: { cell: 28, least: 21, letter: 22, pad: 0, gap: 12, line: 12 },
  ipad: { cell: 40, least: 26, letter: 28, pad: 0, gap: 16, line: 14 },
};

/** The cells of the pictures beside paper that opens fold by fold, on an iPad: four sheets of six
 * columns lie in one line there, in sight with the paper and its button. */
const SHEET_CELLS = { cell: 24, least: 22 } as const;

/** The sizes of the pictures on a device, `sheets` those beside paper that opens fold by fold. */
const sizesOf = (on: Device, sheets: boolean) => ({
  ...PICTURE_SIZES[on],
  ...(sheets && on === "ipad" ? SHEET_CELLS : {}),
});

export type PicturesLaid = Copies<OptionPicture>;

/** The least side of a target in CSS px, which a picture is no narrower than. */
const TARGET = 24;

/**
 * The side of a cell of so many pictures of a sheet within a room: the device's, or a smaller one
 * where that lays them in fewer lines — the largest that gives the fewest lines a cell no smaller
 * than the device's least can give, a picture no narrower than a target. So the pictures and the
 * sheet they are told from stand in sight together: five tall sheets of 6 by 4 on a phone lie in
 * two lines, not three.
 */
export function pictureCell(
  n: number,
  cols: number,
  room: number,
  on: Device,
  sheets = false,
): number {
  const sizes = sizesOf(on, sheets);
  return fewestLines(n, cols, room, sizes, Math.max(sizes.least, Math.ceil(TARGET / cols)));
}

/** The pictures laid on a panel of a width from a height down, within a room. */
export const picturesLayout = (
  pictures: readonly OptionPicture[],
  sheet: Pick<Sheet, "rows" | "cols">,
  width: number,
  top: number,
  room: number,
  on: Device,
  sheets = false,
): PicturesLaid =>
  copiesOf(pictures, sheet, width, top, room, {
    ...sizesOf(on, sheets),
    cell: pictureCell(pictures.length, sheet.cols, room, on, sheets),
  });

/** What the pictures draw that no state changes: each sheet as given, and its letter under it. */
export function picturesDrawn(laid: PicturesLaid): SheetDrawn {
  const drawn = laid.copies.map(({ of, cells }) => sheetFigures(of.sheet, cells));
  return {
    figures: [
      ...drawn.flatMap((d) => d.figures),
      ...laid.copies.map(({ of, copy }) =>
        words(
          "flat-piece-name",
          copy.x + copy.width / 2,
          copy.y + copy.height + laid.letter / 2,
          Math.round(laid.letter * LETTER_TYPE),
          of.letter,
        ),
      ),
    ],
    stamps: drawn.flatMap((d) => d.stamps),
  };
}

/**
 * Where a coordinate of a card in half cells lies, in words, on a card of n cells across: its first
 * or last row or column, or its middle; undefined between, where the place's name says it.
 */
function edgeWord(c: number, n: number, first: string, last: string, middle: string) {
  if (c === n) return middle;
  if (c <= 1) return first;
  return c >= 2 * n - 1 ? last : undefined;
}

/** Where a point of a sheet lies, in words — "top left", "middle" —, or its name where none say it. */
function whereSaid(sheet: Sheet, [x, y]: readonly [number, number], name: string, lang: Language) {
  const w = flatWords(lang).where;
  const row = edgeWord(y, sheet.rows, w.top, w.bottom, w.middle);
  const col = edgeWord(x, sheet.cols, w.left, w.right, w.middle);
  if (row === undefined || col === undefined || sheet.rows !== sheet.cols) return name;
  return row === col ? row : w.both(row, col);
}

/** Where a cell of a sheet lies, in words, or its name where none say it. */
const cellWhere = (sheet: Sheet, cell: number, lang: Language): string =>
  whereSaid(
    sheet,
    [2 * (cell % sheet.cols) + 1, 2 * Math.floor(cell / sheet.cols) + 1],
    cellName(sheet, cell),
    lang,
  );

/**
 * A square's colours in words, by its quarters' — top, right, bottom, left —: its colour where all
 * four are one, else each colour once by the sides its quarters face, so a picture of half squares
 * keeps within a label's length; none where it has no colour.
 */
export function quartersSaid(quarters: readonly (string | undefined)[], lang: Language): string[] {
  const w = flatWords(lang);
  const [first] = quarters;
  if (first !== undefined && quarters.length === 4 && quarters.every((q) => q === first)) {
    return [colorName(first, lang)];
  }
  const colors = [...new Set(quarters.filter((color) => color !== undefined))];
  return colors.map((color) =>
    w.quarters(
      colorName(color, lang),
      quarters.flatMap((q, side) =>
        q === color ? [w.quarterSides[quarterSides[side] ?? "top"]] : [],
      ),
    ),
  );
}

/**
 * What a sheet shows, in words, mark by mark in the order it gives them: each square's colour and
 * where it is, or where it is and its coloured quarters, each shape in a square with its colour, where it
 * is, each dot's or band's colour and each sign, where it is, each hole of a shape, and the corners
 * snipped off, each once with every cell that lost it.
 */
export function sheetSaid(sheet: Sheet, lang: Language): readonly string[] {
  const w = flatWords(lang);
  const squares = [...sheet.marks].flatMap(([cell, mark]) => {
    if (mark.color === undefined) return [];
    return [`${colorName(mark.color, lang)} ${cellWhere(sheet, cell, lang)}`];
  });
  const quartered = [
    ...new Set([...(sheet.quarterColors?.keys() ?? [])].map((q) => Math.floor(q / 4))),
  ]
    .sort((a, b) => a - b)
    .map((cell) => {
      const quarters = [0, 1, 2, 3].map((side) => quarterColor(sheet, cell * 4 + side));
      return `${cellWhere(sheet, cell, lang)}: ${quartersSaid(quarters, lang).join(", ")}`;
    });
  const shapes = [...(sheet.signs ?? [])].map(
    ([cell, sign]) => `${w.cellSign(sign)} ${cellWhere(sheet, cell, lang)}`,
  );
  const marks = placeMarks(sheet).flatMap(([name, mark]) => {
    const where = whereSaid(sheet, laidPlace(sheet.cols, upright, name), name, lang);
    return [
      ...(mark.color === undefined
        ? []
        : [`${w.mark(colorName(mark.color, lang), isNode(name))} ${where}`]),
      ...(mark.sign === undefined ? [] : [`${w.signs[mark.sign]} ${where}`]),
    ];
  });
  const corners = new Map<number, string[]>();
  const holes = [...(sheet.punches ?? [])].flatMap(([cell, mark]) => {
    const name = cellName(sheet, cell);
    if (mark.sign === undefined) return [w.hole(undefined, [], name)];
    const { turned, mirrored } = signLies(mark);
    if (mark.sign !== "corner") {
      return [w.hole(w.signs[mark.sign], signLiesSaid(turned, mirrored, lang), name)];
    }
    corners.set(turned, [...(corners.get(turned) ?? []), name]);
    return [];
  });
  const snipped = corners.size === 0 ? [] : [w.snipped([...corners])];
  return [
    ...[...squares, ...quartered, ...shapes, ...marks, ...wordSaid(sheet, lang)],
    ...[...holes, ...snipped],
  ];
}

/**
 * The letters of a sheet as a word, in words: as they read on the sheet as it is drawn, row by row
 * from the top, each from the left, and how they stand — the word's turn where all stand one way,
 * each letter's where they do not; none where the sheet has no letter.
 */
export function wordSaid(sheet: Sheet, lang: Language): readonly string[] {
  const point = (name: string) => laidPlace(sheet.cols, upright, name);
  const lettered = placeMarks(sheet)
    .filter(([, mark]) => mark.letter !== undefined)
    .sort(([a], [b]) => point(a)[1] - point(b)[1] || point(a)[0] - point(b)[0]);
  if (lettered.length === 0) return [];
  const w = flatWords(lang);
  const turnOf = (mark: PlaceMark): number => (mark.turned ?? 0) % 4;
  const turns = new Set(lettered.map(([, mark]) => turnOf(mark)));
  if (turns.size === 1) {
    const letters = lettered.map(([, mark]) => mark.letter as string).join(" ");
    return [w.word(letters, turnOf(lettered[0]?.[1] ?? {}))];
  }
  return [
    w.word(
      lettered.map(([, mark]) => w.letterTurned(mark.letter as string, turnOf(mark))).join(", "),
      0,
    ),
  ];
}

/**
 * The pictures' parts, in their order: each the part a key names, "option-<id>", its box its card
 * and its letter, its label its letter and what it shows, its look that it is chosen and that the
 * tutor shows it the answer, where the option named the answer is it.
 */
export function picturesParts(
  scene: Scene,
  state: State,
  laid: PicturesLaid,
  lang: Language,
  answer?: string,
): readonly StagePart[] {
  const w = flatWords(lang);
  const chosen = scene.options === undefined ? undefined : chosenOption(scene.options, state);
  return laid.copies.map(({ of, box }) => ({
    id: optionPart(of.id),
    label: [of.letter, ...sheetSaid(of.sheet, lang)].join(", "),
    look: [...(of.id === chosen ? [w.chosen] : []), ...(of.id === answer ? [w.answer] : [])].join(
      ", ",
    ),
    box,
  }));
}
