// Where the panel of dots lays a sheet cut apart, in CSS pixels, from the scene and the width alone:
// the sheet to scale, whole, with its cuts dashed, and drawn apart, its parts as far from one
// another as an edge of either takes a finger, both in one room, so that nothing else moves; its two
// lengths beside it, but one the picture leaves blank; its parts each in its own colour, where the
// scene gives them; the part a goal asks tinted; a cut's length,
// asked, supposed or shown, on a pill over the cut, clear of the others; under the sheet the line of
// a sum; and the button that draws it apart. Each cut is two edges, tinted once the parts stand apart. Nothing here names the
// DOM.
import type { Scene } from "../../kinds/dots/kind.js";
import type { Way } from "../../kinds/dots/plane.js";
import { piecePart } from "../../kinds/dots/scene.js";
import {
  APART_BUTTON,
  cutEdgePart,
  cutLength,
  cutPart,
  linesOf,
  moreOf,
  SHEET_PART,
  type Sheet,
  sheetPieces,
  sheetSidePart,
  type sheetSides,
  sumBySides,
} from "../../kinds/dots/sheet.js";
import type { Device } from "../cards/picture.js";
import { type Box, boxAround, type Point } from "../frame.js";
import { type Drawn, path, rect, words } from "../line/shapes.js";
import { wordsWidth } from "../line/words.js";
import type { StagePart } from "../panel.js";
import { pathOf } from "./geometry.js";
import { LENGTH_SIZE, lengthWords } from "./plane.js";
import { cutLabel, type Language, pieceLabel, said, sheetSideLabel, spanLook } from "./text.js";
import {
  buttonFace,
  buttonFigures,
  type LaidButton,
  layButton,
  laySum,
  type SumLine,
  sumRoom,
  sumWords,
} from "./under.js";

/** The most the sheet takes with its gaps, by the device, and its height on a phone over a row. */
const ROOM = {
  phone: { width: 240, height: 180, gap: 28 },
  ipad: { width: 400, height: 260, gap: 32 },
} as const;
const OVER_OPTIONS = 134;
/**
 * The room between the sheet and its lengths or the line under it, half an edge's box, and what is
 * left between the boxes of a cut's two edges once the parts stand apart.
 */
const OFF = 8;
const HALF = 12;
const BETWEEN = 2;
/** The room round a length in its pill, and the least between two of them. */
const PILL = { x: 6, y: 3 } as const;
/** Where along a cut its pill is tried, the first of those clear of the pills before it, once the
 * middles of its stretches between the other cuts are. */
const ALONG = [0.5, 0.3, 0.7, 0.2, 0.8, 0.4, 0.6, 0.12, 0.88] as const;

type SheetSide = (typeof sheetSides)[number];
type Stretch = readonly [Point, Point];

/** A cut at a view: its box, its two edges, each broken where another cut crosses, and its pill. */
interface CutView {
  readonly number: number;
  readonly box: Box;
  readonly edges: readonly [readonly Stretch[], readonly Stretch[]];
  readonly pill: Box;
}

/** The sheet as it stands whole, or its parts apart. */
interface View {
  readonly box: Box;
  readonly pieces: readonly { readonly number: number; readonly box: Box }[];
  readonly cuts: readonly CutView[];
  readonly sides: Readonly<Record<SheetSide, Box>>;
  readonly lengths: readonly { readonly words: string; readonly at: Point }[];
}

export interface LaidSheet {
  readonly whole: View;
  readonly apart: View;
  readonly size: number;
  readonly unit: string | null;
  readonly colors: Sheet["colors"];
  /** Half the box of an edge of a cut, the parts apart: as wide as the gap leaves it. */
  readonly reach: number;
  /** The lengths written, by their ways, in words. */
  readonly written: Readonly<Record<Way, string | null>>;
  /** The cut the goal asks, by its number, which wears a "?"; null where none is. */
  readonly asked: number | null;
  /** The part whose way round the goal asks, by its number, tinted; null where none is. */
  readonly part: number | null;
  /** The line of a sum under the sheet; null where the scene writes none. */
  readonly sum: SumLine | null;
  /** What the answer writes: each cut's length, and the sum of the ways round. */
  readonly answer: { readonly cuts: readonly (string | null)[]; readonly sum: string | null };
  /** How much more an option's length makes, as the line under the sheet writes it. */
  readonly more: (length: number) => string;
  readonly button: LaidButton | null;
  readonly bottom: number;
}

