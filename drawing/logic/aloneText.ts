// The words of the pictures of logic that take the whole panel, in English and in Russian: the lines
// written on a picture, its buttons, the labels of its parts and why a tap was refused. A name is the
// scene's own, so no sentence here bends it.
import type { Saying, Tie } from "../../kinds/logic/ties.js";
import type { Language } from "./text.js";

/** Two lines under a picture; the second may be empty. */
type Lines = readonly [string, string];

/** Numbers in a row of words, the last after "or": "1, 2 or 3". */
const listed = (all: readonly number[], or: string): string => {
  const before = all.slice(0, -1).join(", ");
  return before === "" ? String(all.at(-1)) : `${before} ${or} ${all.at(-1)}`;
};

const en = {
  keys: "Arrows move over the picture, Enter taps.",
  refused: {
    "cross-first": "First cross out what cannot be.",
  } as Readonly<Record<string, string>>,
  ties: {
    panel: (ring: boolean): string => (ring ? "Tellers in a ring" : "Tellers in a row"),
    is: { liar: "liar", knight: "knight" } as Readonly<Record<Saying, string>>,
    says: (by: string, of: string, is: string) => `${by} says: ${of} is a ${is}`,
    tie: { different: "different", alike: "alike" } as Readonly<Record<Tie, string>>,
    group: { first: "the first group", second: "the second group" },
    supposed: "supposed",
    breaks: "does not hold",
    can: "This can be",
    never: "This cannot be",
    chosen: "chosen",
    broken: {
      different: (a: string, b: string): Lines => [
        `${a} and ${b} come out alike here,`,
        "but the words make them different.",
      ],
      alike: (a: string, b: string): Lines => [
        `${a} and ${b} come out different here,`,
        "but the words make them alike.",
      ],
    } as Readonly<Record<Tie, (a: string, b: string) => Lines>>,
    miscount: (here: readonly number[], told: number): Lines => [
      "The words hold,",
      `but ${here.join() === "1" ? "1 lies" : `${listed(here, "or")} lie`} here, not ${told}.`,
    ],
    holds: ["Every sentence holds.", ""] as Lines,
  },
  heard: {
    panel: "What is left after each sentence",
    knows: (name: string, knows: boolean) => `${name}: “${knows ? "I know" : "I do not know"}”`,
    waits: (name: string) => `${name}: …`,
    sees: { card: "card", sum: "sum", caps: "sees" },
    says: (n: number) => `sentence ${n}`,
    later: "not said yet",
    caps: { white: "white", blue: "blue", red: "red" },
    crossed: "crossed out",
    wrong: "wrong",
    next: "Next sentence",
    with: {
      card: (what: string) => `With card ${what}`,
      sum: (what: string) => `With the sum ${what}`,
      caps: (what: string) => `Seeing ${what}`,
    },
    ways: (sum: string, ways: string) => `${sum} is ${ways}:`,
    wrongCase: {
      /** Left, though who sees it would know; crossed, though they would. */
      knows: (left: boolean): string =>
        left ? "the answer would be known." : "the answer is known, so it stays.",
      doubts: (left: boolean): string =>
        left ? "the answer would not be known." : "the answer is not known, so it stays.",
      never: "this cannot be after what was said.",
    },
    holds: ["Just the cases that fit are left.", ""] as Lines,
  },
};

export type PictureWords = typeof en;

const ru: PictureWords = {
  keys: "Стрелки ведут по рисунку, Enter нажимает.",
  refused: {
    "cross-first": "Сначала вычеркни лишнее.",
  },
  ties: {
    panel: (ring) => (ring ? "Жители по кругу" : "Жители в ряд"),
    is: { liar: "лжец", knight: "рыцарь" },
    says: (by, of, is) => `${by} говорит: ${of} — ${is}`,
    tie: { different: "разные", alike: "одинаковые" },
    group: { first: "первая группа", second: "вторая группа" },
    supposed: "предположение",
    breaks: "не сходится",
    can: "Так бывает",
    never: "Так не бывает",
    chosen: "выбрано",
    broken: {
      different: (a, b) => [`${a} и ${b} вышли одинаковыми,`, "а по словам они разные."],
      alike: (a, b) => [`${a} и ${b} вышли разными,`, "а по словам они одинаковые."],
    },
    miscount: (here, told) => [
      "Слова сходятся,",
      `но лжецов здесь ${listed(here, "или")}, а не ${told}.`,
    ],
    holds: ["Все слова сходятся.", ""],
  },
  heard: {
    panel: "Что остаётся после каждой фразы",
    knows: (name, knows) => `${name}: «${knows ? "Знаю" : "Не знаю"}»`,
    waits: (name) => `${name}: …`,
    sees: { card: "карта", sum: "сумма", caps: "видит" },
    says: (n) => `фраза ${n}`,
    later: "ещё не сказана",
    caps: { white: "белый", blue: "синий", red: "красный" },
    crossed: "вычеркнуто",
    wrong: "неверно",
    next: "Следующая фраза",
    with: {
      card: (what) => `Карта ${what}:`,
      sum: (what) => `Сумма ${what}:`,
      caps: (what) => `Видно ${what}:`,
    },
    ways: (sum, ways) => `${sum} — это ${ways}:`,
    wrongCase: {
      knows: (left) => (left ? "ответ был бы известен." : "ответ известен, это остаётся."),
      doubts: (left) => (left ? "ответ не был бы известен." : "ответ не известен, это остаётся."),
      never: "после сказанного так быть не может.",
    },
    holds: ["Осталось только то, что подходит.", ""],
  },
};

export const aloneWords = (lang: Language): PictureWords => (lang === "ru" ? ru : en);

/** Why a tap on a picture was refused, as the line under the panel says it. */
export const aloneRefused = (reason: string, lang: Language): string =>
  aloneWords(lang).refused[reason] ?? "";
