// Where the panel of bars lays a scene of the mode of parts, in CSS pixels, from the scene, the
// width and the counts of a state: top down, the groups side by side in lines, each in its holder
// with its label over it and its buttons under it, each thing a picture with the strip of its parts
// under it, in two lines past four parts — a fence hiding what the scene gives behind it, or
// showing heads over it, in lines as even as they go —; past a hairline the bar of the whole, a cell for each part with its
// number under it, the gaps between neighbouring cells and the room of one thing's parts past its
// end; and the options as pills. A group keeps the room the scene gives it and the bar the room
// past its end, so that a scene whose next step adds things lays every group, cell and option where
// the step before laid it; only a group grown past its room, or things past the bar's kept room,
// move what lies under them. An option a lesson's step hides is not laid, its room left empty, and
// the options' last lines hidden whole take none, as nothing lies under them, so the panel grows at
// its bottom alone. What a state fills, counts and chooses is shown.ts's. Nothing here names the
// DOM.

import { type Counts, type Standing, standing } from "../../kinds/bars/counts.js";
import {
  addPart,
  DEAL_PART,
  growPart,
  hiddenOptions,
  hidesGrow,
  optionPart,
  PACK_PART,
  UNDO_PART,
  YEAR_BACK_PART,
  YEAR_PART,
} from "../../kinds/bars/parts.js";
import {
  type Group,
  headsGroup,
  type Option,
  type PartName,
  pictureOf,
  type Scene,
  showsCards,
  type Thing,
} from "../../kinds/bars/scene.js";
import type { Picture } from "../../kinds/line/things.js";
import { type Device, device, reckon } from "../cards/picture.js";
import type { Box } from "../frame.js";
import { holderFigures } from "../holders.js";
import { GAP_LEAST } from "../line/layout.js";
import { PICTURES } from "../line/pictures.js";
import { type Drawn, path, rect, words } from "../line/shapes.js";
import { thingFigures } from "../line/thing.js";
import { type Aimed, type LaidPill, pillsUnder } from "../panel.js";
import { HEAD_FIGURES, PART_FIGURES } from "./parts.js";

/** Figures in a square of 100, laid in a box: a picture, a part's figure, a head. */
export interface Stamp {
  readonly el: "stamp";
  readonly box: Box;
  readonly figures: readonly Drawn[];
  /** Its look where it is not a thing's own, as a thing the solver lays faded. */
  readonly look?: string;
}

/** What the panel lays, in its order, back to front. */
export type Figure = Drawn | Stamp;

export const stamp = (box: Box, figures: readonly Drawn[], look?: string): Stamp =>
  look === undefined ? { el: "stamp", box, figures } : { el: "stamp", box, figures, look };

/** The sizes of the panel on a phone and on an iPad, in CSS px. */
export interface Sizes {
  /** How far the panel keeps what it lays from its sides, and the room above and under all. */
  readonly edge: number;
  readonly top: number;
  /** A thing's picture, and the pitch of things side by side. */
  readonly thing: number;
  readonly pitch: number;
  /** The room between a holder's edge and its things, across and down. */
  readonly pad: { readonly x: number; readonly y: number };
  /** The room between two groups of a line, between two lines of things, and two lines of groups. */
  readonly between: number;
  readonly rowGap: number;
  readonly lines: number;
  /** A cell of a thing's strip, and the room between its picture and its strip. */
  readonly strip: { readonly width: number; readonly height: number; readonly gap: number };
  /** A group's label, its type's size. */
  readonly label: number;
  /** A button under a group, the room between two, and the room above them. */
  readonly button: {
    readonly width: number;
    readonly height: number;
    readonly gap: number;
    readonly above: number;
  };
  /** A holder's rim, rail or ground, and a tree's trunk under its crown. */
  readonly holder: { readonly edge: number; readonly trunk: number };
  /** The bar: the room above and under its hairline, a cell's height, a number's and a step's size. */
  readonly bar: {
    readonly above: number;
    readonly cell: number;
    readonly number: number;
    readonly step: number;
    readonly lineGap: number;
  };
  /** An option's pill: its height, its least width, its type, the room inside and between two. */
  readonly option: {
    readonly above: number;
    readonly height: number;
    readonly least: number;
    readonly pad: number;
    readonly size: number;
    readonly gap: number;
  };
}

/**
 * The sizes of the lesson's brief: on a phone of 390 CSS px, whose panel is 298 wide, the things'
 * pictures 32 at a pitch of 32, nine in a line, their strips' cells 8 by 12, the buttons and the
 * options 44 by 36; on an iPad, at the test host's 640, the things 40.
 */
