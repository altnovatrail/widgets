// The words of the panel of cycle in the interface language: the parts' labels for a screen reader
// and the log of calls — on a dial a clock by its label or its ID with the time it shows, an hour
// of it, the gap from an hour to the next, its two hands and its two buttons; on a wheel a day, a
// gap, a sheet, the peg, the buttons and a cell of the strip; on a page or a strip of dates a date,
// a column's heading and a row of weeks — and what a part shows of the state;
// the panel's name and its keys; and what it says of a tap the rules refuse.
// A clock's label, a day's name and a sheet's tag are said as the scene gives them. A language it
// lacks falls back to English.

import { type Time, timeText } from "../../kinds/cycle/dial.js";
import type { Mark } from "../../kinds/cycle/page.js";
import { colourName, type Language, thingName } from "../line/text.js";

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
    panel: "Clocks.",
    keys: "Arrows move along what a tap acts on; Enter or Space taps there.",
    tooFar: "A whole turn from the start is as far as the clock goes.",
    refused: "That tap is not allowed.",
    way: "hop shown",
    answer: "answer",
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
    panel: "Часы.",
    keys: "Стрелки ведут по тому, чего можно коснуться; Enter или пробел касается.",
    tooFar: "Дальше целого оборота от начала часы не идут.",
    refused: "Так коснуться нельзя.",
    way: "показан прыжок",
    answer: "ответ",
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

/**
 * What the panel says of a tap the rules refused, by their short code: a clock turned past a whole
 * turn from its start, the peg hopped past twenty days from its start, or off the dates a page or a
 * strip lays; any other in general words.
 */
export function refusal(reason: string, lang: Language, peg = false): string {
  if (reason === "off-page") return pageWords[lang].offPage;
  if (reason !== "too-far") return words[lang].refused;
  return peg ? wheelWords[lang].tooFar : words[lang].tooFar;
}

/** What a clock that turns shows once turned from its start: "now 1:30". */
export const nowLook = (time: Time, lang: Language): string =>
  `${words[lang].now} ${timeText(time)}`;

/** What an hour the solver's way rings says: "hop shown 2". */
export const wayLook = (hop: number, lang: Language): string => `${words[lang].way} ${hop}`;

/** What a part the solver's answer lies on says: "answer", or with the time laid on it "answer 1:30". */
export const answerLook = (time: Time | null, lang: Language): string =>
  time === null ? words[lang].answer : `${words[lang].answer} ${timeText(time)}`;

// The words of the wheel of days. A day's name and a sheet's tag are the scene's, in the lesson's
// language; the rest is the interface's.
const wheelWords = {
  en: {
    sheet: "Sheet",
    peg: "Pip's peg",
    back: "1 day back",
    on: "1 day on",
    week: "7 days on",
    day: "Day",
    forward: "on",
    backward: "back",
    chosen: "chosen",
    panel: "Days of the week.",
    tooFar: "Twenty days from the start is as far as the peg goes.",
  },
  ru: {
    sheet: "Листок",
    peg: "Колышек Пипа",
    back: "на день назад",
    on: "на день вперёд",
    week: "на 7 дней вперёд",
    day: "День",
    forward: "вперёд",
    backward: "назад",
    chosen: "выбран",
    panel: "Дни недели.",
    tooFar: "Дальше двадцати дней от начала колышек не идёт.",
  },
} as const;

/** The panel's words of a wheel that are no part's label, in a language. */
export const wheelSaid = (lang: Language) => wheelWords[lang];

/** A sheet's words: its tag, then its date where it shows one. */
const sheetWords = (sheet: { readonly tag: string; readonly date: number | null }): string[] => [
  sheet.tag,
  ...(sheet.date === null ? [] : [String(sheet.date)]),
];

/** A torn-off sheet: "Sheet today, 14". */
export const sheetLabel = (
  sheet: { readonly tag: string; readonly date: number | null },
  lang: Language,
): string => `${wheelWords[lang].sheet} ${sheetWords(sheet).join(", ")}`;

/** A day by its name, with the sheet beside it: "Saturday", "Saturday, today, 14". */
export const wheelDayLabel = (
  name: string,
  sheet: { readonly tag: string; readonly date: number | null } | undefined,
): string => [name, ...(sheet === undefined ? [] : sheetWords(sheet))].join(", ");

/** The gap from a day to the next, by the scene's names: "Saturday–Sunday". */
export const wheelGapLabel = (from: string, to: string): string => `${from}–${to}`;

/** A button under the wheel: "1 day on". */
export const wheelButtonLabel = (button: "back" | "on" | "week", lang: Language): string =>
  wheelWords[lang][button];

/** How far a day lies from the one a count starts on: "Day 3 on", "Day 2 back". */
export function countLook(count: number, on: boolean, lang: Language): string {
  const w = wheelWords[lang];
  return `${w.day} ${count} ${on ? w.forward : w.backward}`;
}

/** A cell of the strip: "Day 3 on, Monday", "Day 2 back, Friday, 9". */
export function countLabel(
  count: number,
  on: boolean,
  name: string,
  date: number | null,
  lang: Language,
): string {
  return [countLook(count, on, lang), name, ...(date === null ? [] : [String(date)])].join(", ");
}

// The words of a month's page and a strip of dates. A day's name is the scene's; a mark's picture
// and colour are named in the interface's language, as the line names its things.
const pageWords = {
  en: {
    blot: "blot",
    column: "Column",
    week: "Week",
    panel: "A month's page.",
    strip: "Dates.",
    offPage: "The peg stays on the dates.",
  },
  ru: {
    blot: "клякса",
    column: "Столбец",
    week: "Неделя",
    panel: "Страница месяца.",
    strip: "Даты.",
    offPage: "Колышек не уходит с дат.",
  },
} as const;

/** The panel's words of a page or a strip that are no part's label, in a language. */
export const pageSaid = (lang: Language) => pageWords[lang];

/** What a date shows: its number with its mark's name, "11, fish", or "blot", or "?". */
export function dateLabel(
  date: number,
  shown: { readonly blot: boolean; readonly asked: boolean; readonly mark: Mark | null },
  lang: Language,
): string {
  if (shown.blot) return pageWords[lang].blot;
  if (shown.asked) return words[lang].asked;
  const mark = shown.mark;
  if (mark === null) return String(date);
  const name = "picture" in mark ? thingName(mark, lang) : colourName(mark.color, lang);
  return `${date}, ${name}`;
}

/** A column's heading: the day's name, or where it is hidden its column and "?": "Column 5, ?". */
export const headLabel = (name: string | null, column: number, lang: Language): string =>
  name ?? `${pageWords[lang].column} ${column}, ${words[lang].asked}`;

/** A row of weeks of a page, from 1 at the top: "Week 3". */
export const weekLabel = (week: number, lang: Language): string =>
  `${pageWords[lang].week} ${week}`;
