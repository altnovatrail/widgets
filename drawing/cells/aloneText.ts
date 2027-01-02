// The words of the pictures that take the whole flat panel of cells, in English and in Russian: the
// buttons, the lines under a picture, the labels of its parts and why the rules refused a move.
// Numbers are written by the language: a point or a comma before the hundredths.
import type { AloneName } from "../../kinds/cells/alone.js";
import type { PullSide } from "../../kinds/cells/pull.js";
import type { Language } from "./text.js";

/** A sum of a picture as its line writes it, its numbers and signs the same in every language. */
export const sum = (said: string, makes: number): string => `${said} = ${makes}`;

/** A whole number of hundredths, its point a comma in Russian and no zero left at the end. */
export function hundredths(count: number, lang: Language): string {
  const rest = count % 100;
  const whole = String((count - rest) / 100);
  if (rest === 0) return whole;
  const digits = String(rest).padStart(2, "0").replace(/0$/, "");
  return `${whole}${lang === "ru" ? "," : "."}${digits}`;
}

/** So many percents, the sign apart by a space that holds the line; signed where it is a change. */
export const percents = (n: number): string => `${n}\u00a0%`;
export const signed = (n: number): string =>
  `${n > 0 ? "+" : n < 0 ? "−" : ""}${percents(Math.abs(n))}`;

const en = {
  notToScale: "Not to scale",
  strips: {
    panel: "A rectangle with strips along two of its sides, the corner between them left out",
    corner: (on: boolean) => (on ? "Corner off" : "Put the corner on"),
    strip: (off: boolean) => (off ? "Strips on" : "Strips off"),
    covers: (covers: number) => `Without the corner: ${covers}`,
    withCorner: (covers: number) => `${covers} + corner`,
    parts: {
      inside: "the rectangle inside",
      "strip-right": "the strip at the right",
      "strip-bottom": "the strip at the bottom",
      corner: "the corner",
    },
    sides: { across: "the side across", up: "the side up" },
    on: "on",
    off: "off",
    asked: "not told",
    sidesOf: (whole: string | undefined, inside: string | undefined) =>
      [
        ...(whole === undefined ? [] : [`of the whole ${whole}`]),
        ...(inside === undefined ? [] : [`of the rectangle inside ${inside}`]),
      ].join(", "),
    pair: (short: number, long: number) => `sides of ${short} and ${long}`,
    chosen: "chosen",
  },
  pinwheel: {
    panel: (inside: boolean) =>
      inside
        ? "A slanting square of four triangles round a hole"
        : "A slanting square and the four triangles round it",
    lay: (inside: boolean, laid: boolean) =>
      inside ? (laid ? "Join it" : "Cut it") : laid ? "No frame" : "Frame it",
    move: (moved: boolean) => (moved ? "Move them back" : "Move the triangles"),
    slantTold: (n: number) => `Slanting square: ${n}`,
    slant: "the slanting square",
    hole: "the hole",
    legs: {
      "leg-short": "the shorter side at the right angle",
      "leg-long": "the longer side at the right angle",
    },
    triangle: (n: number) => `triangle ${n}`,
    squares: {
      "square-short": "the square on the shorter side",
      "square-long": "the square on the longer side",
    },
    asked: "not told",
    counted: { frame: "the frame", triangles: "the triangles", slant: "the slanting square" },
    frame: (side: number) => `in a frame of side ${side}`,
  },
  pull: {
    panel: "A square of 100 with its sides pulled, over its first outline",
    covers: (said: string) => `Covers ${said} of 100`,
    rectangle: "the rectangle",
    outline: "the first square, 100",
    sides: { across: "the side across", up: "the side up" },
    pull: (side: PullSide, by: string) =>
      `Pull the side ${side === "across" ? "across" : "up"} by ${by}`,
  },
  triangles: {
    panel: "A triangle cut into small triangles, all alike",
    counts: (painted: number, bare: number) => `Painted: ${painted} · Bare: ${bare}`,
    diamonds: (laid: number) => `Diamonds: ${laid}`,
    under: (painted: number, bare: number) => `Under them: painted ${painted}, bare ${bare}`,
    faces: { up: "stands on a side", down: "hangs" },
    painted: "painted",
    covered: "under a diamond",
    between: (a: string, b: string) => `the side between ${a} and ${b}`,
    diamond: "a diamond over it",
  },
  bounce: {
    panel: "A table with a pocket in each corner and a ball that bounces off its sides",
    run: "To the side",
    unfold: "Mirror the table",
    back: "Back",
    counts: (bounces: number, squares: number) => `Bounces: ${bounces} · Squares: ${squares}`,
    ball: "the ball",
    way: "the way of the ball",
    straight: "straight over the mirrored tables",
    corners: {
      "upper-left": "the upper left corner",
      "upper-right": "the upper right corner",
      "lower-left": "the lower left corner",
      "lower-right": "the lower right corner",
    },
    start: "the ball starts here",
    ends: "the ball is in it",
    supposed: "supposed",
  },
  shots: {
    panel: (pots: boolean) =>
      pots ? "A shelf of squares for pots that do not touch" : "A board that hides a ship",
    marks: (count: number, pots: boolean) => `${pots ? "Pots" : "Shots"}: ${count}`,
    boxes: (count: number) => `Boxes: ${count}`,
    fits: (still: boolean) => (still ? "Here a ship still fits" : "No ship fits any more"),
    marked: (pots: boolean) => (pots ? "a pot" : "a shot"),
    touches: "touches another",
    inBox: (first: string) => `in the box from ${first}`,
    onShip: "a ship still fits here",
  },
  refused: {
    strips: {
      "corner-on": "The corner is on already.",
      "corner-off": "The corner is off already.",
      "no-corner": "Put the corner on first.",
      "no-sides": "Choose the sides of the whole first.",
      "not-the-whole": "These sides make another number.",
      "strips-off": "Put the strips back first.",
      "strips-on": "The strips are on already.",
      "no-rest": "A side would be 0: nothing is left inside.",
      "too-large": "That is too large to try.",
    },
    pinwheel: {
      laid: "The triangles are there already.",
      "not-laid": "Lay the triangles first.",
      moved: "They are moved already.",
      "not-moved": "They are in their places already.",
      "told-by-them": "The task tells of the triangles: they stay.",
    },
    pull: {
      "no-longer": "The side goes no further.",
      "no-shorter": "The side goes no shorter.",
    },
    triangles: {
      covered: "A diamond lies there already.",
      stays: "This diamond is the task's: it stays.",
      "not-laid": "No diamond lies there.",
      "no-paint": "Nothing is painted here.",
      "no-diamonds": "No diamonds are laid here.",
    },
    bounce: {
      "at-the-start": "The ball is at its start.",
      "in-the-corner": "The ball is in its corner already.",
      mirrored: "The way is straight now: mirror the table on, or go back.",
      "no-side-met": "Run to a side first.",
      "no-mirror": "The table stays as it is here.",
    },
    shots: {
      "no-room": "A box does not fit here.",
      "no-marks": "Boxes are laid here.",
      "no-boxes": "Squares are marked here.",
    },
  },
} as const;

