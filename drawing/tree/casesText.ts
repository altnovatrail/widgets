// The words of the panel of tree in its modes of equal cases, in the text language: the panel's
// name, the button that joins every pair, what a screen reader hears of a card, a case, a number and
// a cell, and why a throw of two alike joins nothing; and the lines of numbers under what is laid, a
// count's working. A name is said as the scene gives it.

import type { WithCases } from "../../kinds/tree/cases.js";
import type { Language } from "./text.js";

const words = {
  en: {
    orders: "Orders in pairs: in each pair two names are exchanged.",
    dice: "All throws of a red die and a blue one.",
    digits: "Cases by the middle digit.",
    towns: "Towns with roads, a case for each town.",
    throws: "A table of cases that come equally often.",
    join: "Join all the pairs",
    joinFours: "Join all the fours",
    free: "Let them all go",
    red: "red",
    blue: "blue",
    joined: "joined with its partner",
    joinedFour: "joined with its three partners",
    own: "its own partner",
    ownRefused: "Two alike: its own partner.",
    keeps: "keeps the rule",
    middle: "middle",
    closed: "not open",
    waits: "waits for a number",
    ways: (n: number) => `${n} ${n === 1 ? "way" : "ways"} at each end`,
    unlike: (n: number, m: number) => `${n} at one end, ${m} at the other`,
    roads: (n: number) => `${n} ${n === 1 ? "road" : "roads"}`,
    and: "and",
    sum: "sum",
    product: "product",
    lucky: "lucky",
    played: "thrown",
    of: "of",
    answer: "answer",
  },
  ru: {
    orders: "Порядки парами: в паре двое поменялись местами.",
    dice: "Все броски красного и синего кубиков.",
    digits: "Случаи по средней цифре.",
    towns: "Города с дорогами, случай на каждый город.",
    throws: "Таблица равновозможных случаев.",
    join: "Соединить все пары",
    joinFours: "Соединить все четвёрки",
    free: "Отпустить все",
    red: "красный",
    blue: "синий",
    joined: "соединён со своей парой",
    joinedFour: "соединён с тремя своими",
    own: "сам себе пара",
    ownRefused: "Одинаковые числа: сам себе пара.",
    keeps: "подходит",
    middle: "в середине",
    closed: "не открыт",
    waits: "ждёт числа",
    ways: (n: number) => `по ${n} с каждой стороны`,
    unlike: (n: number, m: number) => `${n} с одной стороны, ${m} с другой`,
    roads: (n: number) => `дорог: ${n}`,
    and: "и",
    sum: "сумма",
    product: "произведение",
    lucky: "удачный",
    played: "выпало раз",
    of: "из",
    answer: "ответ",
  },
} as const;

export const casesWords = (lang: Language) => words[lang];

/** The panel's name for a screen reader, by the scene's mode and what it lays. */
export function casesName({ cases }: WithCases, lang: Language): string {
  const w = words[lang];
  if (cases.mode === "throws") return w.throws;
  if (cases.mode === "middle") return cases.towns ? w.towns : w.digits;
  return cases.dice === null ? w.orders : w.dice;
}

/** Every text the button that joins all may say, whose room is kept. */
export const joinTexts = (fours: boolean): readonly string[] =>
  Object.values(words).flatMap((w) => [fours ? w.joinFours : w.join, w.free]);

/** Why the rules refuse a tap on a scene of equal cases; none for a reason no tap brings. */
export const casesRefused = (reason: string, lang: Language): string =>
  reason === "own-partner" ? words[lang].ownRefused : "";

/** A part of a whole as the line under a table writes it: "6 of 36". */
export const partOf = (part: number, whole: number, lang: Language): string =>
  `${part} ${words[lang].of} ${whole}`;
