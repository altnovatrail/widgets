// Where the panel of cipher lays a scene, in CSS pixels, from the scene and the width, top to bottom:
// the key, its lines in one column or, past three, in two filled down each column, each line its
// code's signs, an "=" of two hairlines and its value in a cell; past a hairline, the note, its
// codes from the left with gaps between them, and under each code the row of its slot; the word's
// letters and the row of a slot under each; past a hairline, the row of options of words in pills or of
// strips in cells, each with its letter before it on a task, whose answers name it so. The row under
// the note and the row under the word are kept whether the scene lays slots there or not, and nothing
// above a section depends on what lies under it, so the steps of a lesson that add slots, the word or
// the box move no line, code or slot a mark stands on. A
// thing of the box a lesson's step hides is not laid and leaves its room empty, and its lines at
// the bottom with no thing shown take none; the box hidden whole, or every thing of it, is not
// laid, nor its hairline, and the panel ends above it. What a state lays — a slot filled, a
// supposition, a thing chosen — is shown.ts's. Nothing here names the DOM.

import { codePart, letterPart, linePart, thingPart } from "../../kinds/cipher/goals.js";
import { boxHidden, readPart, writePart } from "../../kinds/cipher/parts.js";
import type { Scene } from "../../kinds/cipher/scene.js";
import { type Device, device, reckon } from "../cards/picture.js";
import type { Stamp } from "../cells/flatThings.js";
import type { Box, Point } from "../frame.js";
import { BOX_EDGE } from "../line/box.js";
import { type Drawn, rect, words } from "../line/shapes.js";
import { type LaidPill, optionLetter, type PillSizes, pillsUnder } from "../panel.js";
import { codedFigures } from "./signs.js";

/** The sizes of the panel on a phone and on an iPad, in CSS px. */
export interface Sizes {
  /** The room above the key and under all. */
  readonly top: number;
  /** A line of the key, the room between two columns and between two lines of a column. */
  readonly line: { readonly width: number; readonly height: number };
  readonly columns: number;
  readonly rows: number;
  /** A sign of a line's code, the "=" before its value, the value's cell and type, a line's pad. */
  readonly keySign: number;
  readonly equals: number;
  readonly cell: number;
  readonly type: number;
  readonly pad: number;
  /** The room above a hairline and under it. */
  readonly rule: number;
  /** A sign of the note's codes or of a code in a slot under the word, by the longest code's signs, 1 to 3. */
  readonly signs: readonly [number, number, number];
  /** The most room between two codes of the note or two letters of the word. */
  readonly gap: number;
  /** A slot: its least width, its height and its room under what it stands under. */
  readonly slot: { readonly least: number; readonly height: number; readonly gap: number };
  /** The height of the word's letters, and the room between the note's slots and the word. */
  readonly letter: number;
  readonly section: number;
  /** A word of the row of options as a pill. */
  readonly pill: PillSizes;
  /**
   * A strip of the row of options: its cell, the room between two, its signs' least and most, its pad,
   * the room between its codes; its letter's type, and the room at the cell's left the letter takes
   * of the cell's width.
   */
  readonly strip: {
    readonly width: number;
    readonly height: number;
    readonly gap: number;
    readonly least: number;
    readonly most: number;
    readonly pad: number;
    readonly codeGap: number;
    readonly letter: { readonly size: number; readonly room: number };
  };
}

/**
 * The sizes of the lesson's brief: on a phone of 390 CSS px, whose panel is 298 wide, a key of six
 * lines in two columns of 140 by 36, its signs 26 and its values 22; a note of four codes of one
 * sign 32 each with gaps of 16, of two 26 each, of three 22 each, the gaps narrowing to 8 so that
 * four codes of three take 288; a slot at least 36 by 36; the row of options of words in pills of 80 by 36,
 * of strips in cells of 92 by 40, three to a line, a strip's letter 14 in the first 14 of its cell.
 * On an iPad lines of 200 by 52 and signs of 40.
 */
