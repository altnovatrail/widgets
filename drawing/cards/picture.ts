// What a card of cards shows, worked out from the scene alone: a creature drawn from the signs it
// knows — its body in its colour with a shade, a pattern, its eyes, horns, a hat, its legs, a tail —
// as shapes in a square of 100 by 100, the values of every other sign written under it as words; its
// box at an iPad's width and a phone's; and how a text is reckoned and broken into lines. Nothing here
// names the DOM: the shapes and the lines are laid by the drawing. A script reads this module under
// Node itself, which finds no source by a name in ".js", so it imports types alone.

import type { Card, Scene } from "../../kinds/cards/scene.js";

/** Where the widget stands: an iPad's sheet, or a phone's, whose cards are smaller. */
export type Device = "ipad" | "phone";

/** The widest a widget stands on a phone, in CSS px: a phone of 390 lays its sheet at 306. */
export const PHONE_MAX = 480;

export function device(width: number): Device {
  return width <= PHONE_MAX ? "phone" : "ipad";
}

/** The colours a creature's body takes, each a token of the look in either theme. */
export const COLOURS = ["blue", "pink", "yellow", "purple", "green", "orange", "red"] as const;

/** A body's colour; plain where the card gives no colour the picture knows. */
export type Colour = (typeof COLOURS)[number] | "plain";

/** What a shape is painted with: a class of the look, whose colours are tokens of the theme. */
export type Look =
  | "ground"
  | "leg"
  | "tail"
  | "horn"
  | "shade"
  | "body"
  | "pattern"
  | "eye"
  | "pupil"
  | "mouth"
  | "hat"
  | "band";

export type Shape =
  | {
      readonly shape: "ellipse";
      readonly look: Look;
      readonly cx: number;
      readonly cy: number;
      readonly rx: number;
      readonly ry: number;
    }
  | {
      readonly shape: "rect";
      readonly look: Look;
      readonly x: number;
      readonly y: number;
      readonly width: number;
      readonly height: number;
      readonly r: number;
    }
  | { readonly shape: "path"; readonly look: Look; readonly d: string };

/** The side of the square a creature is drawn in; the drawing scales it to the card's picture. */
export const VIEW = 100;

/**
 * The signs the picture draws, by their IDs, each with the values it knows by theirs. A value it
 * does not know draws nothing of its sign, a colour's the plain body, and is written as words.
 * A map, so that a sign named as a key every object inherits, as constructor, is no sign it knows.
 */
const KNOWN: ReadonlyMap<string, readonly string[]> = new Map<string, readonly string[]>([
  ["colour", COLOURS],
  ["pattern", ["plain", "stripes", "spots"]],
  ["eyes", ["1", "2", "3"]],
  ["horns", ["no", "yes"]],
  ["hat", ["no", "yes"]],
  ["legs", ["2", "3", "4"]],
  ["tail", ["no", "yes"]],
]);

/** A creature: its colour, its shapes back to front, and the words of what they do not show. */
export interface Creature {
  readonly colour: Colour;
  readonly shapes: readonly Shape[];
  /** The labels of the values the shapes do not show, in the scene's order of signs. */
  readonly words: readonly string[];
}

const ellipse = (look: Look, cx: number, cy: number, rx: number, ry = rx): Shape => ({
  shape: "ellipse",
  look,
  cx,
  cy,
  rx,
  ry,
});

const rect = (look: Look, x: number, y: number, width: number, height: number, r = 0): Shape => ({
  shape: "rect",
  look,
  x,
  y,
  width,
  height,
  r,
});

// The body's ellipse and its shade's, a little larger and lower, so the shade shows as a crescent
// under it; every stripe and spot lies within the body at its height.
const BODY = { cx: 50, cy: 57, rx: 30, ry: 25.5 } as const;
// The legs by their left sides: four are narrower and start higher under the body, so that the
// outer two join it where it curves up and a gap still shows between two at a phone's size.
const LEGS: Readonly<
  Record<string, { readonly at: readonly number[]; readonly width: number; readonly top: number }>
