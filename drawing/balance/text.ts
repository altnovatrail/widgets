// The panel's words in the interface language: the parts' labels for a screen reader and the log
// of calls — a balance by its number, a pan by its side and whether it is lower, higher or level, a
// thing by its word, a place of the row and the gap between two, a row of shapes, its sides, its
// "=" and its "?" —, the words of the options that
// are no thing where the scene gives none, what a part shows of the state, and what the panel says
// to a screen reader of its keys, of a place chosen and of a tap the rules refused. A language it
// lacks falls back to English.

import type { Tilt, Word } from "../../kinds/balance/scene.js";
import type { Look, Picture } from "../../kinds/line/things.js";
import { type Language, thingName } from "../line/text.js";
import type { Tap } from "./gesture.js";

export { type Language, language } from "../line/text.js";

/** A pan's side. */
export type Side = "left" | "right";

/** Where a pan hangs: lower, higher, or level with the other. */
export type Hang = "lower" | "higher" | "level";

const words = {
  en: {
    balance: "Balance",
    pan: { left: "left pan", right: "right pan" },
    hang: { lower: "lower", higher: "higher", level: "level" },
    place: "Place",
    between: "Between places",
    and: "and",
    option: { same: "They weigh the same", untold: "It cannot be told" },
    panel: "Balances.",
    keys: "Arrows move among the options and the places; Enter or Space taps there, Escape lets a place go.",
    chosen: "chosen",
    supposed: "supposed",
    breaks: "breaks the supposition",
    holds: "holds",
    empty: "empty",
    picked: "tap a thing's option to put it there.",
    word: "A place takes a thing: tap a thing's option.",
    placeFirst: "Tap a place first, then a thing's option.",
    refused: "That tap is not allowed.",
    row: "Row",
    side: { left: "left side", right: "right side" },
    eq: "equals sign",
    asked: "question mark",
    rows: "Rows of shapes.",
    rowKeys:
      "Arrows move among the shapes and the numbers; Enter or Space taps there, Escape lets a shape go.",
    written: "number",
    taken: "taken off both sides",
    off: "supposed taken off",
    tips: { left: "tips, its left side lower", right: "tips, its right side lower" },
    shape: "Shape chosen: tap a number to write it in every copy.",
    shapeFirst: "Tap a shape first, then its number.",
  },
  ru: {
    balance: "Весы",
    pan: { left: "левая чаша", right: "правая чаша" },
    hang: { lower: "ниже", higher: "выше", level: "вровень" },
    place: "Место",
    between: "Между местами",
    and: "и",
    option: { same: "Они весят одинаково", untold: "Сказать нельзя" },
    panel: "Весы.",
    keys: "Стрелки ведут по вариантам и местам; Enter или пробел касается там, Escape снимает выбор места.",
    chosen: "выбрано",
    supposed: "предположено",
    breaks: "опровергает предположение",
    holds: "стоит",
    empty: "пусто",
    picked: "коснитесь варианта-вещи, чтобы поставить её сюда.",
    word: "На место ставят вещь: коснитесь варианта-вещи.",
    placeFirst: "Сначала коснитесь места, потом варианта-вещи.",
    refused: "Так коснуться нельзя.",
    row: "Ряд",
    side: { left: "левая сторона", right: "правая сторона" },
    eq: "знак равенства",
    asked: "знак вопроса",
    rows: "Ряды фигур.",
    rowKeys:
      "Стрелки ведут по фигурам и числам; Enter или пробел касается там, Escape снимает выбор фигуры.",
    written: "число",
    taken: "снято с обеих сторон",
    off: "предположено снятым",
    tips: { left: "наклонён, левая сторона ниже", right: "наклонён, правая сторона ниже" },
    shape: "Фигура выбрана: коснитесь числа, чтобы вписать его в каждую такую фигуру.",
    shapeFirst: "Сначала коснитесь фигуры, потом числа.",
  },
} as const;

/** How a pan hangs on a balance that tips one way or stands level. */
export function hangOf(side: Side, tilt: Tilt): Hang {
  if (tilt === "level") return "level";
  return tilt === side ? "lower" : "higher";
}

/** A balance's label, by its number counted from 1. */
export const balanceLabel = (n: number, lang: Language): string => `${words[lang].balance} ${n}`;

/** A pan's label: its balance, its side, and how it hangs. */
export function panLabel(n: number, side: Side, tilt: Tilt, lang: Language): string {
  const w = words[lang];
  return `${balanceLabel(n, lang)}, ${w.pan[side]}, ${w.hang[hangOf(side, tilt)]}`;
}

/** A place of the row of the chain, counted from 1. */
export const placeLabel = (n: number, lang: Language): string => `${words[lang].place} ${n}`;

/** The gap between two neighbouring places of the row, where its ">" stands. */
export const gapLabel = (n: number, lang: Language): string =>
  `${words[lang].between} ${n} ${words[lang].and} ${n + 1}`;

/** A row of shapes and numbers, counted from 1, the "?" last. */
export const rowLabel = (n: number, lang: Language): string => `${words[lang].row} ${n}`;

/** A side of a row, before or after its "=". */
export const sideLabel = (n: number, side: Side, lang: Language): string =>
  `${rowLabel(n, lang)}, ${words[lang].side[side]}`;

/** A row's "=". */
export const eqLabel = (n: number, lang: Language): string =>
  `${rowLabel(n, lang)}, ${words[lang].eq}`;

/** A thing's word: its name where the scene gives one, else what it is in the interface language. */
export const thingWord = (look: Look<Picture>, lang: Language): string => thingName(look, lang);

/** The words of an option that is no thing, where the scene gives none, in the interface language. */
export const optionWords = (word: Word, lang: Language): string => words[lang].option[word];

/**
 * What the panel says after a tap: the place it chose and that a thing's option tapped goes there,
 * that a word goes on no place, that a place comes first, that a shape is chosen and a number goes
 * in it, that a shape comes first, that the rules refused its move, or nothing.
 */
export function tapSaid(tap: Pick<Tap, "place" | "said">, taken: boolean, lang: Language): string {
  const w = words[lang];
  if (!taken) return w.refused;
  if (tap.said === "picked" && tap.place !== null)
    return `${placeLabel(tap.place, lang)}: ${w.picked}`;
  if (tap.said === "shape") return w.shape;
  if (tap.said === "place") return w.placeFirst;
  if (tap.said === "shapeFirst") return w.shapeFirst;
  return tap.said === "word" ? w.word : "";
}

/** The panel's words that are no part's label, in a language. */
export const said = (lang: Language) => words[lang];