export const SIZES: Readonly<Record<Device, Sizes>> = {
  phone: {
    top: 8,
    line: { width: 140, height: 36 },
    columns: 8,
    rows: 4,
    keySign: 26,
    equals: 14,
    cell: 28,
    type: 22,
    pad: 6,
    rule: 8,
    signs: [32, 26, 22],
    gap: 16,
    slot: { least: 36, height: 36, gap: 6 },
    letter: 32,
    section: 10,
    pill: { above: 0, height: 36, least: 80, pad: 10, size: 20, gap: 6 },
    strip: {
      width: 92,
      height: 40,
      gap: 6,
      least: 12,
      most: 20,
      pad: 4,
      codeGap: 6,
      letter: { size: 14, room: 14 },
    },
  },
  ipad: {
    top: 12,
    line: { width: 200, height: 52 },
    columns: 16,
    rows: 6,
    keySign: 40,
    equals: 20,
    cell: 40,
    type: 32,
    pad: 8,
    rule: 12,
    signs: [48, 40, 34],
    gap: 24,
    slot: { least: 52, height: 52, gap: 8 },
    letter: 44,
    section: 14,
    pill: { above: 0, height: 48, least: 112, pad: 14, size: 28, gap: 12 },
    strip: {
      width: 136,
      height: 56,
      gap: 12,
      least: 18,
      most: 30,
      pad: 6,
      codeGap: 8,
      letter: { size: 20, room: 20 },
    },
  },
};

/** The least side of what a tap acts on. */
export const TARGET = 24;

/** The most lines of one column of the key; a key of more lies in two. */
export const COLUMN = 3;

/** A line of the key as laid: its part, its box, each sign of its code, and its value's cell. */
export interface LaidLine {
  readonly id: string;
  readonly box: Box;
  readonly signs: readonly Box[];
  readonly cell: Box;
}

/** A code of the note as laid: its part, the box round its signs, each sign by its part, and the slot under it. */
export interface LaidCode {
  readonly id: string;
  readonly box: Box;
  readonly signs: readonly { readonly id: string; readonly box: Box }[];
  /** The slot's part, which the scene lays only where it reads the note, and its box, kept either way. */
  readonly slot: { readonly id: string; readonly box: Box };
}

/** A letter of the word as laid: its part, its box and the slot under it, laid or kept. */
export interface LaidLetter {
  readonly id: string;
  readonly box: Box;
  readonly slot: { readonly id: string; readonly box: Box };
}

/**
 * A thing of the row of options as laid: its part, its ID, its pill or cell, which a tap acts on, its
 * form, and the letter written before a strip, which the cell takes in, null where it has none.
 */
export interface LaidThing {
  readonly id: string;
  readonly thing: string;
  readonly box: Box;
  readonly form: "word" | "strip";
  readonly letter: string | null;
}

export interface Layout {
  readonly device: Device;
  readonly width: number;
  readonly height: number;
  readonly key: Box;
  readonly lines: readonly LaidLine[];
  /** The box round the note's codes, null where the scene has no note; and its codes. */
  readonly note: Box | null;
  readonly codes: readonly LaidCode[];
  /** The box round the word's letters, null where the scene has no word; and its letters. */
  readonly word: Box | null;
  readonly letters: readonly LaidLetter[];
  /**
   * The box round the things to choose, down to the last line that holds one shown, null where it has none
   * or the step hides every one; and its things shown in its order.
   */
  readonly box: Box | null;
  readonly things: readonly LaidThing[];
  /** The parts a lesson's step hides, as the panel was laid for it. */
  readonly hidden: readonly string[];
  /** The side of a sign of the note, and of a sign of a code in a slot under the word. */
  readonly noteSign: number;
  readonly wordSign: number;
  /** The type of a value and of a letter. */
  readonly type: number;
  /** What no state changes, figures in the panel's pixels and signs as stamps of the look of a thing. */
  readonly figures: readonly Drawn[];
  readonly stamps: readonly Stamp[];
}

const sum = (values: readonly number[]): number => values.reduce((a, b) => a + b, 0);

