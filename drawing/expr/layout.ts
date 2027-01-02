// Where the panel of expr lays each part, in CSS pixels, from the scene, the width and the
// text language alone: the chain in one line from the left, centred — tiles as rounded
// squares with their numbers, boxes as wider frames with their operations, an arrow between each
// two, a number too long for its tile or box written smaller, a box that may hold a word, "double" or "halve", as wide as the longest such word of either
// language takes, so a part lies where it does in both —; under it the room of the machine turned
// round, a box under each box with arrows pointing left, laid where the scene turns it; under them,
// past a hairline, the row of options, its cards in cells split by hairlines, laid as line's box
// is, its numbers on a line and its operations on a line of their own under them, the cells wider
// where a card has three digits. A turned box or a
// card that a lesson's step hides is not laid, its room kept and no hairline of its own drawn; the
// row of options that a step hides whole, or every card of it, keeps its room too, its rule not
// drawn, so no part shown moves and the panel never grows once a later step shows them. The state
// changes nothing here, so no tap moves a part and a mark keeps its place; what a state writes on
// the places is showing.ts's. Nothing here names the DOM.

import {
  ASKED,
  type Card,
  cardPart,
  type Op,
  opOf,
  opPart,
  opText,
  runOf,
  tilePart,
  turnedPart,
} from "../../kinds/expr/chain.js";
import { boxCards, hiddenBox } from "../../kinds/expr/parts.js";
import type { ChainScene, Scene } from "../../kinds/expr/scene.js";
import { type Device, device } from "../cards/picture.js";
import type { Box } from "../frame.js";
import { type BoxLaid, boxHairs, boxLayout, type Wide } from "../line/box.js";
import { bar, type Drawn, path, rect, words } from "../line/shapes.js";
import { wordsWidth } from "../line/words.js";
import {
  boxLabel,
  boxWords,
  cardWords,
  isWordCard,
  type Language,
  opWritten,
  said,
  tileLabel,
  turnedLabel,
} from "./text.js";

/** The sizes of a chain: a tile's side, a box's width, an arrow's room, and the numbers' type. */
export interface ChainSizes {
  readonly tile: number;
  /** A box of a sign and its number; one that may hold a word is widened to it. */
  readonly op: number;
  readonly arrow: number;
  readonly font: number;
  /** A box's word's size, as a share of the numbers': 13 on a phone and 17 on an iPad, unshrunk. */
  readonly word: number;
  /** The room a number keeps on either side of its tile or box, as a share of the tile. */
  readonly pad: number;
}

/**
 * The brief's sizes: on a phone, whose panel is 298 wide, a chain of two boxes at tiles of 40 by
 * 40, boxes of 52 by 40 and arrows of 16, 288 in all, and of three at tiles of 32, boxes of 38 and
 * arrows of 8, 290; on an iPad tiles of 56, boxes of 72 and arrows of 28. A chain of one box takes
 * the sizes of two. Of three boxes with a number of four digits, `long`, a phone writes the
 * numbers nearer the sides of their tiles, 288 in all: at the sizes of three such a number is 10 px,
 * and an arrow any shorter would not show its way.
 */
export const CHAIN_SIZES: Readonly<
  Record<Device, Readonly<Record<"two" | "three" | "long", ChainSizes>>>
> = {
  phone: {
    two: { tile: 40, op: 52, arrow: 16, font: 18, word: 13 / 18, pad: 0.12 },
    three: { tile: 32, op: 38, arrow: 8, font: 15, word: 13 / 15, pad: 0.12 },
    long: { tile: 33, op: 36, arrow: 8, font: 15, word: 13 / 15, pad: 0.06 },
  },
  ipad: {
    two: { tile: 56, op: 72, arrow: 28, font: 24, word: 17 / 24, pad: 0.12 },
    three: { tile: 56, op: 72, arrow: 28, font: 24, word: 17 / 24, pad: 0.12 },
    long: { tile: 56, op: 72, arrow: 28, font: 24, word: 17 / 24, pad: 0.12 },
  },
};

