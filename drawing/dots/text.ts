// The words of the panel of dots in the interface language: the parts' labels for a screen reader
// and the log of calls — a piece by its number, a point by its name, a stretch of a line by its two
// points, Pip's box and its numbers, the line of copies, its empty copy and a copy by its pieces —
// and what a part shows of the state. A point's name is said as the scene gives it. A language it
// lacks falls back to English.

import type { Copy } from "../../kinds/dots/copies.js";
import type { Language } from "../line/text.js";

export { type Language, language } from "../line/text.js";

const words = {
  en: {
    piece: "Piece",
    one: "piece",
    many: "pieces",
    point: "Point",
    stretch: "Line",
    pip: "Pip's box",
    copies: "Copies",
    empty: "Empty copy",
    copy: "Copy",
    shaded: "shaded",
    chosen: "chosen",
    kept: "kept",
  },
  ru: {
    piece: "Кусок",
    one: "кусок",
    many: "куски",
    point: "Точка",
    stretch: "Отрезок",
    pip: "Коробка Пипа",
    copies: "Копии",
    empty: "Пустая копия",
    copy: "Копия",
    shaded: "закрашен",
    chosen: "выбрано",
    kept: "сохранено",
  },
} as const;

/** The panel's words that are no part's label, in a language. */
export const said = (lang: Language) => words[lang];

/** A piece, by its number: "Piece 2". */
export const pieceLabel = (piece: number, lang: Language): string =>
  `${words[lang].piece} ${piece}`;

/** A point, by its name: "Point T". */
export const pointLabel = (name: string, lang: Language): string => `${words[lang].point} ${name}`;

/** A stretch of a line, by the points it joins: "Line T–P". */
export const stretchLabel = (from: string, to: string, lang: Language): string =>
  `${words[lang].stretch} ${from}–${to}`;

/** A number of Pip's box: "Pip's box: 6". */
export const itemLabel = (number: number, lang: Language): string =>
  `${words[lang].pip}: ${number}`;

/**
 * A copy kept, by its pieces: "Copy: piece 2", "Copy: pieces 1, 2". The pieces follow a colon, so
 * no language bends the word.
 */
export function copyLabel(copy: Copy, lang: Language): string {
  const w = words[lang];
  return `${w.copy}: ${copy.length === 1 ? w.one : w.many} ${copy.join(", ")}`;
}

/** What the line of copies shows: how many are kept, "kept: 3". */
export const keptLook = (count: number, lang: Language): string => `${words[lang].kept}: ${count}`;