export const SIZES: Readonly<Record<Device, Sizes>> = {
  phone: {
    edge: 2,
    top: 8,
    thing: 32,
    pitch: 32,
    pad: { x: 0, y: 4 },
    between: 6,
    rowGap: 4,
    lines: 10,
    strip: { width: 8, height: 12, gap: 2 },
    label: 12,
    button: { width: 44, height: 36, gap: 6, above: 6 },
    holder: { edge: 3, trunk: 8 },
    bar: { above: 8, cell: 24, number: 9, step: 10, lineGap: 4 },
    option: { above: 10, height: 36, least: 44, pad: 10, size: 15, gap: 8 },
  },
  ipad: {
    edge: 8,
    top: 12,
    thing: 40,
    pitch: 48,
    pad: { x: 4, y: 6 },
    between: 12,
    rowGap: 6,
    lines: 14,
    strip: { width: 10, height: 14, gap: 3 },
    label: 14,
    button: { width: 56, height: 44, gap: 8, above: 8 },
    holder: { edge: 5, trunk: 12 },
    bar: { above: 12, cell: 32, number: 11, step: 12, lineGap: 6 },
    option: { above: 14, height: 44, least: 56, pad: 14, size: 18, gap: 12 },
  },
};

/** The room between two cells of the bar. */
export const CELL_GAP = 2;

/**
 * How the bar lies on a device: on a phone a whole of up to 14 in one line at a pitch of 21, one of
 * 15 to 20 in lines of ten at a pitch of 28; on an iPad up to 20 in one line at a pitch of 30. A
 * panel narrower than the brief's lays the cells closer.
 */
export function barGrid(whole: number, on: Device): { perLine: number; pitch: number } {
  if (on === "ipad") return { perLine: 20, pitch: 30 };
  return whole <= 14 ? { perLine: 14, pitch: 21 } : { perLine: 10, pitch: 28 };
}

/** The most lines a phone's bar lays at its full height. */
const FULL_LINES = 4;

/** A cell's height in a phone's bar of more lines, and the room under the last thing of each line. */
const LOW_LINE = { cell: 16, lineGap: 0 };

/**
 * The height of a cell of the bar and the room between two lines of it: lower on a phone where the
 * bar keeps more than four lines, so that it leaves the statement over it its size. The numbers and
 * the room of the counts in steps under a cell keep theirs.
 */
function barLines(kept: number, on: Device): { readonly cell: number; readonly lineGap: number } {
  const { cell, lineGap } = SIZES[on].bar;
  return on === "phone" && kept > FULL_LINES ? LOW_LINE : { cell, lineGap };
}

/** How far down a head's square the fence over it begins: the face and its eyes seen over it. */
export const HEADS_FENCE = 0.6;

/**
 * The least room between the strips of two things side by side: a strip of four parts at the
 * phone's pitch of 32 takes cells narrower than the brief's 8, so that two strips never read as
 * one.
 */
export const STRIP_APART = 4;

/**
 * The most cells of a thing's strip in a line: a strip of more lies in two lines, the first the
 * fuller, as an insect's six legs lie three a side, since six cells side by side at the phone's
 * pitch would be under five wide.
 */
export const STRIP_LINE = 4;

/** How many lines a strip of so many parts takes: none with no parts. */
export const stripLines = (parts: number): number => (parts === 0 ? 0 : parts > STRIP_LINE ? 2 : 1);

/** The least side of a target a finger taps. */
export const TARGET = 24;

/** How a thing of a row came to stand past what the scene gives its group: added, or moved there. */
export type Came = "added" | "moved";

/** A thing as the panel lays it: where it stands, its picture, its strip, and its slot. */
export interface LaidThing {
  readonly standing: Standing;
  readonly thing: Thing;
  /** The square of its picture, or of its head over a fence. */
  readonly picture: Box;
  /** Each cell of its strip, from the left; none for a thing with no parts. */
  readonly strip: readonly Box[];
  /** Its part's box: its picture and its strip, which a fence covers where it hides the thing. */
  readonly box: Box;
  /**
   * How it came past what the scene gives its group, laid in its tint in a row; in the mode of
   * parts, where nothing moves, added, in no tint of its own; else null.
   */
  readonly came: Came | null;
}

/**
 * A button under a group: one that puts a thing into it, one that grows its heads, one that deals a
 * round out, one that packs a box of a size, one that takes the last box back, or one that passes
 * a year or goes back one, by its sign.
 */
export type ButtonMove =
  | { readonly add: { readonly to: string; readonly thing: string } }
  | {
      readonly grow: {
        readonly in: string;
        readonly more: number;
        readonly part: PartName | null;
      };
    }
  | { readonly deal: { readonly thing: string } }
  | { readonly pack: { readonly thing: string; readonly size: number } }
  | { readonly year: { readonly count: 1 | -1 } }
  | { readonly undo: true };