/** The panel's room above, beside and below, between the chain and its turned row, and strokes. */
export interface Sizes {
  readonly top: number;
  readonly side: number;
  readonly bottom: number;
  readonly turnGap: number;
  /** An arrow's shaft. */
  readonly shaft: number;
  /** A card's number or operation in the row of options. */
  readonly card: number;
}

export const SIZES: Readonly<Record<Device, Sizes>> = {
  phone: { top: 6, side: 4, bottom: 8, turnGap: 12, shaft: 2, card: 17 },
  ipad: { top: 12, side: 16, bottom: 14, turnGap: 16, shaft: 3, card: 18 },
};

/**
 * A box's word, "double" or «пополам», is written smaller than a sign and its number: in its card
 * at this size, with the pad on either side; in a box of the chain at the share of the chain's sizes.
 */
export const WORD: Readonly<Record<Device, { readonly card: number }>> = {
  phone: { card: 13 },
  ipad: { card: 15 },
};

/**
 * The width of a card's cell in a row of options that writes a number of three digits, so that a
 * ring round one card keeps off the digits of the next; and in one that writes a sign and a number
 * of four, or five digits, `LONGEST_CARD`.
 */
export const LONG_CARD: Readonly<Record<Device, number>> = { phone: 56, ipad: 64 };
export const LONGEST_CARD: Readonly<Record<Device, number>> = { phone: 68, ipad: 76 };

/** The width of a digit or a sign as a share of its type. */
const DIGIT = 0.6;

/** The room a card's word keeps from its cell's sides. */
const CARD_PAD = 8;

/** The width the longest box's word of every language takes at a size. */
const wordWidth = (size: number): number =>
  Math.max(...boxWords().map((word) => wordsWidth(word, size)));

/** Whether a scene writes a box's word: on a box of its chain or its turned row, or a card. */
export const writesWords = (scene: ChainScene): boolean =>
  [...scene.ops, ...(scene.turned ?? []), ...scene.box].some(
    (item) => item !== null && isWordCard(item),
  );

/**
 * Whether each box of a chain is as wide as the longest box's word takes. A chain of three boxes
 * that turns no machine widens only the boxes that write a word or may be asked one: with every box
 * widened, a phone's panel shrinks its arrows to a few pixels, too small to show their way, and the
 * words below ten. Any other chain that writes a word widens every box, since a turned box may take
 * a word whatever the box above it does.
 */
export function wideBoxes(scene: ChainScene): readonly boolean[] {
  const every = writesWords(scene) && (scene.ops.length < 3 || scene.turned !== null);
  const asked = scene.box.some(isWordCard);
  return scene.ops.map((op) => every || (op === null ? asked : isWordCard(op)));
}

/**
 * The size a card is written at on a place of a width in a chain of these sizes: a
 * word smaller, a number or a sign and its number shrunk where it would touch the place's sides, as
 * three digits do in a phone's smallest tile.
 */
export function writtenSize(c: ChainSizes, card: Card, width: number): number {
  if (isWordCard(card)) return c.font * c.word;
  return Math.min(c.font, (width - 2 * c.pad * c.tile) / (String(card).length * DIGIT));
}

/** A tile or a box of the chain, or a turned box, where it lies. */
export interface LaidPlace {
  readonly id: string;
  /** Counted from the left, from 1. */
  readonly n: number;
  readonly box: Box;
}

/** A card of the row of options in its cell. */
export interface LaidCard {
  readonly id: string;
  readonly card: Card;
  readonly box: Box;
}

