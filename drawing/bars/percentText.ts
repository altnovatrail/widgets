// The words of the panel of percents of bars in the text language: a percent as it is written, the
// line over each strip, the cards and the button that moves a part, the place of the number asked,
// the labels of the parts for a screen reader and the log of calls, what each shows, and why the
// rules refused a tap. No number below zero is written or said: a change down is told in words. A
// language it lacks falls back to English.
import type { PercentGoal, PercentScene, Turn } from "../../kinds/bars/percent.js";
import type { Language } from "../line/text.js";
import { filled } from "./modePanel.js";

export type { Language } from "../line/text.js";

const words = {
  en: {
    panel: "A number as a strip, and its changes by percents.",
    keys: "Arrows move along what a tap acts on; Enter or Space taps there.",
    percent: "{n} %",
    first: "At first",
    up: "{n} more",
    down: "{n} less",
    cut: "Cut into",
    cutShort: "Into",
    add: "Put on {n}",
    take: "Take off {n}",
    onePart: "a part",
    part: "one part:",
    change: "{n} of it:",
    strip: "Strip {n}",
    piece: "strip {k}, part {n}",
    number: "the number of strip {n}",
    turn: "change {n}",
    into: "cut the strip of now into {n} equal parts",
    undo: "undo",
    whole: "whole, {p}",
    parts: "{n} parts of {p}",
    moved: "moved",
    asked: "asked",
    trying: "{n}, if so",
    broken: "does not fit",
    other: "the percent is taken of this one",
    stands: "stands now",
    chosen: "chosen",
    answers: "the answer",
    answer: "the answer: {n}",
    refused: "That tap is not allowed.",
    "not-cut": "First cut the strip into parts.",
    "none-left": "No more parts of this cut can go.",
    "all-made": "Every change is made already.",
    "no-undo": "There is nothing to undo here.",
  },
  ru: {
    panel: "Число полоской и его перемены в процентах.",
    keys: "Стрелки ведут по тому, на что можно нажать; Enter или пробел нажимает.",
    percent: "{n} %",
    first: "Сначала",
    up: "на {n} больше",
    down: "на {n} меньше",
    cut: "Разрезать на",
    cutShort: "На",
    add: "Добавить {n}",
    take: "Убрать {n}",
    onePart: "часть",
    part: "одна часть:",
    change: "{n} от неё:",
    strip: "Полоска {n}",
    piece: "полоска {k}, часть {n}",
    number: "число полоски {n}",
    turn: "перемена {n}",
    into: "разрезать последнюю полоску на равные части: {n}",
    undo: "отменить",
    whole: "целая, {p}",
    parts: "частей: {n}, в каждой {p}",
    moved: "взята",
    asked: "спрашивается",
    trying: "{n}, если так",
    broken: "не сходится",
    other: "проценты взяты от этой",
    stands: "так сейчас",
    chosen: "выбрано",
    answers: "ответ",
    answer: "ответ: {n}",
    refused: "Так нажать нельзя.",
    "not-cut": "Сначала разрежь полоску на части.",
    "none-left": "Больше частей взять нельзя.",
    "all-made": "Все перемены уже сделаны.",
    "no-undo": "Здесь отменять нечего.",
  },
} as const;

/** The panel's name and what the keys do on it. */
export const percentSaid = (lang: Language): { readonly panel: string; readonly keys: string } =>
  words[lang];

/** A percent with its sign, as the language sets it. */
export const percentText = (n: number, lang: Language): string =>
  filled(words[lang].percent, { n });

/** A change in words, as "20 % more". */
export const turnText = ({ up, percent }: Turn, lang: Language): string =>
  filled(up ? words[lang].up : words[lang].down, { n: percentText(percent, lang) });

/** The line over a strip by its place from 1: the scene's name of the number, or the change. */
export function titleText(scene: PercentScene, at: number, lang: Language): string {
  const turn = scene.changes[at - 2];
  return turn === undefined ? (scene.label ?? words[lang].first) : turnText(turn, lang);
}

export const cutText = (lang: Language): string => words[lang].cut;
/** The same where many cards leave it little room. */
export const cutShort = (lang: Language): string => words[lang].cutShort;

/** What the button that moves a part says: its percent at the cut that stands, or a part. */
export const shiftText = (up: boolean, into: number | null, lang: Language): string => {
  const w = words[lang];
  return filled(up ? w.add : w.take, {
    n: into === null ? w.onePart : percentText(100 / into, lang),
  });
};

/** What the number asked under a strip is of. */
export const askedText = (
  goal: PercentGoal,
  changes: PercentScene["changes"],
  lang: Language,
): string =>
  goal.of === "part"
    ? words[lang].part
    : filled(words[lang].change, {
        n: percentText((changes[goal.at - 1] as Turn).percent, lang),
      });

export const stripLabel = (at: number, title: string, lang: Language): string =>
  `${filled(words[lang].strip, { n: at })}: ${title}`;
export const pieceLabel = (k: number, n: number, lang: Language): string =>
  filled(words[lang].piece, { k, n });
export const numberLabel = (n: number, lang: Language): string => filled(words[lang].number, { n });
export const turnLabel = (n: number, lang: Language): string => filled(words[lang].turn, { n });
export const intoLabel = (n: number, lang: Language): string => filled(words[lang].into, { n });
export const undoLabel = (lang: Language): string => words[lang].undo;

/** A strip's look: whole, or its parts with the percent of each. */
export const wholeLook = (into: number, lang: Language): string =>
  into === 0
    ? filled(words[lang].whole, { p: percentText(100, lang) })
    : filled(words[lang].parts, { n: into, p: percentText(100 / into, lang) });

/** The looks a part has in a word or a few, by their names. */
export const lookOf = (
  look: "moved" | "asked" | "broken" | "other" | "stands",
  lang: Language,
): string => words[lang][look];
export const tryingLook = (n: string, lang: Language): string => filled(words[lang].trying, { n });
export const answerLook = (n: number | string, lang: Language): string =>
  filled(words[lang].answer, { n });

export const optionLooks = (
  lang: Language,
): { readonly chosen: string; readonly answers: string } => words[lang];

const codes = ["not-cut", "none-left", "all-made", "no-undo"] as const;

/** Why the rules refused a tap. */
export function percentRefusal(reason: string, lang: Language): string {
  const known = codes.find((code) => code === reason);
  return known === undefined ? words[lang].refused : words[lang][known];
}

/** Every refusal a tap on a scene the learner cuts may bring. */
export const percentRefusals = (lang: Language): string[] => codes.map((code) => words[lang][code]);
