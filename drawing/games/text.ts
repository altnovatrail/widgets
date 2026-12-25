// The words of the panel of games in the text language: the panel's name, which tells the rule, and
// what its keys do; the line of the turn — what was taken last, whose turn it is, how the game
// ended — and how many are left; the buttons; the names of the log's lines; and the parts' labels
// and looks for a screen reader and the log of calls. On a strip a take is a move along the cells.
// The learner is "you" and never of a gender. A language it lacks falls back to English.
import type { Ply, Position, Rule, Turn } from "../../kinds/games/game.js";
import type { Board, Scene } from "../../kinds/games/scene.js";
import type { Language } from "../line/text.js";

export { type Language, language } from "../line/text.js";

const words = {
  en: {
    keys: "Arrows move along what a tap acts on; Enter or Space taps there.",
    heap: "heap",
    table: "numbers from 0",
    log: "log of the game",
    round: "round",
    turn: "turn",
    cell: "cell",
    taken: "taken",
    bad: "bad number",
    badCell: "bad cell",
    end: "end of the game",
    lastCell: "last cell",
    off: "not now",
    next: "next",
    answer: "answer",
    leads: "one move away",
    yourTurn: "Your turn.",
    othersTurn: "The other's turn.",
    you: "You",
    other: "The other",
    left: "Left",
    toCell: "Cell",
  },
  ru: {
    keys: "Стрелки ведут по тому, на что можно нажать; Enter или пробел нажимает.",
    heap: "куча",
    table: "числа от 0",
    log: "запись игры",
    round: "круг",
    turn: "ход",
    cell: "клетка",
    taken: "взято",
    bad: "плохое число",
    badCell: "плохая клетка",
    end: "конец игры",
    lastCell: "последняя клетка",
    off: "сейчас нельзя",
    next: "дальше",
    answer: "ответ",
    leads: "за один ход",
    yourTurn: "Твой ход.",
    othersTurn: "Ход соперника.",
    you: "Ты",
    other: "Соперник",
    left: "Осталось",
    toCell: "Клетка",
  },
} as const;

/** The panel's words that need no number, in a language. */
export const said = (lang: Language) => words[lang];

type On = Board["of"];

/** Numbers as a list to choose from: "1, 2 or 3", «1, 2 или 3». */
function either(numbers: readonly number[], lang: Language): string {
  const last = numbers.at(-1) ?? "";
  const or = lang === "ru" ? "или" : "or";
  return numbers.length < 2 ? `${last}` : `${numbers.slice(0, -1).join(", ")} ${or} ${last}`;
}

/** The panel's name for a screen reader, which tells the game's rule. */
export function gameSaid({ board, rule }: Pick<Scene, "board" | "rule">, lang: Language): string {
  const takes = either(rule.take, lang);
  const wins = rule.last === "wins";
  if (lang === "ru") {
    const end = wins ? "выигрывает" : "проигрывает";
    return board.of === "heap"
      ? `Игра с кучей на двоих. За ход берут ${takes}. Кто берёт последним, ${end}.`
      : `Игра на полоске на двоих. За ход идут на ${takes}. Кто встаёт на последнюю клетку, ${end}.`;
  }
  const end = wins ? "wins" : "loses";
  return board.of === "heap"
    ? `A game of two with a heap. A turn takes ${takes}. Whoever takes the last one ${end}.`
    : `A game of two on a strip. A turn moves ${takes}. Whoever reaches the last cell ${end}.`;
}

/** The button of a take: "Take 2", «Взять 2»; along the strip "Move 2", «Ход на 2». */
export function takeSaid(n: number, on: On, lang: Language): string {
  if (lang === "ru") return on === "heap" ? `Взять ${n}` : `Ход на ${n}`;
  return on === "heap" ? `Take ${n}` : `Move ${n}`;
}

/** The button of the opponent's turn. */
export function answerSaid(on: On, lang: Language): string {
  if (lang === "ru") return "Ходит соперник";
  return on === "heap" ? "The other takes" : "The other moves";
}

/** The end of a game: whose the last take was, and who has won. */
const ends: Readonly<Record<Language, Readonly<Record<Turn, Readonly<Record<Turn, string>>>>>> = {
  en: {
    child: {
      child: "The last move is yours. You win!",
      other: "The last move is yours. You lose.",
    },
    other: {
      child: "The other made the last move. You win!",
      other: "The other made the last move and wins.",
    },
  },
  ru: {
    child: { child: "Последний ход твой. Победа!", other: "Последний ход твой. Это проигрыш." },
    other: {
      child: "Последний ход соперника. Победа твоя!",
      other: "Последний ход соперника. Он выиграл.",
    },
  },
};

/** The last take in words: "The other took 1.", «Соперник взял 1.»; the learner's as a move, of no gender. */
function plySaid({ who, take }: Ply, on: On, lang: Language): string {
  if (lang === "ru") {
    if (who === "child") return on === "heap" ? `Ты берёшь ${take}.` : `Твой ход на ${take}.`;
    return on === "heap" ? `Соперник взял ${take}.` : `Соперник: ход на ${take}.`;
  }
  const name = who === "child" ? "You" : "The other";
  return `${name} ${on === "heap" ? "took" : "moved"} ${take}.`;
}

/** The line of the turn: how the game ended, or the last take, where there is one, and whose turn it is. */
export function turnSaid(
  rule: Rule,
  { left, turn }: Position,
  last: Ply | undefined,
  on: On,
  lang: Language,
): string {
  if (left === 0) {
    const by = turn === "child" ? "other" : "child";
    const winner = rule.last === "wins" ? by : turn;
    return ends[lang][by][winner];
  }
  const w = words[lang];
  const now = turn === "child" ? w.yourTurn : w.othersTurn;
  return last === undefined ? now : `${plySaid(last, on, lang)} ${now}`;
}

/** How many are left: "5 left", «Осталось 5». */
export const leftSaid = (n: number, lang: Language): string =>
  lang === "ru" ? `Осталось ${n}` : `${n} left`;

/** The names of the log's lines, from the top. */
export function rowsSaid(on: On, lang: Language): readonly [string, string, string, string] {
  const w = words[lang];
  const left = on === "heap" ? w.left : w.toCell;
  return [w.you, left, w.other, left];
}

/** The label of a number of the log: "round 2, the other took", «круг 2, осталось после соперника». */
export function entrySaid(
  round: number,
  who: Turn,
  entry: "took" | "left",
  on: On,
  lang: Language,
): string {
  const at = `${words[lang].round} ${round}`;
  if (lang === "ru") {
    const whose = who === "child" ? "твой ход" : "ход соперника";
    const after = who === "child" ? "тебя" : "соперника";
    const left = on === "heap" ? "осталось" : "клетка";
    return `${at}, ${entry === "took" ? whose : `${left} после ${after}`}`;
  }
  const name = who === "child" ? "you" : "the other";
  const took = on === "heap" ? "took" : "moved";
  const left = on === "heap" ? "left" : "cell";
  return `${at}, ${entry === "took" ? `${name} ${took}` : `${left} after ${name}`}`;
}
