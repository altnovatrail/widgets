// The words of the panel of sums in the text language: the parts' labels for a screen reader and
// the log of calls — a brick by its row from the bottom and its place, a circle by its number or,
// on a cross of five, by where it stands, a column's cell by its row and its place value, a
// product's by its number and its place value, a number's place by its place value, a carry place
// by the column it stands over, a borrow on a difference, each with what the scene gives it, its
// number, the "?", empty, a star or a letter; a column by its place value; a line by its name and
// its circles; a sum's tag by its line and its sum; a test of a number by what it asks; a card by
// its number —, what a part shows of a state — a card chosen, spent in a pool, a number supposed —
// and of a solver's showing — a place's step and number, a number shown, a part ringed, the answer
// framed, the totals darts can score —, the panel's name by its figure, what the keys do on a
// figure and on a target, and what the panel says of a place chosen and of a tap the rules refused
// — a card spent, every dart thrown —; a board of a target by its label or its place, its rings
// with their scores, its darts and its total, an option by its number. The row of options is named
// as line names it. A language it lacks falls back to English.

import { isLetter, type Sign, STAR } from "../../kinds/sums/column.js";
import type { Holds } from "../../kinds/sums/figure.js";
import { byTurns } from "../../kinds/sums/number.js";
import { apartBy, type Division } from "../../kinds/sums/product.js";
import type { Scene } from "../../kinds/sums/scene.js";
import { type Language, text } from "../line/text.js";

export { type Language, language } from "../line/text.js";

