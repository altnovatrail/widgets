// The words of the pictures that take the whole panel of line, in English and in Russian: the
// buttons, the lines under a picture, the labels of its parts and why the rules refused a move. A
// number below zero is written with the minus sign, never a hyphen, in either language.
import type { AloneName } from "../../kinds/line/alone.js";
import type { Axis } from "../../kinds/line/axes.js";
import type { Language } from "./text.js";

/** A whole number as the panel writes it, its minus the sign of subtraction. */
export const whole = (n: number): string => (n < 0 ? `−${-n}` : String(n));
/** A number with its sign, as a step along a line is written. */
export const signed = (n: number): string => (n > 0 ? `+${n}` : whole(n));

/** Counts that grow one from another, in a row. */
const grows = (most: readonly number[]): string => most.join(" → ");

const en = {
  keys: "Arrows move over the picture, Enter taps.",
  zero: {
    panel: "A row of numbers through zero",
    sum: (n: number | undefined) => `Sum: ${n === undefined ? "?" : whole(n)}`,
    counted: (n: number) => `Numbers counted: ${n}`,
    less: "Back",
    more: "Next number",
    pairs: (out: boolean) => (out ? "Bring the pairs back" : "Take the pairs out"),
    sumPart: "the sum of the row",
    out: "out, with its pair it makes 0",
    nth: (n: number) => `counted as number ${n}`,
  },
  axes: {
    panel: "Steps along two lines, a quarter turn after each",
    sortPanel: "Steps to lay on two lines",
    lines: { across: "across", up: "up" } satisfies Record<Axis, string>,
    from: (n: number) => `from ${whole(n)}`,
    line: (axis: Axis) => `the steps ${axis}`,
    step: (n: number, length: number) => `step ${n}, length ${length}`,
    faces: {
      across: { on: "goes right", back: "goes left" },
      up: { on: "goes up", back: "goes down" },
    },
    notWalked: "not walked yet",
    way: "the way on the squares",
    ends: (across: number, up: number) => `ends ${whole(across)} across and ${whole(up)} up`,
    supposed: (across: number, up: number) =>
      `supposed ${whole(across)} across and ${whole(up)} up`,
    less: "Back",
    more: "Next step",
    lay: { across: "Across", up: "Up" } satisfies Record<Axis, string>,
    take: "Back",
    next: (n: number, length: number) => `Step ${n}, length ${length}: where does it go?`,
    allLaid: "Every step is laid",
  },
  stack: {
    panel: (ask: boolean) =>
      ask ? "Numbers, one of them meant" : "A strip of squares cut in a stack",
    counts: (cuts: number, pieces: number) => `Cuts: ${cuts} · Pieces: ${pieces}`,
    left: (questions: number, left: number) => `Questions: ${questions} · Numbers left: ${left}`,
    most: (most: readonly number[]) => `At most: ${grows(most)}`,
    enough: (most: readonly number[]) => `Enough for: ${grows(most)}`,
    cut: "Cut the stack",
    ask: "Ask a question",
    after: "Cut after square:",
    cutAt: (n: number) => `Cut the stack after square ${n}`,
    strip: (ask: boolean) => (ask ? "the numbers that may be meant" : "the strip"),
    countsPart: "what is counted",
    pieces: (length: number, count: number) => `${count} of length ${length}`,
  },
  beside: {
    panel: (lay: boolean) =>
      lay ? "Number cards to lay in a row" : "Number cards to join with lines",
    card: (n: number) => `card ${n}`,
    line: (a: number, b: number) => `a line from ${a} to ${b}`,
    place: (n: number) => `place ${n} of the row`,
    all: "All its lines",
    chosen: "chosen",
    lines: (n: number) => `lines: ${n}`,
    laid: "in the row",
    end: "supposed at an end",
    stuck: "fits beside one card alone, so it cannot stand inside",
    drawn: "drawn",
    empty: "empty",
  },
  refused: {
    zero: {
      "no-partner": "No number below zero makes 0 with this one.",
      "row-full": "The row goes no further here.",
      "row-given": "These numbers are given: they stay.",
    },
    axes: {
      "step-given": "The task tells which way this step goes.",
      "not-walked": "This step is not walked yet.",
      "all-walked": "Every step is walked.",
      "steps-given": "These steps are given: they stay.",
      "none-laid": "No step is laid yet.",
      "all-laid": "Every step is laid.",
    },
    stack: {
      "all-single": "Nothing is left to part.",
      "past-the-middle": "No piece is long enough to be cut there.",
    },
    beside: {
      "no-fit": "These two cannot stand beside each other.",
      "no-fit-row": "This card fits at neither end of the row.",
      "not-an-end": "Take a card from an end of the row.",
      "all-drawn": "All its lines are drawn.",
      "choose-first": "Tap a card first.",
    },
  } satisfies Record<AloneName, Record<string, string>>,
  other: "That cannot be done here.",
};

/** The words of a language, in the shape of the English ones. */
type Words<T> = T extends string
  ? string
  : T extends (...args: infer A) => infer R
    ? (...args: A) => Words<R>
    : { readonly [K in keyof T]: Words<T[K]> };

