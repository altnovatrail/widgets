// The words of the pictures of sums that take the whole panel, in English and in Russian: the lines
// written on a picture, its buttons, the labels of its parts and why a tap was refused.
import { type Language, said } from "./text.js";

const en = {
  keys: "Arrows move over the picture, Enter taps.",
  tray: "the cards",
  card: (n: number) => `card ${n}`,
  empty: "empty",
  chosen: "chosen",
  given: "given",
  supposed: (n: number) => `${n}, supposed`,
  spent: "in its place",
  refused: {
    "place-first": "Tap a place first, then a card.",
    "first-zero": "A number does not begin with 0.",
    "number-first": "Tap a cell with a number first.",
    "not-a-frame-away": "The frame does not swap these two cells.",
    "no-further": "The frame is at the end of the row.",
    given: "This number is given.",
  } as Readonly<Record<string, string>>,
  weights: {
    panel: "Numbers written with letters",
    letter: (l: string) => `the digit ${l}`,
    worth: (l: string) => `what 1 in ${l} is worth`,
    number: (n: number) => `number ${n}`,
    sum: "the sum",
    soFar: (n: number) => `So far: ${n}`,
    makes: (n: number) => `makes ${n}`,
    times: (n: number) => `counts ${n} times`,
  },
  window: {
    panel: (ring: boolean): string =>
      ring ? "Cells in a ring and a frame" : "Cells in a row and a frame",
    each: (frame: number, sum: number) => `Every ${frame} in a row add up to ${sum}`,
    product: (frame: number, product: number) => `Every ${frame} in a row multiply to ${product}`,
    same: (frame: number) => `Every ${frame} in a row add up to the same`,
    total: (n: number) => `All the cells together: ${n}`,
    cell: (n: number) => `cell ${n}`,
    frame: "the frame",
    holds: (from: string) => `holds cells ${from}`,
    left: "just left the frame",
    came: "just came into the frame",
    back: "Back",
    on: "Move the frame",
  },
  tally: {
    panel: "Sums of hidden numbers",
    sum: (n: number, of: string) => `sum ${n}, of ${of}`,
    place: (n: number) => `number ${n}`,
    counted: "counted",
    untold: "not told",
    marks: (n: number) => `marks: ${n}`,
    total: "the sums together",
    all: (n: number) => `All the sums together: ${n}`,
    soFar: (n: number) => `Together so far: ${n}`,
    can: "Possible",
    never: "Never",
  },
};

export type PictureWords = typeof en;

const ru: PictureWords = {
  keys: "Стрелки ведут по рисунку, Enter нажимает.",
  tray: "карточки",
  card: (n) => `карточка ${n}`,
  empty: "пусто",
  chosen: "выбрано",
  given: "дано",
  supposed: (n) => `${n}, предположение`,
  spent: "на своём месте",
  refused: {
    "place-first": "Сначала нажми на место, потом на карточку.",
    "first-zero": "Число не начинается с 0.",
    "number-first": "Сначала нажми на клетку с числом.",
    "not-a-frame-away": "Рамка не меняет эти две клетки.",
    "no-further": "Рамка стоит в конце ряда.",
    given: "Это число дано.",
  },
  weights: {
    panel: "Числа, записанные буквами",
    letter: (l) => `цифра ${l}`,
    worth: (l) => `сколько даёт единица в ${l}`,
    number: (n) => `число ${n}`,
    sum: "сумма",
    soFar: (n) => `Пока вместе: ${n}`,
    makes: (n) => `даёт ${n}`,
    times: (n) => `считается ${n} раз`,
  },
  window: {
    panel: (ring) => (ring ? "Клетки по кругу и рамка" : "Клетки в ряд и рамка"),
    each: (frame, sum) => `Сумма любых ${frame} подряд: ${sum}`,
    product: (frame, product) => `Произведение любых ${frame} подряд: ${product}`,
    same: (frame) => `Сумма любых ${frame} подряд одна и та же`,
    total: (n) => `Сумма всех клеток: ${n}`,
    cell: (n) => `клетка ${n}`,
    frame: "рамка",
    holds: (from) => `держит клетки ${from}`,
    left: "только что вышла из рамки",
    came: "только что вошла в рамку",
    back: "Назад",
    on: "Сдвинуть рамку",
  },
  tally: {
    panel: "Суммы скрытых чисел",
    sum: (n, of) => `сумма ${n}, из чисел ${of}`,
    place: (n) => `число ${n}`,
    counted: "посчитана",
    untold: "не сказана",
    marks: (n) => `отметок: ${n}`,
    total: "все суммы вместе",
    all: (n) => `Все суммы вместе: ${n}`,
    soFar: (n) => `Пока вместе: ${n}`,
    can: "Возможно",
    never: "Никогда",
  },
};

const words = { en, ru } as const;

export const aloneWords = (lang: Language): PictureWords => words[lang];

/** Why a tap was refused. */
export const aloneRefused = (reason: string, lang: Language): string =>
  aloneWords(lang).refused[reason] ?? said(lang).refused;

/** Every word a tap on a picture may bring to the line under the panel. */
export const aloneRefusals = (lang: Language): readonly string[] => [
  ...Object.values(aloneWords(lang).refused),
  said(lang).refused,
];