const words = {
  en: {
    brick: (row: number, place: number) => `Row ${row}, brick ${place}`,
    circle: (n: number) => `Circle ${n}`,
    crossCircle: (name: string) => `${name} circle`,
    crossCircles: (names: string) => `${names} circles`,
    onCross: ["top", "left", "middle", "right", "bottom"],
    square: (n: number) => `Box ${n}`,
    row: (n: number) => `Row ${n}`,
    result: "Result",
    places: ["ones", "tens", "hundreds", "thousands"],
    place: (place: string) => `The ${place} place`,
    carry: (place: string) => `Carry over the ${place}`,
    borrow: (place: string) => `Borrow from the ${place}`,
    column: (place: string) => `The ${place} column`,
    star: "star",
    letter: (letter: string) => `letter ${letter}`,
    circles: (ns: readonly number[]) => `circles ${ns.join(", ")}`,
    squares: (ns: readonly number[]) => `boxes ${ns.join(", ")}`,
    gridLines: {
      row: (n: number) => `Row ${n}`,
      column: (n: number) => `Column ${n}`,
      diagonal: (n: number) =>
        n === 1 ? "The diagonal from the top left" : "The diagonal from the top right",
      star: (n: number) => `Line ${n}`,
    } as Readonly<Record<string, (n: number) => string>>,
    lines: {
      right: "The right side",
      bottom: "The bottom side",
      left: "The left side",
      row: "Row",
      column: "Column",
    } as Readonly<Record<string, string>>,
    sum: (n: number) => `sum ${n}`,
    sumWithout: (n: number, box: number) => `sum ${n} without box ${box}`,
    sumLeavingOut: (n: number, circle: string) => `sum ${n}, ${circle} left out`,
    digitSum: "The sum of the digits",
    byTurns: "Every second digit",
    factor: ["First factor", "Second factor"],
    theFactors: ["The first factor", "The second factor"],
    theResult: "The product",
    smaller: ["The first factor is the smaller", "The second factor is the smaller"],
    working: "Under the product",
    takeApart: (number: string) => `Take ${number} apart`,
    leftOver: (rest: number) => `, ${rest} left over`,
    shared: (by: number) => `Can be shared by ${by}`,
    lastShared: (last: string, by: number) => `${last} shared by ${by}`,
    holds: (yes: boolean) => (yes ? "yes" : "no"),
    card: (n: number) => `Card ${n}`,
    digit: (n: number) => `Digit ${n}`,
    digits: "The box of digits",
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
      grid: "A grid of numbers, each line with its sum.",
      equal: "A grid of numbers. The lines are equal: each has the same sum.",
      star: "A magic star.",
      equalLines: "The lines are equal: each has the same sum.",
      column: "A calculation in columns.",
      product: "Two factors and their product, with digits to find.",
      number: "A number made of digit cards.",
      given: "A number with digits to find.",
      target: "Number targets.",
    } as Readonly<Record<string, string>>,
    columnKeys:
      "Arrows move among the places to fill and the digits; Enter or Space taps there, Escape lets a place go.",
    keys: "Arrows move among the places to fill and the cards; Enter or Space taps there, Escape lets a place go.",
    targetKeys: "Arrows move among the rings and the options; Enter or Space taps there.",
    picked: "tap a card among the options to put it there.",
    pickedDigit: "tap a digit in the box to put it there.",
    pickedFilled: (n: string) =>
      `tap a card among the options to put it there, or card ${n} again to empty the place.`,
    pickedFilledDigit: (n: string) =>
      `tap a digit in the box to put it there, or digit ${n} again to empty the place.`,
    used: "That card is in a place already: choose a place first to move it there.",
    firstZero: "A number does not start with 0.",
    placeFirst: "Tap a place first, then a card.",
    placeFirstDigit: "Tap a place first, then a digit.",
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
    circle: (n: number) => `Кружок ${n}`,
    crossCircle: (name: string) => `${name} кружок`,
    crossCircles: (names: string) => `${names} кружки`,
    onCross: ["верхний", "левый", "средний", "правый", "нижний"],
    square: (n: number) => `Клетка ${n}`,
    row: (n: number) => `Строка ${n}`,
    result: "Результат",
    places: ["единицы", "десятки", "сотни", "тысячи"],
    place: (place: string) => `Место под ${place}`,
    carry: (place: string) => `Перенос над разрядом: ${place}`,
    borrow: (place: string) => `Заём из разряда: ${place}`,
    column: (place: string) => `Столбец: ${place}`,
    star: "звёздочка",
    letter: (letter: string) => `буква ${letter}`,
    circles: (ns: readonly number[]) => `кружки ${ns.join(", ")}`,
    squares: (ns: readonly number[]) => `клетки ${ns.join(", ")}`,
    gridLines: {
      row: (n: number) => `Ряд ${n}`,
      column: (n: number) => `Столбец ${n}`,
      diagonal: (n: number) =>
        n === 1 ? "Диагональ от левого верхнего угла" : "Диагональ от правого верхнего угла",
      star: (n: number) => `Линия ${n}`,
    } as Readonly<Record<string, (n: number) => string>>,
    lines: {
      right: "Правая сторона",
      bottom: "Нижняя сторона",
      left: "Левая сторона",
      row: "Ряд",
      column: "Столбец",
    } as Readonly<Record<string, string>>,
    sum: (n: number) => `сумма ${n}`,
    sumWithout: (n: number, box: number) => `сумма ${n} без клетки ${box}`,
    sumLeavingOut: (n: number, circle: string) => `сумма ${n}, ${circle} не в счёт`,
    digitSum: "Сумма цифр",
    byTurns: "Цифры через одну",
    factor: ["Первый множитель", "Второй множитель"],
    theFactors: ["Первый множитель", "Второй множитель"],
    theResult: "Произведение",
    smaller: ["Первый множитель меньше", "Второй множитель меньше"],
    working: "Под произведением",
    takeApart: (number: string) => `Разложить ${number}`,
    leftOver: (rest: number) => `, остаток ${rest}`,
    shared: (by: number) => `Делится на ${by}`,
    lastShared: (last: string, by: number) => `${last} делится на ${by}`,
    holds: (yes: boolean) => (yes ? "да" : "нет"),
    card: (n: number) => `Карточка ${n}`,
    digit: (n: number) => `Цифра ${n}`,
    digits: "Ящик цифр",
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
      grid: "Таблица чисел с суммой каждой линии.",
      equal: "Таблица чисел. Суммы линий равны.",
      star: "Магическая звезда.",
      equalLines: "Суммы линий равны.",
      column: "Пример в столбик.",
      product: "Два множителя и произведение, в которых нужно найти цифры.",
      number: "Число из карточек цифр.",
      given: "Число, в котором нужно найти цифры.",
      target: "Числовые мишени.",
    } as Readonly<Record<string, string>>,
    columnKeys:
      "Стрелки ведут по местам и цифрам; Enter или пробел нажимает там, Escape снимает выбор места.",
    keys: "Стрелки ведут по местам и карточкам; Enter или пробел нажимает там, Escape снимает выбор места.",
    targetKeys: "Стрелки ведут по кольцам и вариантам; Enter или пробел нажимает там.",
    picked: "нажми на карточку среди вариантов, чтобы поставить её сюда.",
    pickedDigit: "нажми на цифру в ящике, чтобы поставить её сюда.",
    pickedFilled: (n: string) =>
      `нажми на карточку среди вариантов, чтобы поставить её сюда, или ещё раз на карточку ${n}, чтобы освободить место.`,
    pickedFilledDigit: (n: string) =>
      `нажми на цифру в ящике, чтобы поставить её сюда, или ещё раз на цифру ${n}, чтобы освободить место.`,
    used: "Эта карточка уже стоит на месте: сначала выбери место, куда её переставить.",
    firstZero: "Число не начинается с 0.",
    placeFirst: "Сначала нажми на место, потом на карточку.",
    placeFirstDigit: "Сначала нажми на место, потом на цифру.",
    noDart: "Все дротики брошены: отмени бросок, чтобы бросить снова.",
    thrown: (left: number) =>
      left === 0 ? "дротик брошен, больше не осталось" : `дротик брошен, осталось ${left}`,
    refused: "Так нажать нельзя.",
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

