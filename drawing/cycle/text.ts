// The words of the panel of cycle in the text language: the parts' labels for a screen reader
// and the log of calls — on a dial a clock by its label or its ID with the time it shows, an hour
// of it, the gap from an hour to the next, its two hands and its two buttons; on a wheel a day, a
// gap, a sheet, the peg, the buttons and a cell of the strip; on a page or a strip of dates a date,
// a column's heading and a row of weeks; of two clocks that part each clock, its hands, a line of
// their table and the buttons; of a ring its places, the strip of the jumps and the buttons — and
// what a part shows of the state;
// the panel's name and its keys; and what it says of a tap the rules refuse.
// A clock's label, a day's name and a sheet's tag are said as the scene gives them. A language it
// lacks falls back to English.

import { divideWithRemainder } from "../../cores/arith.js";
import {
  type HopMinutes,
  hourMinutes,
  maxTurn,
  type Time,
  timeText,
} from "../../kinds/cycle/dial.js";
import type { DriftClock } from "../../kinds/cycle/drift.js";
import type { Mark } from "../../kinds/cycle/page.js";
import type { RingMove } from "../../kinds/cycle/ringPlay.js";
import type { RingScene } from "../../kinds/cycle/ringScene.js";
import { monthHops, nearHops, type Unit, weekDays } from "../../kinds/cycle/wheel.js";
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
    backFive: "5 minutes back",
    onFive: "5 minutes on",
    now: "now",
    off: "doesn’t fit",
    chosen: "chosen",
    panel: "Clocks.",
    keys: "Arrows move along what a tap acts on; Enter or Space taps there.",
    wholeTurn: "A whole turn from the start is as far as the clock goes.",
    hour: "h",
    earlier: "back",
    later: "on",
    wholeHour: "That is a whole hour in fives: for an hour there is «1 h».",
    minutes: "minutes",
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
    backFive: "на 5 минут назад",
    onFive: "на 5 минут вперёд",
    now: "сейчас",
    off: "не сходится",
    chosen: "выбраны",
    panel: "Часы.",
    keys: "Стрелки ведут по тому, на что можно нажать; Enter или пробел нажимает.",
    wholeTurn: "Дальше целого оборота от начала часы не идут.",
    hour: "ч",
    earlier: "назад",
    later: "вперёд",
    wholeHour: "Это целый час по пять минут: для часа есть «1 ч».",
    minutes: "минут",
    refused: "Так нажать нельзя.",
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

/** A button under a clock: "Clock A, 1 hour on", "Clock A, 5 minutes on". */
export const buttonLabel = (
  name: string,
  button: "back" | "on",
  hop: HopMinutes,
  lang: Language,
): string => {
  const w = words[lang];
  const five = button === "back" ? w.backFive : w.onFive;
  return `${clockName(name, lang)}, ${hop === hourMinutes ? w[button] : five}`;
};

/** A count of whole hours as a clock that turns by both hops writes it: "2 h". */
export const hoursCount = (hours: number, lang: Language): string => `${hours} ${words[lang].hour}`;

/** What a button of the hour writes beside one of five minutes: "◀ 1 h", "1 h ▶". */
export const hourButtonFace = (button: "back" | "on", lang: Language): string =>
  button === "back" ? `◀ ${hoursCount(1, lang)}` : `${hoursCount(1, lang)} ▶`;

/** The whole hours gone from a start, on above 0 and back below: "2 h back". */
export const hoursLook = (hours: number, lang: Language): string =>
  `${hoursCount(Math.abs(hours), lang)} ${words[lang][hours < 0 ? "earlier" : "later"]}`;

/** The hours a clock goes from its start, in Russian as «дальше» takes them, from one to eleven. */
const HOURS_RU = [
  "одного часа",
  "двух часов",
  "трёх часов",
  "четырёх часов",
  "пяти часов",
  "шести часов",
  "семи часов",
  "восьми часов",
  "девяти часов",
  "десяти часов",
  "одиннадцати часов",
] as const;

/** That a clock goes no further than so many hours from its start, a whole turn by its name. */
function clockTooFar(hours: number, lang: Language): string {
  if (hours >= maxTurn) return words[lang].wholeTurn;
  return lang === "ru"
    ? `Дальше ${HOURS_RU[hours - 1]} от начала часы не идут.`
    : `The clock goes no further than ${hours} hour${hours === 1 ? "" : "s"} from its start.`;
}

/**
 * How far a scene lets what hops go from its start: a clock the hours, or, by five minutes beside
 * a hop of an hour, the hops of one hour; the peg the days or the months; the token of a ring the
 * jumps, or the times taken it counts.
 */
