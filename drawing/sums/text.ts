// The words of the panel of sums in the interface language: the parts' labels for a screen reader
// and the log of calls — a brick by its row from the bottom and its place, a circle by its place,
// each with what the scene gives it, its number, the "?" or empty; a line by its name and its
// circles; a sum's tag by its line and its sum; a card by its number —, what a part shows of a
// state — a card chosen, spent in a pool, a number supposed — and of a solver's showing — a
// place's step and number, a number shown, a part ringed, the answer framed, the totals darts can
// score —, the panel's name
// by its figure, what the keys do on a figure and on a target, and what the panel says of a place
// chosen and of a tap the rules refused — a card spent, every dart thrown —; a board of a target by its label or its place, its rings with their scores, its darts
// and its total, an option by its number. The row of options is named as line names it. A language it
// lacks falls back to English.

import { type Language, text } from "../line/text.js";

export { type Language, language } from "../line/text.js";

const words = {
  en: {
    brick: (row: number, place: number) => `Row ${row}, brick ${place}`,
    circle: (n: number) => `Circle ${n}`,
    circles: (ns: readonly number[]) => `circles ${ns.join(", ")}`,
    lines: {
      right: "The right side",
      bottom: "The bottom side",
      left: "The left side",
      row: "The row",
      column: "The column",
    } as Readonly<Record<string, string>>,
    sum: (n: number) => `sum ${n}`,
    card: (n: number) => `Card ${n}`,
    empty: "empty",
    chosen: "chosen",
    spent: "used",
    supposed: (n: number) => `${n}, supposed`,
    step: (n: number, number: number) => `step ${n}: ${number}`,
    shown: (number: number) => `shown ${number}`,
    ringed: "ringed",
    answer: "answer",
    totals: (rows: readonly string[]) => `totals shown: ${rows.join("; ")}`,
    panel: {
      wall: "A wall of number bricks.",
      triangle: "A magic triangle.",
      cross: "A magic cross.",
      target: "Number targets.",
    } as Readonly<Record<string, string>>,
    keys: "Arrows move among the places to fill and the cards; Enter or Space taps there, Escape lets a place go.",
    targetKeys: "Arrows move among the rings and the options; Enter or Space taps there.",
    picked: "tap a card among the options to put it there.",
    used: "That card is in a place already: choose a place first to move it there.",
    placeFirst: "Tap a place first, then a card.",
    noDart: "Every dart is thrown: undo a throw to throw it again.",
    thrown: (left: number) =>
      left === 0
        ? "a dart thrown, none left"
        : `a dart thrown, ${left} ${left === 1 ? "dart" : "darts"} left`,
    refused: "That tap is not allowed.",
    board: (name: string) => `Board ${name}`,
    ring: (n: number, score: number) => `ring ${n}: scores ${score}`,
    dart: (n: number) => `dart ${n}`,
    inRing: (n: number) => `ring ${n}`,
    toThrow: "not thrown",
    total: "total",
    option: (n: number) => `Option ${n}`,
    optionChosen: "chosen",
  },
  ru: {
    brick: (row: number, place: number) => `Ряд ${row}, кирпич ${place}`,
    circle: (n: number) => `Круг ${n}`,
    circles: (ns: readonly number[]) => `круги ${ns.join(", ")}`,
    lines: {
      right: "Правая сторона",
      bottom: "Нижняя сторона",
      left: "Левая сторона",
      row: "Горизонталь",
      column: "Вертикаль",
    } as Readonly<Record<string, string>>,
    sum: (n: number) => `сумма ${n}`,
    card: (n: number) => `Карточка ${n}`,
    empty: "пусто",
    chosen: "выбрана",
    spent: "использована",
    supposed: (n: number) => `${n}, предположение`,
    step: (n: number, number: number) => `шаг ${n}: ${number}`,
    shown: (number: number) => `показано ${number}`,
    ringed: "обведено",
    answer: "ответ",
    totals: (rows: readonly string[]) => `показаны суммы: ${rows.join("; ")}`,
    panel: {
      wall: "Стена из числовых кирпичей.",
      triangle: "Магический треугольник.",
      cross: "Магический крест.",
      target: "Числовые мишени.",
    } as Readonly<Record<string, string>>,
    keys: "Стрелки ведут по местам и карточкам; Enter или пробел касается там, Escape снимает выбор места.",
    targetKeys: "Стрелки ведут по кольцам и вариантам; Enter или пробел касается там.",
    picked: "коснитесь карточки среди вариантов, чтобы поставить её сюда.",
    used: "Эта карточка уже стоит на месте: сначала выберите место, куда её переставить.",
    placeFirst: "Сначала коснитесь места, потом карточки.",
    noDart: "Все дротики брошены: отмените бросок, чтобы бросить снова.",
    thrown: (left: number) =>
      left === 0 ? "дротик брошен, больше не осталось" : `дротик брошен, осталось ${left}`,
    refused: "Так коснуться нельзя.",
    board: (name: string) => `Мишень ${name}`,
    ring: (n: number, score: number) => `кольцо ${n}: даёт ${score}`,
    dart: (n: number) => `дротик ${n}`,
    inRing: (n: number) => `кольцо ${n}`,
    toThrow: "не брошен",
    total: "сумма",
    option: (n: number) => `Вариант ${n}`,
    optionChosen: "выбран",
  },
} as const;