/** What the answer of the goal writes on the sheet. */
function answerOf(sheet: Sheet, scene: Scene): LaidSheet["answer"] {
  const { goal, figured } = scene;
  const none = { cuts: sheet.cuts.map(() => null), sum: null };
  if (goal === null || !("sheet" in goal) || figured === null) return none;
  const lengths = sheet.cuts.map((cut) => cutLength(sheet, cut));
  const said = (length: number) => lengthWords(length, sheet.unit);
  if ("cut" in goal.sheet) {
    const { cut } = goal.sheet;
    return {
      cuts: lengths.map((length, i) => ("more" in cut || cut.of === i + 1 ? said(length) : null)),
      sum: "more" in cut ? `${cut.more} = ${2 * lengths.length} × ${figured.value}` : null,
    };
  }
  if ("whole" in goal.sheet) {
    const { sum, ask } = goal.sheet.whole;
    const { told, sides, side } = sumBySides(sheet);
    const back =
      told === null ? `${sum} = ${sides} × ${side}` : `${sum} = ${told} + ${sides} × ${side}`;
    const round =
      told === null
        ? `4 × (${sum} ÷ ${sides}) = ${figured.value}`
        : `2 × (${sheet.across} + ${sheet.down}) = ${figured.value}`;
    return {
      cuts: sheet.cuts.map((cut, i) =>
        sheet.blank.includes(cut.way) ? said(lengths[i] as number) : null,
      ),
      sum: ask === "round" ? round : back,
    };
  }
  const { of } = goal.sheet.perimeters;
  const piece = of === null ? undefined : sheetPieces(sheet)[of - 1];
  if (piece !== undefined) {
    return { ...none, sum: `2 × (${piece.width} + ${piece.height}) = ${figured.value}` };
  }
  const all = lengths.reduce((a, b) => a + b, 0);
  const round = 2 * (sheet.across + sheet.down);
  return { cuts: lengths.map(said), sum: `${round} + 2 × ${all} = ${figured.value}` };
}

const overlaps = (a: Box, b: Box): boolean =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