export interface Layout {
  readonly device: Device;
  /** The language its words are written in. */
  readonly lang: Language;
  readonly width: number;
  readonly height: number;
  /** The chain's sizes as laid, shrunk below the brief's only where the width needs. */
  readonly chain: ChainSizes | null;
  readonly tiles: readonly LaidPlace[];
  readonly ops: readonly LaidPlace[];
  /**
   * The turned boxes, where the scene turns the machine, but those the lesson's step hides; none
   * else, their room kept all the same.
   */
  readonly turned: readonly LaidPlace[];
  /**
   * The room of the turned row: where a turned box lies under each box, whether the scene turns the
   * machine or not, so a showing of the solver lays the turned machine there on any chain.
   */
  readonly room: readonly LaidPlace[];
  /**
   * The row of options laid as line's is, and its cards but those the lesson's step hides; none where the
   * scene has no box, or where the step hides it or every card of it.
   */
  readonly box: BoxLaid | null;
  readonly cards: readonly LaidCard[];
  /**
   * What the panel draws that no state changes, back to front: the frames of the tiles and boxes,
   * the given numbers and operations, the arrows, the hairline above the box and between its cells,
   * and the cards' words.
   */
  readonly figures: readonly Drawn[];
}

/** A part as the widget reports it, before the camera puts it on the screen. */
export interface PanelPart {
  readonly id: string;
  readonly label: string;
  readonly box: Box;
}

// A tenth of a pixel is finer than the screen shows, and keeps a path short.
const r = (value: number): number => Math.round(value * 10) / 10;

/**
 * An arrow across a gap, its tip at the side it points to, a pixel in from the gap's ends: a shaft
 * and a head of half the gap at most.
 */
export function arrow(
  from: number,
  to: number,
  y: number,
  s: Sizes,
  tile: number,
  look = "arrow",
): Drawn[] {
  const dir = Math.sign(to - from);
  const [a, b] = [from + dir, to - dir];
  const head = Math.min(Math.abs(b - a) / 2, tile / 5);
  const half = head * 0.7;
  const neck = b - dir * head;
  return [
    bar(look, a, y, neck + dir * 0.5, y, s.shaft),
    path(look, `M${r(b)} ${r(y)} L${r(neck)} ${r(y - half)} L${r(neck)} ${r(y + half)} Z`),
  ];
}

/**
 * A turned box's frame and the arrows pointing left in the gaps beside it, by the looks given: the
 * layout's where the scene turns the machine, a showing's where the solver lays it.
 */
export function turnedBox(
  l: Pick<Layout, "device" | "chain">,
  box: Box,
  frame: string,
  arrows = "arrow",
): Drawn[] {
  const c = l.chain;
  if (c === null) return [];
  const s = SIZES[l.device];
  const mid = box.y + box.height / 2;
  return [
    rect(frame, box.x, box.y, box.width, box.height, c.tile / 6),
    ...arrow(box.x, box.x - c.arrow, mid, s, c.tile, arrows),
    ...arrow(box.x + box.width + c.arrow, box.x + box.width, mid, s, c.tile, arrows),
  ];
}

/** The figures of the panel with no chain: none, the panel its room alone. */
function emptyLayout(on: Device, width: number, lang: Language): Layout {
  const s = SIZES[on];
  return {
    device: on,
    lang,
    width,
    height: s.top + s.bottom,
    chain: null,
    tiles: [],
    ops: [],
    turned: [],
    room: [],
    box: null,
    cards: [],
    figures: [],
  };
}

/**
 * Whether a chain has a number of four digits: on a tile, once told or where a number the fork
 * supposes runs through it, on a box or on a card.
 */
function isLong({ told, tiles, box, suppose }: ChainScene): boolean {
  const runs = (suppose ?? []).flatMap((n) => runOf(told.ops, tiles, n).tiles);
  return [...told.tiles, ...told.ops, ...box, ...runs].some((item) => /\d{4}/.test(String(item)));
}

/**
 * The chain's sizes for its count of boxes on a device, shrunk to the room: every chain the brief
 * lays fits a phone's panel whole, so a tile shrinks below a target's 24 only on a panel narrower
 * than a phone's, where a chain cut at the panel's edge would hide a tile. A box that may hold a
 * word is as wide as the longest word of either language and its room, and the chain shrinks alike
 * to fit. Gives the sizes, each box's width in turn, and the chain's whole width.
 */