> = {
  "2": { at: [34, 56], width: 10, top: 78 },
  "3": { at: [28.5, 45, 61.5], width: 10, top: 78 },
  "4": { at: [25, 39, 53, 67], width: 8, top: 74 },
};
// A tail from behind the body out to its side and up, its end past the body at every size.
const TAIL: Shape = {
  shape: "path",
  look: "tail",
  d: "M68 75Q99 77 96 46Q95 35 88 37Q84 39 86 46Q89 64 68 62Z",
};
const EYES: Readonly<Record<string, readonly number[]>> = {
  "1": [50],
  "2": [41, 59],
  "3": [34, 50, 66],
};
const STRIPES: readonly Shape[] = [
  rect("pattern", 26, 61, 48, 5, 2.5),
  rect("pattern", 29, 70, 42, 5, 2.5),
  rect("pattern", 41, 76.5, 18, 4, 2),
];
const SPOTS: readonly Shape[] = [
  ellipse("pattern", 36, 65, 5.5),
  ellipse("pattern", 58, 70, 5),
  ellipse("pattern", 47, 78, 3.5),
  ellipse("pattern", 67, 60, 4),
  ellipse("pattern", 31, 71, 3),
];
const HORNS: readonly Shape[] = [
  { shape: "path", look: "horn", d: "M33 40Q24 27 22 13Q34 22 44 34Z" },
  { shape: "path", look: "horn", d: "M67 40Q76 27 78 13Q66 22 56 34Z" },
];
const HAT: readonly Shape[] = [
  rect("hat", 40, 8, 20, 20, 2),
  rect("band", 40, 21, 20, 4),
  rect("hat", 32, 27, 36, 5, 2.5),
];

/** The value a card gives a sign the picture knows, where the picture knows that value too. */
function known(card: Pick<Card, "signs">, sign: string): string | undefined {
  const value = card.signs.get(sign);
  return value !== undefined && KNOWN.get(sign)?.includes(value) ? value : undefined;
}

/**
 * The creature a card of the scene shows, read off the scene's signs and the card's values of
 * them alone, so that a kind whose cards are creatures by the same signs draws them by it.
 */
export function creature(scene: Pick<Scene, "signs">, card: Pick<Card, "signs">): Creature {
  const words: string[] = [];
  for (const sign of scene.signs) {
    const value = card.signs.get(sign.id);
    if (value !== undefined && known(card, sign.id) === undefined) {
      const label = sign.values.find((v) => v.id === value)?.label;
      if (label !== undefined) words.push(label);
    }
  }
  const colour = (known(card, "colour") ?? "plain") as Colour;
  const pattern = known(card, "pattern");
  const shapes: Shape[] = [ellipse("ground", 50, 94, 26, 3.5)];
  const legs = LEGS[known(card, "legs") ?? ""];
  if (legs !== undefined) {
    const round = Math.min(4.5, legs.width / 2);
    for (const x of legs.at)
      shapes.push(rect("leg", x, legs.top, legs.width, 94 - legs.top, round));
  }
  if (known(card, "tail") === "yes") shapes.push(TAIL);
  if (known(card, "horns") === "yes") shapes.push(...HORNS);
  shapes.push(ellipse("shade", BODY.cx, BODY.cy + 3, BODY.rx + 1, BODY.ry + 1.5));
  shapes.push(ellipse("body", BODY.cx, BODY.cy, BODY.rx, BODY.ry));
  if (pattern === "stripes") shapes.push(...STRIPES);
  if (pattern === "spots") shapes.push(...SPOTS);
  for (const x of EYES[known(card, "eyes") ?? ""] ?? []) {
    shapes.push(ellipse("eye", x, 45, 6.5), ellipse("pupil", x, 46, 3));
  }
  shapes.push({ shape: "path", look: "mouth", d: "M43 54Q50 59 57 54" });
  if (known(card, "hat") === "yes") shapes.push(...HAT);
  return { colour, shapes, words };
}