/** The box round boxes. */
export function around(boxes: readonly Box[]): Box {
  const x = Math.min(...boxes.map((b) => b.x));
  const y = Math.min(...boxes.map((b) => b.y));
  const right = Math.max(...boxes.map((b) => b.x + b.width));
  const bottom = Math.max(...boxes.map((b) => b.y + b.height));
  return { x, y, width: right - x, height: bottom - y };
}

/**
 * Where columns of widths lie across a panel, centred within the room its edges keep: as far apart
 * as the most, nearer where that would pass the room. Each column's left.
 */
export function spread(widths: readonly number[], width: number, most: number): number[] {
  const room = width - 2 * BOX_EDGE;
  const gaps = Math.max(1, widths.length - 1);
  const gap = Math.max(0, Math.min(most, (room - sum(widths)) / gaps));
  let x = (width - sum(widths) - gap * (widths.length - 1)) / 2;
  return widths.map((w) => {
    const left = x;
    x += w + gap;
    return left;
  });
}

/** The side of a sign where the longest code holds a count of signs, 1 to 3. */
const signAt = (s: Sizes, longest: number): number =>
  s.signs[Math.min(Math.max(longest, 1), 3) - 1] as number;

/** The stamps of a code's signs from a left, side by side, in the middle of a height. */
function codeStamps(
  code: readonly string[],
  scene: Scene,
  x: number,
  middle: number,
  side: number,
  look = "thing",
): Stamp[] {
  return code.map((id, k) => ({
    look,
    box: { x: x + k * side, y: middle - side / 2, width: side, height: side },
    figures: codedFigures(id, scene.signs),
  }));
}

/** A code's stamps centred in a box, its signs as large as the side given and the box allow. */
export function codeIn(
  code: readonly string[],
  scene: Scene,
  box: Box,
  side: number,
  look = "thing",
): Stamp[] {
  const fits = Math.min(side, box.width / Math.max(1, code.length), box.height);
  const left = box.x + (box.width - fits * code.length) / 2;
  return codeStamps(code, scene, left, box.y + box.height / 2, fits, look);
}

/** A hairline across the panel at a height, as the row of options of line draws its own. */
const hairline = (width: number, y: number): Drawn =>
  rect("rule", BOX_EDGE + 7, y - 0.5, width - 2 * (BOX_EDGE + 7), 1);

/**
 * The key's lines from a top: one column, or past COLUMN lines two, filled down the first column
 * then the second, so that the lines read in the scene's order down each; centred on the panel.
 * Each line holds its value's cell at its right, the "=" before it, and its code's signs ending at
 * the "=", so the "=" of every line of a column stand in one upright.
 */
function keyLines(
  scene: Scene,
  width: number,
  top: number,
  s: Sizes,
): { lines: LaidLine[]; figures: Drawn[]; stamps: Stamp[] } {
  const count = scene.key.length;
  const columns = count > COLUMN ? 2 : 1;
  const rows = Math.ceil(count / columns);
  const { width: w, height: h } = s.line;
  const lefts = spread(
    Array.from({ length: columns }, () => w),
    width,
    s.columns,
  );
  const figures: Drawn[] = [];
  const stamps: Stamp[] = [];
  const lines = scene.key.map((line, i): LaidLine => {
    const box = {
      x: lefts[Math.floor(i / rows)] as number,
      y: top + (i % rows) * (h + s.rows),
      width: w,
      height: h,
    };
    const middle = box.y + h / 2;
    const cell = {
      x: box.x + w - s.pad - s.cell,
      y: middle - s.cell / 2,
      width: s.cell,
      height: s.cell,
    };
    const end = cell.x - s.equals;
    const signs = codeStamps(
      line.code,
      scene,
      end - line.code.length * s.keySign,
      middle,
      s.keySign,
    );
    stamps.push(...signs);
    const bar = s.equals / 2;
    figures.push(
      rect("equals", end + (s.equals - bar) / 2, middle - 3.5, bar, 1),
      rect("equals", end + (s.equals - bar) / 2, middle + 2.5, bar, 1),
      rect("value-cell", cell.x, cell.y, cell.width, cell.height, 4),
      words("value", cell.x + cell.width / 2, middle, s.type, line.value),
    );
    return { id: linePart(i), box, signs: signs.map((sign) => sign.box), cell };
  });
  return { lines, figures, stamps };
}