export interface LaidButton {
  /** Its part: `add-<group>-<thing>`, `grow-<group>`, `deal`, `pack`, `undo`, `year` or `year-back`. */
  readonly id: string;
  readonly box: Box;
  readonly move: ButtonMove;
}

export interface LaidGroup {
  readonly group: Group;
  /** Its place among the scene's groups, from 1, which names its tint on the bar. */
  readonly n: number;
  /** Its holder's box: its things, and a tree's trunk under them. */
  readonly box: Box;
  readonly label: { readonly x: number; readonly y: number; readonly size: number } | null;
  readonly buttons: readonly LaidButton[];
  /** Each slot it keeps for a thing, from its left and down, those its things stand in first. */
  readonly slots: readonly Box[];
  /** In bands, its row's lines past the first, each a box a tap on the row lands in too. */
  readonly lines: readonly Box[];
  /** In rows, where it stands for copies like it: how many, and the middle of their words. */
  readonly copies: {
    readonly count: number;
    readonly x: number;
    readonly y: number;
    readonly size: number;
  } | null;
}

/** A place in a row that a thing has left, under the part of the thing that stood there last. */
export interface LaidPlace {
  readonly part: string;
  readonly group: string;
  readonly box: Box;
}

/** Slots a group keeps past its things for as many more, while the solver lays them faded. */
export interface Spare {
  readonly group: string;
  readonly count: number;
}

/** How many slots past its things a group keeps for the spares given. */
export const spareIn = (spares: readonly Spare[], group: string): number =>
  spares.reduce((sum, spare) => sum + (spare.group === group ? spare.count : 0), 0);

/** A cell of the bar, by its number from 1; past the bar's end where the things make more. */
export interface LaidCell {
  readonly n: number;
  readonly box: Box;
  readonly over: boolean;
  /** Where its number is written, under it, and where a step's count is, under its number. */
  readonly number: { readonly x: number; readonly y: number };
  readonly step: { readonly x: number; readonly y: number };
}

/** The gap between a cell and the next, by the first's number: its part `<n>-<n+1>`. */
export interface LaidGap {
  readonly from: number;
  readonly box: Box;
}

export interface LaidBar {
  readonly whole: number;
  /** The box round its cells 1 to its whole, the part `whole`. */
  readonly box: Box;
  /** Its cells, then those past its end the things fill. */
  readonly cells: readonly LaidCell[];
  readonly gaps: readonly LaidGap[];
}

export type LaidOption = LaidPill<Option>;

/** A box packed, by its number from 1, with the things it holds and those packed up to it. */
export interface LaidBox {
  readonly n: number;
  readonly count: number;
  readonly sum: number;
  readonly box: Box;
}

/** A row of a kind, in rows by kind: the kind's ID, its part, and the box round the row. */
export interface LaidRow {
  readonly id: string;
  readonly thing: string;
  readonly box: Box;
}

export interface Layout {
  readonly device: Device;
  readonly width: number;
  readonly height: number;
  /** The rows of kinds, top down, where the rows are by kind; none elsewhere. */
  readonly rows: readonly LaidRow[];
  readonly groups: readonly LaidGroup[];
  /** Every thing as it stands, group by group, each group's from its left. */
  readonly things: readonly LaidThing[];
  /** The places in rows that things have left, laid as faint rings; none in parts. */
  readonly left: readonly LaidPlace[];
  /** The boxes packed, in their order, each round its line of things; none elsewhere. */
  readonly boxes: readonly LaidBox[];
  /** The years passed, back below 0, and where they are written, between the buttons of year. */
  readonly time: {
    readonly years: number;
    readonly x: number;
    readonly y: number;
    readonly size: number;
  } | null;
  /** The pairs of two rows the state joins, each by its upper thing's part and its lower's. */
  readonly pairs: readonly (readonly [upper: string, lower: string])[];
  readonly bar: LaidBar | null;
  readonly options: readonly LaidOption[];
  /** What a tap acts on, in the keys' order: the buttons, then the options where one chooses. */
  readonly targets: readonly Aimed[];
  /** What the panel lays at these counts, back to front. */
  readonly figures: readonly Figure[];
}

export {
  addPart,
  cellPart,
  gapPart,
  growPart,
  optionPart,
  WHOLE_PART,
} from "../../kinds/bars/parts.js";

/** Whether a scene lays the mode of parts, which this module lays: no rows; rows.ts lays rows. */
export const inParts = (scene: Scene): boolean => scene.rows === null;

/** A button's room under a group, and whether the scene plays it there or only keeps its room. */
interface Kept {
  readonly move: ButtonMove;
  readonly played: boolean;
}