export type Reach =
  | { readonly hours: number }
  | { readonly fives: number }
  | { readonly days: number }
  | { readonly months: number }
  | { readonly jumps: number }
  | { readonly taken: number };

/**
 * What the panel says of a tap the rules refused, by their short code: a clock turned further from
 * its start than its scene lets it, or the peg hopped further, by the reach given; the peg hopped
 * off the dates a page or a strip lays; two clocks turned back past the time they were set at; a
 * ring's token past its jumps or its count, or before the digits came round, and a digit past; any
 * other in general words.
 */
export function refusal(reason: string, lang: Language, reach?: Reach): string {
  if (reason === "off-page") return pageWords[lang].offPage;
  if (reason === "before-start") return driftWords[lang].before;
  if (reason === "closed") return ringWords[lang].closed;
  if (reason === "not-closed") return ringWords[lang].notClosed;
  if (reason !== "too-far" || reach === undefined) return words[lang].refused;
  if ("hours" in reach) return clockTooFar(reach.hours, lang);
  if ("fives" in reach) return words[lang].wholeHour;
  if ("months" in reach) return monthWords[lang].tooFar;
  if ("jumps" in reach) return ringWords[lang].noJumps;
  if ("taken" in reach) return ringWords[lang].past(reach.taken);
  const w = wheelWords[lang];
  if (reach.days > monthHops) return w.tooFarYear;
  return reach.days > nearHops ? w.tooFarMonth : w.tooFar;
}

/** What a clock that turns shows once turned from its start: "now 1:30". */
export const nowLook = (time: Time, lang: Language): string =>
  `${words[lang].now} ${timeText(time)}`;

/** What a number the solver's way rings says: "hop shown 2", or by the minutes "hop shown 10 minutes". */
export const wayLook = (hop: number, lang: Language, each: HopMinutes = hourMinutes): string =>
  [words[lang].way, hop, ...(each === hourMinutes ? [] : [words[lang].minutes])].join(" ");

/** What the whole hours of the solver's way say on their clock: "hop shown 2 h back". */
export const wayHoursLook = (hours: number, lang: Language): string =>
  `${words[lang].way} ${hoursLook(hours, lang)}`;

/** What a part the solver's answer lies on says: "answer", or with the time laid on it "answer 1:30". */
export const answerLook = (time: Time | null, lang: Language): string =>
  time === null ? words[lang].answer : `${words[lang].answer} ${timeText(time)}`;

// The words of the wheel of days. A day's name and a sheet's tag are the scene's, in the lesson's
// language; the rest is the interface's.
const wheelWords = {
  en: {
    sheet: "Sheet",
    peg: "Peg",
    back: "1 day back",
    on: "1 day on",
    week: "7 days on",
    day: "Day",
    forward: "on",
    backward: "back",
    chosen: "chosen",
    panel: "Days of the week.",
    tooFar: "Twenty days from the start is as far as the peg goes.",
    tooFarMonth: "No further than 31 days from the start.",
    tooFarYear: "No further than 365 days from the start.",
    weeks: "Week",
    allWeeks: "Weeks:",
    mark: "Mark",
  },
  ru: {
    sheet: "Листок",
    peg: "Прищепка",
    back: "на день назад",
    on: "на день вперёд",
    week: "на 7 дней вперёд",
    day: "День",
    forward: "вперёд",
    backward: "назад",
    chosen: "выбран",
    panel: "Дни недели.",
    tooFar: "Дальше двадцати дней от начала прищепка не идёт.",
    tooFarMonth: "Дальше 31 дня от начала нельзя.",
    tooFarYear: "Дальше 365 дней от начала нельзя.",
    weeks: "Неделя",
    allWeeks: "Недель:",
    mark: "Метка",
  },
} as const;

/** Where a wheel of the months says other words: its name, its buttons, a count, its refusal. */
const monthWords = {
  en: {
    back: "1 month back",
    on: "1 month on",
    day: "Month",
    panel: "Months of the year.",
    tooFar: "Twenty months from the start is as far as the peg goes.",
  },
  ru: {
    back: "на месяц назад",
    on: "на месяц вперёд",
    day: "Месяц",
    panel: "Месяцы года.",
    tooFar: "Дальше двадцати месяцев от начала прищепка не идёт.",
  },
} as const;

/** The name of the panel of a wheel, of the days or of the months. */
export const wheelPanel = (lang: Language, unit: Unit): string =>
  (unit === "month" ? monthWords : wheelWords)[lang].panel;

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