/**
 * The note's codes from a top, each in its column, a slot's row under them; and where they end.
 * A column holds a line's longest code at the word's side too, since a supposition lays a line's
 * code in the row under a code of fewer signs.
 */
function noteCodes(
  scene: Scene,
  note: readonly (readonly string[])[],
  width: number,
  top: number,
  sides: { readonly note: number; readonly word: number },
  s: Sizes,
): { codes: LaidCode[]; figures: Drawn[]; stamps: Stamp[]; bottom: number } {
  const side = sides.note;
  const longest = Math.max(...scene.key.map((line) => line.code.length));
  const columns = note.map((code) =>
    Math.max(code.length * side, longest * sides.word, s.slot.least),
  );
  const lefts = spread(columns, width, s.gap);
  const figures: Drawn[] = [];
  const stamps: Stamp[] = [];
  const slotTop = top + side + s.slot.gap;
  const codes = note.map((code, i): LaidCode => {
    const left = (lefts[i] as number) + ((columns[i] as number) - code.length * side) / 2;
    const signs = codeStamps(code, scene, left, top + side / 2, side);
    stamps.push(...signs);
    const id = codePart(i);
    const slot = {
      id: readPart(i),
      box: {
        x: lefts[i] as number,
        y: slotTop,
        width: columns[i] as number,
        height: s.slot.height,
      },
    };
    if (scene.read) {
      figures.push(rect("slot", slot.box.x, slot.box.y, slot.box.width, slot.box.height, 4));
    }
    return {
      id,
      box: around(signs.map((sign) => sign.box)),
      signs: signs.map((sign, k) => ({ id: `${id}-${k + 1}`, box: sign.box })),
      slot,
    };
  });
  return { codes, figures, stamps, bottom: slotTop + s.slot.height };
}

/** The word's letters from a top, each in a column as wide as the key's longest code, a slot's row under them. */
function wordLetters(
  scene: Scene,
  word: readonly string[],
  width: number,
  top: number,
  side: number,
  s: Sizes,
): { letters: LaidLetter[]; figures: Drawn[]; bottom: number } {
  const longest = Math.max(...scene.key.map((line) => line.code.length));
  const column = Math.max(longest * side, s.slot.least);
  const lefts = spread(
    word.map(() => column),
    width,
    s.gap,
  );
  const figures: Drawn[] = [];
  const slotTop = top + s.letter + s.slot.gap;
  const letters = word.map((letter, i): LaidLetter => {
    const box = { x: lefts[i] as number, y: top, width: column, height: s.letter };
    figures.push(words("letter", box.x + column / 2, top + s.letter / 2, s.type, letter));
    const slot = {
      id: writePart(i),
      box: { x: box.x, y: slotTop, width: column, height: s.slot.height },
    };
    if (scene.write) {
      figures.push(rect("slot", slot.box.x, slot.box.y, column, s.slot.height, 4));
    }
    return { id: letterPart(i), box, slot };
  });
  return { letters, figures, bottom: slotTop + s.slot.height };
}

/**
 * The side of a sign of the strips of a box: as large as the brief's cell lets the longest strip's
 * signs be, between the least and the most; a strip wider at the least widens every cell. A room
 * kept at the cell's left, for the strips' letters, is of the cell's width.
 */
export function stripSign(
  strips: readonly (readonly (readonly string[])[])[],
  s: Sizes["strip"],
  before = 0,
): { side: number; cell: number } {
  const signs = (strip: readonly (readonly string[])[]) => sum(strip.map((code) => code.length));
  const fit = Math.min(
    ...strips.map(
      (strip) =>
        (s.width - before - 2 * s.pad - (strip.length - 1) * s.codeGap) / Math.max(1, signs(strip)),
    ),
  );
  const side = Math.max(s.least, Math.min(s.most, Math.floor(fit)));
  const widest = Math.max(
    ...strips.map((strip) => signs(strip) * side + (strip.length - 1) * s.codeGap),
  );
  return { side, cell: Math.max(s.width, before + widest + 2 * s.pad) };
}