/** The heads' button: it gives a head as many parts more as the grown kind has than the plain. */
function growOf(scene: Scene, group: Group): ButtonMove | null {
  const heads = group.heads;
  if (heads === null) return null;
  const plain = scene.things.get(heads.plain) as Thing;
  const grown = scene.things.get(heads.grown) as Thing;
  const more = (grown.parts as number) - (plain.parts as number);
  return { grow: { in: group.id, more, part: grown.part } };
}

/**
 * The buttons whose room a group keeps: one for each thing the scene lets join it, and the heads'
 * one where the scene lets them grow, each played but the heads' one a step hides; and, unplayed,
 * the one the goal adds things by. So the steps of a lesson's key before the one of taps lay every
 * cell and option where it lays them. Heads that never grow, as a riddle's, keep no room, and the
 * numbers to choose lie nearer.
 */
function buttonsOf(scene: Scene, group: Group, hidden: readonly string[]): Kept[] {
  const kept: Kept[] = scene.adds
    .filter((add) => add.to === group.id)
    .map((add) => ({ move: { add: { to: add.to, thing: add.thing } }, played: true }));
  const goal = scene.goal;
  if (
    goal?.asks === "reach" &&
    goal.to === group.id &&
    !scene.adds.some((add) => add.to === goal.to && add.thing === goal.thing)
  ) {
    kept.push({ move: { add: { to: goal.to, thing: goal.thing } }, played: false });
  }
  const grow = growOf(scene, group);
  if (grow !== null && scene.grow) {
    kept.push({ move: grow, played: !hidesGrow(group.id, hidden) });
  }
  return kept;
}

/** A button's part. */
export const buttonId = (move: ButtonMove): string => {
  if ("add" in move) return addPart(move.add.to, move.add.thing);
  if ("grow" in move) return growPart(move.grow.in);
  if ("year" in move) return move.year.count > 0 ? YEAR_PART : YEAR_BACK_PART;
  if ("undo" in move) return UNDO_PART;
  return "deal" in move ? DEAL_PART : PACK_PART;
};

/**
 * The parts one thing more brings to the bar, of what the scene lets join or grow or its goal adds:
 * the room the bar keeps past its end, so that a thing too many, on the step of taps
 * of a lesson's key, runs into it and moves nothing. None where nothing is added or grown.
 */
export function oneMore(scene: Scene): number {
  const parts = (id: string): number => scene.things.get(id)?.parts ?? 0;
  const goal = scene.goal;
  const added = [
    ...scene.adds.map((add) => parts(add.thing)),
    ...(goal?.asks === "reach" ? [parts(goal.thing)] : []),
  ];
  const heads = headsGroup(scene.groups)?.heads ?? null;
  const grown = heads !== null && scene.grow ? [parts(heads.grown) - parts(heads.plain)] : [];
  return Math.max(0, ...added, ...grown);
}

/**
 * How many parts a tap on a head takes back: what it has grown by, on a scene that lets heads grow
 * and a step that shows their button; null of a plain head and of any other thing.
 */
export function goesBack(l: Pick<Layout, "groups">, t: LaidThing): number | null {
  const { group, thing } = t.standing;
  const laid = l.groups.find((g) => g.group.id === group);
  if (laid === undefined || laid.group.heads?.grown !== thing) return null;
  for (const { move } of laid.buttons) if ("grow" in move) return move.grow.more;
  return null;
}

/** How a fence lies: over all its group, hiding it; behind things the scene lets join it; or heads. */
type FenceWay = "closed" | "open" | "heads";

function fenceWay(scene: Scene, group: Group): FenceWay | null {
  if (group.holder !== "fence") return null;
  if (group.heads !== null) return "heads";
  return scene.adds.some((add) => add.to === group.id) ? "open" : "closed";
}

/** A fence's figures with no "?": the planks and the rails alone, where it hides nothing. */
const planksOnly = (box: Box, s: Sizes): Drawn[] =>
  holderFigures("fence", box, s.holder).filter((d) => d.look !== "h-fence-ask");

/** A group as its line lays it, before its box is placed. */
interface Planned {
  readonly group: Group;
  readonly n: number;
  readonly things: readonly Standing[];
  readonly cols: number;
  readonly slots: number;
  readonly rows: number;
  readonly width: number;
  readonly buttons: readonly Kept[];
}

/** The groups in lines of the panel's width, each line as many groups as it holds side by side. */
function groupLines(planned: readonly Planned[], room: number, between: number): Planned[][] {
  const lines: Planned[][] = [];
  let used = 0;
  for (const p of planned) {
    const line = lines.at(-1);
    if (line !== undefined && used + between + p.width <= room) {
      line.push(p);
      used += between + p.width;
    } else {
      lines.push([p]);
      used = p.width;
    }
  }
  return lines;
}

