// Where the panel of logic lays each part, in CSS pixels, from the scene and the width alone, top
// to bottom: the row of places where the scene has one, each place its picture, its number small
// under it and a slot under that for a name; the table where the scene asks one, the names down
// its left side in words, the things along its top as pictures or in words of their own, its cells
// empty for the pen, on
// several lists each list's table beside the one before after one column of names, so that a name's
// row is one line through all, and where a phone holds no more tables side by side the next under
// them in a band of their own, the names written again; the line of pairs where the scene plays fill, a slot under what it stands for — a column of the
// table, else its member's own tag —; the room of the bar's line where a supposition may leave a
// name with nothing, or, under a row whose name a learner supposes, the lines of the names crossed
// under its slots and the button that supposes it; or, in place of the row, the table and the pairs, the tellers of a scene and
// the table of their cases, laid by tellers.ts; and, past a hairline, the row of options, laid as line's box is: an item a lesson's step
// hides leaves its cell empty, and the box hidden whole, or its lines hidden whole at the bottom,
// take no room, as nothing lies under the box. A pair the scene gives
// is laid: the member in its slot, a tick in its cell. The state changes nothing here, so no tap
// moves a part and a mark of the pen keeps its place; what a state lays is showing.ts's. Nothing
// here names the DOM.

import { cellId, columnId, rowId } from "../../kinds/cards/parts.js";
import {
  ASSUME_PART,
  assumeShown,
  BOX_PART,
  boxHidden,
  headPart,
  markPart,
  RULE_PART,
  saysPart,
  slotPart,
  tellerPart,
} from "../../kinds/logic/parts.js";
import {
  boxPart,
  type Filled,
  isWorded,
  listsOf,
  type Scene,
  type Thing,
  thingsOf,
  type Worded,
} from "../../kinds/logic/scene.js";
import { casesOf, HALF_TRUE, type Truth } from "../../kinds/logic/truth.js";
import { CARD_MARGIN, cardBox, type Device, device } from "../cards/picture.js";
import type { Stamp } from "../cells/flatThings.js";
import type { Box, Point } from "../frame.js";
import {
  BOX_BOTTOM,
  type BoxLaid,
  boxHairs,
  boxLayout,
  CELL,
  cellCentre,
  LEAST_CELL,
  nameCentre,
  shownBox,
  thingCentre,
  untoldLines,
  type Wide,
} from "../line/box.js";
import { type Drawn, rect, words } from "../line/shapes.js";
import { LEAST_NAME, NAME, nameSize, UNTOLD, untoldCell, wordsWidth } from "../line/words.js";
import { type AloneLaid, aloneLaid } from "./alone.js";
import type { AlonePicture } from "./alonePicture.js";
import { layHalves } from "./halves.js";
import {
  cardPictured,
  namePictured,
  type Pictured,
  tellerPictured,
  thingPictured,
  tick,
} from "./picture.js";
import { type LaidTellers, layTellers } from "./tellers.js";
import {
  assumeWords,
  caseWords,
  cellLabel,
  columnLabel,
  creatureWords,
  itemLabel,
  itemWords,
  type Language,
  markLabel,
  memberWords,
  placeLabel,
  rowLabel,
  said,
  slotLabel,
  speaker,
  thingWords,
} from "./text.js";
import { type WordHead, wordHeads } from "./wordHeads.js";

export { ASSUME_PART, BOX_PART, headPart, slotPart };

/** The sizes of the panel on a phone and on an iPad, in CSS px. */
export interface Sizes {
  /** The panel's room above and beside, and between two sections. */
  readonly top: number;
  readonly side: number;
  readonly gap: number;
  /**
   * The table's first column, of names, and each other, by its count of columns: up to three, four or
   * five.
   */
  readonly table: Readonly<
    Record<"three" | "four" | "five", { readonly names: number; readonly column: number }>
  >;
  /**
   * The same of the two tables of a scene of two lists, whose columns of names is one, by the count of
   * the columns of each, and the room between the two.
   */
  readonly lists: Readonly<
    Record<"three" | "four", { readonly names: number; readonly column: number }>
  > & { readonly gap: number };
  /** The same of three tables or more side by side, of three columns each; null where only two stand so. */
  readonly thirds: {
    readonly names: number;
    readonly column: number;
    readonly gap: number;
  } | null;
  /** A row of the table, the picture at a column's head, a name's type and the type of smaller words. */
  readonly line: number;
  readonly head: number;
  /** A row where the names are five. */
  readonly many: number;
  /** The first two of tables in bands, one under another. */
  readonly banded: { readonly line: number; readonly head: number };
  readonly type: number;
  readonly small: number;
  /** The longest line of a head's words turned on its side. */
  readonly turned: number;
  /** A place of the row, its picture and its number's type. */
  readonly place: number;
  readonly house: number;
  readonly number: number;
  /** A slot at its widest, and the room of a name's tag above one. */
  readonly slot: { readonly width: number; readonly height: number };
  readonly tag: number;
  /** The room of the bar's line. */
  readonly bar: number;
  /** The line of a name crossed under a slot, and the button that supposes a name, over its room. */
  readonly crossed: number;
  readonly button: number;
  /** The room each side of a name among the options: past the frame of the one chosen. */
  readonly option: number;
}

/**
 * The sizes of the lesson's brief for a phone of 390 CSS px, whose panel is 298 wide: a table of
 * three with the names' column 64 and columns of 72, of four 58 and 58, of five 55 and 47, rows of 40, but of 34 where they are five, and heads'
 * pictures of 32; a place of a row 64 wide, five of them 58, a slot of 56 by 32, a name in 12 px; on an iPad the
 * names' column 100, columns of 120 by 52 and places of 96. Two tables fill the same width side by
 * side, their columns 39 of three and 29 of four on a phone. Three side by side would leave a phone
 * columns of 26, under the 24 a tap asks once the sheet is drawn back, so the third stands under the
 * two in lines of 32, which keep the panel under the height that would draw the sheet back.
 */
