// The panel's words in the text language: the parts' labels for a screen reader and the log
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
    question: "Question",
    askedPan: { left: "the things asked", right: "how many" },
    share: "Share",
    shareOf: "share both pans",
    held: "Thing chosen: tap it on the other pan to take one off both, or where it lies alone on another balance to put what balances it in its place.",
    shareFirst: "Tap a thing on this balance first: both pans are shared by its count.",
    shareTwo: "A thing alone shares nothing: tap one that lies two or more on its pan.",
    weighKeys:
      "Arrows move among the things on the pans and the share buttons; Enter or Space taps there, Escape lets a thing go.",
    why: {
      "not-level": "The balance would not stay level.",
      "on-both-pans": "It lies on both pans: take it off both first.",
      "too-many": "A pan holds at most four things, at most twenty of each.",
      "empty-pan": "A pan would be left empty.",
      "same-balance": "Put it by what balances it on another balance.",
      "no-thing": "That thing does not lie there.",
    },
    minus: "minus",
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
    question: "Вопрос",
    askedPan: { left: "что взвешиваем", right: "сколько" },
    share: "Поделить",
    shareOf: "поделить обе чаши",
    held: "Вещь выбрана: коснитесь её на другой чаше, чтобы снять по одной с обеих, или там, где она лежит одна на других весах, чтобы положить вместо неё то, что её уравновешивает.",
    shareFirst: "Сначала коснитесь вещи на этих весах: обе чаши делятся на её число.",
    shareTwo: "Одна вещь ничего не делит: коснитесь той, что лежит на чаше по две или больше.",
    weighKeys:
      "Стрелки ведут по вещам на чашах и кнопкам «Поделить»; Enter или пробел касается там, Escape снимает выбор вещи.",
    why: {
      "not-level": "Весы не останутся в равновесии.",
      "on-both-pans": "Она лежит на обеих чашах: сначала снимите её с обеих.",
      "too-many": "На чаше не больше четырёх разных вещей и не больше двадцати каждой.",
      "empty-pan": "Чаша осталась бы пустой.",
      "same-balance": "Положите вместо неё то, что её уравновешивает на других весах.",
      "no-thing": "Этой вещи там нет.",
    },
    minus: "минус",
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

/** A thing's word: its name where the scene gives one, else what it is in the text language. */
export const thingWord = (look: Look<Picture>, lang: Language): string => thingName(look, lang);

/** The pan of the "?" a goal of a count asks. */
export const askedLabel = (lang: Language): string => words[lang].question;

/** A pan of the "?": the things asked, on its left, or the "?" itself, on its right. */
export const askedPanLabel = (side: Side, lang: Language): string =>
  `${words[lang].question}, ${words[lang].askedPan[side]}`;

/** The pill under a balance's foot that shares both its pans. */
export const shareLabel = (n: number, lang: Language): string =>
  `${balanceLabel(n, lang)}, ${words[lang].shareOf}`;

/** The words of an option that is no thing, where the scene gives none, in the text language. */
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

/** What the panel says after a tap on a scene of moves that played nothing. */
export function weighSaid(
  tap: "held" | "shareFirst" | "shareTwo" | undefined,
  lang: Language,
): string {
  return tap === undefined ? "" : words[lang][tap];
}

/** Why the rules refused a move on the balances, in words where the panel has them. */
export function refusedSaid(reason: string, lang: Language): string {
  const why: Readonly<Record<string, string>> = words[lang].why;
  return why[reason] ?? words[lang].refused;
}

/** The panel's words that are no part's label, in a language. */
export const said = (lang: Language) => words[lang];