/**
 * A box of things, a pack of ten or the box on pack's button: its frame, and its things small
 * inside it in two rows, the first the fuller, as many across as half of them, a lone one in one
 * row.
 */
export function packFigures(box: Box, picture: Picture, count: number, look = "pack"): Figure[] {
  const across = Math.max(1, Math.ceil(count / 2));
  const lines = count > 1 ? 2 : 1;
  const side = Math.min((box.height - 2) / lines, (box.width - 4) / across);
  const left = box.x + (box.width - across * side) / 2;
  const top = box.y + (box.height - lines * side) / 2;
  return [
    rect(look, box.x, box.y, box.width, box.height, 4),
    ...Array.from({ length: count }, (_, k) =>
      stamp(
        {
          x: left + (k % across) * side,
          y: top + Math.floor(k / across) * side,
          width: side,
          height: side,
        },
        PICTURES[picture],
      ),
    ),
  ];
}

/** A button's sign: what its tap does to the things, or to every row's count. */
function signOf(move: Exclude<ButtonMove, { readonly undo: true }>): string {
  if ("grow" in move) return `+${move.grow.more}`;
  if ("year" in move) return move.year.count > 0 ? "+1" : "−1";
  return "deal" in move ? "÷" : "+";
}

/** An arrow that turns back to the left, its middle given: its head, then its bend. */
export const backArrow = (x: number, y: number): Drawn =>
  path(
    "button-undo",
    `M${x - 3} ${y - 8} L${x - 8} ${y - 3} L${x - 3} ${y + 2} M${x - 8} ${y - 3} L${x + 3} ${y - 3} A5 5 0 0 1 ${x + 3} ${y + 7} L${x - 3} ${y + 7}`,
  );

/**
 * The figures of a button: its box, and its sign beside its icon — "+" and the thing's picture,
 * "+2" and the part's figure, "÷" and the thing dealt out, "+" and a box of the size packed, or
 * "+1" and "−1" beside a birthday's cake, as everyone is a year older on it; "+2" alone, where the
 * heads are cards, whose parts have no figure; or an arrow back alone, where it takes a box back.
 */
export function buttonFigures(scene: Scene, b: LaidButton): Figure[] {
  const { x, y, width: w, height: h } = b.box;
  const { move } = b;
  if ("undo" in move) return [rect("button", x, y, w, h, 8), backArrow(x + w / 2, y + h / 2)];
  if ("grow" in move && move.grow.part === null) {
    return [
      rect("button", x, y, w, h, 8),
      words("button-face", x + w / 2, y + h / 2, 16, signOf(move)),
    ];
  }
  const small = "grow" in move || "year" in move;
  const icon = small ? Math.min(h - 20, w / 3) : Math.min(h - 12, w / 2 - 2);
  const picture = (thing: string) => pictureOf(scene.things.get(thing) as Thing);
  const sign = signOf(move);
  // The minus is the widest sign, and the cake keeps clear of it.
  const at = "year" in move ? 0.75 : 0.7;
  const iconBox = { x: x + w * at - icon / 2, y: y + (h - icon) / 2, width: icon, height: icon };
  const figures: Figure[] =
    "pack" in move
      ? packFigures(
          { ...iconBox, height: icon * 0.6, y: iconBox.y + icon * 0.2 },
          picture(move.pack.thing),
          move.pack.size,
          "pack-icon",
        )
      : [
          stamp(
            iconBox,
            "grow" in move
              ? PART_FIGURES[move.grow.part as PartName]
              : PICTURES[
                  "year" in move
                    ? "cake"
                    : picture("add" in move ? move.add.thing : move.deal.thing)
                ],
          ),
        ];
  return [
    rect("button", x, y, w, h, 8),
    words("button-face", x + w * 0.3, y + h / 2, 16, sign),
    ...figures.map((figure) => ({ ...figure, look: `${figure.look ?? "thing"} button-icon` })),
  ];
}

/**
 * A thing's picture and the strip of its parts in a slot: the picture centred at its top, a cell
 * for each part under it, narrower where two strips side by side would lie less than
 * `STRIP_APART` apart, past `STRIP_LINE` of them in two lines.
 */
export function placed(
  slot: Box,
  thing: Thing,
  on: Device,
): { readonly picture: Box; readonly strip: readonly Box[] } {
  const s = SIZES[on];
  const picture: Box = {
    x: slot.x + (slot.width - s.thing) / 2,
    y: slot.y,
    width: s.thing,
    height: s.thing,
  };
  const count = thing.parts ?? 0;
  const across = Math.ceil(count / Math.max(1, stripLines(count)));
  const cellWidth = Math.min(s.strip.width, (slot.width - STRIP_APART) / Math.max(1, across));
  const stripLeft = picture.x + (s.thing - across * cellWidth) / 2;
  const strip = Array.from({ length: count }, (_, k) => ({
    x: stripLeft + (k % across) * cellWidth,
    y: picture.y + s.thing + s.strip.gap + Math.floor(k / across) * s.strip.height,
    width: cellWidth,
    height: s.strip.height,
  }));
  return { picture, strip };
}