/** The sheet at a scale, its parts a gap apart, in the middle of a room. */
function viewOf(
  sheet: Sheet,
  room: Box,
  scale: number,
  gap: number,
  pill: { readonly width: number; readonly height: number },
  size: number,
): View {
  const [xs, ys] = [linesOf(sheet, "down"), linesOf(sheet, "across")];
  const wide = sheet.across * scale + (xs.length - 2) * gap;
  const high = sheet.down * scale + (ys.length - 2) * gap;
  const [left, top] = [room.x + (room.width - wide) / 2, room.y + (room.height - high) / 2];
  const box = { x: left, y: top, width: wide, height: high };
  const pieces = sheetPieces(sheet).map((piece) => ({
    number: piece.number,
    column: piece.column,
    row: piece.row,
    box: {
      x: left + piece.x * scale + piece.column * gap,
      y: top + piece.y * scale + piece.row * gap,
      width: piece.width * scale,
      height: piece.height * scale,
    },
  }));
  const pills: Box[] = [];
  const cuts = sheet.cuts.map((cut): CutView => {
    const down = cut.way === "down";
    const at = (down ? xs : ys).indexOf(cut.at);
    const before = pieces.filter((one) => (down ? one.column : one.row) === at - 1);
    const after = pieces.filter((one) => (down ? one.column : one.row) === at);
    // The far side of the parts before it, and the near side of those past it.
    const edge = (list: typeof pieces, far: boolean): Stretch[] =>
      list.map(({ box: b }): Stretch => {
        const x = b.x + (far ? b.width : 0);
        const y = b.y + (far ? b.height : 0);
        return down
          ? [
              { x, y: b.y },
              { x, y: b.y + b.height },
            ]
          : [
              { x: b.x, y },
              { x: b.x + b.width, y },
            ];
      });
    const edges = [edge(before, true), edge(after, false)] as const;
    const line = boxAround(edges.flat(2), 0);
    const [start, long] = down ? [line.y, line.height] : [line.x, line.width];
    // The middles of its stretches between the cuts that cross it, the longest first.
    const middles = edges[0]
      .map(([a, b]) => (down ? [a.y, b.y] : [a.x, b.x]) as [number, number])
      .sort(([a, b], [c, d]) => Math.round(d - c - (b - a)))
      .map(([a, b]) => (a + b) / 2);
    const tried = [...middles, ...ALONG.map((part) => start + long * part)].map((at): Box => {
      const middle = down
        ? { x: line.x + line.width / 2, y: at }
        : { x: at, y: line.y + line.height / 2 };
      return { x: middle.x - pill.width / 2, y: middle.y - pill.height / 2, ...pill };
    });
    const clear = (one: Box) => pills.every((other) => !overlaps(one, other));
    const place = tried.find(clear) ?? (tried[0] as Box);
    pills.push(place);
    return { number: cut.number, box: boxAround(edges.flat(2), HALF), edges, pill: place };
  });
  const side = (a: Point, b: Point) => boxAround([a, b], HALF);
  const [right, foot] = [left + wide, top + high];
  return {
    box,
    pieces: pieces.map(({ number, box: b }) => ({ number, box: b })),
    cuts,
    sides: {
      top: side({ x: left, y: top }, { x: right, y: top }),
      right: side({ x: right, y: top }, { x: right, y: foot }),
      bottom: side({ x: left, y: foot }, { x: right, y: foot }),
      left: side({ x: left, y: top }, { x: left, y: foot }),
    },
    lengths: (["across", "down"] as const)
      .filter((way) => !sheet.blank.includes(way))
      .map((way) => {
        const said = lengthWords(sheet[way], sheet.unit);
        const at =
          way === "across"
            ? { x: left + wide / 2, y: top - OFF - size / 2 }
            : { x: left - OFF - wordsWidth(said, size) / 2, y: top + high / 2 };
        return { words: said, at };
      }),
  };
}

