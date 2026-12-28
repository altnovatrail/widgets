// The words of a board of numbers in the text language: the panel's name, the heads of its log, the
// names of its places, and what to tap once a number is chosen. A language it lacks falls back to
// English.
import type { Language } from "../line/text.js";

const words = {
  en: {
    panel: "Numbers on a board and a log of the moves.",
    ways: "Two ways to wipe numbers, side by side.",
    pair: "wiped",
    left: "on the board",
    sum: "sum",
    whole: "sum of the board",
    place: "place",
    wiped: "wiped",
    second: "Which number to wipe with it? Tap it.",
  },
  ru: {
    panel: "Числа на доске и запись ходов.",
    ways: "Два способа стирать числа, рядом.",
    pair: "стёрли",
    left: "на доске",
    sum: "сумма",
    whole: "сумма на доске",
    place: "место",
    wiped: "стёрто",
    second: "Какое число стереть вместе с ним? Нажми на него.",
  },
} as const;

/** The words of a board, in a language. */
export const boardSaid = (lang: Language) => words[lang];