/** What stands in a thing's square: its picture, or a head's face or card. */
function faceOf(thing: Thing, head: boolean): readonly Drawn[] {
  if (thing.picture === null) return thingFigures({ card: thing.parts as number, dots: false });
  return head ? HEAD_FIGURES : PICTURES[thing.picture];
}

/** A thing's picture, or a head; in a look of its own where one is given. */
export const pictureFigure = (
  t: Pick<LaidThing, "picture" | "thing"> & { readonly standing: { readonly head: boolean } },
  look?: string,
): Figure => stamp(t.picture, faceOf(t.thing, t.standing.head), look);

/**
 * The strip of a thing's parts under its picture, each cell with its part's figure; faded where
 * the solver lays it.
 */
export function stripFigures(t: Pick<LaidThing, "strip" | "thing">, faded = false): Figure[] {
  const part = t.thing.part;
  const look = faded ? "thing faded" : undefined;
  return t.strip.flatMap((cell): Figure[] => [
    rect(faded ? "strip faded" : "strip", cell.x, cell.y, cell.width, cell.height, 1),
    ...(part === null
      ? []
      : [
          stamp(
            {
              x: cell.x,
              y: cell.y + (cell.height - cell.width) / 2,
              width: cell.width,
              height: cell.width,
            },
            PART_FIGURES[part],
            look,
          ),
        ]),
  ]);
}

/** The bar's cells in lines, each line from the same left, and the gaps between neighbours. */
function barOf(scene: Scene, things: readonly Standing[], on: Device, width: number, top: number) {
  const s = SIZES[on];
  const whole = scene.whole as number;
  const grid = barGrid(whole, on);
  const pitch = Math.min(grid.pitch, (width - 2 * s.edge + CELL_GAP) / grid.perLine);
  const cellWidth = pitch - CELL_GAP;
  const left = (width - (grid.perLine * pitch - CELL_GAP)) / 2;
  const kept = Math.ceil((whole + oneMore(scene)) / grid.perLine);
  const { cell: cellHeight, lineGap } = barLines(kept, on);
  const lineHeight = cellHeight + 2 + 1.2 * s.bar.number + 1.2 * s.bar.step + lineGap;
  // The things fill the bar past its end only where it fills: one more thing than the parts
  // leave runs into the room kept for it, more than that into lines that move what is under them.
  const filled = scene.fill
    ? Math.max(whole, ...things.map(({ cells }) => (cells === null ? 0 : cells[1])))
    : whole;
  const lines = Math.max(kept, Math.ceil(filled / grid.perLine));
  const cells: LaidCell[] = Array.from({ length: filled }, (_, i) => {
    const line = Math.floor(i / grid.perLine);
    const x = left + (i % grid.perLine) * pitch;
    const y = top + line * lineHeight;
    const number = { x: x + cellWidth / 2, y: y + cellHeight + 2 + 0.6 * s.bar.number };
    return {
      n: i + 1,
      box: { x, y, width: cellWidth, height: cellHeight },
      over: i + 1 > whole,
      number,
      step: { x: number.x, y: number.y + 0.6 * s.bar.number + 0.6 * s.bar.step },
    };
  });
  const frame = Math.max(GAP_LEAST, CELL_GAP);
  // A gap's frame lies centred between its two cells; at the end of a line, past the line's last
  // cell, where a bar drawn after it reads.
  const gaps: LaidGap[] = cells.slice(0, whole - 1).map((c) => ({
    from: c.n,
    box: {
      x: Math.min(c.box.x + cellWidth + CELL_GAP / 2 - frame / 2, width - frame),
      y: c.box.y,
      width: frame,
      height: cellHeight,
    },
  }));
  const ends = cells.slice(0, whole).map((c) => c.box);
  const right = Math.max(...ends.map((b) => b.x + b.width));
  const bottom = Math.max(...ends.map((b) => b.y + b.height));
  const bar: LaidBar = {
    whole,
    box: { x: left, y: top, width: right - left, height: bottom - top },
    cells,
    gaps,
  };
  return { bar, height: lines * lineHeight - lineGap };
}

/** The bar's figures: each cell, a cell past the end dashed, and the numbers under them. */
function barFigures(bar: LaidBar, s: Sizes): Drawn[] {
  return bar.cells.flatMap((c) => [
    rect(c.over ? "cell over" : "cell", c.box.x, c.box.y, c.box.width, c.box.height, 2),
    words(
      c.over ? "cell-number over" : "cell-number",
      c.number.x,
      c.number.y,
      s.bar.number,
      String(c.n),
    ),
  ]);
}

