// The panel's words in the text language: the parts' labels for a screen reader and the log
// of calls — a tile by its order and what it holds, a box and a turned box by what they do, the row of
// options and its cards —, the words a box that doubles or halves is written in, what a part shows of the state, and what the panel
// says to a screen reader of its keys, of a place chosen and of a tap the rules refused. A language
// it lacks falls back to English.

import {
  type Card,
  DOUBLE,
  factorOf,
  isWord,
  type Op,
  type OpWord,
  opOf,
  TIMES,
} from "../../kinds/expr/chain.js";

export { type Language, language } from "../line/text.js";

import type { Language } from "../line/text.js";

const words = {
  en: {
    tile: "Tile",
    box: "Box",
    turned: "Turned box",
    asked: "question mark",
    empty: "empty",
    adds: "adds",
    takes: "takes away",
    multiplies: "multiplies by",
    divides: "divides by",
    doubles: "doubles",
    halves: "halves",
    double: "double",
    halve: "halve",
    options: "Options",
    panel: "A number machine.",
    keys: "Arrows move among the places to fill and the cards; Enter or Space taps there, Escape lets a place go.",
    chosen: "chosen",
    holds: "holds",
    supposed: "supposed",
    breaks: "breaks the supposition",
    picked: "tap a card among the options to put it there.",
    number: "A tile takes a number: tap a number.",
    op: "A box takes an operation: tap one.",
    refused: "That tap is not allowed.",
  },
  ru: {
    tile: "Окошко",
    box: "Блок",
    turned: "Обратный блок",
    asked: "знак вопроса",
    empty: "пусто",
    adds: "прибавляет",
    takes: "отнимает",
    multiplies: "умножает на",
    divides: "делит на",
    doubles: "удваивает",
    halves: "делит пополам",
    double: "удвоить",
    halve: "пополам",
    options: "Варианты",
    panel: "Числовая машина.",
    keys: "Стрелки ведут по местам и карточкам; Enter или пробел касается там, Escape снимает выбор места.",
    chosen: "выбрано",
    holds: "стоит",
    supposed: "предположено",
    breaks: "опровергает предположение",
    picked: "коснитесь карточки среди вариантов, чтобы поставить её сюда.",
    number: "В окошко ставят число: нажми на число.",
    op: "В блок ставят действие: нажми на действие.",
    refused: "Так коснуться нельзя.",
  },
} as const;

/** The panel's words that are no part's label, in a language. */
export const said = (lang: Language) => words[lang];

/**
 * An operation's text as the panel writes it: its sign, a true minus for a take, and its number; a
 * box that doubles or halves by its word in the language, "double", «удвоить».
 */
export function opWritten(op: Op, lang: Language): string {
  if (typeof op === "string") return isWord(op) ? words[lang][op] : op;
  return op > 0 ? `+${op}` : `−${-op}`;
}

/** Every word a box that doubles or halves is written in, in each language. */
export const boxWords = (): readonly string[] =>
  Object.values(words).flatMap((w) => [w.double, w.halve]);

/** What an operation does, in words: "adds 5", "takes away 3", "multiplies by 3", "doubles". */
export function opWords(op: Op, lang: Language): string {
  const w = words[lang];
  if (isWord(op)) return op === DOUBLE ? w.doubles : w.halves;
  if (typeof op === "string") {
    return `${op.startsWith(TIMES) ? w.multiplies : w.divides} ${factorOf(op)}`;
  }
  return `${op > 0 ? w.adds : w.takes} ${Math.abs(op)}`;
}

/** Whether a card or an operation is a box's word, which the panel writes smaller than a sign. */
export const isWordCard = (card: Card | Op): card is OpWord => isWord(card);

/** A card's words: a number's digits, an operation's deed. */
export const cardWords = (card: Card, lang: Language): string =>
  typeof card === "number" ? String(card) : opWords(opOf(card) as Op, lang);

/** A tile's label, by its order from the left and what the scene gives it. */
export function tileLabel(n: number, given: number | "?" | null, lang: Language): string {
  const w = words[lang];
  const shows = given === null ? w.empty : given === "?" ? w.asked : String(given);
  return `${w.tile} ${n}: ${shows}`;
}

/** A box's label, by its order from the left and what it does, or the "?" where it is asked. */
export function boxLabel(n: number, op: Op | null, lang: Language): string {
  const w = words[lang];
  return `${w.box} ${n}: ${op === null ? w.asked : opWords(op, lang)}`;
}

/** A turned box's label, under its box: what the scene gives it, or empty. */
export function turnedLabel(n: number, op: Op | null, lang: Language): string {
  const w = words[lang];
  return `${w.turned} ${n}: ${op === null ? w.empty : opWords(op, lang)}`;
}

/** What a part holding a card shows: "holds 15", "holds adds 3". */
export const holdsWords = (card: Card, lang: Language): string =>
  `${words[lang].holds} ${cardWords(card, lang)}`;

/**
 * What the panel says after a tap: the place it chose and that a card tapped goes there, that the
 * place takes a number or an operation, that the rules refused its move, or nothing.
 */
export function tapSaid(
  tap: { readonly place: string | null; readonly said?: "picked" | "number" | "op" },
  label: string,
  taken: boolean,
  lang: Language,
): string {
  const w = words[lang];
  if (!taken) return w.refused;
  if (tap.said === "picked") return `${label}: ${w.picked}`;
  if (tap.said === "number" || tap.said === "op") return w[tap.said];
  return "";
}