const ru: Words<typeof en> = {
  keys: "Стрелки ведут по картинке, Enter нажимает.",
  zero: {
    panel: "Ряд чисел, который проходит через ноль",
    sum: (n) => `Сумма: ${n === undefined ? "?" : whole(n)}`,
    counted: (n) => `Посчитано чисел: ${n}`,
    less: "Назад",
    more: "Следующее число",
    pairs: (out) => (out ? "Вернуть пары" : "Убрать пары"),
    sumPart: "сумма ряда",
    out: "убрано, вместе с парой это 0",
    nth: (n) => `при счёте это число ${n}`,
  },
  axes: {
    panel: "Шаги по двум линиям, после каждого — поворот",
    sortPanel: "Шаги, которые раскладывают по двум линиям",
    lines: { across: "вбок", up: "вверх" },
    from: (n) => `от ${whole(n)}`,
    line: (axis) => (axis === "across" ? "шаги вбок" : "шаги вверх и вниз"),
    step: (n, length) => `шаг ${n}, длина ${length}`,
    faces: {
      across: { on: "идёт вправо", back: "идёт влево" },
      up: { on: "идёт вверх", back: "идёт вниз" },
    },
    notWalked: "ещё не пройден",
    way: "путь на клетках",
    ends: (across, up) => `конец: вбок ${whole(across)}, вверх ${whole(up)}`,
    supposed: (across, up) => `догадка: вбок ${whole(across)}, вверх ${whole(up)}`,
    less: "Назад",
    more: "Следующий шаг",
    lay: { across: "Вбок", up: "Вверх" },
    take: "Назад",
    next: (n, length) => `Шаг ${n}, длина ${length}: куда он?`,
    allLaid: "Все шаги разложены",
  },
  stack: {
    panel: (ask) =>
      ask ? "Числа, одно из них загадано" : "Полоска из клеток, которую режут стопкой",
    counts: (cuts, pieces) => `Разрезов: ${cuts} · Кусков: ${pieces}`,
    left: (questions, left) => `Вопросов: ${questions} · Осталось чисел: ${left}`,
    most: (most) => `Не больше: ${grows(most)}`,
    enough: (most) => `Хватит на: ${grows(most)}`,
    cut: "Разрезать стопку",
    ask: "Задать вопрос",
    after: "Разрезать после клетки:",
    cutAt: (n) => `Разрезать стопку после клетки ${n}`,
    strip: (ask) => (ask ? "числа, которые могли загадать" : "полоска"),
    countsPart: "что посчитано",
    pieces: (length, count) => `длины ${length} — ${count} шт.`,
  },
  beside: {
    panel: (lay) =>
      lay ? "Карточки, которые кладут в ряд" : "Карточки, которые соединяют линиями",
    card: (n) => `карточка ${n}`,
    line: (a, b) => `линия от ${a} к ${b}`,
    place: (n) => `место ${n} в ряду`,
    all: "Все его линии",
    chosen: "выбрана",
    lines: (n) => `линий: ${n}`,
    laid: "в ряду",
    end: "догадка: стоит с краю",
    stuck: "подходит только к одной карточке, внутри стоять не может",
    drawn: "проведена",
    empty: "пусто",
  },
  refused: {
    zero: {
      "no-partner": "С этим числом ни одно отрицательное не даёт 0.",
      "row-full": "Дальше ряд здесь не идёт.",
      "row-given": "Эти числа даны, они остаются.",
    },
    axes: {
      "step-given": "Куда идёт этот шаг, сказано в задаче.",
      "not-walked": "Этот шаг ещё не пройден.",
      "all-walked": "Все шаги пройдены.",
      "steps-given": "Эти шаги даны, они остаются.",
      "none-laid": "Ни один шаг ещё не разложен.",
      "all-laid": "Все шаги разложены.",
    },
    stack: {
      "all-single": "Делить больше нечего.",
      "past-the-middle": "Ни один кусок не достаёт до этой клетки.",
    },
    beside: {
      "no-fit": "Эти две карточки рядом стоять не могут.",
      "no-fit-row": "Эта карточка не подходит ни к одному краю ряда.",
      "not-an-end": "Бери карточку с края ряда.",
      "all-drawn": "Все его линии проведены.",
      "choose-first": "Сначала нажми на карточку.",
    },
  },
  other: "Здесь так нельзя.",
};

const words = { en, ru } as const;

/** The pictures' words in a language. */
export const aloneWords = (lang: Language): Words<typeof en> => words[lang];

/** Every refusal a tap on a picture may bring, in a language. */
export const aloneRefusals = (name: AloneName, lang: Language): readonly string[] =>
  Object.values(words[lang].refused[name]);

/** Why the rules refused a move on a picture, by their reason; a card's refusal at a row's end by its own. */
export function aloneRefused(name: AloneName, reason: string, lang: Language): string {
  const said: Readonly<Record<string, string>> = words[lang].refused[name];
  return Object.hasOwn(said, reason) ? (said[reason] as string) : words[lang].other;
}
