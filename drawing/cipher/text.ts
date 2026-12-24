// The words of the panel of cipher in the text language: a sign's name for a screen reader
// and the log of calls — a shape by its colour and its shape, as the line names it, a digit by
// itself, an arrow by the way it points, a dot, a dash, and a sign rain smudged —; each part's
// label — the key, a line by its code and its value, the note, a code and a sign by their places,
// a slot by what it stands under, the word and a letter, a thing among the options as the line names
// one, a strip by its letter or its place and its codes —; and what a part shows of a state: a slot's
// value or code or empty, a thing chosen, a code a supposition lays under the note and the one it rings — and of a solver's
// showing — a pair of the lookup and the lines it is, what the answer lays under a code or a
// letter, the thing framed, the count of signs —; the panel's name, what the keys do, and what the
// panel says of a slot chosen and of a line tapped with none, to a screen reader and, in a child's
// words, on the line under the panel. The scene's values, letters and words are the lesson's and
// stand as they are. A language it lacks falls back to English.

import { SMUDGE } from "../../kinds/cipher/goals.js";
import type { Arrow, Sign } from "../../kinds/cipher/signs.js";
import { type Language, text, thingName } from "../line/text.js";
import { codedSign } from "./signs.js";

export { type Language, language } from "../line/text.js";

/** "знак", "знака" or "знаков", as Russian counts n signs. */
function signsRu(n: number): string {
  const tens = n % 100;
  const ones = n % 10;
  if (tens >= 11 && tens <= 14) return "знаков";
  if (ones === 1) return "знак";
  return ones >= 2 && ones <= 4 ? "знака" : "знаков";
}

const words = {
  en: {
    arrows: {
      left: "arrow left",
      right: "arrow right",
      up: "arrow up",
      down: "arrow down",
    } satisfies Record<Arrow, string>,
    dot: "dot",
    dash: "dash",
    smudged: "smudged",
    key: "Key",
    line: (n: number, code: string, value: string) => `Line ${n}: ${code} = ${value}`,
    note: "Note",
    code: (n: number, code: string) => `Code ${n}: ${code}`,
    sign: (code: number, n: number, name: string) => `Code ${code}, sign ${n}: ${name}`,
    read: (n: number) => `Slot under code ${n}`,
    word: (word: string) => `Word: ${word}`,
    letter: (n: number, letter: string) => `Letter ${n}: ${letter}`,
    write: (n: number) => `Slot under letter ${n}`,
    strip: (called: string | number, codes: string) => `strip ${called}: ${codes}`,
    empty: "empty",
    chosen: "chosen",
    supposed: (code: string) => `${code}, supposed`,
    ringed: "ringed",
    pair: (n: number, lines: readonly number[]) =>
      `pair ${n}: ${lines.length === 0 ? "no line" : `line${lines.length > 1 ? "s" : ""} ${lines.join(", ")}`}`,
    inPairs: (ns: readonly number[]) => `pair${ns.length > 1 ? "s" : ""} ${ns.join(", ")}`,
    shown: (what: string) => `shown ${what}`,
    answer: "answer",
    count: (n: number) => `answer: ${n} sign${n === 1 ? "" : "s"}`,
    panel: "A code key.",
    keys: "Arrows move among the key's lines, the slots and the row of options; Enter or Space taps there, Escape lets a slot go.",
    picked: "tap a line of the key to fill it.",
    first: "tap a slot first, then a line of the key.",
    barFirst: "Tap a slot first.",
    barNext: "Now tap a line of the key.",
  },
  ru: {
    arrows: {
      left: "стрелка влево",
      right: "стрелка вправо",
      up: "стрелка вверх",
      down: "стрелка вниз",
    } satisfies Record<Arrow, string>,
    dot: "точка",
    dash: "тире",
    smudged: "смазан",
    key: "Ключ",
    line: (n: number, code: string, value: string) => `Строка ${n}: ${code} = ${value}`,
    note: "Запись",
    code: (n: number, code: string) => `Код ${n}: ${code}`,
    sign: (code: number, n: number, name: string) => `Код ${code}, знак ${n}: ${name}`,
    read: (n: number) => `Место под кодом ${n}`,
    word: (word: string) => `Слово: ${word}`,
    letter: (n: number, letter: string) => `Буква ${n}: ${letter}`,
    write: (n: number) => `Место под буквой ${n}`,
    strip: (called: string | number, codes: string) => `полоса ${called}: ${codes}`,
    empty: "пусто",
    chosen: "выбрано",
    supposed: (code: string) => `${code}, предположение`,
    ringed: "обведено",
    pair: (n: number, lines: readonly number[]) =>
      `пара ${n}: ${lines.length === 0 ? "нет строки" : `строк${lines.length > 1 ? "и" : "а"} ${lines.join(", ")}`}`,
    inPairs: (ns: readonly number[]) => `пар${ns.length > 1 ? "ы" : "а"} ${ns.join(", ")}`,
    shown: (what: string) => `показано ${what}`,
    answer: "ответ",
    count: (n: number) => `ответ: ${n} ${signsRu(n)}`,
    panel: "Ключ шифра.",
    keys: "Стрелки ведут по строкам ключа, местам и вариантам; Enter или пробел нажимает там, Escape снимает выбор места.",
    picked: "нажми на строку ключа, чтобы заполнить его.",
    first: "сначала нажми на место, потом на строку ключа.",
    barFirst: "Сначала нажми на место.",
    barNext: "Теперь нажми на строку ключа.",
  },
} as const;

export const said = (lang: Language) => words[lang];

/** A sign's name: "red heart", "3", "arrow left", "dot". */
export function signName(sign: Sign, lang: Language): string {
  if ("shape" in sign) return thingName(sign, lang);
  if ("digit" in sign) return String(sign.digit);
  if ("arrow" in sign) return words[lang].arrows[sign.arrow];
  return words[lang][sign.mark];
}

/** The name of a sign of a code by its ID among the scene's signs, a smudged one "smudged". */
export function codedName(id: string, signs: ReadonlyMap<string, Sign>, lang: Language): string {
  const sign = codedSign(id, signs);
  return sign === SMUDGE ? words[lang].smudged : signName(sign, lang);
}

/** A code's signs by name from the left: "dot, dash". */
export const codeName = (
  code: readonly string[],
  signs: ReadonlyMap<string, Sign>,
  lang: Language,
): string => code.map((id) => codedName(id, signs, lang)).join(", ");

/** The row of options, as line names it. */
export const boxLabel = (lang: Language): string => text(lang).box;

/** A thing of the row of options as line names one: "Options: SUN", a strip "Options: strip 1: dot; dash". */
export const thingLabel = (name: string, lang: Language): string =>
  text(lang).boxThing(name, false);