export const SIZES: Readonly<Record<Device, Sizes>> = {
  phone: {
    top: 6,
    side: 4,
    gap: 8,
    table: {
      three: { names: 64, column: 72 },
      four: { names: 58, column: 58 },
      five: { names: 55, column: 47 },
    },
    lists: { three: { names: 48, column: 39 }, four: { names: 50, column: 29 }, gap: 8 },
    thirds: null,
    line: 40,
    many: 34,
    head: 32,
    banded: { line: 32, head: 28 },
    type: 12,
    small: 10,
    turned: 72,
    place: 64,
    house: 44,
    number: 11,
    slot: { width: 56, height: 32 },
    tag: 16,
    bar: 20,
    crossed: 16,
    button: 32,
    option: 8,
  },
  ipad: {
    top: 12,
    side: 16,
    gap: 12,
    table: {
      three: { names: 100, column: 120 },
      four: { names: 100, column: 120 },
      five: { names: 98, column: 100 },
    },
    lists: { three: { names: 100, column: 80 }, four: { names: 100, column: 60 }, gap: 18 },
    thirds: { names: 100, column: 51, gap: 18 },
    line: 52,
    many: 52,
    head: 40,
    banded: { line: 52, head: 40 },
    type: 15,
    small: 12,
    turned: 90,
    place: 96,
    house: 64,
    number: 13,
    slot: { width: 84, height: 40 },
    tag: 20,
    bar: 24,
    crossed: 20,
    button: 40,
    option: 12,
  },
};

/** How far a slot keeps from each side of its column, a picture from its slot and words from theirs. */
export const SLOT_EDGE = 4;
/** How far a picture at the head of a column of several lists keeps from each side of it. */
const LISTS_EDGE = 2;
export const SLOT_INSET = 2;
export const WORDS_EDGE = 3;
/**
 * On the row of options, a picture with a name under it: how much less than a line's its side is,
 * how much higher the name stands, and the name's room at each side of its cell, so that the ring
 * of the one chosen, 3 within the cell, keeps clear of the name.
 */
const NAMED = { less: 4, lift: 3, edge: 5 } as const;
/** The narrowest a column of tables side by side is: past it, fewer tables stand in a band. */
const LEAST_COLUMN = 26;
/** The corners of a slot. */
export const SLOT_CORNER = 6;
/** The room between a place's picture and its number, and between the number and the slot. */
const NUMBER_GAP = 2;
const NUMBER_AFTER = 4;
/** The room each side of the button's words, and between the button and what lies over it. */
const BUTTON_EDGE = 14;
const BUTTON_GAP = 4;
/** The room between a tag and its slot. */
const TAG_GAP = 2;

/** Words of the scene's own, centred on a point, with the width the drawing keeps them to. */
export interface Written {
  readonly look: string;
  readonly at: Point;
  readonly size: number;
  readonly text: string;
  readonly room: number;
  /** Written from the left of its room, as the lines of a sentence one under another are. */
  readonly start?: boolean;
  /** Turned a quarter round its point, read from the bottom up, its room then along the height. */
  readonly turned?: boolean;
}

/** A place of the row: its picture, its number and its slot. */
export interface LaidPlace {
  readonly id: string;
  readonly box: Box;
}

/** A member at the head of its row or column, a row or a column of the table. */
export interface LaidMember {
  readonly id: string;
  readonly box: Box;
  /** A row's stretch in each band of tables, where they stand in more than one; the box is the first. */
  readonly pieces?: readonly Box[];
}

/** The table of a scene; on several lists every table, the columns of one list and then of the next. */
export interface LaidTable {
  readonly box: Box;
  /** The cells that hold the names, down the left side of the first band, and the things, along the top. */
  readonly names: readonly LaidMember[];
  readonly things: readonly LaidMember[];
  /** Each name's row and each thing's column, the head's cell within it. */
  readonly rows: readonly LaidMember[];
  readonly columns: readonly LaidMember[];
  readonly cells: readonly { readonly name: string; readonly thing: string; readonly box: Box }[];
}

/** A slot: the member it stands for, of which group, and whether the scene gives its pair. */
export interface LaidSlot {
  readonly of: string;
  readonly group: Filled;
  readonly box: Box;
  readonly given: boolean;
}

/** An item of the row of options in its cell. */
export interface LaidItem {
  readonly id: string;
  readonly box: Box;
}

/** Where the bar's line is written, its type and the width it may take. */
export interface Bar {
  readonly at: Point;
  readonly size: number;
  readonly room: number;
}