function chainSizes(scene: ChainScene, on: Device, room: number) {
  const count = scene.ops.length;
  const c = CHAIN_SIZES[on][count < 3 ? "two" : isLong(scene) ? "long" : "three"];
  const wide = Math.max(c.op, wordWidth(c.font * c.word) + c.tile / 2);
  const natural = wideBoxes(scene).map((is) => (is ? wide : c.op));
  const whole =
    (count + 1) * c.tile + count * 2 * c.arrow + natural.reduce((sum, width) => sum + width, 0);
  const k = Math.min(1, room / whole);
  const sizes: ChainSizes = {
    tile: c.tile * k,
    op: c.op * k,
    arrow: c.arrow * k,
    font: c.font * k,
    word: c.word,
    pad: c.pad,
  };
  return { sizes, widths: natural.map((width) => width * k), total: whole * k };
}

/**
 * The cells of the row of options that keep a width of their own, by their index among the cards as
 * laid: a card of a box's word as wide as the longest word of either language and its pad; every
 * other, where some card has three digits, `LONG_CARD`, or, where one has five characters,
 * `LONGEST_CARD`.
 */
function wideCells(all: readonly Card[], on: Device): Wide[] {
  const long = all.some((card) => /\d{3}/.test(String(card)));
  const longest = all.some((card) => /\d{4}/.test(String(card)) && String(card).length > 4);
  const own = longest ? LONGEST_CARD[on] : LONG_CARD[on];
  const word = Math.ceil(wordWidth(WORD[on].card) + 2 * CARD_PAD);
  return all.flatMap((card, index) => {
    if (isWordCard(card)) return [{ index, width: word }];
    return long ? [{ index, width: own }] : [];
  });
}

/** A card as the row of options writes it: its number, sign or word, and the size it takes. */
export const cardText = (card: Card, lang: Language, on: Device): [string, number] => {
  if (typeof card === "number") return [String(card), SIZES[on].card];
  const op = opOf(card) as Op;
  return [opWritten(op, lang), isWordCard(op) ? WORD[on].card : SIZES[on].card];
};

/**
 * The panel laid for the scene at a width, with the hidden parts left out. In a lesson a card and
 * the row of options hidden keep their room, since a later step may show them; outside one, `closed`,
 * the row hidden whole takes none. A scene
 * of rule cards or of a walk is not drawn yet: its panel is its room alone, with no part.
 */