/** Cells of one width in centred lines from a top, as many to a line as the room holds. */
function cellLines(
  count: number,
  cell: number,
  height: number,
  gap: number,
  width: number,
  top: number,
): Box[] {
  const room = width - 2 * BOX_EDGE;
  const fit = Math.min(cell, room);
  const perLine = Math.max(1, Math.floor((room + gap) / (fit + gap)));
  return Array.from({ length: count }, (_, i) => {
    const line = Math.floor(i / perLine);
    const inLine = Math.min(perLine, count - line * perLine);
    const left = (width - inLine * fit - (inLine - 1) * gap) / 2;
    return {
      x: left + (i % perLine) * (fit + gap),
      y: top + line * (height + gap),
      width: fit,
      height,
    };
  });
}

/**
 * The row of options from a top: words as pills, or strips in cells, each strip's codes centred with gaps
 * between them; every thing laid where it lies with nothing hidden, those `shown` leaves out
 * neither laid nor drawn, the box and its bottom down to the last line that holds one shown.
 */
function boxThings(
  scene: Scene,
  width: number,
  top: number,
  s: Sizes,
  shown: (part: string) => boolean,
  lettered: boolean,
): { things: LaidThing[]; box: Box; figures: Drawn[]; stamps: Stamp[]; bottom: number } {
  const all = allThings(scene, width, top, s, lettered);
  const kept = all.filter(({ laid }) => shown(laid.id));
  const bottom = Math.max(...kept.map(({ laid }) => laid.box.y + laid.box.height));
  return {
    things: kept.map(({ laid }) => laid),
    box: around(all.filter(({ laid }) => laid.box.y < bottom).map(({ laid }) => laid.box)),
    figures: kept.flatMap((thing) => thing.figures),
    stamps: kept.flatMap((thing) => thing.stamps),
    bottom,
  };
}

/** A thing of the row of options as laid, with what it draws of its own. */
interface ThingDrawn {
  readonly laid: LaidThing;
  readonly figures: readonly Drawn[];
  readonly stamps: readonly Stamp[];
}

/** Whether a point lies within a box, its edges too. */
const within = (p: Point, b: Box): boolean =>
  p.x >= b.x && p.x <= b.x + b.width && p.y >= b.y && p.y <= b.y + b.height;

/**
 * Every thing of the row of options from a top: words as pills, or strips in cells, each strip's codes
 * centred with gaps between them. Lettered, where every strip has a letter, each stands at its
 * cell's left on the stage, the strip's own ground after it, so that the letter reads as the strip's
 * name and never as a letter written on it.
 */
