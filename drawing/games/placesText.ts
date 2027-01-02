// The words of the panel of games on places in the text language: the panel's name, which tells the
// rule; the line of the turn — who covered what, whose turn it is, how the game ended — or of two
// squares lit as partners; whose colour is whose and which squares are out, on the line under the
// squares; and the parts' labels and looks. The learner is "you" and never of a gender.
import type { Turn } from "../../kinds/games/game.js";
import type { Cover, Places } from "../../kinds/games/places.js";
import { type Language, said } from "./text.js";

const words = {
  en: {
    square: "square",
    byChild: "covered by you",
    byOther: "covered by the other",
    barred: "not allowed, beside a covered square",
    lit: "lit, one of a pair",
    theirs: "the other covers it next, in the answer shown",
    unlit: "No two partners are lit yet.",
    out: "Not allowed",
    won: "No free square is left. You win!",
    lost: "No free square is left. You lose.",
    keys: "Arrows move along the squares a tap acts on; Enter or Space taps there.",
  },
  ru: {
    square: "клетка",
    byChild: "занята тобой",
    byOther: "занята соперником",
    barred: "нельзя, рядом с занятой",
    lit: "отмечена, одна из пары",
    theirs: "её займёт соперник, в показанном ответе",
    unlit: "Пара клеток ещё не отмечена.",
    out: "Нельзя",
    won: "Свободных клеток нет. Победа!",
    lost: "Свободных клеток нет. Это проигрыш.",
    keys: "Стрелки ведут по клеткам, на которые можно нажать; Enter или пробел нажимает.",
  },
} as const;

export const placesWords = (lang: Language) => words[lang];

/** The panel's name, which tells the rule. */
export function placesSaid(places: Places, lang: Language): string {
  if (lang === "ru") {
    const where = {
      row: () => `в ряду из ${(places as { count: number }).count} клеток`,
      ring: () => `на кольце из ${(places as { count: number }).count} клеток`,
      board: () => {
        const { rows, columns } = places as { rows: number; columns: number };
        return `на доске ${rows} на ${columns}`;
      },
    }[places.of]();
    return `Игра на двоих ${where}. За ход занимают одну свободную клетку, не рядом с занятой. Кто не может пойти, проигрывает.`;
  }
  const where =
    places.of === "board"
      ? `a board of ${places.rows} rows by ${places.columns}`
      : `a ${places.of} of ${places.count} squares`;
  return `A game of two on ${where}. A turn covers one free square, never beside a covered one. Whoever cannot move loses.`;
}

/** A cover in words: "The other covered 3.", «Соперник занял 3.»; the learner's in Russian of no gender. */
export function coverSaid({ who, square }: Cover, lang: Language): string {
  if (lang === "ru")
    return who === "child" ? `Ты занимаешь ${square}.` : `Соперник занял ${square}.`;
  return `${who === "child" ? "You" : "The other"} covered ${square}.`;
}

/** Whose turn it is. */
export const nowSaid = (turn: Turn, lang: Language): string =>
  turn === "child" ? said(lang).yourTurn : said(lang).othersTurn;

/**
 * Two squares lit, and where they touch, that they do: partners by a rule, "The partner of 2 is 7.";
 * any other pair, and every one where the partner is asked, only as the two lit, "3 and 6 are lit."
 */
export function pairSaid(
  [of, to]: readonly [number, number],
  touch: boolean,
  byRule: boolean,
  lang: Language,
): string {
  if (lang === "ru") {
    const end = touch ? ": они рядом!" : ".";
    return byRule
      ? `Пара клетки ${of} — клетка ${to}${end}`
      : `Отмечены клетки ${of} и ${to}${end}`;
  }
  const end = touch ? ": they touch!" : ".";
  return byRule ? `The partner of ${of} is ${to}${end}` : `${of} and ${to} are lit${end}`;
}

export const squareSaid = (n: number, lang: Language): string => `${words[lang].square} ${n}`;