export interface Layout {
  readonly device: Device;
  readonly width: number;
  readonly height: number;
  readonly places: readonly LaidPlace[];
  /** The table of names and things, or of the tellers' cases. */
  readonly table: LaidTable | null;
  /** The tellers, their sentences and their rule, on a scene of tellers. */
  readonly tellers: LaidTellers | null;
  /** The slots under the places of a row, or of the line of pairs. */
  readonly slots: readonly LaidSlot[];
  /** The line under each slot of the row for a name crossed there; none where the scene supposes no name. */
  readonly crossed: readonly LaidMember[];
  /** The button that supposes the scene's name or takes that back, or null where none is laid. */
  readonly button: { readonly box: Box; readonly size: number } | null;
  /** Whether a tap fills a slot, so that each is a part: where the scene plays fill. */
  readonly fills: boolean;
  /**
   * The bar's line, kept under every row of places, so that a fork's scene and the scene of its
   * answer lay alike, and under a table where the scene plays a supposition; null where the button of
   * the learner's own stands there.
   */
  readonly bar: Bar | null;
  /**
   * The row of options laid as line's is, down to its last line with an item shown, and its items shown;
   * null where a lesson's step hides every item.
   */
  readonly box: BoxLaid | null;
  readonly items: readonly LaidItem[];
  /**
   * What the panel draws that no state changes, in the order it is laid: the places' numbers, the
   * hairline over the table, the table's sheet, grounds, grid and frame, the ticks of the pairs
   * given, the slots' frames and the hairlines of the row of options. Only the table's own lie on one
   * another; the pictures and the words go over them all.
   */
  readonly figures: readonly Drawn[];
  /** The pictures, each in the square it is scaled to. */
  readonly stamps: readonly Stamp[];
  /** The scene's words: names, the names and words of cards, the words of the box's options. */
  readonly written: readonly Written[];
  /** A picture of its own as its module lays it, with nothing above beside it; null for any other scene. */
  readonly alone: AlonePicture | null;
}

/** A part as the widget reports it, before the camera puts it on the screen. */
export interface PanelPart {
  readonly id: string;
  readonly label: string;
  readonly box: Box;
}

/** What a section lays, gathered as the panel is laid. */
interface Sheet {
  readonly figures: Drawn[];
  readonly stamps: Stamp[];
  readonly written: Written[];
}

/** The square of a side whose middle is a point. */
const squareAt = (at: Point, side: number): Box => ({
  x: at.x - side / 2,
  y: at.y - side / 2,
  width: side,
  height: side,
});

const stamp = (pictured: Pictured, box: Box, look = pictured.look): Stamp => ({
  look,
  box,
  figures: pictured.figures,
});

/**
 * The name a picture carries under it: a creature's, or a thing's where the scene names it; the
 * words of a thing known by them alone, which have no picture over them.
 */
function nameUnder(thing: Thing): string | undefined {
  if (isWorded(thing)) return thing.words;
  if ("signs" in thing || "name" in thing) return thing.name;
  return undefined;
}

/** The member a slot of a group's member holds by pairs of a name with a thing, or none. */
export function heldBy(
  group: Filled,
  member: string,
  pairs: Iterable<readonly [name: string, thing: string]>,
): string | undefined {
  if (group === "who") return [...pairs].find(([name]) => name === member)?.[1];
  return [...pairs].find(([, thing]) => thing === member)?.[0];
}

/**
 * A member laid in a slot, by a look: a name, or a thing known by words, as its words; a thing as its picture, a card of a
 * creature with its name beside it. A member the groups lack lays nothing.
 */
export function inSlot(
  scene: Pick<Scene, "who" | "what" | "signs">,
  on: Device,
  slot: Box,
  member: string,
  look: string,
): { readonly stamps: readonly Stamp[]; readonly written: readonly Written[] } {
  const s = SIZES[on];
  const centre = cellCentre(slot);
  const thing = scene.what.find((m) => m.id === member);
  const text =
    thing === undefined || !isWorded(thing)
      ? scene.who.find((m) => m.id === member)?.name
      : thing.words;
  if (text !== undefined) {
    const room = slot.width - 2 * WORDS_EDGE;
    const size = nameSize(text, room, s.type);
    return { stamps: [], written: [{ look: `held ${look}`, at: centre, size, text, room }] };
  }
  if (thing === undefined || isWorded(thing)) return { stamps: [], written: [] };
  const pictured = thingPictured(scene, thing);
  const side = slot.height - 2 * SLOT_INSET;
  const caption = nameUnder(thing);
  // The room a name has beside the picture; one that does not fit it at the least size a name is
  // written at is left out, the picture alone telling the member, as its part's look says it.
  const most = Math.max(0, slot.width - side - 3 * WORDS_EDGE);
  if (caption === undefined || wordsWidth(caption, LEAST_NAME) > most) {
    return {
      stamps: [stamp(pictured, squareAt(centre, side), `${pictured.look} ${look}`)],
      written: [],
    };
  }
  // The picture and the name beside it, the two centred in the slot together; the name in the
  // small type, which a short name fits beside the picture, so that every slot writes alike.
  const size = nameSize(caption, most, s.small);
  const room = Math.min(most, wordsWidth(caption, size));
  const left = slot.x + (slot.width - side - WORDS_EDGE - room) / 2;
  return {
    stamps: [
      stamp(
        pictured,
        squareAt({ x: left + side / 2, y: centre.y }, side),
        `${pictured.look} ${look}`,
      ),
    ],
    written: [
      {
        look: `held ${look}`,
        at: { x: left + side + WORDS_EDGE + room / 2, y: centre.y },
        size,
        text: caption,
        room,
      },
    ],
  };
}

/** A slot's frame, dashed where a tap fills it, and the member the scene gives it. */
function laySlot(scene: Scene, on: Device, slot: LaidSlot, sheet: Sheet): void {
  const { box } = slot;
  const place = scene.fill === slot.group && !slot.given;
  sheet.figures.push(
    rect(place ? "slot place" : "slot", box.x, box.y, box.width, box.height, SLOT_CORNER),
  );
  const given = heldBy(slot.group, slot.of, scene.given);
  if (given === undefined) return;
  const laid = inSlot(scene, on, box, given, "given");
  sheet.stamps.push(...laid.stamps);
  sheet.written.push(...laid.written);
}

const slotOf = (scene: Scene, group: Filled, member: string, box: Box): LaidSlot => ({
  of: member,
  group,
  box,
  given: heldBy(group, member, scene.given) !== undefined,
});