/** A mark of a date reached: "Mark 5 April". */
export const markLabel = (tag: string, lang: Language): string => `${wheelWords[lang].mark} ${tag}`;

/**
 * A day by its name, with the sheet beside it: "Saturday", "Saturday, today, 14"; a month whose
 * sheet's tag is its own name says it once, "October, 15".
 */
export const wheelDayLabel = (
  name: string,
  sheet: { readonly tag: string; readonly date: number | null } | undefined,
): string =>
  [name, ...(sheet === undefined ? [] : sheetWords(sheet).filter((word) => word !== name))].join(
    ", ",
  );

/** The gap from a day to the next, by the scene's names: "Saturday–Sunday". */
export const wheelGapLabel = (from: string, to: string): string => `${from}–${to}`;

/** A button under the wheel: "1 day on", "1 month on". */
export const wheelButtonLabel = (
  button: "back" | "on" | "week",
  lang: Language,
  unit: Unit = "day",
): string =>
  unit === "month" && button !== "week" ? monthWords[lang][button] : wheelWords[lang][button];

/** How far a day lies from the one a count starts on: "Day 3 on", "Day 2 back". */
export function countLook(count: number, on: boolean, lang: Language, unit: Unit = "day"): string {
  const w = wheelWords[lang];
  const { day } = unit === "month" ? monthWords[lang] : w;
  return `${day} ${count} ${on ? w.forward : w.backward}`;
}

/**
 * A cell of the strip: "Day 3 on, Monday", "Day 2 back, Friday, 9"; a cell that stands for a whole
 * week by the week too: "Week 2, day 14 on, Friday"; one that stands for all of them by how many
 * they are: "Weeks: 8, day 56 on, Friday".
 */
export function countLabel(
  count: number,
  on: boolean,
  name: string,
  date: number | null,
  lang: Language,
  { week = false, unit = "day" }: { readonly week?: boolean | "all"; readonly unit?: Unit } = {},
): string {
  const day = countLook(count, on, lang, unit);
  const w = wheelWords[lang];
  const weeks = week === "all" ? w.allWeeks : w.weeks;
  const said = week === false ? day : `${weeks} ${count / weekDays}, ${day.toLowerCase()}`;
  return [said, name, ...(date === null ? [] : [String(date)])].join(", ");
}