/** The words of one language, as the English have them: each the same form, each its own text. */
type Words<T> = {
  readonly [K in keyof T]: T[K] extends string
    ? string
    : T[K] extends (...args: infer A) => string
      ? (...args: A) => string
      : Words<T[K]>;
};

const ru: Words<typeof en> = {
  notToScale: "Не в масштабе",
  strips: {
    panel: "Прямоугольник с полосками вдоль двух сторон, уголок между ними пустой",
    corner: (on) => (on ? "Убрать уголок" : "Добавить уголок"),
    strip: (off) => (off ? "Вернуть полоски" : "Снять полоски"),
    covers: (covers) => `Без уголка: ${covers}`,
    withCorner: (covers) => `${covers} + уголок`,
    parts: {
      inside: "прямоугольник внутри",
      "strip-right": "полоска справа",
      "strip-bottom": "полоска снизу",
      corner: "уголок",
    },
    sides: { across: "сторона поперёк", up: "сторона вверх" },
    on: "есть",
    off: "нет",
    asked: "не сказано",
    sidesOf: (whole, inside) =>
      [
        ...(whole === undefined ? [] : [`у целого ${whole}`]),
        ...(inside === undefined ? [] : [`у прямоугольника внутри ${inside}`]),
      ].join(", "),
    pair: (short, long) => `стороны ${short} и ${long}`,
    chosen: "выбрано",
  },
  pinwheel: {
    panel: (inside) =>
      inside
        ? "Косой квадрат из четырёх треугольников вокруг дырки"
        : "Косой квадрат и четыре треугольника вокруг него",
    lay: (inside, laid) =>
      inside ? (laid ? "Соединить" : "Разрезать") : laid ? "Без рамки" : "В рамку",
    move: (moved) => (moved ? "Вернуть треугольники" : "Сдвинуть треугольники"),
    slantTold: (n) => `Косой квадрат: ${n}`,
    slant: "косой квадрат",
    hole: "дырка",
    legs: {
      "leg-short": "короткая сторона у прямого угла",
      "leg-long": "длинная сторона у прямого угла",
    },
    triangle: (n) => `треугольник ${n}`,
    squares: {
      "square-short": "квадрат на короткой стороне",
      "square-long": "квадрат на длинной стороне",
    },
    asked: "не сказано",
    counted: { frame: "рамка", triangles: "треугольники", slant: "косой квадрат" },
    frame: (side) => `в рамке со стороной ${side}`,
  },
  pull: {
    panel: "Квадрат на 100, стороны которого тянут, и его первый контур",
    covers: (said) => `Накрывает ${said} из 100`,
    rectangle: "прямоугольник",
    outline: "первый квадрат, 100",
    sides: { across: "сторона поперёк", up: "сторона вверх" },
    pull: (side, by) => `Потянуть сторону ${side === "across" ? "поперёк" : "вверх"} на ${by}`,
  },
  triangles: {
    panel: "Треугольник, разрезанный на одинаковые маленькие треугольники",
    counts: (painted, bare) => `Закрашено: ${painted} · Не закрашено: ${bare}`,
    diamonds: (laid) => `Ромбов: ${laid}`,
    under: (painted, bare) => `Под ними: закрашенных ${painted}, пустых ${bare}`,
    faces: { up: "стоит на стороне", down: "висит" },
    painted: "закрашен",
    covered: "под ромбом",
    between: (a, b) => `сторона между ${a} и ${b}`,
    diamond: "на ней ромб",
  },
  bounce: {
    panel: "Стол с лузами в углах и шарик, который отскакивает от бортов",
    run: "До борта",
    unfold: "Отразить стол",
    back: "Назад",
    counts: (bounces, squares) => `Отскоков: ${bounces} · Клеток: ${squares}`,
    ball: "шарик",
    way: "путь шарика",
    straight: "прямой, через отражённые столы",
    corners: {
      "upper-left": "левый верхний угол",
      "upper-right": "правый верхний угол",
      "lower-left": "левый нижний угол",
      "lower-right": "правый нижний угол",
    },
    start: "отсюда шарик выходит",
    ends: "шарик в нём",
    supposed: "предположение",
  },
  shots: {
    panel: (pots) =>
      pots
        ? "Полка из клеток для горшков, которые не касаются"
        : "Поле, на котором спрятан корабль",
    marks: (count, pots) => `${pots ? "Горшков" : "Выстрелов"}: ${count}`,
    boxes: (count) => `Рамок: ${count}`,
    fits: (still) => (still ? "Здесь корабль ещё поместится" : "Кораблю больше негде поместиться"),
    marked: (pots) => (pots ? "горшок" : "выстрел"),
    touches: "касается другого",
    inBox: (first) => `в рамке от ${first}`,
    onShip: "здесь корабль ещё поместится",
  },
  refused: {
    strips: {
      "corner-on": "Уголок уже на месте.",
      "corner-off": "Уголка и так нет.",
      "no-corner": "Сначала добавь уголок.",
      "no-sides": "Сначала выбери стороны целого.",
      "not-the-whole": "Эти стороны дают другое число.",
      "strips-off": "Сначала верни полоски.",
      "strips-on": "Полоски уже на месте.",
      "no-rest": "Сторона станет 0: внутри ничего не останется.",
      "too-large": "Это слишком много.",
    },
    pinwheel: {
      laid: "Треугольники уже на месте.",
      "not-laid": "Сначала положи треугольники.",
      moved: "Они уже сдвинуты.",
      "not-moved": "Они и так на своих местах.",
      "told-by-them": "О треугольниках сказано в задаче: они остаются.",
    },
    pull: {
      "no-longer": "Дальше сторона не тянется.",
      "no-shorter": "Короче сторона не станет.",
    },
    triangles: {
      covered: "Там уже лежит ромб.",
      stays: "Этот ромб из задачи: он остаётся.",
      "not-laid": "Там нет ромба.",
      "no-paint": "Здесь ничего не красят.",
      "no-diamonds": "Здесь не кладут ромбы.",
    },
    bounce: {
      "at-the-start": "Шарик на старте.",
      "in-the-corner": "Шарик уже в углу.",
      mirrored: "Путь теперь прямой: отражай стол дальше или вернись назад.",
      "no-side-met": "Сначала дойди до борта.",
      "no-mirror": "Здесь стол не отражают.",
    },
    shots: {
      "no-room": "Рамка здесь не поместится.",
      "no-marks": "Здесь кладут рамки.",
      "no-boxes": "Здесь отмечают клетки.",
    },
  },
};

export type AloneWords = Words<typeof en>;
export const aloneWords = (lang: Language): AloneWords => (lang === "ru" ? ru : en);

/** What a text says in each language, for a button as wide as the longest of all it may say. */
export const inEach = (said: (w: AloneWords) => readonly string[]): readonly string[] =>
  [en as AloneWords, ru].flatMap(said);

/** Why the rules refused a move of such a picture, or undefined where they have no words of its own. */
export function aloneRefusal(
  operation: string | undefined,
  reason: string,
  lang: Language,
): string | undefined {
  const own = aloneWords(lang).refused as Readonly<
    Record<string, Readonly<Record<string, string>> | undefined>
  >;
  return operation === undefined ? undefined : own[operation]?.[reason];
}

/** Every refusal of a picture, whose room the line under the panel keeps. */
export const aloneRefusals = (name: AloneName, lang: Language): readonly string[] =>
  Object.values(aloneWords(lang).refused[name]);