/** The width of a slot in a column: the widest it is, or the column less its edges. */
const slotWidth = (s: Sizes, column: number): number =>
  Math.max(0, Math.min(s.slot.width, column - 2 * SLOT_EDGE));

/**
 * The row of places from a height down: its places side by side, centred, each as wide as the
 * brief's or as the room gives, its picture, its number under it and its slot under that; and under
 * the slot, where the scene names a name to suppose, the line it is crossed on.
 */
function layPlaces(
  scene: Scene,
  on: Device,
  width: number,
  top: number,
  sheet: Sheet,
): { places: LaidPlace[]; slots: LaidSlot[]; crossed: LaidMember[]; bottom: number } {
  const s = SIZES[on];
  const count = scene.what.length;
  const place = Math.min(s.place, Math.floor((width - 2 * s.side) / count));
  const house = Math.max(0, Math.min(s.house, place - 2 * SLOT_EDGE));
  const numberTop = top + house + NUMBER_GAP;
  const slotTop = numberTop + s.number + NUMBER_AFTER;
  const lineTop = slotTop + s.slot.height;
  const bottom = lineTop + (scene.assume === null ? 0 : s.crossed);
  const left = (width - place * count) / 2;
  const places: LaidPlace[] = [];
  const slots: LaidSlot[] = [];
  const crossed: LaidMember[] = [];
  scene.what.forEach((thing, i) => {
    if (isWorded(thing)) return;
    const x = left + place * i;
    const cx = x + place / 2;
    places.push({ id: thing.id, box: { x, y: top, width: place, height: bottom - top } });
    sheet.stamps.push(
      stamp(thingPictured(scene, thing), squareAt({ x: cx, y: top + house / 2 }, house)),
    );
    sheet.figures.push(words("number", cx, numberTop + s.number / 2, s.number, thing.id));
    const wide = slotWidth(s, place);
    slots.push(
      slotOf(scene, "what", thing.id, {
        x: cx - wide / 2,
        y: slotTop,
        width: wide,
        height: s.slot.height,
      }),
    );
    if (scene.assume !== null) {
      const box = { x: cx - wide / 2, y: lineTop, width: wide, height: s.crossed };
      crossed.push({ id: thing.id, box });
    }
  });
  return { places, slots, crossed, bottom };
}

/** A thing at the head of a column, from the column's left and the head's top: its height and what it lays. */
interface Head {
  readonly height: number;
  /** The picture and where it lies; none of a thing known by words alone. */
  readonly picture?: Box;
  readonly pictured?: Pictured;
  readonly lines: readonly Written[];
}

/** The heads of one list's things in columns of a width, words of their own written all alike. */
function headsOf(scene: Scene, s: Sizes, things: readonly Thing[], column: number): Head[] {
  const worded = things.filter(isWorded);
  const words = wordHeads(
    worded.map((thing) => thing.words),
    column,
    s.type,
    s.turned,
  );
  return things.map((thing) =>
    isWorded(thing) ? (words[worded.indexOf(thing)] as WordHead) : headOf(scene, s, thing, column),
  );
}

/**
 * A thing at the head of a column of a width: its picture alone in the middle; or, where it has a
 * name — a creature's, a place's number — or words of what its picture does not show, laid as a
 * card of cards is, the picture at the top, the name under it and the words under the name, with
 * no face or frame of its own.
 */
function headOf(scene: Scene, s: Sizes, thing: Exclude<Thing, Worded>, column: number): Head {
  const pictured = thingPictured(scene, thing);
  const edge = scene.second.length > 0 ? LISTS_EDGE : SLOT_EDGE;
  const side = Math.max(0, Math.min(s.head, column - 2 * edge));
  const caption = scene.row === null ? nameUnder(thing) : thing.id;
  if (caption === undefined && pictured.words.length === 0) {
    const pad = (s.line - s.head) / 2;
    return {
      height: side + 2 * pad,
      picture: { x: (column - side) / 2, y: pad, width: side, height: side },
      pictured,
      lines: [],
    };
  }
  const card = cardBox(
    { width: column, picture: side, label: s.type, words: s.small },
    pictured.words,
    caption ?? null,
  );
  return {
    height: card.height,
    picture: { x: card.picture.x, y: card.picture.y, width: side, height: side },
    pictured,
    lines: card.lines.map((line) => ({
      look: line.look === "id" ? "name" : "words",
      at: { x: line.x, y: line.y },
      size: line.size,
      text: line.text,
      room: column - 2 * CARD_MARGIN,
    })),
  };
}

/** A head laid in its cell, in the middle of the cell's height. */
function layHead(head: Head, cell: Box, sheet: Sheet): void {
  const dy = cell.y + (cell.height - head.height) / 2;
  const { picture, pictured } = head;
  if (picture !== undefined && pictured !== undefined) {
    sheet.stamps.push(stamp(pictured, { ...picture, x: cell.x + picture.x, y: dy + picture.y }));
  }
  for (const line of head.lines) {
    sheet.written.push({ ...line, at: { x: cell.x + line.at.x, y: dy + line.at.y } });
  }
}

/** The sizes of so many tables side by side, of a count of columns each. */
function sizesOf(s: Sizes, count: number, tables: number) {
  if (tables > 2 && s.thirds !== null) return s.thirds;
  const four = count >= 4 ? "four" : "three";
  const by = tables === 1 ? s.table[count >= 5 ? "five" : four] : s.lists[four];
  return { ...by, gap: s.lists.gap };
}

/**
 * The widths of the first column and of each other, for so many tables side by side of a count of
 * columns, shrunk to the room alike, and the gap between two tables.
 */