// The words of a month's page and a strip of dates. A day's name is the scene's; a mark's picture
// and colour are named in the text language, as the line names its things.
const pageWords = {
  en: {
    blot: "blot",
    column: "Column",
    week: "Week",
    panel: "A month's page.",
    strip: "Dates.",
    offPage: "The peg stays on the dates.",
    first: "the 1st",
  },
  ru: {
    blot: "клякса",
    column: "Столбец",
    week: "Неделя",
    panel: "Страница месяца.",
    strip: "Даты.",
    offPage: "Прищепка не уходит с дат.",
    first: "1-е число",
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

// The words of two clocks that part. The heads of their table are short, for a phone's columns.
const driftWords = {
  en: {
    right: "Right clock",
    wrong: "Wrong clock",
    first: "1st clock",
    second: "2nd clock",
    heads: {
      hours: "h",
      right: "Right",
      wrong: "Wrong",
      first: "1st",
      second: "2nd",
      apart: "Apart",
      // Beside two wrong clocks the right time is a column of five, with less room for its word.
      told: "Right",
    },
    start: "At the start",
    after: "After",
    panel: "Two clocks and a table.",
    before: "Both clocks were set at the start: they go no further back.",
  },
  ru: {
    right: "Верные",
    wrong: "Неверные",
    first: "1-е часы",
    second: "2-е часы",
    heads: {
      hours: "ч",
      right: "Верные",
      wrong: "Неверные",
      first: "1-е",
      second: "2-е",
      apart: "Между",
      told: "Верно",
    },
    start: "В начале",
    after: "Через",
    panel: "Двое часов и таблица.",
    before: "Раньше начала часы не идут.",
  },
} as const;

/** The panel's words of two clocks that part that are no part's label, in a language. */
export const driftSaid = (lang: Language) => driftWords[lang];

/** One of the two clocks: "Right clock", «Верные часы», "2nd clock". */
export const driftName = (clock: DriftClock, lang: Language): string => {
  const name = driftWords[lang][clock];
  return lang === "ru" && (clock === "right" || clock === "wrong") ? `${name} часы` : name;
};

/** How far apart two wrong clocks are: "42 minutes apart", «между ними 42 минуты». */
export const apartLook = (minutes: number, lang: Language): string =>
  lang === "ru"
    ? `между ними ${minutes} ${ofCount(minutes, ["минута", "минуты", "минут"])}`
    : `${minutes} minute${minutes === 1 ? "" : "s"} apart`;

/** The form of a Russian word after a count: of one, of two to four, of any other. */
function ofCount(count: number, [one, few, many]: readonly [string, string, string]): string {
  const { quotient: tens, remainder: ones } = divideWithRemainder(count, 10);
  if (divideWithRemainder(tens, 10).remainder === 1) return many;
  if (ones === 1) return one;
  return ones >= 2 && ones <= 4 ? few : many;
}

/** A hand of one of the two: "Wrong clock, long hand". */
export const driftHandLabel = (clock: DriftClock, hand: "short" | "long", lang: Language): string =>
  `${driftName(clock, lang)}, ${words[lang][hand]}`;

/** A button that hops both: "1 hour on". */
export const driftButtonLabel = (button: "back" | "on", lang: Language): string =>
  words[lang][button];

/** A line of the table, by the hours gone: "At the start", "After 3 h". */
export const lineLabel = (hours: number, lang: Language): string =>
  hours === 0 ? driftWords[lang].start : `${driftWords[lang].after} ${hoursCount(hours, lang)}`;

// The words of a ring of places. A place of rests is said by what is left over there.
const ringWords = {
  en: {
    rests: "A ring of what is left over.",
    digits: "A ring of last digits.",
    left: (left: number) => `${left} left over`,
    place: (place: number) => `Place ${place}`,
    jumps: "Jumps",
    jumped: (by: number, to: number) => `+${by} to ${to}`,
    now: "the count stops here",
    of: (taken: number) => `of ${taken}`,
    counted: (count: number, taken: number) => `${count} of ${taken}`,
    rounds: "Rounds",
    closed: "The first digit has come again: the ring is closed.",
    notClosed: "Write the last digits first, until the first one comes again.",
    noJumps: "There is no room for one more jump.",
    past: (taken: number) => `That goes past ${taken}.`,
    jumpOn: (by: number) => `Jump on ${by}`,
    times: (times: number) => `Times ${times}: the next last digit`,
    onePlace: "1 place on",
    roundsOn: (rounds: number) => `${rounds} whole round${rounds === 1 ? "" : "s"} on`,
  },
  ru: {
    rests: "Круг остатков.",
    digits: "Круг последних цифр.",
    left: (left: number) => `остаток ${left}`,
    place: (place: number) => `Место ${place}`,
    jumps: "Прыжки",
    jumped: (by: number, to: number) => `+${by} на ${to}`,
    now: "счёт стоит здесь",
    of: (taken: number) => `из ${taken}`,
    counted: (count: number, taken: number) => `${count} из ${taken}`,
    rounds: "Круги",
    closed: "Первая цифра повторилась: круг замкнут.",
    notClosed: "Сначала пиши последние цифры, пока первая не повторится.",
    noJumps: "Для ещё одного прыжка места нет.",
    past: (taken: number) => `Это больше, чем ${taken}.`,
    jumpOn: (by: number) => `Прыжок на ${by}`,
    times: (times: number) => `Умножить на ${times}: следующая последняя цифра`,
    onePlace: "на 1 место вперёд",
    roundsOn: (rounds: number) =>
      `на ${rounds} ${rounds === 1 ? "целый круг" : "целых кругов"} вперёд`,
  },
} as const;

/** The panel's words of a ring, in a language. */
export const ringSaid = (lang: Language) => ringWords[lang];

/** What the rules may say of a tap on a ring's buttons, for the room of the line they stand in. */
export function ringRefusals(scene: RingScene, lang: Language): readonly string[] {
  const w = ringWords[lang];
  if (scene.mode === "rests") return scene.jump === null ? [] : [w.noJumps];
  return [
    ...(scene.writes ? [w.closed] : []),
    ...(scene.writes && scene.counts ? [w.notClosed] : []),
    ...(scene.counts ? [w.past(scene.ring.taken ?? 0)] : []),
  ];
}

/** A button of a ring by its move: "Jump on 7", "10 whole rounds on". */
export function ringButtonLabel(move: RingMove, scene: RingScene, lang: Language): string {
  const w = ringWords[lang];
  if ("times" in move) return w.times(scene.mode === "digits" ? scene.ring.times : 0);
  if (!("jump" in move)) return "";
  if ("rounds" in move.jump) return w.roundsOn(move.jump.rounds);
  return scene.mode === "rests" ? w.jumpOn(move.jump.by) : w.onePlace;
}
