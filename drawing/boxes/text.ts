// The words of the panel of boxes in the text language: the panel's name and what its keys
// do; the parts' labels for a screen reader and the log of calls — the bag by its look, "jar of
// balls", so that it is never taken for a box on the table, and what the goal wants of it, a
// colour's row and each of its balls,
// a colour's box on the table and each of its slots, the button by the scene's words, an option by
// its label — and what a part shows of a state: the balls still in the bag and in a row, a ball
// taken, a box's balls, a slot empty or filled, the bag empty under the button, the option chosen;
// and what the solver's showings say of a part: a ball the bag would still give, a ball's number in
// the unluckiest handful, a part of the answer ringed.
// A colour agrees in Russian with the noun it names. A language it lacks falls back to English.

import {
  type BallName,
  type Color,
  type Hand,
  type Look,
  namedBall,
  type Want,
} from "../../kinds/boxes/scene.js";
import { colourName, gearColour, type Language } from "../line/text.js";

import type { UnitsMove } from "./unitsShown.js";

export { type Language, language } from "../line/text.js";

const words = {
  en: {
    panel: "A bag of balls and a box for each colour.",
    spread: "Things and the boxes they are shared out among.",
    heaps: "Boxes with things, from the emptiest to the fullest.",
    keys: "Arrows move along what a tap acts on; Enter or Space taps there.",
    looks: { jar: "jar of balls", box: "box of balls", basket: "basket of balls" } satisfies Record<
      Look,
      string
    >,
    taken: "taken",
    empty: "empty",
    filled: "filled",
    chosen: "chosen",
    noBalls: "no balls left",
    comes: "would come",
    number: "number",
    answer: "answer",
    hand: "things left",
    line: "things laid",
    inAll: "In all",
    alike: "as many as beside it",
    notNow: "not now",
    asked: (n: number) => `would hold ${n}`,
    refused: {
      "none-left": "No things left.",
      "not-enough": "Not enough left for every box.",
      empty: "The box has fewer things.",
      order: "Fewer on the left, more on the right.",
    },
  },
  ru: {
    panel: "Мешок с шарами и коробка для каждого цвета.",
    spread: "Вещи и ящики, по которым их раскладывают.",
    heaps: "Ящики с вещами, от самого пустого к самому полному.",
    keys: "Стрелки ведут по тому, на что можно нажать; Enter или пробел нажимает.",
    looks: {
      jar: "банка с шарами",
      box: "коробка с шарами",
      basket: "корзина с шарами",
    } satisfies Record<Look, string>,
    taken: "вынут",
    empty: "пусто",
    filled: "занято",
    chosen: "выбран",
    noBalls: "шаров не осталось",
    comes: "придёт",
    number: "номер",
    answer: "ответ",
    hand: "оставшиеся вещи",
    line: "разложенные вещи",
    inAll: "Всего",
    alike: "столько же, сколько рядом",
    notNow: "сейчас нельзя",
    asked: (n: number) => `должно стать ${n}`,
    refused: {
      "none-left": "Все вещи уже разложены.",
      "not-enough": "На все ящики уже не хватит.",
      empty: "В ящике столько нет.",
      order: "Слева — меньше, справа — больше.",
    },
  },
} as const;

/** The panel's words that are no part's label, in a language. */
export const said = (lang: Language) => words[lang];

/** The three colours the kind adds, in Russian masculine and feminine. */
const added: Readonly<
  Record<"brown" | "black" | "gray", Record<Language, readonly [string, string]>>
> = {
  brown: { en: ["brown", "brown"], ru: ["коричневый", "коричневая"] },
  black: { en: ["black", "black"], ru: ["чёрный", "чёрная"] },
  gray: { en: ["gray", "gray"], ru: ["серый", "серая"] },
};

/** A hand in English, and in Russian masculine and feminine, and the letter of its balls. */
const handWords: Readonly<Record<Hand, Record<Language, readonly [string, string]>>> = {
  left: { en: ["left", "left"], ru: ["левый", "левая"] },
  right: { en: ["right", "right"], ru: ["правый", "правая"] },
};

/** The letter on a left or a right ball: "L" and "R", «Л» and «П». */
export const handLetter = (hand: Hand, lang: Language): string =>
  handWords[hand][lang][0].charAt(0).toUpperCase();

/**
 * A colour, with its hand after it of left or right balls, agreeing with a masculine noun, «красный
 * шар», «чёрный левый шар», or a feminine one, «красная коробка».
 */
function colour(ball: BallName, lang: Language, feminine: boolean): string {
  const { color, hand } = namedBall(ball);
  const form = feminine ? 1 : 0;
  let said: string;
  if (color === "brown" || color === "black" || color === "gray") said = added[color][lang][form];
  else said = feminine ? gearColour(color, lang) : colourName(color, lang);
  return hand === undefined ? said : `${said} ${handWords[hand][lang][form]}`;
}

/** A count of balls with its noun: "1 ball", "4 balls", "шаров: 4". */
export const ballsSaid = (count: number, lang: Language): string =>
  lang === "ru" ? `шаров: ${count}` : `${count} ${count === 1 ? "ball" : "balls"}`;

/** A colour of so many, in Russian in the genitive plural: «красных 2». */
const many: Readonly<Record<Color, string>> = {
  red: "красных",
  orange: "оранжевых",
  yellow: "жёлтых",
  green: "зелёных",
  blue: "синих",
  purple: "фиолетовых",
  pink: "розовых",
  white: "белых",
  brown: "коричневых",
  black: "чёрных",
  gray: "серых",
};

