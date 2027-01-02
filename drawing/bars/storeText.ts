// The words of the panel of a store that is refilled of bars in the text language: a story by its
// takers and its time, what comes in a day, an hour or a minute, the store at first, the takers set
// apart, the place of the number asked, the labels of the parts for a screen reader and the log of
// calls, what each shows, and why the rules refused a tap. A language it lacks falls back to English.
import type { TimeUnit } from "../../kinds/bars/job.js";
import type { StoreScene } from "../../kinds/bars/store.js";
import type { Language } from "../line/text.js";
import { refusalOf } from "./laidNumbers.js";
import { filled } from "./modePanel.js";

const words = {
  en: {
    panel: "Pieces taken from a store that is refilled, a strip for each story.",
    keys: "Arrows move along what a tap acts on; Enter or Space taps there.",
    time: { day: "days", hour: "hours", minute: "minutes" },
    comes: { day: "New in a day:", hour: "New in an hour:", minute: "New in a minute:" },
    first: "At first:",
    apart: "Take the new:",
    story: "story {n}: {name}",
    taken: "pieces taken in story {n}",
    store: "the store in story {n}",
    growth: "pieces that come in",
    "growth-more": "one piece more comes in",
    "growth-less": "one piece less comes in",
    "apart-label": "takers set apart",
    "apart-more": "one more taker apart",
    "apart-less": "one fewer taker apart",
    even: "one store in both stories",
    uneven: "the stores are not alike",
    apartly: "set apart: {n}, take the store: {m}",
    broken: "taken {a}, there are {b}: does not fit",
    fits: "taken {a}, there are {b}",
    refused: "That tap is not allowed.",
    "too-few": "There are none to take back.",
    "no-store": "With so many coming in the store would never end.",
    "no-one-left": "Someone must take the store.",
    "no-undo": "There is nothing to undo here.",
  },
  ru: {
    panel: "Сколько взяли из запаса, который пополняется: по полоске на рассказ.",
    keys: "Стрелки ведут по тому, на что можно нажать; Enter или пробел нажимает.",
    time: { day: "дней", hour: "часов", minute: "минут" },
    comes: {
      day: "Новых за день:",
      hour: "Новых за час:",
      minute: "Новых за минуту:",
    },
    first: "Было сначала:",
    apart: "Берут новые:",
    story: "рассказ {n}: {name}",
    taken: "сколько взяли в рассказе {n}",
    store: "запас в рассказе {n}",
    growth: "сколько прибывает",
    "growth-more": "прибывает на одну больше",
    "growth-less": "прибывает на одну меньше",
    "apart-label": "сколько отделено",
    "apart-more": "отделить ещё одного",
    "apart-less": "вернуть одного",
    even: "запас в обоих рассказах один",
    uneven: "запасы не одинаковы",
    apartly: "отделено: {n}, берут запас: {m}",
    broken: "взяли {a}, а есть {b}: не сходится",
    fits: "взяли {a}, есть {b}",
    refused: "Так нажать нельзя.",
    "too-few": "Убирать больше нечего.",
    "no-store": "Если прибывает столько, запас не кончится.",
    "no-one-left": "Кто-то должен брать запас.",
    "no-undo": "Здесь отменять нечего.",
  },
} as const;

/** The panel's name and what the keys do on it. */
export const storeSaid = (lang: Language): { readonly panel: string; readonly keys: string } =>
  words[lang];

/** A story: how many take and for how long; before the "?" of the time, its words alone. */
export function storyText(
  { label, unit }: Pick<StoreScene, "label" | "unit">,
  who: number,
  days: number | null,
  lang: Language,
): string {
  const time = `${label}: ${who}, ${words[lang].time[unit]}:`;
  return days === null ? time : `${time} ${days}`;
}
/** The takers of a last story whose time is asked on a line of its own, or is not at all. */
export const takersText = ({ label }: Pick<StoreScene, "label">, who: number): string =>
  `${label}: ${who}`;

export const comesText = (unit: TimeUnit, lang: Language): string => words[lang].comes[unit];
export const firstText = (lang: Language): string => words[lang].first;
export const apartText = (lang: Language): string => words[lang].apart;
export const storyLabel = (n: number, name: string, lang: Language): string =>
  filled(words[lang].story, { n, name });
export const takenLabel = (n: number, lang: Language): string => filled(words[lang].taken, { n });
export const storeLabel = (n: number, lang: Language): string => filled(words[lang].store, { n });
export const evenLook = (even: boolean, lang: Language): string =>
  even ? words[lang].even : words[lang].uneven;

/** The words of a count between its two buttons. */
export const countSays = (of: "growth" | "apart", lang: Language) => ({
  count: words[lang][of === "growth" ? "growth" : "apart-label"],
  less: words[lang][`${of}-less`],
  more: words[lang][`${of}-more`],
});
export const apartLook = (n: number, m: number, lang: Language): string =>
  filled(words[lang].apartly, { n, m });
/** What the last takers take in the time supposed, and how much there is for them. */
export const triedLook = (a: number, b: number, lang: Language): string =>
  filled(a === b ? words[lang].fits : words[lang].broken, { a, b });

const codes = ["too-few", "no-store", "no-one-left", "no-undo"] as const;

/** Why the rules refused a tap. */
export const storeRefusal = (reason: string, lang: Language): string =>
  refusalOf(words[lang], codes, reason);

/** Every refusal a tap on a scene with a count may bring. */
export const storeRefusals = (scene: StoreScene, lang: Language): string[] =>
  scene.grows || scene.sets ? codes.map((code) => words[lang][code]) : [];