/**
 * A thing's label, the word the tutor and a screen reader take: its value's label of the scene's
 * first sign, "apple", or its picture's name where the scene names no sign.
 */
export function thingLabel(scene: Scene, card: Card): string {
  const sign = scene.signs[0];
  const value = sign === undefined ? undefined : card.signs.get(sign.id);
  const label = sign?.values.find((v) => v.id === value)?.label;
  return label ?? card.picture ?? card.id;
}

/**
 * What a card says to a screen reader: its ID and its values' labels, a task's text, or a thing's
 * word, "apple".
 */
export function describe(scene: Scene, card: Card): string {
  if (card.text !== null) return card.text;
  if (card.picture !== null) return thingLabel(scene, card);
  const values = scene.signs.flatMap((sign) => {
    const value = card.signs.get(sign.id);
    const label = sign.values.find((v) => v.id === value)?.label;
    return label === undefined ? [] : [label];
  });
  return `${card.id}: ${values.join(", ")}`;
}

/** A card's sizes in CSS px: its width, its picture's side, its ID's and its words' type. */
export interface CardSize {
  readonly width: number;
  readonly picture: number;
  readonly label: number;
  readonly words: number;
}

/**
 * The sizes of a creature's card: large where a row of five is chosen among, medium where six
 * stand in a row, small where groups stand side by side; on a phone each is smaller, so a row of
 * five or six still fits its sheet of 306 CSS px.
 */
export const CARD_SIZES: Readonly<
  Record<Device, Readonly<Record<"large" | "medium" | "small", CardSize>>>
> = {
  ipad: {
    large: { width: 104, picture: 84, label: 15, words: 12 },
    medium: { width: 92, picture: 76, label: 15, words: 12 },
    small: { width: 86, picture: 70, label: 15, words: 12 },
  },
  phone: {
    large: { width: 50, picture: 44, label: 12, words: 10 },
    medium: { width: 44, picture: 38, label: 12, words: 10 },
    small: { width: 42, picture: 38, label: 12, words: 10 },
  },
};

/** A line's height in its type's size. */
export const LEADING = 1.2;
/** The room above a card's picture and below its last line, and between the two. */
const PAD_TOP = 5;
const PAD_BOTTOM = 7;
const GAP = 2;
/** The room a card leaves beside its lines of words, in CSS px. */
export const CARD_MARGIN = 2;

/** A class of characters reckoned alike: its name, its characters and its width. */
export interface TypeClass {
  readonly name: string;
  readonly characters: string;
  /** In the type's size: a little more than the widest of the class in the faces measured. */
  readonly reckoned: number;
}

/**
 * The classes a character is reckoned by, a little wider than the widest of each in the system's
 * faces at the weights and sizes of a card's lines, in the three engines and on an iPhone, an iPad
 * and an Android phone (measurements 8.1, 8.2): Apple's own face, the widest, sets most. Each lists
 * every character it holds, but the last two, which hold every character of no class above, the
 * basic plane's and those past it, and list a few to measure; any other character is reckoned
 * wider than every letter. The page that measures a device's faces measures these very characters.
 */
export const TYPE_CLASSES: readonly TypeClass[] = [
  { name: "space", characters: " ", reckoned: 0.34 },
  { name: "narrow", characters: "iljtfr.,:;'!|()[]-", reckoned: 0.52 },
  { name: "Latin lower case", characters: "abcdeghknopqsuvxyz", reckoned: 0.68 },
  { name: "wide Latin", characters: "mwMW@%&", reckoned: 1.07 },
  {
    name: "Latin upper case and digits",
    characters: "ABCDEFGHIJKLNOPQRSTUVXYZ0123456789?",
    reckoned: 0.82,
  },
  { name: "Cyrillic lower case", characters: "абвгдеёжзийклмнопрстуфхцчшщъыьэюя", reckoned: 0.95 },
  { name: "Cyrillic upper case", characters: "АБВГДЕЁЗИЙКЛНОПРСТУХЦЧЪЬЭЯ", reckoned: 0.86 },
  { name: "wide Cyrillic", characters: "ЖМШЩЫЮФ", reckoned: 1.1 },
  { name: "others", characters: "—…«»✓✗", reckoned: 1.12 },
  { name: "past the basic plane", characters: "🍎🐱🎈🌟", reckoned: 1.5 },
];

