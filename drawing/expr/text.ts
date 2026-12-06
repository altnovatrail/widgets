// The panel's words in the interface language: the parts' labels for a screen reader and the log
// of calls — a tile by its order and what it holds, a box and a turned box by what they do, Pip's
// box and its cards —, what a part shows of the state, the caption of Pip's box, and what the panel
// says to a screen reader of its keys, of a place chosen and of a tap the rules refused. A language
// it lacks falls back to English.

import { type Card, opOf } from "../../kinds/expr/chain.js";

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
    pip: "Pip's box",
    panel: "A number machine.",
    keys: "Arrows move among the places to fill and the cards; Enter or Space taps there, Escape lets a place go.",
    chosen: "chosen",
    holds: "holds",
    supposed: "supposed",
    breaks: "breaks the supposition",
    picked: "tap a card of Pip's box to put it there.",
    number: "A tile takes a number: tap a number card.",
    op: "A box takes an operation: tap an operation card.",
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
    pip: "Коробка Пипа",
    panel: "Числовая машина.",
    keys: "Стрелки ведут по местам и карточкам; Enter или пробел касается там, Escape снимает выбор места.",
    chosen: "выбрано",
    holds: "стоит",
    supposed: "предположено",
    breaks: "опровергает предположение",
    picked: "коснитесь карточки в коробке Пипа, чтобы поставить её сюда.",
    number: "В окошко ставят число: коснитесь карточки с числом.",
    op: "В блок ставят действие: коснитесь карточки с действием.",
    refused: "Так коснуться нельзя.",
  },
} as const;

/** The panel's words that are no part's label, in a language. */
export const said = (lang: Language) => words[lang];

/** An operation's text as the panel writes it: its sign, a true minus for a take, and its number. */
export const opWritten = (op: number): string => (op > 0 ? `+${op}` : `−${-op}`);

/** What an operation does, in words: "adds 5", "takes away 3". */
export function opWords(op: number, lang: Language): string {
  const w = words[lang];
  return `${op > 0 ? w.adds : w.takes} ${Math.abs(op)}`;
}

/** A card's words: a number's digits, an operation's deed. */
export const cardWords = (card: Card, lang: Language): string =>
  typeof card === "number" ? String(card) : opWords(opOf(card) as number, lang);

/** A tile's label, by its order from the left and what the scene gives it. */
export function tileLabel(n: number, given: number | "?" | null, lang: Language): string {
  const w = words[lang];
  const shows = given === null ? w.empty : given === "?" ? w.asked : String(given);
  return `${w.tile} ${n}: ${shows}`;
}

/** A box's label, by its order from the left and what it does, or the "?" where it is asked. */
export function boxLabel(n: number, op: number | null, lang: Language): string {
  const w = words[lang];
  return `${w.box} ${n}: ${op === null ? w.asked : opWords(op, lang)}`;
}

/** A turned box's label, under its box: what the scene gives it, or empty. */
export function turnedLabel(n: number, op: number | null, lang: Language): string {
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
