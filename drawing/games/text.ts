// The words of the panel of games in the text language: the panel's name, which tells the rule, and
// what its keys do; the line of the turn — what was taken last, whose turn it is, how the game
// ended — and how many are left; the buttons; the names of the log's lines; and the parts' labels
// and looks for a screen reader and the log of calls. On a strip a take is a move along the cells.
// The learner is "you" and never of a gender. A language it lacks falls back to English.
import {
  countOf,
  type Heap,
  heapOf,
  type Ply,
  type Position,
  type Rule,
  type Take,
  type Turn,
  total,
} from "../../kinds/games/game.js";
import { type Entry, HEAPS } from "../../kinds/games/parts.js";
import { ANY, type Board, type Scene } from "../../kinds/games/scene.js";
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
    chosen: "chosen",
    choose: "Choose what to take",
    take: "Take",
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
    chosen: "выбрано",
    choose: "Выбери, сколько взять",
    take: "Взять",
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
  const takes = rule.take === ANY ? "" : either(rule.take, lang);
  const wins = rule.last === "wins";
  if (lang === "ru") {
    const end = wins ? "выигрывает" : "проигрывает";
    if (board.of === "heaps") {
      return `Игра с двумя кучами на двоих. За ход берут ${takes || "сколько угодно"} из одной кучи. Кто берёт последним, ${end}.`;
    }
    return board.of === "heap"
      ? `Игра с кучей на двоих. За ход берут ${takes}. Кто берёт последним, ${end}.`
      : `Игра на полоске на двоих. За ход идут на ${takes}. Кто встаёт на последнюю клетку, ${end}.`;
  }
  const end = wins ? "wins" : "loses";
  if (board.of === "heaps") {
    return `A game of two with two heaps. A turn takes ${takes || "any number"} from one heap. Whoever takes the last one ${end}.`;
  }
  return board.of === "heap"
    ? `A game of two with a heap. A turn takes ${takes}. Whoever takes the last one ${end}.`
    : `A game of two on a strip. A turn moves ${takes}. Whoever reaches the last cell ${end}.`;
}

/** The button of a take: "Take 2", «Взять 2»; along the strip "Move 2", «Ход на 2». */
export function takeSaid(n: number, on: On, lang: Language): string {
  if (on !== "strip") return `${words[lang].take} ${n}`;
  return lang === "ru" ? `Ход на ${n}` : `Move ${n}`;
}

/** The one button beside two heaps: how many are chosen, or word to choose while any are left. */
export function goSaid(chosen: Take | undefined, over: boolean, lang: Language): string {
  if (chosen !== undefined) return takeSaid(countOf(chosen), "heaps", lang);
  return over ? words[lang].take : words[lang].choose;
}

/** The button of the opponent's turn. */
export function answerSaid(on: On | "places", lang: Language): string {
  if (lang === "ru") return "Ходит соперник";
  return on === "strip" || on === "places" ? "The other moves" : "The other takes";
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

/** How many a take is, and of two heaps from which: "2 from heap 1", «2 из кучи 1». */
export function countSaid(take: Take, lang: Language): string {
  if (typeof take === "number") return String(take);
  return `${countOf(take)} ${lang === "ru" ? "из кучи" : "from heap"} ${heapOf(take)}`;
}

/** The last take in words: "The other took 1.", «Соперник взял 1.»; the learner's as a move, of no gender. */
function plySaid({ who, take }: Ply, on: On, lang: Language): string {
  const count = countSaid(take, lang);
  if (lang === "ru") {
    if (who === "child") return on === "strip" ? `Твой ход на ${count}.` : `Ты берёшь ${count}.`;
    return on === "strip" ? `Соперник: ход на ${count}.` : `Соперник взял ${count}.`;
  }
  const name = who === "child" ? "You" : "The other";
  return `${name} ${on === "strip" ? "moved" : "took"} ${count}.`;
}

/** The line of the turn: how the game ended, or the last take, where there is one, and whose turn it is. */
export function turnSaid(
  rule: Rule,
  { left, turn }: Position,
  last: Ply | undefined,
  on: On,
  lang: Language,
): string {
  if (total(left) === 0) {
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

/** One of two heaps: "Heap 1", «Куча 1». */
export const heapSaid = (heap: Heap, lang: Language): string =>
  `${lang === "ru" ? "Куча" : "Heap"} ${heap}`;

/** How many are left in one of two heaps: "Heap 1: 5 left", «Куча 1: осталось 5». */
export const leftInSaid = (heap: Heap, n: number, lang: Language): string =>
  `${heapSaid(heap, lang)}: ${lang === "ru" ? `осталось ${n}` : `${n} left`}`;

/** The names of the log's lines, from the top: what each of the two took, and under it what is left. */
export function rowsSaid(on: On, lang: Language): readonly string[] {
  const w = words[lang];
  const left =
    on === "heaps"
      ? HEAPS.map((heap) => heapSaid(heap, lang))
      : [on === "strip" ? w.toCell : w.left];
  return [w.you, ...left, w.other, ...left];
}

const inHeap: Readonly<Record<Language, (entry: Entry) => string>> = {
  en: (entry) => (entry === "left-1" ? " in heap 1" : entry === "left-2" ? " in heap 2" : ""),
  ru: (entry) => (entry === "left-1" ? " в куче 1" : entry === "left-2" ? " в куче 2" : ""),
};

/** The label of a number of the log: "round 2, the other took", «круг 2, осталось после соперника». */
export function entrySaid(round: number, who: Turn, entry: Entry, on: On, lang: Language): string {
  const at = `${words[lang].round} ${round}`;
  if (lang === "ru") {
    const whose = who === "child" ? "твой ход" : "ход соперника";
    const after = who === "child" ? "тебя" : "соперника";
    const left = `${on === "strip" ? "клетка" : "осталось"}${inHeap.ru(entry)}`;
    return `${at}, ${entry === "took" ? whose : `${left} после ${after}`}`;
  }
  const name = who === "child" ? "you" : "the other";
  const took = on === "strip" ? "moved" : "took";
  const left = `${on === "strip" ? "cell" : "left"}${inHeap.en(entry)}`;
  return `${at}, ${entry === "took" ? `${name} ${took}` : `${left} after ${name}`}`;
}