/** The spaces that hold what stands on both sides of them on one line, as a number and its unit. */
export const HOLDING = "\u00a0\u2007\u202f\ufeff";
/** The spaces a line may break at: every other. */
export const BREAKS = new RegExp(`[^\\S${HOLDING}]+`);
const HOLDS = new RegExp(`[${HOLDING}]+`);

/** What tells the seconds of Russian, "5 с", from its word "с", "with", as in "5 с мамой": no word they go with. */
const SECONDS = String.raw`с(?=\.|\s*(?:$|[,;:!?)\]»”"…=<>+−–—×·÷/])|\s+(?:и|или|а|но|в|на|за|до|от|по|после)\s)`;
/** The short units of a number, the squares and cubes of a length and its speeds. */
const UNIT = String.raw`(?:(?:km|cm|mm|m|км|см|мм|м)(?:[²³]|\/(?:h|min|s|ч|мин|с))?|kg|g|ml|l|min|h|s|кг|г|мл|л|мин|ч|р\.|°[CС]|${SECONDS})(?![\p{L}\p{N}])`;
/** A number, its thousands apart or not, a digit of them hidden by a star or not, and one with its unit. */
const NUMBER = String.raw`(?:\d[\d*\p{So}]{0,2}(?:\s[\d*\p{So}]{3})+|\d+)(?:[.,/]\d+)*(?!\d)`;
const MEASURE = String.raw`${NUMBER}(?:\s+${UNIT}|\s*%)?`;
/** What stands on a side of a sign: a number, letters or signs for digits, "A" and "★3", or a blank, in brackets or not. */
const VALUE = String.raw`(?<![\p{L}\p{N}.,/])\(*(?:${MEASURE}|\p{Lu}{1,3}|\p{L}|\d*[?…*\p{So}][\d?…*\p{So}]*)(?![\p{L}\p{N}])\)*`;
const MEASURES = new RegExp(String.raw`(?<![\p{L}\p{N}.,/])${MEASURE}`, "gu");
const SUMS = new RegExp(String.raw`${VALUE}(?:\s+[-+−–×·÷:=<>≤≥≈]\s+${VALUE})+`, "gu");
/** The space after a sign, and after one with no number before it, as in a sentence. */
const SIGNED = /(?<=(?:^|\s)[-+−–×·÷:=<>≤≥≈])\s+/g;
const LOOSE = new RegExp(String.raw`(?<=(?:^|\s)[+−×÷=])\s+(?=${VALUE})`, "gu");
/** The longest sum or equality that stands whole on one line, characters: half a line of a phone. */
const SHORT = 16;

const BREAKING = new RegExp(`[^\\S${HOLDING}]`, "g");

/** The text with the spaces a pattern finds made no-break ones, as many as they were, its own kept. */
const hold = (text: string, spaces: RegExp = /\s+/g): string =>
  text.replace(spaces, (found) => found.replace(BREAKING, "\u00a0"));

/** Holds each part of a sum on one line, a long one as `long` does; the spaces between, a group of `at`, stay. */
const heldParts = (sum: string, at: RegExp, long: (part: string) => string): string =>
  sum
    .split(at)
    .map((part, i) => (i % 2 === 1 ? part : part.length <= SHORT ? hold(part) : long(part)))
    .join("");

/**
 * A short sum held whole; a long one breaks before its "=", a long side of it before each "+" and "−",
 * and a long product before each sign.
 */
