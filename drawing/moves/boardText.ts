// The words of a board of numbers in the text language: the panel's name, the heads of its log, the
// names of its places, and what to tap once a number is chosen, each by what the numbers are written
// on. A language it lacks falls back to English.
import type { BoardScene, Ground } from "../../kinds/moves/boardScene.js";
import type { Language } from "../line/text.js";

interface Words {
  readonly panel: string;
  readonly ways: string;
  /** The heads of the two wiped, of the numbers left and of their sum, and the sum told whole. */
  readonly pair: string;
  readonly left: string;
  readonly sum: string;
  readonly whole: string;
  /** A place, and what it shows once its number is gone. */
  readonly place: string;
  readonly wiped: string;
  /** What to tap once one is chosen. */
  readonly second: string;
}

const board = {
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

const words: Readonly<Record<Ground, Readonly<Record<Language, Words>>>> = {
  board,
  pavement: {
    en: {
      ...board.en,
      panel: "Numbers on a pavement and a log of the moves.",
      left: "on the pavement",
      whole: "sum on the pavement",
    },
    ru: {
      ...board.ru,
      panel: "Числа на асфальте и запись ходов.",
      left: "на асфальте",
      whole: "сумма на асфальте",
    },
  },
  cards: {
    en: {
      ...board.en,
      panel: "Cards with numbers and a log of the moves.",
      ways: "Two ways to take cards, side by side.",
      pair: "taken",
      left: "cards",
      whole: "sum of the cards",
      wiped: "taken",
      second: "Which card to take with it? Tap it.",
    },
    ru: {
      ...board.ru,
      panel: "Карточки с числами и запись ходов.",
      ways: "Два способа брать карточки, рядом.",
      pair: "взяли",
      left: "карточки",
      whole: "сумма на карточках",
      wiped: "пусто",
      second: "Какую карточку взять вместе с ней? Нажми на неё.",
    },
  },
  clouds: {
    en: {
      ...board.en,
      panel: "Clouds with their numbers of drops and a log of the meetings.",
      ways: "Two ways for clouds to meet, side by side.",
      pair: "met",
      left: "clouds",
      whole: "drops in all the clouds",
      wiped: "gone",
      second: "Which cloud meets it? Tap it.",
    },
    ru: {
      ...board.ru,
      panel: "Облака с числами капель и запись встреч.",
      ways: "Два способа встречаться облакам, рядом.",
      pair: "встретились",
      left: "облака",
      whole: "капли во всех облаках",
      wiped: "пусто",
      second: "Какое облако встретится с ним? Нажми на него.",
    },
  },
};

/** The words of a board, in a language, by what its numbers are written on. */
export const boardSaid = ({ on }: Pick<BoardScene, "on">, lang: Language): Words => words[on][lang];