/**
 * The panel laid for a scene of the mode of parts at a width and the counts of a state; with spare
 * slots kept past a group's things where the solver lays things faded there, which moves what lies
 * beside and under the group only where its room holds fewer; without the options a lesson's step
 * hides, by `hidden`.
 */
export function layout(
  scene: Scene,
  width: number,
  counts: Counts,
  spares: readonly Spare[] = [],
  hidden: readonly string[] = [],
  hosted = false,
): Layout {
  const on = device(width);
  const s = SIZES[on];
  const room = width - 2 * s.edge;
  const stood = standing(scene, counts);
  // A slot holds the tallest strip of the scene's things, one line of cells or two.
  const heightOf = (parts: number): number =>
    s.thing + (parts === 0 ? 0 : s.strip.gap + stripLines(parts) * s.strip.height);
  const slotHeight = heightOf(
    Math.max(...[...scene.things.values()].map((thing) => thing.parts ?? 0)),
  );
  // The most things side by side: those the brief's pitch fits in the panel, one at least.
  const perLine = Math.max(1, Math.floor(room / s.pitch));
  const pitch = Math.min(s.pitch, room);
  const planned = scene.groups.map((group, i): Planned => {
    const things = stood.filter((t) => t.group === group.id);
    const more = spareIn(spares, group.id);
    const slots = Math.max(group.room, things.length + more, 1);
    // Heads lie in lines as even as they go, so that none stands alone under a line of nine.
    const cols =
      group.heads === null
        ? Math.min(slots, perLine)
        : Math.ceil(slots / Math.ceil(slots / perLine));
    const buttons = hosted ? [] : buttonsOf(scene, group, hidden);
    const buttonsWidth =
      buttons.length * s.button.width + Math.max(0, buttons.length - 1) * s.button.gap;
    return {
      group,
      n: i + 1,
      things,
      cols,
      slots,
      rows: Math.ceil(slots / cols),
      width: Math.min(room, Math.max(cols * pitch, buttonsWidth) + 2 * s.pad.x),
      buttons,
    };
  });
  const groups: LaidGroup[] = [];
  const things: LaidThing[] = [];
  const back: Figure[] = [];
  const front: Figure[] = [];
  const buttonFigs: Figure[] = [];
  let top = s.top;
  for (const line of groupLines(planned, room, s.between)) {
    const labelled = line.some((p) => p.group.label !== null);
    const labelRow = labelled ? 1.5 * s.label : 0;
    const boxTop = top + labelRow;
    const trunk = line.some((p) => p.group.holder === "tree") ? s.holder.trunk : 0;
    const height =
      Math.max(...line.map((p) => p.rows * slotHeight + (p.rows - 1) * s.rowGap)) +
      2 * s.pad.y +
      trunk;
    const buttoned = line.some((p) => p.buttons.length > 0);
    const total = line.reduce((sum, p) => sum + p.width, 0) + (line.length - 1) * s.between;
    let x = (width - total) / 2;
    for (const p of line) {
      const box: Box = { x, y: boxTop, width: p.width, height };
      x += p.width + s.between;
      // The buttons the scene plays, centred under the box in the room their line keeps.
      const played = p.buttons.filter((b) => b.played);
      const buttonsWidth =
        played.length * s.button.width + Math.max(0, played.length - 1) * s.button.gap;
      const buttons = played.map(
        ({ move }, i): LaidButton => ({
          id: buttonId(move),
          move,
          box: {
            x: box.x + (box.width - buttonsWidth) / 2 + i * (s.button.width + s.button.gap),
            y: boxTop + height + s.button.above,
            width: s.button.width,
            height: s.button.height,
          },
        }),
      );
      const label =
        p.group.label === null
          ? null
          : {
              x: box.x + box.width / 2,
              y: top + 0.75 * s.label,
              // A long label is written smaller, so that it keeps over its group.
              size: Math.min(s.label, box.width / reckon(p.group.label)),
            };
      const slotsLeft = box.x + (box.width - p.cols * pitch) / 2;
      const slots = Array.from(
        { length: p.slots },
        (_, i): Box => ({
          x: slotsLeft + (i % p.cols) * pitch,
          y: boxTop + s.pad.y + Math.floor(i / p.cols) * (slotHeight + s.rowGap),
          width: pitch,
          height: slotHeight,
        }),
      );
      groups.push({ group: p.group, n: p.n, box, label, buttons, slots, lines: [], copies: null });
      const way = fenceWay(scene, p.group);
      const given = new Map(p.group.items);
      const seen = new Map<string, number>();
      const laid = p.things.map((st, i): LaidThing => {
        const nth = (seen.get(st.thing) ?? 0) + 1;
        seen.set(st.thing, nth);
        // A thing past those the scene gives its group was added: a head is grown, never added.
        const came = !st.head && nth > (given.get(st.thing) ?? 0) ? "added" : null;
        const thing = scene.things.get(st.thing) as Thing;
        const slot = slots[i] as Box;
        const { picture, strip } = placed(slot, thing, on);
        const count = thing.parts ?? 0;
        const box = st.hidden || way === "closed" ? slot : { ...picture, height: heightOf(count) };
        // A closed fence hides every thing behind it, whatever a state from outside counts.
        const hidden = st.hidden || way === "closed";
        return { standing: { ...st, hidden }, thing, picture, strip, box, came };
      });
      things.push(...laid);
      if (way === null) back.push(...holderFigures(p.group.holder, box, s.holder));
      if (showsCards(p.group)) {
        back.push(rect("cards-frame", box.x, box.y, box.width, box.height, 6));
      }
      if (way === "open") back.push(...planksOnly(box, s));
      if (way === "closed") front.push(...holderFigures("fence", box, s.holder));
      for (const t of laid) {
        if (t.standing.hidden) {
          // Behind an open fence what the scene gave stays hidden, each under a piece of it.
          if (way === "open") front.push(...holderFigures("fence", t.box, s.holder));
          continue;
        }
        back.push(pictureFigure(t));
        if (way !== "heads") back.push(...stripFigures(t));
      }
      if (way === "heads") {
        // The fence's planks from three fifths of a head down to the foot of each line, the heads
        // seen over them and the strips laid on them, as many legs as each head has.
        for (let row = 0; row < p.rows; row++) {
          const y = boxTop + s.pad.y + row * (slotHeight + s.rowGap) + HEADS_FENCE * s.thing;
          const band = {
            x: box.x,
            y,
            width: box.width,
            height: slotHeight - HEADS_FENCE * s.thing,
          };
          front.push(...planksOnly(band, s));
        }
        for (const t of laid) if (!t.standing.hidden) front.push(...stripFigures(t));
      }
      if (label !== null && p.group.label !== null) {
        front.push(words("group-label", label.x, label.y, label.size, p.group.label));
      }
      for (const b of buttons) buttonFigs.push(...buttonFigures(scene, b));
    }
    top = boxTop + height + (buttoned ? s.button.above + s.button.height : 0) + s.lines;
  }
  top -= s.lines;
  let bar: LaidBar | null = null;
  const barFigs: Figure[] = [];
  if (scene.whole !== null) {
    const rule = top + s.bar.above;
    barFigs.push(rect("rule", s.edge, rule, width - 2 * s.edge, 1, 0));
    const laid = barOf(scene, stood, on, width, rule + 1 + s.bar.above);
    bar = laid.bar;
    barFigs.push(...barFigures(bar, s));
    top = rule + 1 + s.bar.above + laid.height;
  }
  const options = optionsUnder(scene, width, top, s, hidden);
  return {
    device: on,
    width,
    height: options.bottom + s.top,
    rows: [],
    groups,
    things,
    left: [],
    boxes: [],
    time: null,
    pairs: [],
    bar,
    options: options.laid,
    targets: targetsOf(groups, options.laid),
    figures: [...back, ...front, ...buttonFigs, ...barFigs, ...options.figures],
  };
}

/**
 * The scene's options as pills under a top, their figures, and the foot of what they take; none,
 * the top itself, where the scene lays none. An option `hidden` names, by its part, is not laid,
 * and its room stays empty: every option shown lies where it lies with none hidden, and the foot
 * is that of the last line with an option shown — the top itself where every one is hidden. `lead`
 * is room kept at the left of them for what stands in one line with them, the two centred as one.
 */
export function optionsUnder(
  scene: Scene,
  width: number,
  top: number,
  s: Sizes,
  hidden: readonly string[] = [],
  lead = 0,
): { laid: LaidOption[]; figures: Figure[]; bottom: number } {
  const gone = hiddenOptions(scene, hidden);
  return pillsUnder(
    scene.options,
    width + lead,
    s.edge + lead,
    top,
    s.option,
    (o) => !gone.has(optionPart(o.id)),
  );
}

/** What a tap acts on, in the keys' order: the groups' buttons, then the options it chooses. */
export const targetsOf = (
  groups: readonly LaidGroup[],
  options: readonly LaidOption[],
): Aimed[] => [
  ...groups.flatMap((g) => g.buttons.map((b) => ({ id: b.id, box: b.box }))),
  ...options.map((o) => ({ id: optionPart(o.option.id), box: o.box })),
];
