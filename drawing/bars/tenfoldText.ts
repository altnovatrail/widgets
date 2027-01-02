// The words of the panel of a point moved of bars in the text language: the number told and how many
// shares it covers, the place of the number asked, the cards, the labels of the parts for a screen
// reader and the log of calls, what each shows, and why the rules refused a tap. A number is written
// by the one decimal of the widgets. A language it lacks falls back to English.
import type { ShiftedAsk, TenfoldScene, TenfoldTells } from "../../kinds/bars/tenfold.js";
import type { Language } from "../line/text.js";
import { refusalOf } from "./laidNumbers.js";
import { filled } from "./modePanel.js";

const words = {
  en: {
    panel: "A number as one share, and the number its point moved makes.",
    keys: "Arrows move along what a tap acts on; Enter or Space taps there.",
    gap: "The difference:",
    both: "Together:",
    comes: "Comes to:",
    shares: "Shares:",
    write: "In a share:",
    more: "{n} more such shares",
    asks: { gap: "Shares in the difference:", both: "Shares in both:" },
    share: "share {n} of the long strip",
    rest: "{n} more shares of the long strip",
    marked: "the shares painted",
    number: "write {n} in every share",
    painted: "painted",
    empty: "no number yet",
    broken: "does not fit",
    refused: "That tap is not allowed.",
    "no-undo": "There is nothing to undo here.",
  },
  ru: {
    panel: "Число одной долей и число, в котором запятая сдвинута.",
    keys: "Стрелки ведут по тому, на что можно нажать; Enter или пробел нажимает.",
    gap: "Разница:",
    both: "Вместе:",
    comes: "Выходит:",
    shares: "Долей:",
    write: "В доле:",
    more: "ещё {n} таких долей",
    asks: { gap: "Сколько долей в разнице:", both: "Сколько долей в обоих:" },
    share: "доля {n} длинной полоски",
    rest: "ещё {n} долей длинной полоски",
    marked: "сколько долей закрашено",
    number: "написать {n} в каждой доле",
    painted: "закрашена",
    empty: "числа ещё нет",
    broken: "не сходится",
    refused: "Так нажать нельзя.",
    "no-undo": "Здесь отменять нечего.",
  },
} as const;

/** The panel's name and what the keys do on it. */
export const tenfoldSaid = (lang: Language): { readonly panel: string; readonly keys: string } =>
  words[lang];

export const toldText = (tells: TenfoldTells, lang: Language): string => words[lang][tells];
export const comesText = (lang: Language): string => words[lang].comes;
export const sharesText = (lang: Language): string => words[lang].shares;
export const writeText = (lang: Language): string => words[lang].write;
export const moreText = (n: number, lang: Language): string => filled(words[lang].more, { n });

/** What the number asked is of: the shares the told number covers, or a strip by its name. */
export const shiftedText = (
  of: ShiftedAsk,
  { names, tells }: Pick<TenfoldScene, "names" | "tells">,
  lang: Language,
): string => (of === "shares" ? words[lang].asks[tells] : `${names[of === "one" ? 0 : 1]}:`);

/** A piece of the long strip, one share or, of two places, the ninety-nine past the first. */
export const shareLabel = (n: number, shares: number, lang: Language): string =>
  shares === 1 ? filled(words[lang].share, { n }) : filled(words[lang].rest, { n: shares });
export const markedLabel = (lang: Language): string => words[lang].marked;
export const numberLabel = (n: string, lang: Language): string => filled(words[lang].number, { n });
export const paintedLook = (lang: Language): string => words[lang].painted;
export const emptyLook = (lang: Language): string => words[lang].empty;
export const brokenLook = (lang: Language): string => words[lang].broken;

/** Why the rules refused a tap. */
export const tenfoldRefusal = (reason: string, lang: Language): string =>
  refusalOf(words[lang], ["no-undo"], reason);