function columnsOf(
  s: Sizes,
  count: number,
  room: number,
  tables = 1,
): { names: number; column: number; gap: number } {
  const sizes = sizesOf(s, count, tables);
  const gaps = (tables - 1) * sizes.gap;
  const k = Math.min(1, (room - gaps) / (sizes.names + tables * count * sizes.column));
  return {
    names: Math.floor(sizes.names * k),
    column: Math.floor(sizes.column * k),
    gap: sizes.gap,
  };
}

/**
 * How many tables of so many lists stand side by side in a band: as many as keep their columns
 * `LEAST_COLUMN` wide, two at most where the sizes have none for three; the rest stand under them.
 * Two lists of up to four stand side by side at any width.
 */
export function tablesInBand(on: Device, count: number, room: number, lists: number): number {
  if (lists <= 2 && count <= 4) return lists;
  const s = SIZES[on];
  let tables = s.thirds === null ? Math.min(lists, 2) : lists;
  while (tables > 1 && columnsOf(s, count, room, tables).column < LEAST_COLUMN) tables -= 1;
  return tables;
}

/** The side of a name's picture before its words: a line of the table less 8 CSS px each way. */
const nameSide = (s: Sizes): number => s.line - 16;

/**
 * A name at the head of its row: its picture, where it has one, before its words. Beside several tables
 * the words stand alone: a phone's column leaves a picture and a name no room to read either.
 */
function layName(scene: Scene, s: Sizes, index: number, cell: Box, sheet: Sheet): void {
  const name = scene.who[index];
  if (name === undefined) return;
  const pictured = scene.second.length === 0 ? namePictured(name) : undefined;
  const side = pictured === undefined ? 0 : Math.max(0, Math.min(nameSide(s), cell.width / 2));
  const left = cell.x + WORDS_EDGE + side;
  const room = Math.max(0, cell.x + cell.width - WORDS_EDGE - left);
  const y = cell.y + cell.height / 2;
  if (pictured !== undefined) {
    sheet.stamps.push(stamp(pictured, squareAt({ x: cell.x + WORDS_EDGE + side / 2, y }, side)));
  }
  sheet.written.push({
    look: "name",
    at: { x: left + room / 2, y },
    size: nameSize(name.name, room, s.type),
    text: name.name,
    room,
  });
}

/**
 * The table from a height down, centred: a row for each name under the row of heads, a column for
 * each thing after the column of names, its outline its only frame, hairlines between its rows and
 * columns, a tick in the cell of each pair the scene gives. On several lists the columns of each past
 * the first stand past a gap in an outline of their own, their rows the first's: a name is written
 * once, and its row is one part through every table, as a clue of two things is carried along it.
 * Tables no phone holds side by side stand in bands, one under another from one edge, the names
 * written at the start of each; a name's part and its row's lie in the first band, since a box round
 * a row's stretches would cover the rows of others between them, and a mark on the row rings each.
 */
function layTable(scene: Scene, on: Device, width: number, top: number, sheet: Sheet): LaidTable {
  const count = scene.what.length;
  const lists = listsOf(scene).length;
  const things = thingsOf(scene);
  const room = width - 2 * SIZES[on].side;
  const inBand = tablesInBand(on, count, room, lists);
  const whole = scene.who.length > 4 ? { ...SIZES[on], line: SIZES[on].many } : SIZES[on];
  const s = inBand < lists ? { ...whole, ...whole.banded } : whole;
  const { names, column, gap } = columnsOf(s, count, room, inBand);
  const wide = names + column * count * inBand + (inBand - 1) * gap;
  const x0 = (width - wide) / 2;
  const heads = listsOf(scene).flatMap((list) => headsOf(scene, s, list, column));
  const bands: { top: number; head: number; high: number; tables: number }[] = [];
  let bottom = top;
  for (let first = 0; first < lists; first += inBand) {
    const tables = Math.min(inBand, lists - first);
    const held = heads.slice(first * count, (first + tables) * count);
    const head = Math.max(s.line, ...held.map((h) => Math.ceil(h.height)));
    const high = head + s.line * scene.who.length;
    const y = first === 0 ? top : bottom + s.gap;
    bands.push({ top: y, head, high, tables });
    bottom = y + high;
  }
  const bandOf = (j: number) => bands[Math.floor(j / (count * inBand))] as (typeof bands)[number];
  const columnX = (j: number) => {
    const at = j % (count * inBand);
    return x0 + names + column * at + Math.floor(at / count) * gap;
  };
  const rowY = (i: number, band: (typeof bands)[number]) => band.top + band.head + s.line * i;
  const nameBox = (i: number, band: (typeof bands)[number]): Box => ({
    x: x0,
    y: rowY(i, band),
    width: names,
    height: s.line,
  });
  for (let list = 0; list < lists; list++) {
    const band = bandOf(list * count);
    const [x, before] = list % inBand === 0 ? [x0, names] : [columnX(list * count), 0];
    const across = before + column * count;
    // The first column of a table past the first opens at its frame, and needs no line of the grid.
    const columns = things.flatMap((_, j) =>
      Math.floor(j / count) === list && columnX(j) > x ? [columnX(j)] : [],
    );
    sheet.figures.push(
      rect("sheet", x, band.top, across, band.high),
      rect("heads", x, band.top, across, band.head),
      ...(before === 0
        ? []
        : [rect("heads", x, band.top + band.head, before, band.high - band.head)]),
      ...scene.who.map((_, i) => rect("grid", x, rowY(i, band) - 0.5, across, 1)),
      ...columns.map((at) => rect("grid", at - 0.5, band.top, 1, band.high)),
      rect("frame", x, band.top, across, band.high),
    );
  }
  const [firstBand, ...below] = bands as [(typeof bands)[number], ...typeof bands];
  const table: LaidTable = {
    box: { x: x0, y: top, width: wide, height: bottom - top },
    names: scene.who.map((name, i) => ({ id: name.id, box: nameBox(i, firstBand) })),
    things: things.map((thing, j) => ({
      id: thing.id,
      box: { x: columnX(j), y: bandOf(j).top, width: column, height: bandOf(j).head },
    })),
    rows: scene.who.map((name, i) => {
      const pieces = bands.map((band) => ({
        x: x0,
        y: rowY(i, band),
        width: names + column * count * band.tables + (band.tables - 1) * gap,
        height: s.line,
      }));
      const box = pieces[0] as Box;
      return pieces.length === 1 ? { id: name.id, box } : { id: name.id, box, pieces };
    }),
    columns: things.map((thing, j) => ({
      id: thing.id,
      box: { x: columnX(j), y: bandOf(j).top, width: column, height: bandOf(j).high },
    })),
    cells: scene.who.flatMap((name, i) =>
      things.map((thing, j) => ({
        name: name.id,
        thing: thing.id,
        box: { x: columnX(j), y: rowY(i, bandOf(j)), width: column, height: s.line },
      })),
    ),
  };
  for (const band of below) {
    scene.who.forEach((_, i) => {
      layName(scene, s, i, nameBox(i, band), sheet);
    });
  }
  table.names.forEach((cell, i) => {
    layName(scene, s, i, cell.box, sheet);
  });
  table.things.forEach((cell, j) => {
    layHead(heads[j] as Head, cell.box, sheet);
  });
  for (const cell of table.cells) {
    if (scene.given.get(cell.name) === cell.thing) sheet.figures.push(tick("tick given", cell.box));
  }
  return table;
}