/** The row of options, as line names it, or the box of digits beside a column or a number with digits given. */
export const boxLabel = (lang: Language, digits = false): string =>
  digits ? words[lang].digits : text(lang).box;

/** What a place holds as the scene gives it: its number, the "?", empty, a star or a letter. */
export function heldLabel(holds: Holds, lang: Language): string {
  if (holds === null) return words[lang].empty;
  if (holds === STAR) return words[lang].star;
  return isLetter(holds) ? words[lang].letter(holds) : String(holds);
}

/** A brick, "Row 1, brick 2: 6". */
export const brickLabel = (row: number, place: number, holds: Holds, lang: Language): string =>
  `${words[lang].brick(row, place)}: ${heldLabel(holds, lang)}`;

/** How a magic figure's places are named: by their number, or on a cross of five circles by where they stand. */
export type Named = "circles" | "boxes" | "cross";

/** A name with its first letter a capital. */
const capital = (name: string): string => name.charAt(0).toUpperCase() + name.slice(1);

/** A circle, "Circle 2: ?", on a cross of five "Left circle: ?", or a grid's box, "Box 2: ?". */
export function circleLabel(n: number, holds: Holds, lang: Language, named: Named): string {
  const w = words[lang];
  const name =
    named === "cross"
      ? w.crossCircle(capital(w.onCross[n - 1] as string))
      : (named === "boxes" ? w.square : w.circle)(n);
  return `${name}: ${heldLabel(holds, lang)}`;
}

/** A column's place value by its column from the right, the ones 1. */
const placeName = (column: number, lang: Language): string =>
  words[lang].places[column - 1] ?? String(column);

/** The names of a product's numbers by themselves, the factors' first: "The first factor". */
export const numberLabel = (factor: number | null, lang: Language): string =>
  factor === null ? words[lang].theResult : (words[lang].theFactors[factor - 1] ?? String(factor));

/** A cell of a product, by its number, the result's by its name: "First factor, tens: 7". */
export const productCellLabel = (
  row: number,
  column: number,
  holds: Holds,
  lang: Language,
): string => {
  const w = words[lang];
  return `${w.factor[row - 1] ?? w.theResult}, ${placeName(column, lang)}: ${heldLabel(holds, lang)}`;
};

/** A cell of a column, by its row from the top, the result's by its name: "Row 1, tens: 7". */
export const cellLabel = (
  row: number,
  column: number,
  result: boolean,
  holds: Holds,
  lang: Language,
): string => {
  const w = words[lang];
  return `${result ? w.result : w.row(row)}, ${placeName(column, lang)}: ${heldLabel(holds, lang)}`;
};

/**
 * A carry place, by the column it stands over: on a sum or a product what it carries, "Carry over the tens:
 * empty"; on a difference what it lends, "Borrow from the tens: 1".
 */
export const carryLabel = (column: number, sign: Sign, holds: Holds, lang: Language): string => {
  const place = placeName(column, lang);
  const said = sign === "-" ? words[lang].borrow(place) : words[lang].carry(place);
  return `${said}: ${heldLabel(holds, lang)}`;
};

/** A column, by its place value: "The ones column". */
export const columnLabel = (column: number, lang: Language): string =>
  words[lang].column(placeName(column, lang));

/** A place of a number, by its place value: "The hundreds place: empty". */
export const placeLabel = (column: number, holds: Holds, lang: Language): string =>
  `${words[lang].place(placeName(column, lang))}: ${heldLabel(holds, lang)}`;

/** A line's name, "The right side", or a grid's by its place, "Row 2", "Column 1". */
export function lineName(line: string, lang: Language): string {
  const [, of, n] = /^(row|column|diagonal|star)-(\d)$/.exec(line) ?? [];
  const named = of === undefined ? undefined : words[lang].gridLines[of];
  return named === undefined ? (words[lang].lines[line] ?? line) : named(Number(n));
}