export function layout(
  scene: Scene,
  width: number,
  hidden: readonly string[] = [],
  lang: Language = "en",
  closed = false,
): Layout {
  const on = device(width);
  if (scene.mode !== "chain") return emptyLayout(on, width, lang);
  const s = SIZES[on];
  const named = new Set(hidden);
  const { sizes: c, widths, total } = chainSizes(scene, on, width - 2 * s.side);
  const count = scene.ops.length;
  const top = s.top;
  const mid = top + c.tile / 2;
  const figures: Drawn[] = [];
  const tiles: LaidPlace[] = [];
  const ops: LaidPlace[] = [];
  const corner = c.tile / 6;
  let x = (width - total) / 2;
  const frame = (look: string, box: Box) =>
    figures.push(rect(look, box.x, box.y, box.width, box.height, corner));
  const given = (box: Box, text: string, size: number) =>
    figures.push(words("given", box.x + box.width / 2, box.y + box.height / 2, size, text));
  const givenOp = (box: Box, op: Op) => {
    given(box, opWritten(op, lang), writtenSize(c, opText(op), box.width));
  };
  scene.tiles.forEach((tile, i) => {
    const box = { x, y: top, width: c.tile, height: c.tile };
    tiles.push({ id: tilePart(i + 1), n: i + 1, box });
    frame(typeof tile === "number" ? "tile" : "tile place", box);
    if (typeof tile === "number") given(box, String(tile), writtenSize(c, tile, box.width));
    x += c.tile;
    if (i === count) return;
    figures.push(...arrow(x, x + c.arrow, mid, s, c.tile));
    x += c.arrow;
    const op = scene.ops[i] as Op | null;
    const opBox = { x, y: top, width: widths[i] as number, height: c.tile };
    ops.push({ id: opPart(i + 1), n: i + 1, box: opBox });
    frame(op === null ? "op place" : "op", opBox);
    if (op !== null) givenOp(opBox, op);
    x += opBox.width;
    figures.push(...arrow(x, x + c.arrow, mid, s, c.tile));
    x += c.arrow;
  });
  // The turned row's room is kept under every chain, so a scene that turns the machine lays every
  // other part where the same scene without it does, as a lesson's steps change scene — but on a
  // chain of three that writes a word, whose boxes the turned machine widens.
  const turnTop = top + c.tile + s.turnGap;
  const room: LaidPlace[] = ops.map((op) => ({
    id: turnedPart(op.n),
    n: op.n,
    box: { ...op.box, y: turnTop },
  }));
  const turned = scene.turned === null ? [] : room.filter((place) => !named.has(place.id));
  scene.turned?.forEach((op, i) => {
    const { id, box } = room[i] as LaidPlace;
    if (named.has(id)) return;
    figures.push(...turnedBox({ device: on, chain: c }, box, op === null ? "op place" : "op"));
    if (op !== null) givenOp(box, op);
  });
  let bottom = turnTop + c.tile;
  const all = boxCards(scene.box);
  const gone = hiddenBox(scene.box, hidden);
  const shown = (i: number) => !gone.whole && !gone.members.has(cardPart(all[i] as Card));
  const laid =
    all.length === 0
      ? null
      : boxLayout(all.length, width, bottom, wideCells(all, on), false, [
          all.filter((card) => typeof card === "number").length,
        ]);
  // A card a step hides keeps its room, and the row of options hidden whole keeps its own, so the
  // panel never grows when a later step shows them.
  const box = laid === null || !all.some((_, i) => shown(i)) ? null : laid;
  const cards: LaidCard[] = [];
  if (laid === null || (closed && box === null)) bottom += s.bottom;
  else bottom = laid.bottom;
  if (box !== null) {
    figures.push(...boxHairs(box, "hair", shown));
    all.forEach((card, i) => {
      const cell = box.cells[i];
      if (cell === undefined || !shown(i)) return;
      cards.push({ id: cardPart(card), card, box: cell });
      const [text, size] = cardText(card, lang, on);
      figures.push(words("card", cell.x + cell.width / 2, cell.y + cell.height / 2, size, text));
    });
  }
  return {
    device: on,
    lang,
    width,
    height: bottom,
    chain: c,
    tiles,
    ops,
    turned,
    room,
    box,
    cards,
    figures,
  };
}

/**
 * Every part in its order, with its label in the text language: the chain from the left, each
 * tile and then the box after it; the turned boxes; the row of options and its cards.
 */
export function panelParts(scene: Scene, l: Layout, lang: Language): PanelPart[] {
  if (scene.mode !== "chain") return [];
  const chain = l.tiles.flatMap((t, i) => {
    const tile = scene.tiles[i];
    const op = l.ops[i];
    const label = tileLabel(t.n, tile === ASKED ? ASKED : (tile ?? null), lang);
    return [
      { id: t.id, label, box: t.box },
      ...(op === undefined
        ? []
        : [{ id: op.id, label: boxLabel(op.n, scene.ops[i] ?? null, lang), box: op.box }]),
    ];
  });
  const turned = l.turned.map((t) => ({
    id: t.id,
    label: turnedLabel(t.n, scene.turned?.[t.n - 1] ?? null, lang),
    box: t.box,
  }));
  const box =
    l.box === null
      ? []
      : [
          { id: "box", label: said(lang).options, box: l.box.box },
          ...l.cards.map((c) => ({ id: c.id, label: cardWords(c.card, lang), box: c.box })),
        ];
  return [...chain, ...turned, ...box];
}
