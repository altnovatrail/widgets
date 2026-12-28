// The words of the panel of a ratio of bars in the text language: the rows with their ratios, what
// changed between them, whether the parts of the two are one size, what a row's cards do, the place
// of the number asked, the labels of the parts for a screen reader and the log of calls, and what
// each shows. A language it lacks falls back to English.
import type { Pair, RatioGoal, RatioScene, Row, Side } from "../../kinds/bars/ratio.js";
import type { Language } from "../line/text.js";
import { filled } from "./modePanel.js";

const words = {
  en: {
    panel: "Two amounts in equal parts, before a change and after it.",
    keys: "Arrows move along what a tap acts on; Enter or Space taps there.",
    before: "Before",
    after: "After",
    row: "{row} {a} : {b}",
    split: ["Cut every", "part in"],
    more: "{name}: {n} more",
    fewer: "{name}: {n} fewer",
    moreEach: "{a}, {b}: {n} more each",
    fewerEach: "{a}, {b}: {n} fewer each",
    passed: "{a} → {b}: {n}",
    differ: "The parts of the rows may differ in size.",
    even: "All the parts are equal.",
    both: "in all:",
    gap: "difference:",
    part: "one part:",
    side: "{name}:",
    strip: "{row}, {name}",
    parts: "parts: {n}",
    cut: "every part cut in {n}",
    came: "parts that came: {n}",
    gone: "parts that went: {n}",
    change: "the change",
    asked: "asked",
    cutRow: "{row}: cut every part in {n}",
    whole: "{row}: cut no part",
    stands: "stands now",
    chosen: "chosen",
    answers: "the answer",
    answer: "the answer: {n}",
    refused: "That tap is not allowed.",
  },
  ru: {
    panel: "Два количества в равных частях: было и стало.",
    keys: "Стрелки ведут по тому, на что можно нажать; Enter или пробел нажимает.",
    before: "Было",
    after: "Стало",
    row: "{row} {a} : {b}",
    split: ["Каждую", "часть — на"],
    more: "{name}: прибавилось {n}",
    fewer: "{name}: убавилось {n}",
    moreEach: "{a}, {b}: прибавилось по {n}",
    fewerEach: "{a}, {b}: убавилось по {n}",
    passed: "{a} → {b}: {n}",
    differ: "Части в рядах могут быть разными.",
    even: "Все части равны.",
    both: "всего:",
    gap: "разница:",
    part: "одна часть:",
    side: "{name}:",
    strip: "{row}, {name}",
    parts: "частей: {n}",
    cut: "каждая часть разрезана на {n}",
    came: "прибавилось частей: {n}",
    gone: "убавилось частей: {n}",
    change: "что изменилось",
    asked: "спрашивается",
    cutRow: "{row}: разрезать каждую часть на {n}",
    whole: "{row}: не разрезать части",
    stands: "так сейчас",
    chosen: "выбрано",
    answers: "ответ",
    answer: "ответ: {n}",
    refused: "Так нажать нельзя.",
  },
} as const;

/** The panel's name and what the keys do on it. */
export const ratioSaid = (lang: Language): { readonly panel: string; readonly keys: string } =>
  words[lang];

export const rowName = (row: Row, lang: Language): string => words[lang][row];

/** A row by its name and its ratio. */
export const rowText = (row: Row, [a, b]: Pair, lang: Language): string =>
  filled(words[lang].row, { row: words[lang][row], a, b });

/** The words by the cards of a row, in two lines. */
export const splitText = (lang: Language): readonly string[] => words[lang].split;

/** What changed: one of the two, the two by as many each, or so many that passed over. */
export function changeText(
  { sides, stays, change: n, moved }: Pick<RatioScene, "sides" | "stays" | "change" | "moved">,
  lang: Language,
): string {
  const w = words[lang];
  const [first, second] = [sides[0].label, sides[1].label];
  if (stays === "both") {
    const [a, b] = moved > 0 ? [second, first] : [first, second];
    return filled(w.passed, { a, b, n });
  }
  if (stays === "gap") {
    return filled(moved > 0 ? w.moreEach : w.fewerEach, { a: first, b: second, n });
  }
  return filled(moved > 0 ? w.more : w.fewer, { name: stays === 0 ? second : first, n });
}

/** Whether every part of the two rows is one size. */
export const evenText = (even: boolean, lang: Language): string =>
  even ? words[lang].even : words[lang].differ;

/** What the number asked is of, in the row it stands in. */
export function askedText(goal: RatioGoal, sides: readonly [Side, Side], lang: Language): string {
  const w = words[lang];
  if (goal.of === 0 || goal.of === 1) return filled(w.side, { name: sides[goal.of].label });
  return w[goal.of];
}

/** A place of a number asked: that it is, and the answer the tutor shows there. */
export const askedLook = (answer: number | null, lang: Language): string => {
  const { asked, answer: shown } = words[lang];
  return answer === null ? asked : `${asked}, ${filled(shown, { n: answer })}`;
};

export const changeLabel = (lang: Language): string => words[lang].change;
export const stripLabel = (row: Row, name: string, lang: Language): string =>
  filled(words[lang].strip, { row: words[lang][row], name });

/** A row's look: its ratio, and into how many its parts are cut. */
export const ratioLook = ([a, b]: Pair, into: number, lang: Language): string =>
  [`${a} : ${b}`, ...(into === 1 ? [] : [filled(words[lang].cut, { n: into })])].join(", ");

/** A strip's look: how many parts it has, and how many of them the change brought or took away. */
export const partsLook = (count: number, came: number, gone: number, lang: Language): string =>
  [
    filled(words[lang].parts, { n: count }),
    ...(came === 0 ? [] : [filled(words[lang].came, { n: came })]),
    ...(gone === 0 ? [] : [filled(words[lang].gone, { n: gone })]),
  ].join(", ");

export const splitLabel = (row: Row, n: number, lang: Language): string =>
  filled(n === 1 ? words[lang].whole : words[lang].cutRow, { row: words[lang][row], n });

export const standsLook = (lang: Language): string => words[lang].stands;

export const optionLooks = (
  lang: Language,
): { readonly chosen: string; readonly answers: string } => words[lang];

/** Why the rules refused a tap; nothing, for a cut that stands already. */
export const ratioRefusal = (reason: string, lang: Language): string =>
  reason === "cut-so" ? "" : words[lang].refused;