/**
 * The line of pairs from a height down, the slots of the group the scene fills: under the columns
 * of the table where they are the things'; else side by side, centred, each under the tag of the
 * member it stands for — a name in words, a thing as at the head of a column.
 */
function layPairs(
  scene: Scene,
  on: Device,
  width: number,
  top: number,
  table: LaidTable | null,
  sheet: Sheet,
): { slots: LaidSlot[]; bottom: number } {
  const s = SIZES[on];
  const into = scene.fill as Filled;
  if (into === "what" && table !== null) {
    const y = top + s.gap;
    const slots = table.columns.map((c) => {
      const wide = slotWidth(s, c.box.width);
      const x = c.box.x + (c.box.width - wide) / 2;
      return slotOf(scene, into, c.id, { x, y, width: wide, height: s.slot.height });
    });
    return { slots, bottom: y + s.slot.height };
  }
  const members = scene[into];
  const { column } = columnsOf(s, members.length, width - 2 * s.side);
  const heads = into === "who" ? [] : headsOf(scene, s, scene.what, column);
  // A tag as high as what it holds: a thing's head, a name's picture, or the words alone.
  const pictured = into === "who" && scene.who.some((name) => name.picture !== undefined);
  const tag = Math.max(s.tag, pictured ? nameSide(s) : 0, ...heads.map((h) => Math.ceil(h.height)));
  const tagTop = top + s.gap;
  const y = tagTop + tag + TAG_GAP;
  const left = (width - column * members.length) / 2;
  const slots = members.map((member, i) => {
    const x = left + column * i;
    const cell = { x, y: tagTop, width: column, height: tag };
    if (into === "who") layName(scene, s, i, cell, sheet);
    else layHead(heads[i] as Head, cell, sheet);
    const wide = slotWidth(s, column);
    return slotOf(scene, into, member.id, {
      x: x + (column - wide) / 2,
      y,
      width: wide,
      height: s.slot.height,
    });
  });
  return { slots, bottom: y + s.slot.height };
}

/**
 * The button of the supposition in the middle of the panel's width from a height down, as wide as
 * the longest of its words in either state and language asks, so that a tap or a language changes
 * its words and not its size.
 */
function buttonBox(scene: Scene, on: Device, width: number, top: number): Box {
  const s = SIZES[on];
  const longest = Math.max(
    ...(["en", "ru"] as const).flatMap((lang) =>
      [true, false].map((stands) => wordsWidth(assumeWords(scene, stands, lang), s.type)),
    ),
  );
  const wide = Math.min(width - 2 * s.side, Math.ceil(longest) + 2 * BUTTON_EDGE);
  return { x: (width - wide) / 2, y: top + BUTTON_GAP, width: wide, height: s.button };
}

/** An item of the row of options as it is laid: the words of an option, or a picture, a name, or both. */
interface Item {
  readonly id: string;
  readonly option?: string | undefined;
  readonly pictured?: Pictured | undefined;
  readonly name?: string | undefined;
}

/** A teller among the options, by its label, a child's picture over it; or a set of them, in its words. */
function tellerItem(truth: Truth, id: string): Item {
  const teller = truth.tellers.find((t) => t.id === id);
  if (teller === undefined) return { id, option: truth.sets.find((set) => set.id === id)?.words };
  const pictured = teller.picture === undefined ? undefined : tellerPictured(truth.look, teller);
  return { id, pictured, name: teller.label };
}

function itemOf(scene: Scene, id: string): Item {
  const option = [...scene.words].find(([word]) => word === id)?.[1];
  if (option !== undefined) return { id, option };
  if (scene.boxGroup === "card") return { id, pictured: cardPictured(id) };
  if (scene.truth !== null) return tellerItem(scene.truth, id);
  const name = scene.who.find((m) => m.id === id);
  if (name !== undefined) return { id, pictured: namePictured(name), name: name.name };
  const thing = thingsOf(scene).find((m) => m.id === id) as Thing;
  const pictured = isWorded(thing) ? undefined : thingPictured(scene, thing);
  return { id, pictured, name: nameUnder(thing) };
}