/**
 * What the goal wants of the bag, every part of it, in the scene's words: "wanted: 2 red and 3
 * blue", «нужно: красных 2 и синих 3»; k of any one colour "wanted: 2 of one colour"; a pair "wanted:
 * a left and a right of one colour".
 */
export function wantSaid(want: Want, lang: Language): string {
  const ru = lang === "ru";
  if ("pair" in want) {
    if (want.pair === null) {
      return ru ? "нужно: левый и правый одного цвета" : "wanted: a left and a right of one colour";
    }
    const said = colour(want.pair, lang, false);
    return ru ? `нужно: ${said} левый и правый` : `wanted: a left and a right ${said}`;
  }
  if (!("all" in want) && want.of === null) {
    return ru ? `нужно: одного цвета ${want.k}` : `wanted: ${want.k} of one colour`;
  }
  const parts = "all" in want ? want.all : [{ k: want.k, of: want.of as Color }];
  const said = parts.map(({ k, of }) => (ru ? `${many[of]} ${k}` : `${k} ${of}`));
  const last = said.at(-1) as string;
  const list =
    said.length < 2 ? last : `${said.slice(0, -1).join(", ")} ${ru ? "и" : "and"} ${last}`;
  return `${ru ? "нужно" : "wanted"}: ${list}`;
}

/** A colour's row in the bag: "red row", «красный ряд». */
export const rowLabel = (ball: BallName, lang: Language): string =>
  lang === "ru" ? `${colour(ball, lang, false)} ряд` : `${colour(ball, lang, false)} row`;

/** A ball of a row by its colour: "red ball", «красный шар». */
export const ballLabel = (ball: BallName, lang: Language): string =>
  lang === "ru" ? `${colour(ball, lang, false)} шар` : `${colour(ball, lang, false)} ball`;

/** A colour's box on the table: "red box", «красная коробка». */
export const boxLabel = (ball: BallName, lang: Language): string =>
  lang === "ru" ? `${colour(ball, lang, true)} коробка` : `${colour(ball, lang, false)} box`;

/** A slot of a colour's box: "red slot", «красная ячейка». */
export const slotLabel = (ball: BallName, lang: Language): string =>
  lang === "ru" ? `${colour(ball, lang, true)} ячейка` : `${colour(ball, lang, false)} slot`;

/** Things in a box or left: "3 things", «вещей: 3». */
export const holdsSaid = (count: number, lang: Language): string =>
  lang === "ru" ? `вещей: ${count}` : `${count} ${count === 1 ? "thing" : "things"}`;

/** A box by its place, with its name where the scene gives one: "box 2", «ящик 2, Вт». */
export const heapLabel = (name: string | null, place: number, lang: Language): string => {
  const box = lang === "ru" ? `ящик ${place}` : `box ${place}`;
  return name === null ? box : `${box}, ${name}`;
};

/** What a button of a box does: "put 1 into box 2", «вынуть 5 из ящика 2»; none of another move. */
export function moveSaid(move: UnitsMove, lang: Language): string | undefined {
  if ("give" in move) {
    const { box, count } = move.give;
    return lang === "ru" ? `положить ${count} в ящик ${box}` : `put ${count} into box ${box}`;
  }
  if ("take" in move) {
    const { box, count } = move.take;
    return lang === "ru" ? `вынуть ${count} из ящика ${box}` : `take ${count} out of box ${box}`;
  }
  return undefined;
}

/**
 * The line of how many things are laid: "Laid: 25", «Разложено 30 из 31», with what is wrong of
 * them, "Laid 35 of 31, 4 too many", "Laid 30 of 31, two alike".
 */
export function laidSaid(
  {
    laid,
    of,
    alike,
  }: { readonly laid: number; readonly of: number | null; readonly alike: boolean },
  lang: Language,
): string {
  const ru = lang === "ru";
  if (of === null) return ru ? `Разложено: ${laid}` : `Laid: ${laid}`;
  const line = ru ? `Разложено ${laid} из ${of}` : `Laid ${laid} of ${of}`;
  const past = laid - of;
  if (past > 0) return `${line}, ${ru ? `лишних ${past}` : `${past} too many`}`;
  return alike ? `${line}, ${ru ? "есть одинаковые" : "two alike"}` : line;
}

/** Why the rules refused a tap, by their reason; nothing for a reason no tap meets. */
export const refusedSaid = (reason: string, lang: Language): string => {
  const { refused } = words[lang];
  return Object.hasOwn(refused, reason) ? refused[reason as keyof typeof refused] : "";
};

/** Every word a refused tap may bring under the panel of a mode. */
export const refusals = (mode: "spread" | "heaps", lang: Language): readonly string[] => {
  const { refused } = words[lang];
  return mode === "spread"
    ? [refused["none-left"], refused["not-enough"]]
    : [refused["none-left"], refused.empty, refused.order];
};

/** What a showing says of a part, after what the state says: "would come", "number 3", "answer". */
export const shownLook = (
  shown: {
    readonly comes: boolean;
    readonly number?: number | undefined;
    /** How many things the box holds in the showing. */
    readonly holds?: number | undefined;
    readonly answer: boolean;
  },
  lang: Language,
): string =>
  [
    shown.comes ? words[lang].comes : "",
    shown.number === undefined ? "" : `${words[lang].number} ${shown.number}`,
    shown.holds === undefined ? "" : words[lang].asked(shown.holds),
    shown.answer ? words[lang].answer : "",
  ]
    .filter((said) => said !== "")
    .join(", ");