function allThings(
  scene: Scene,
  width: number,
  top: number,
  s: Sizes,
  lettered: boolean,
): ThingDrawn[] {
  const box = scene.box ?? [];
  const strips = box.flatMap((thing) => ("strip" in thing ? [thing.strip] : []));
  if (strips.length === 0) {
    const options = box.map((thing) => ({
      thing: thing.id,
      label: "text" in thing ? thing.text : "",
    }));
    const { laid, figures } = pillsUnder(options, width, BOX_EDGE, top, s.pill);
    // A pill's frame starts at its corner and its words stand at its middle, both within it.
    return laid.map(({ option, box: pill }: LaidPill<(typeof options)[number]>) => ({
      laid: {
        id: thingPart(option.thing),
        thing: option.thing,
        box: pill,
        form: "word",
        letter: null,
      },
      figures: figures.filter((drawn) => "x" in drawn && within(drawn, pill)),
      stamps: [],
    }));
  }
  const st = s.strip;
  const letters = lettered ? box.map((thing) => optionLetter(thing.id)) : [];
  const before = letters.length > 0 && letters.every((name) => name !== null) ? st.letter.room : 0;
  const { side, cell } = stripSign(strips, st, before);
  const cells = cellLines(box.length, cell, st.height, st.gap, width, top);
  return strips.map((strip, i): ThingDrawn => {
    const at = cells[i] as Box;
    const stamps: Stamp[] = [];
    const widths = strip.map((code) => code.length * side);
    const ground = { ...at, x: at.x + before, width: at.width - before };
    let x = ground.x + (ground.width - sum(widths) - (strip.length - 1) * st.codeGap) / 2;
    for (const [k, code] of strip.entries()) {
      stamps.push(...codeStamps(code, scene, x, at.y + at.height / 2, side));
      x += (widths[k] as number) + st.codeGap;
    }
    const id = (box[i] as { id: string }).id;
    const letter = before > 0 ? (letters[i] as string) : null;
    return {
      laid: { id: thingPart(id), thing: id, box: at, form: "strip", letter },
      figures: [
        rect("strip", ground.x, ground.y, ground.width, ground.height, 4),
        ...(letter === null
          ? []
          : [
              words(
                "strip-letter",
                at.x + (reckon(letter) * st.letter.size) / 2,
                at.y + at.height / 2,
                st.letter.size,
                letter,
              ),
            ]),
      ],
      stamps,
    };
  });
}

/**
 * The panel laid for a scene at a width, with the row of options or its things that a lesson's step hides,
 * by their parts, left out. On a task the strips have their letters, `lettered`: the answers beside
 * the panel name them so, where a lesson's step has the strip itself tapped.
 */
export function layout(
  scene: Scene,
  width: number,
  hidden: readonly string[] = [],
  lettered = false,
): Layout {
  const on = device(width);
  const s = SIZES[on];
  const key = keyLines(scene, width, s.top, s);
  const figures: Drawn[] = [...key.figures];
  const stamps: Stamp[] = [...key.stamps];
  const keyBox = around(key.lines.map((line) => line.box));
  let y = keyBox.y + keyBox.height;
  const longestNote = Math.max(0, ...(scene.note ?? []).map((code) => code.length));
  const noteSign = signAt(s, longestNote);
  const wordSign = signAt(s, Math.max(...scene.key.map((line) => line.code.length)));
  if (scene.note !== null || scene.word !== null) {
    figures.push(hairline(width, y + s.rule));
    y += 2 * s.rule;
  }
  let codes: LaidCode[] = [];
  if (scene.note !== null) {
    const laid = noteCodes(scene, scene.note, width, y, { note: noteSign, word: wordSign }, s);
    figures.push(...laid.figures);
    stamps.push(...laid.stamps);
    codes = laid.codes;
    y = laid.bottom;
  }
  let letters: LaidLetter[] = [];
  if (scene.word !== null) {
    if (scene.note !== null) y += s.section;
    const laid = wordLetters(scene, scene.word, width, y, wordSign, s);
    figures.push(...laid.figures);
    letters = laid.letters;
    y = laid.bottom;
  }
  let things: LaidThing[] = [];
  let box: Box | null = null;
  const off = boxHidden(scene, hidden);
  if (scene.box !== null && scene.box.length > 0 && !off.whole) {
    figures.push(hairline(width, y + s.rule));
    const shown = (part: string) => !off.members.has(part);
    const laid = boxThings(scene, width, y + 2 * s.rule, s, shown, lettered);
    figures.push(...laid.figures);
    stamps.push(...laid.stamps);
    things = laid.things;
    box = laid.box;
    y = laid.bottom;
  }
  return {
    device: on,
    width,
    height: y + s.top,
    key: keyBox,
    lines: key.lines,
    note: codes.length === 0 ? null : around(codes.map((code) => code.box)),
    codes,
    word: letters.length === 0 ? null : around(letters.map((letter) => letter.box)),
    letters,
    box,
    things,
    hidden,
    noteSign,
    wordSign,
    type: s.type,
    figures,
    stamps,
  };
}

/** The middle of a box. */
export const middleOf = (b: Box): Point => ({ x: b.x + b.width / 2, y: b.y + b.height / 2 });