/**
 * The cell of its own width an item takes, its words in the row's type: an option as
 * wide as its words, a short one, "All", as the least cell, and a name with no picture whose words and the room beside them pass a plain
 * cell as wide as they, at most an option's widest.
 */
function wideOf(item: Item, index: number, type: number, beside: number): Wide[] {
  if (item.option !== undefined) {
    return [{ index, width: Math.max(LEAST_CELL, untoldCell(item.option, type).width) }];
  }
  if (item.pictured !== undefined || item.name === undefined) return [];
  const width = wordsWidth(item.name, type) + 2 * beside;
  return width <= CELL ? [] : [{ index, width: Math.min(UNTOLD.most, Math.ceil(width)) }];
}

/**
 * The row of options from a height down, laid as line's: an option in words in a cell as wide as them, a
 * name in words in its cell, a thing or a card of a number as its picture, and a name under each
 * picture that has one, the lines of cells then as high as a line's box of names. An item a
 * lesson's step hides keeps its cell, empty, and its lines hidden whole at the bottom go; the box
 * hidden whole is null.
 */
function layBox(
  scene: Scene,
  on: Device,
  width: number,
  top: number,
  sheet: Sheet,
  hidden: readonly string[],
): { box: BoxLaid | null; items: LaidItem[] } {
  const s = SIZES[on];
  const veiled = boxHidden(scene, hidden);
  const shows = (i: number) =>
    !veiled.whole && !veiled.members.has(boxPart(scene.box[i] as string));
  const items = scene.box.map((id) => itemOf(scene, id));
  const named = items.some((item) => item.pictured !== undefined && item.name !== undefined);
  // One type for the row: the table's names', or a name's under a picture where the row has one.
  const type = named ? NAME : s.type;
  const laid = boxLayout(
    items.length,
    width,
    top,
    items.flatMap((item, i) => wideOf(item, i, type, s.option)),
    named,
  );
  const box = shownBox(laid, shows);
  if (box === null) return { box, items: [] };
  sheet.figures.push(...boxHairs(box, "hair", shows));
  items.forEach((item, i) => {
    if (!shows(i)) return;
    const cell = box.cells[i] as Box;
    if (item.option !== undefined) {
      for (const line of untoldLines(cell, item.option, type)) {
        sheet.written.push({ look: "option", size: type, ...line });
      }
      return;
    }
    if (item.pictured !== undefined) {
      const side = item.name === undefined ? box.size : box.size - NAMED.less;
      sheet.stamps.push(stamp(item.pictured, squareAt(thingCentre(box, i), side)));
    }
    if (item.name === undefined) return;
    const pictured = item.pictured !== undefined;
    const room = cell.width - 2 * (pictured ? NAMED.edge : WORDS_EDGE);
    const under = nameCentre(box, i);
    sheet.written.push({
      look: "name",
      at: pictured ? { x: under.x, y: under.y - NAMED.lift } : cellCentre(cell),
      size: nameSize(item.name, room, type),
      text: item.name,
      room,
    });
  });
  return {
    box,
    items: items.flatMap((item, i) =>
      shows(i) ? [{ id: item.id, box: box.cells[i] as Box }] : [],
    ),
  };
}

/** The layout of a picture of its own, with no part of any other scene. */
const pictureLayout = ({ device: on, width, height, picture }: AloneLaid): Layout => ({
  device: on,
  width,
  height,
  places: [],
  table: null,
  tellers: null,
  slots: [],
  crossed: [],
  button: null,
  fills: false,
  bar: null,
  box: null,
  items: [],
  figures: [],
  stamps: [],
  written: [],
  alone: picture,
});

/**
 * The panel laid for the scene at a width, without the box or the items of it that a lesson's step
 * hides by their parts: each part shown lies where it would with nothing hidden, and the button of
 * the supposition leaves its room empty. On a child's task whose touches the host takes, `hosted`,
 * the button has no room, and a picture of its own lays none of its buttons.
 */
export function layout(
  scene: Scene,
  width: number,
  hidden: readonly string[] = [],
  hosted = false,
): Layout {
  if (scene.alone !== null) return pictureLayout(aloneLaid(scene.alone, width, hidden, hosted));
  const on = device(width);
  const s = SIZES[on];
  const sheet: Sheet = { figures: [], stamps: [], written: [] };
  let places: LaidPlace[] = [];
  let slots: LaidSlot[] = [];
  let crossed: LaidMember[] = [];
  let table: LaidTable | null = null;
  let tellers: LaidTellers | null = null;
  let top = s.top;
  // What lies above the next section, which a hairline then parts from it.
  let above = false;
  const section = (bottom: number) => {
    top = bottom;
    above = true;
  };
  if (scene.row !== null) {
    const row = layPlaces(scene, on, width, top, sheet);
    places = row.places;
    slots = row.slots;
    crossed = row.crossed;
    section(row.bottom);
  }
  if (scene.truth !== null) {
    const lay = scene.truth.rule.is === HALF_TRUE ? layHalves : layTellers;
    tellers = lay(scene.truth, scene.table, on, width, top, sheet);
    table = tellers.table;
    section(tellers.bottom);
  } else if (scene.table) {
    if (above) {
      sheet.figures.push(rect("hair", s.side, top + s.gap - 0.5, width - 2 * s.side, 1));
      top += 2 * s.gap;
    }
    table = layTable(scene, on, width, top, sheet);
    section(table.box.y + table.box.height);
  }
  if (scene.fill !== null && scene.row === null) {
    const pairs = layPairs(scene, on, width, top, table, sheet);
    slots = pairs.slots;
    section(pairs.bottom);
  }
  for (const slot of slots) laySlot(scene, on, slot, sheet);
  let bar: Bar | null = null;
  let button: Layout["button"] = null;
  if (scene.assume !== null && !hosted) {
    const box = buttonBox(scene, on, width, top);
    if (assumeShown(scene, hidden)) button = { box, size: s.type };
    top += s.button + 2 * BUTTON_GAP;
  } else if (scene.row !== null || scene.suppose) {
    bar = { at: { x: width / 2, y: top + s.bar / 2 }, size: s.type, room: width - 4 * s.side };
    top += s.bar;
  } else if (above) {
    top += s.gap;
  }
  const { box, items } = layBox(scene, on, width, top, sheet, hidden);
  return {
    device: on,
    width,
    // With the box hidden whole the panel ends under the bar with the box's own room under it.
    height: box?.bottom ?? (bar === null ? top : top + BOX_BOTTOM),
    places,
    table,
    tellers,
    slots,
    crossed,
    button,
    fills: scene.fill !== null,
    bar,
    box,
    items,
    ...sheet,
    alone: null,
  };
}