const heldSum = (sum: string): string =>
  sum.length <= SHORT
    ? hold(sum)
    : heldParts(sum, /(\s)(?=[=<>≤≥≈]\s)/, (side) =>
        heldParts(side, /(\s)(?=[-+−–]\s)/, (product) => hold(product, SIGNED)),
      );

/**
 * The text with what is read as one held on one line, its spaces made no-break ones: a "%" and a short
 * unit to their number, the thousands of a number, a ratio, a short sum or equality, and a sign to the
 * number after it. As long as it was, and for the eye alone: a part's label says the words as they
 * came. app holds the words of its own papers by the same rule.
 */
export const heldText = (text: string): string =>
  hold(
    hold(text, /(?<=\S)\s+(?=%)/g)
      .replace(MEASURES, (measure) => hold(measure))
      .replace(SUMS, (sum, at: number) =>
        // A sum its author holds in part breaks where the author lets it.
        HOLDS.test(text.slice(at, at + sum.length)) ? sum : heldSum(sum),
      ),
    LOOSE,
  );

/** The words of a text, between the spaces a line may break at, what is read as one held together. */
export const wordsOf = (text: string): string[] =>
  heldText(text)
    .split(BREAKS)
    .filter((w) => w !== "");

/** Where a word too wide for a line is cut, the least it takes first: before "=", a sign, a unit, anywhere. */
const CUTS = [
  `(?=[=<>≤≥≈][${HOLDING}])`,
  `(?=[-+−–][${HOLDING}])`,
  `(?=[×·÷:][${HOLDING}])`,
  "(?!\\d)",
  "",
].map((before) => new RegExp(`[${HOLDING}]+${before}`));

/** A word as a line takes it: whole, or where it is too wide for any, cut at the spaces that hold it. */
export const partsOf = (word: string, fits: (part: string) => boolean, from = 0): string[] => {
  const cut = CUTS[from];
  if (cut === undefined || fits(word)) return [word];
  return word
    .split(cut)
    .filter((part) => part !== "")
    .flatMap((part) => partsOf(part, fits, from + 1));
};

const LISTED = TYPE_CLASSES.length - 2;
/** The listed characters, each with its width; a space that holds two words together is as wide as any. */
export const RECKONED: ReadonlyMap<string, number> = new Map(
  TYPE_CLASSES.slice(0, LISTED).flatMap((c) =>
    Array.from(
      c.name === "space" ? c.characters + HOLDING : c.characters,
      (character) => [character, c.reckoned] as const,
    ),
  ),
);

/** How wide a character is reckoned, in its type's size. */
export function advance(character: string): number {
  const listed = RECKONED.get(character);
  if (listed !== undefined) return listed;
  // A character past the basic plane, as an emoji, is reckoned wider than any letter.
  const past = (character.codePointAt(0) ?? 0) > 0xffff;
  return (TYPE_CLASSES[past ? LISTED + 1 : LISTED] as TypeClass).reckoned;
}

/** How wide a text is reckoned, in its type's size. */
export function reckon(text: string): number {
  return Array.from(text).reduce((sum, character) => sum + advance(character), 0);
}

/** A line of text at its middle height, centred on x on a creature's card, from x on a task's. */
export interface TextLine {
  /** The class of the look it is written in: a card's ID, the words of its values, a task's text. */
  readonly look: "id" | "words" | "text";
  readonly text: string;
  readonly x: number;
  readonly y: number;
  readonly size: number;
  /** The width the drawing keeps the line to, where it is reckoned by a face's usual letters. */
  readonly room?: number;
}

/** Where a creature's card lays its picture, its ID and its words, from its top left corner. */
export interface CardBox {
  readonly width: number;
  readonly height: number;
  readonly picture: { readonly x: number; readonly y: number; readonly side: number };
  readonly lines: readonly TextLine[];
}

/** A line of marks alone, a "?" or a "." with no letter beside it. */
const MARKS = /^\p{P}+$/u;