/** The sheet of a scene from a height down; null on any other scene. */
export function laySheet(
  scene: Scene,
  on: Device,
  edge: number,
  width: number,
  top: number,
  hosted: boolean,
): LaidSheet | null {
  const { sheet, goal } = scene;
  if (sheet === null) return null;
  const size = LENGTH_SIZE[on];
  const written = (way: Way) =>
    sheet.blank.includes(way) ? null : lengthWords(sheet[way], sheet.unit);
  const supposes = scene.plays.has("suppose");
  const { width: most, height: tall, gap: full } = ROOM[on];
  const gap = scene.plays.has("apart") ? full : 0;
  const reach = Math.max(HALF, (gap - BETWEEN) / 2);
  const beside = written("down");
  const taken = beside === null ? 0 : wordsWidth(beside, size) + OFF;
  const high = on === "phone" && scene.box.length > 0 ? OVER_OPTIONS : tall;
  const [columns, rows] = [linesOf(sheet, "down").length - 2, linesOf(sheet, "across").length - 2];
  const wide = Math.min(most, width - 2 * (edge + HALF) - taken);
  const scale = Math.max(
    1 / sheet.across,
    Math.min((wide - columns * gap) / sheet.across, (high - rows * gap) / sheet.down),
  );
  const room = {
    x: (width + taken - (sheet.across * scale + columns * gap)) / 2,
    // With no length over it, the sheet keeps the room of the boxes of its edges.
    y: written("across") === null ? Math.max(top, reach) : top + size + OFF,
    width: sheet.across * scale + columns * gap,
    height: sheet.down * scale + rows * gap,
  };
  // The widest length a cut may wear, an option's too, so that a pill keeps its place whatever it says.
  const longest = Math.max(sheet.across, sheet.down, ...(supposes ? scene.box : []));
  const pill = {
    width: Math.ceil(wordsWidth(lengthWords(longest, sheet.unit), size)) + 2 * PILL.x,
    height: size + 2 * PILL.y,
  };
  const view = (space: number) => viewOf(sheet, room, scale, space, pill, size);
  const answer = answerOf(sheet, scene);
  const asks = goal !== null && "sheet" in goal && "cut" in goal.sheet ? goal.sheet.cut : null;
  const part = goal !== null && "sheet" in goal && "perimeters" in goal.sheet;
  const sum = answer.sum !== null || supposes;
  const foot = room.y + room.height + HALF / 2;
  const under = foot + (sum ? sumRoom(size) : 0);
  const button =
    scene.plays.has("apart") && !hosted
      ? layButton(APART_BUTTON, { lay: "pullApart", take: "putTogether" }, on, width, under)
      : null;
  return {
    whole: view(0),
    apart: view(gap),
    size,
    unit: sheet.unit,
    colors: sheet.colors,
    reach,
    written: { across: written("across"), down: written("down") },
    asked: asks === null ? null : "of" in asks ? asks.of : 1,
    part: part ? (goal.sheet as { perimeters: { of: number | null } }).perimeters.of : null,
    sum: sum ? laySum(size, edge, width, foot) : null,
    answer,
    more: (length) => `${2 * sheet.cuts.length} × ${length} = ${moreOf(sheet, length)}`,
    button,
    bottom: button === null ? under : button.box.y + button.box.height,
  };
}

/** What a state lays of a sheet: whether its parts stand apart, and a length an option supposes. */
export interface SheetHeld {
  readonly apart: boolean;
  readonly cut: number | null;
}

const viewAt = (laid: LaidSheet, apart: boolean): View => (apart ? laid.apart : laid.whole);

/** A length on its cut's pill. */
function pillFigures({ pill }: CutView, said: string, size: number, look: string): Drawn[] {
  const middle = pill.x + pill.width / 2;
  const wide = Math.min(pill.width, Math.ceil(wordsWidth(said, size)) + 2 * PILL.x);
  return [
    rect(`cut-pill${look}`, middle - wide / 2, pill.y, wide, pill.height, 6),
    words(`cut-length${look}`, middle, pill.y + pill.height / 2, size, said),
  ];
}

/** The sheet at a state: its parts, its cuts, its lengths, what an option supposes, the button. */
export function sheetFigures(laid: LaidSheet, held: SheetHeld, lang: Language): Drawn[] {
  const { box, pieces, cuts, lengths } = viewAt(laid, held.apart);
  const { size, sum, button } = laid;
  const { cut: supposed } = held;
  const pills = cuts.flatMap((cut): Drawn[] => {
    if (supposed !== null) {
      return pillFigures(cut, lengthWords(supposed, laid.unit), size, " supposed");
    }
    return cut.number === laid.asked ? pillFigures(cut, "?", size, "") : [];
  });
  return [
    ...(laid.colors === null
      ? []
      : pieces.map(({ number, box: b }) =>
          rect(`piece-colour ${laid.colors?.[number - 1]}`, b.x, b.y, b.width, b.height),
        )),
    ...(held.apart
      ? pieces.map(({ box: b }) => rect("plane", b.x, b.y, b.width, b.height))
      : [rect("plane", box.x, box.y, box.width, box.height)]),
    ...pieces
      .filter(({ number }) => number === laid.part)
      .map(({ box: b }) => rect("part", b.x, b.y, b.width, b.height)),
    ...cuts.flatMap(({ edges }) =>
      held.apart
        ? edges.flat().map((stretch) => path("cut-edge", pathOf(stretch, false)))
        : [path("cut-line", pathOf(edges[0].flat(), false))],
    ),
    ...lengths.map(({ words: said, at }) => words("length", at.x, at.y, size, said)),
    ...pills,
    ...(supposed !== null && sum !== null
      ? [sumWords("sum-supposed", sum, laid.more(supposed))]
      : []),
    ...(button === null ? [] : buttonFigures(button, held.apart, lang)),
  ];
}

