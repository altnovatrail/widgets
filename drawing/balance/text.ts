// The panel's words in the interface language: the parts' labels for a screen reader and the log
// of calls — a balance by its number, a pan by its side and whether it is lower, higher or level, a
// thing by its word, a place of the row and the gap between two —, and the words of the options
// that are no thing where the scene gives none. A language it lacks falls back to English.

import type { Tilt, Word } from "../../kinds/balance/scene.js";
import type { Look, Picture } from "../../kinds/line/things.js";
import { type Language, thingName } from "../line/text.js";

export { type Language, language } from "../line/text.js";

/** A pan's side. */
export type Side = "left" | "right";

/** Where a pan hangs: lower, higher, or level with the other. */
export type Hang = "lower" | "higher" | "level";

const words = {
  en: {
    balance: "Balance",
    pan: { left: "left pan", right: "right pan" },
    hang: { lower: "lower", higher: "higher", level: "level" },
    place: "Place",
    between: "Between places",
    and: "and",
    option: { same: "They weigh the same", untold: "It cannot be told" },
  },
  ru: {
    balance: "Весы",
    pan: { left: "левая чаша", right: "правая чаша" },
    hang: { lower: "ниже", higher: "выше", level: "вровень" },
    place: "Место",
    between: "Между местами",
    and: "и",
    option: { same: "Они весят одинаково", untold: "Сказать нельзя" },
  },
} as const;

/** How a pan hangs on a balance that tips one way or stands level. */
export function hangOf(side: Side, tilt: Tilt): Hang {
  if (tilt === "level") return "level";
  return tilt === side ? "lower" : "higher";
}

/** A balance's label, by its number counted from 1. */
export const balanceLabel = (n: number, lang: Language): string => `${words[lang].balance} ${n}`;

/** A pan's label: its balance, its side, and how it hangs. */
export function panLabel(n: number, side: Side, tilt: Tilt, lang: Language): string {
  const w = words[lang];
  return `${balanceLabel(n, lang)}, ${w.pan[side]}, ${w.hang[hangOf(side, tilt)]}`;
}

/** A place of the row of the chain, counted from 1. */
export const placeLabel = (n: number, lang: Language): string => `${words[lang].place} ${n}`;

/** The gap between two neighbouring places of the row, where its ">" stands. */
export const gapLabel = (n: number, lang: Language): string =>
  `${words[lang].between} ${n} ${words[lang].and} ${n + 1}`;

/** A thing's word: its name where the scene gives one, else what it is in the interface language. */
export const thingWord = (look: Look<Picture>, lang: Language): string => thingName(look, lang);

/** The words of an option that is no thing, where the scene gives none, in the interface language. */
export const optionWords = (word: Word, lang: Language): string => words[lang].option[word];
