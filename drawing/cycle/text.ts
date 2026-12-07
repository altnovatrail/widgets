// The words of the dial of cycle in the interface language: the parts' labels for a screen reader
// and the log of calls — a clock by its label or its ID with the time it shows, an hour of it, the
// gap from an hour to the next, its two hands and its two buttons — and what a part shows of the
// state. A clock's label is said as the scene gives it. A language it lacks falls back to English.

import { type Time, timeText } from "../../kinds/cycle/dial.js";
import type { Language } from "../line/text.js";

export { type Language, language } from "../line/text.js";

const words = {
  en: {
    clock: "Clock",
    asked: "?",
    swapped: "hands swapped",
    short: "short hand",
    long: "long hand",
    back: "1 hour back",
    on: "1 hour on",
    now: "now",
    chosen: "chosen",
  },
  ru: {
    clock: "Часы",
    asked: "?",
    swapped: "стрелки перепутаны",
    short: "короткая стрелка",
    long: "длинная стрелка",
    back: "на час назад",
    on: "на час вперёд",
    now: "сейчас",
    chosen: "выбраны",
  },
} as const;

/** The panel's words that are no part's label, in a language. */
export const said = (lang: Language) => words[lang];

/** What a clock is called: "Clock A", by its label where the scene gives one, else its ID. */
export const clockName = (name: string, lang: Language): string => `${words[lang].clock} ${name}`;

/**
 * A clock with what its face shows: "Clock A, 9:30", "Clock d, ?", "Clock B, 6:00, hands
 * swapped". The time a scene gives a clock with swapped hands is said beside the swap, which a
 * child sees as the trap.
 */
export function clockLabel(
  name: string,
  time: Time | null,
  swapped: boolean,
  lang: Language,
): string {
  const w = words[lang];
  const shows = time === null ? w.asked : timeText(time);
  return [clockName(name, lang), shows, ...(swapped ? [w.swapped] : [])].join(", ");
}

/** An hour of a clock: "Clock A, 9". */
export const hourLabel = (name: string, hour: number, lang: Language): string =>
  `${clockName(name, lang)}, ${hour}`;

/** The gap from an hour to the next: "Clock A, 9–10". */
export const gapLabel = (name: string, from: number, to: number, lang: Language): string =>
  `${clockName(name, lang)}, ${from}–${to}`;

/** A hand of a clock, by its length, which a swap keeps: "Clock A, short hand". */
export const handLabel = (name: string, hand: "short" | "long", lang: Language): string =>
  `${clockName(name, lang)}, ${words[lang][hand]}`;

/** A button under a clock: "Clock A, 1 hour on". */
export const buttonLabel = (name: string, button: "back" | "on", lang: Language): string =>
  `${clockName(name, lang)}, ${words[lang][button]}`;

/** What a clock that turns shows once turned from its start: "now 1:30". */
export const nowLook = (time: Time, lang: Language): string =>
  `${words[lang].now} ${timeText(time)}`;