/** The answer over the sheet, in the solver's green: the cuts' lengths, and the sum they make. */
export function sheetShown(laid: LaidSheet, apart: boolean): Drawn[] {
  const { answer, sum, size } = laid;
  return [
    ...viewAt(laid, apart).cuts.flatMap((cut, i) => {
      const said = answer.cuts[i] ?? null;
      return said === null ? [] : pillFigures(cut, said, size, " told");
    }),
    ...(answer.sum === null || sum === null ? [] : [sumWords("told", sum, answer.sum)]),
  ];
}

/** What the answer says on the parts: each cut's length, and on the sheet the sum they make. */
export function sheetTold({ answer }: LaidSheet, lang: Language): [string, string][] {
  const told = (id: string, words: string | null): [string, string][] =>
    words === null ? [] : [[id, `${said(lang).answer}: ${words}`]];
  return [
    ...told(SHEET_PART, answer.sum),
    ...answer.cuts.flatMap((words, i) => told(cutPart(i + 1), words)),
  ];
}

/** Half of a box along a cut, before it or past it, where the parts stand together. */
function halfOf(box: Box, edge: 0 | 1): Box {
  return box.height > box.width
    ? { ...box, x: box.x + (edge * box.width) / 2, width: box.width / 2 }
    : { ...box, y: box.y + (edge * box.height) / 2, height: box.height / 2 };
}

/** Every part of the sheet at a state, in the kind's order, with what it shows. */
export function sheetStageParts(laid: LaidSheet, held: SheetHeld, lang: Language): StagePart[] {
  const w = said(lang);
  const { box, pieces, cuts, sides } = viewAt(laid, held.apart);
  const supposed = held.cut === null ? "" : `${w.counted}: ${lengthWords(held.cut, laid.unit)}`;
  return [
    {
      id: SHEET_PART,
      label: w.sheet,
      look: [held.apart ? w.apart : w.together, spanLook(laid.written, lang)]
        .filter((one) => one !== "")
        .join("; "),
      box,
    },
    ...(["top", "right", "bottom", "left"] as const).map((side) => ({
      id: sheetSidePart(side),
      label: sheetSideLabel(side, lang),
      look: laid.written[side === "top" || side === "bottom" ? "across" : "down"] ?? "",
      box: sides[side],
    })),
    ...cuts.flatMap(({ number, box: line, edges }) => [
      {
        id: cutPart(number),
        label: cutLabel(number, null, lang),
        look: supposed !== "" ? supposed : number === laid.asked ? w.asked : "",
        box: line,
      },
      ...([1, 2] as const).map((edge) => ({
        id: cutEdgePart(number, edge),
        label: cutLabel(number, edge, lang),
        look: "",
        box: held.apart
          ? boxAround(edges[(edge - 1) as 0 | 1].flat(), laid.reach)
          : halfOf(line, (edge - 1) as 0 | 1),
      })),
    ]),
    ...pieces.map(({ number, box: b }) => ({
      id: piecePart(number),
      label: pieceLabel(number, lang, laid.colors?.[number - 1]),
      look: number === laid.part ? w.asked : "",
      box: b,
    })),
    ...(laid.button === null
      ? []
      : [
          {
            id: laid.button.id,
            label: buttonFace(laid.button, held.apart, lang),
            look: "",
            box: laid.button.box,
          },
        ]),
  ];
}