/**
 * A text broken into lines no wider than a width at a type's size, by words, a word wider than a
 * line at the spaces that hold it, or by characters, never inside one: each character reckoned at the
 * widest of its class keeps a line within its width in every engine. A character wider than a line takes a line alone, and
 * the marks a broken word ends with take its last letter with them where the line holds both. A
 * drawing that keeps its lines to their room may reckon them by another measure, in the type's size.
 */
export function wrap(
  text: string,
  width: number,
  size: number,
  measure: (text: string) => number = reckon,
): string[] {
  const room = width / size;
  const lines: string[] = [];
  let line = "";
  const push = () => {
    if (line !== "") lines.push(line);
    line = "";
  };
  const words = wordsOf(text).flatMap((word) => partsOf(word, (part) => measure(part) <= room));
  for (const word of words) {
    const joined = line === "" ? word : `${line} ${word}`;
    if (measure(joined) <= room) {
      line = joined;
      continue;
    }
    push();
    const first = lines.length;
    for (const character of Array.from(word)) {
      if (line !== "" && measure(line + character) > room) push();
      line += character;
    }
    while (lines.length > first && MARKS.test(line)) {
      const before = Array.from(lines.at(-1) as string);
      const last = before.pop() as string;
      if (before.length === 0 || measure(last + line) > room) break;
      lines[lines.length - 1] = before.join("");
      line = last + line;
    }
  }
  push();
  return lines;
}

/** The box of a creature's card at its size, its ID under the picture where the card is named. */
export function cardBox(size: CardSize, words: readonly string[], id: string | null): CardBox {
  const lines: TextLine[] = [];
  const x = size.width / 2;
  let y = PAD_TOP + size.picture + GAP;
  const inner = size.width - 2 * CARD_MARGIN;
  const lay = (look: "id" | "words", text: string, type: number) => {
    for (const piece of wrap(text, inner, type)) {
      const height = type * LEADING;
      lines.push({ look, text: piece, x, y: y + height / 2, size: type });
      y += height;
    }
  };
  if (id !== null) lay("id", id, size.label);
  for (const word of words) lay("words", word, size.words);
  return {
    width: size.width,
    height: y + PAD_BOTTOM,
    picture: { x: (size.width - size.picture) / 2, y: PAD_TOP, side: size.picture },
    lines,
  };
}

/**
 * A task's card's sizes in CSS px: its type, the room around its text, the room above the text of a
 * card a tap chooses, and the least it is high.
 */
interface TaskSize {
  readonly size: number;
  readonly pad: number;
  readonly tagged: number;
  readonly least: number;
}

/**
 * A task's card beside others, at least as high as a large creature's with its ID, and one across
 * the panel, under others, at least as high as an option: on a phone the type is an option's too,
 * and the room above the text of a card a tap chooses keeps its tag, on the card's top edge, off the
 * first line from the start, so that no line moves at the tap.
 */
export const TASK: Readonly<Record<Device, Readonly<Record<"beside" | "across", TaskSize>>>> = {
  ipad: {
    beside: {
      size: 15,
      pad: 12,
      tagged: 12,
      least: cardBox(CARD_SIZES.ipad.large, [], "A").height,
    },
    across: { size: 15, pad: 12, tagged: 12, least: 48 },
  },
  phone: {
    beside: {
      size: 11.5,
      pad: 6,
      tagged: 10,
      least: cardBox(CARD_SIZES.phone.large, [], "A").height,
    },
    across: { size: 12.5, pad: 8, tagged: 8, least: 36 },
  },
};

/** Every size of type a card's lines are laid at, a card's ID, its words and a task's text, in CSS px. */
export function typeSizes(): number[] {
  const sizes = [
    ...Object.values(CARD_SIZES).flatMap((d) =>
      Object.values(d).flatMap((s) => [s.label, s.words]),
    ),
    ...Object.values(TASK).flatMap((t) => [t.beside.size, t.across.size]),
  ];
  return [...new Set(sizes)].sort((a, b) => a - b);
}
