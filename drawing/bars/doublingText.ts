// The words of the panel of pieces that double of bars in the text language: the line over the strip,
// the line of the helpers, the place of the number asked, the labels of the parts for a screen reader
// and the log of calls, what each shows, and why the rules refused a tap. A language it lacks falls
// back to English.
import { type DoubledAsk, type DoublingScene, numberText } from "../../kinds/bars/doubling.js";
import type { Language } from "../line/text.js";
import { refusalOf } from "./laidNumbers.js";
import { filled } from "./modePanel.js";

const words = {
  en: {
    panel: "Pieces, each twice the one before, and a helper put in front of them.",
    keys: "Arrows move along what a tap acts on; Enter or Space taps there.",
    scale: "not to scale",
    put: "Put in front:",
    asks: { helper: "The helper:", piece: "All in one piece:", sum: "All the numbers:" },
    helper: "the helper in front",
    none: "none",
    piece: "piece {n}",
    joined: "the helper and the first pieces closed into one: {n}",
    close: "close piece {n} with the one before it",
    "close-first": "close the helper with the first piece",
    help: "put {n} in front as a helper",
    "left-in": "the helper is left in the sum",
    apart: "not alike, they do not close",
    past: "more than the one piece",
    refused: "That tap is not allowed.",
    "no-helper": "First put a helper in front.",
    "not-alike": "{a} and {b} are not alike, so they do not close.",
    "no-undo": "There is nothing to undo here.",
  },
  ru: {
    panel: "Куски, каждый вдвое больше прошлого, и помощник перед ними.",
    keys: "Стрелки ведут по тому, на что можно нажать; Enter или пробел нажимает.",
    scale: "не в масштабе",
    put: "Вперёд:",
    asks: { helper: "Помощник:", piece: "Всё одним куском:", sum: "Все числа вместе:" },
    helper: "помощник впереди",
    none: "нет",
    piece: "кусок {n}",
    joined: "помощник и первые куски одним куском: {n}",
    close: "соединить кусок {n} с тем, что перед ним",
    "close-first": "соединить помощника с первым куском",
    help: "поставить вперёд помощника {n}",
    "left-in": "помощник остался в сумме",
    apart: "не одинаковы, не соединяются",
    past: "больше, чем весь кусок",
    refused: "Так нажать нельзя.",
    "no-helper": "Сначала поставь вперёд помощника.",
    "not-alike": "{a} и {b} не одинаковы и не соединяются.",
    "no-undo": "Здесь отменять нечего.",
  },
} as const;

/** The panel's name and what the keys do on it. */
export const doublingSaid = (lang: Language): { readonly panel: string; readonly keys: string } =>
  words[lang];

export const scaleText = (lang: Language): string => words[lang].scale;
export const putText = (lang: Language): string => words[lang].put;
export const doubledText = (of: DoubledAsk, lang: Language): string => words[lang].asks[of];
export const helperLabel = (lang: Language): string => words[lang].helper;
export const noneLook = (lang: Language): string => words[lang].none;
export const pieceLabel = (n: number, lang: Language): string => filled(words[lang].piece, { n });
export const joinedLabel = (n: number, lang: Language): string => filled(words[lang].joined, { n });
export const closeLabel = (n: number, lang: Language): string =>
  n === 1 ? words[lang]["close-first"] : filled(words[lang].close, { n });
export const helpLabel = (n: string, lang: Language): string => filled(words[lang].help, { n });
export const triedLook = (broken: "left-in" | "apart" | "past", lang: Language): string =>
  words[lang][broken];

const codes = ["no-helper", "no-undo"] as const;
const unlike = /^not-alike-(\d+)-(\d+)$/;

/** Why the rules refused a tap; of two that are not alike, with the two numbers. */
export function doublingRefusal(reason: string, lang: Language, scene?: DoublingScene): string {
  const two = unlike.exec(reason);
  if (two === null || scene === undefined) return refusalOf(words[lang], codes, reason);
  const [a, b] = two.slice(1).map((n) => numberText(scene, Number(n))) as [string, string];
  return filled(words[lang]["not-alike"], { a, b });
}

/** Every refusal a tap on a scene whose pieces close may bring, by the longest numbers it writes. */
export function doublingRefusals(scene: DoublingScene, lang: Language): string[] {
  if (!scene.closes) return [];
  const last = scene.doubles.at(-1) as number;
  const numbers = [...scene.doubles, ...(scene.helpers ?? [])];
  const longest = Math.max(...numbers.map((n) => numberText(scene, n).length));
  const wide = numbers.find((n) => numberText(scene, n).length === longest) ?? last;
  return [
    ...codes.map((code) => words[lang][code]),
    doublingRefusal(`not-alike-${wide}-${wide}`, lang, scene),
  ];
}