/** The parts of the table: the heads, then the rows, the columns and the cells, row by row. */
function tableParts(scene: Scene, table: LaidTable, lang: Language): PanelPart[] {
  const name = (id: string) => memberWords(scene, id, lang);
  const things = new Map(thingsOf(scene).map((thing) => [thing.id, thing]));
  return [
    ...table.names.map((m) => ({ id: headPart(m.id), label: name(m.id), box: m.box })),
    ...table.things.map((m) => {
      const thing = things.get(m.id) as Thing;
      const label = creatureWords(scene, thing) ?? thingWords(scene, thing, lang);
      return { id: headPart(m.id), label, box: m.box };
    }),
    ...table.rows.map((m) => ({
      id: rowId(m.id),
      label: rowLabel(name(m.id), lang),
      box: m.box,
    })),
    ...table.columns.map((m) => ({
      id: columnId(m.id),
      label: columnLabel(name(m.id), lang),
      box: m.box,
    })),
    ...table.cells.map((c) => ({
      id: cellId(c.name, c.thing),
      label: cellLabel(name(c.name), name(c.thing)),
      box: c.box,
    })),
  ];
}

/** The parts of the tellers: the rule, each teller with its sentences and their squares, and the table of the cases. */
function tellersParts(truth: Truth, l: Layout, lang: Language): PanelPart[] {
  if (l.tellers === null) return [];
  const { rule, tellers, says, marks } = l.tellers;
  const cases = new Map(casesOf(truth).map((c) => [c.id, caseWords(truth, c, lang)]));
  const boxIn = (members: readonly LaidMember[], id: string) =>
    members.find((m) => m.id === id)?.box as Box;
  const tried = (id: string) => cases.get(id) as string;
  const by = (id: string) => speaker(truth, id, lang);
  const { names = [], rows = [], columns = [], cells = [] } = l.table ?? {};
  return [
    { id: RULE_PART, label: truth.rule.text, box: rule },
    ...truth.tellers.flatMap(({ id, label, sentences }) => {
      const said = (key: string, texts: readonly { readonly text: string }[]) => ({
        id: saysPart(key),
        label: `${by(key)}: ${texts.map((s) => s.text).join(" ")}`,
        box: boxIn(says, key),
      });
      return [
        { id: tellerPart(id), label, box: boxIn(tellers, id) },
        ...(sentences.length > 1 ? [said(id, sentences)] : []),
        ...sentences.flatMap((sentence) => [
          said(sentence.key, [sentence]),
          ...marks
            .filter((m) => m.id === sentence.key)
            .map(({ id: key, box }) => ({
              id: markPart(key),
              label: markLabel(truth, key, lang),
              box,
            })),
        ]),
      ];
    }),
    ...names.map((m) => ({ id: headPart(m.id), label: tried(m.id), box: m.box })),
    ...rows.map((m) => ({ id: rowId(m.id), label: rowLabel(tried(m.id), lang), box: m.box })),
    ...columns.map((m) => ({
      id: columnId(m.id),
      label: columnLabel(by(m.id), lang),
      box: m.box,
    })),
    ...cells.map((c) => ({
      id: cellId(c.name, c.thing),
      label: cellLabel(tried(c.name), by(c.thing)),
      box: c.box,
    })),
  ];
}

/**
 * Every part in its order, with its label in the text language: the tellers' or the places of the row; the
 * table's heads, rows, columns and cells; the slots, where a tap fills them; the button of the
 * supposition, in the words it has while nothing is supposed; the row of options and its items.
 */
export function panelParts(scene: Scene, l: Layout, lang: Language): PanelPart[] {
  return [
    ...l.places.map((p) => ({ id: p.id, label: placeLabel(p.id, lang), box: p.box })),
    ...(scene.truth !== null
      ? tellersParts(scene.truth, l, lang)
      : l.table === null
        ? []
        : tableParts(scene, l.table, lang)),
    ...(l.fills ? l.slots : []).map((slot) => ({
      id: slotPart(slot.of),
      label: slotLabel(memberWords(scene, slot.of, lang), lang),
      box: slot.box,
    })),
    ...(l.button === null
      ? []
      : [{ id: ASSUME_PART, label: assumeWords(scene, false, lang), box: l.button.box }]),
    ...(l.box === null ? [] : [{ id: BOX_PART, label: said(lang).options, box: l.box.box }]),
    ...l.items.map((item) => ({
      id: boxPart(item.id),
      label: itemLabel(itemWords(scene, item.id, lang), lang),
      box: item.box,
    })),
  ];
}