/**
 * A line, by its name and its circles, "The right side: circles 1, 2, 3", on a cross of five by
 * where they stand, "Row: left, middle, right circles", or a grid's by its boxes, "Row 1: boxes 1,
 * 2, 3".
 */
export function lineLabel(
  line: string,
  circles: readonly number[],
  lang: Language,
  named: Named,
): string {
  const w = words[lang];
  const held =
    named === "cross"
      ? w.crossCircles(circles.map((n) => w.onCross[n - 1]).join(", "))
      : (named === "boxes" ? w.squares : w.circles)(circles);
  return `${lineName(line, lang)}: ${held}`;
}

/** A sum's tag, by its line and its sum, "The right side: sum 11". */
export const tagLabel = (line: string, sum: number, lang: Language): string =>
  `${lineName(line, lang)}: ${words[lang].sum(sum)}`;

/**
 * One of two equal lines as a supposition leaves it: "sum 30", "sum 30 without box 1", or, off a
 * grid, "sum 8, middle circle left out".
 */
export function withoutLabel(
  sum: number,
  place: number | null,
  lang: Language,
  named: Named = "boxes",
): string {
  const w = words[lang];
  if (place === null) return w.sum(sum);
  if (named === "boxes") return w.sumWithout(sum, place);
  const name = named === "cross" ? w.crossCircle(w.onCross[place - 1] as string) : w.circle(place);
  return w.sumLeavingOut(sum, name.toLowerCase());
}

/** The sum of a number's digits as laid, "5 + 3 + ?", and what it comes to once every place holds one. */
export function digitSumText(digits: readonly (number | null)[]): string {
  const terms = digits.map((digit) => digit ?? "?").join(" + ");
  if (digits.includes(null)) return terms;
  return `${terms} = ${digits.reduce<number>((all, digit) => all + (digit ?? 0), 0)}`;
}

/**
 * The digits of a number taken by turns: the first, the third and so on added, "5 + 8 = 13", the
 * others, "2", and, once every place holds one, the larger sum less the smaller, "13 − 2 = 11",
 * which is blank before.
 */
export function byTurnsTexts(
  digits: readonly (number | null)[],
): readonly [string, string, string] {
  const turns = byTurns(digits);
  const [a, b] = turns.map((turn) =>
    turn.reduce<number>((all, digit) => all + (digit ?? 0), 0),
  ) as [number, number];
  const [one, other] = turns.map((turn) =>
    turn.length === 1 ? String(turn[0] ?? "?") : digitSumText(turn),
  ) as [string, string];
  const [more, less] = a < b ? [b, a] : [a, b];
  return [one, other, digits.includes(null) ? "" : `${more} − ${less} = ${more - less}`];
}

/**
 * A test of a number, "Can be shared by 3", with its answer where one is known: "Can be shared by
 * 3: yes", or, of a test that reads the last digits alone, those digits: "538 shared by 8: no".
 */
export function testLabel(
  by: number,
  holds: boolean | undefined,
  lang: Language,
  last: string | null = null,
): string {
  const w = words[lang];
  if (holds === undefined) return w.shared(by);
  return `${last === null ? w.shared(by) : w.lastShared(last, by)}: ${w.holds(holds)}`;
}

/** Which factor of a product is told the smaller: "The first factor is the smaller". */
export const smallerLabel = (factor: number, lang: Language): string =>
  words[lang].smaller[factor - 1] ?? "";

/** A result shared by a factor: "2359 ÷ 7 = 337", or "2359 ÷ 3 = 786, 1 left over". */
export const divisionText = ({ whole, by, each, rest }: Division, lang: Language): string =>
  `${whole} ÷ ${by} = ${each}${rest === 0 ? "" : words[lang].leftOver(rest)}`;

/** One digit three times taken apart, "DDD = 3 × 37 × D", by the digit or the letter. */
export const apartText = (digit: string): string =>
  `${digit.repeat(3)} = ${[...apartBy, digit].join(" × ")}`;

/** The panel's name, by its figure: equal lines and a number with digits given are said of it too. */
export const panelLabel = (
  form: string,
  { magic, number }: Pick<Scene, "magic" | "number">,
  lang: Language,
): string => {
  const { panel } = words[lang];
  if (magic?.equal === true && form !== "grid") return `${panel[form]} ${panel.equalLines}`;
  const own = magic?.equal === true ? "equal" : number?.given === true ? "given" : form;
  return panel[own] ?? "";
};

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