export const said = (lang: Language) => words[lang];

/** The row of options, as line names it. */
export const boxLabel = (lang: Language): string => text(lang).box;

/** What a place holds as the scene gives it: its number, the "?", or empty. */
export const heldLabel = (holds: number | null | "?", lang: Language): string =>
  holds === null ? words[lang].empty : String(holds);

/** A brick, "Row 1, brick 2: 6". */
export const brickLabel = (
  row: number,
  place: number,
  holds: number | null | "?",
  lang: Language,
): string => `${words[lang].brick(row, place)}: ${heldLabel(holds, lang)}`;

/** A circle, "Circle 2: ?". */
export const circleLabel = (n: number, holds: number | null | "?", lang: Language): string =>
  `${words[lang].circle(n)}: ${heldLabel(holds, lang)}`;

/** A line's name, "The right side". */
export const lineName = (line: string, lang: Language): string => words[lang].lines[line] ?? line;

/** A line, by its name and its circles, "The right side: circles 1, 2, 3". */
export const lineLabel = (line: string, circles: readonly number[], lang: Language): string =>
  `${lineName(line, lang)}: ${words[lang].circles(circles)}`;

/** A sum's tag, by its line and its sum, "The right side: sum 11". */
export const tagLabel = (line: string, sum: number, lang: Language): string =>
  `${lineName(line, lang)}: ${words[lang].sum(sum)}`;

/** A board, by its label or, where it has none, its place among the scene's: "Board Aiko". */
export const boardLabel = (label: string | null, index: number, lang: Language): string =>
  words[lang].board(label ?? String(index));

/** A ring of a board, "Board Aiko, ring 1: scores 4". */
export const ringLabel = (board: string, ring: number, score: number, lang: Language): string =>
  `${board}, ${words[lang].ring(ring, score)}`;

/** A dart of a board, given in a ring, "Board Aiko, dart 1: ring 2", or to throw, "Board Nadia, dart 1". */
export const dartLabel = (
  board: string,
  dart: number,
  ring: number | null,
  lang: Language,
): string =>
  ring === null
    ? `${board}, ${words[lang].dart(dart)}`
    : `${board}, ${words[lang].dart(dart)}: ${words[lang].inRing(ring)}`;

/** A board's total, "Board Aiko, total". */
export const totalLabel = (board: string, lang: Language): string =>
  `${board}, ${words[lang].total}`;
