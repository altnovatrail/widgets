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

import type { Color, Look, Want } from "../../kinds/boxes/scene.js";
import { colourName, gearColour, type Language } from "../line/text.js";

export { type Language, language } from "../line/text.js";

const words = {
  en: {
    panel: "A bag of balls and a box for each colour.",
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
  },
  ru: {
    panel: "Мешок с шарами и коробка для каждого цвета.",
    keys: "Стрелки ведут по тому, чего можно коснуться; Enter или пробел касается.",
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

/** A colour agreeing with a masculine noun, «красный шар», or a feminine one, «красная коробка». */
function colour(color: Color, lang: Language, feminine: boolean): string {
  if (color === "brown" || color === "black" || color === "gray") {
    return added[color][lang][feminine ? 1 : 0];
  }
  return feminine ? gearColour(color, lang) : colourName(color, lang);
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
 * blue", «нужно: красных 2 и синих 3»; k of any one colour "wanted: 2 of one colour".
 */
export function wantSaid(want: Want, lang: Language): string {
  const ru = lang === "ru";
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
export const rowLabel = (color: Color, lang: Language): string =>
  lang === "ru" ? `${colour(color, lang, false)} ряд` : `${colour(color, lang, false)} row`;

/** A ball of a row by its colour: "red ball", «красный шар». */
export const ballLabel = (color: Color, lang: Language): string =>
  lang === "ru" ? `${colour(color, lang, false)} шар` : `${colour(color, lang, false)} ball`;

/** A colour's box on the table: "red box", «красная коробка». */
export const boxLabel = (color: Color, lang: Language): string =>
  lang === "ru" ? `${colour(color, lang, true)} коробка` : `${colour(color, lang, false)} box`;

/** A slot of a colour's box: "red slot", «красная ячейка». */
export const slotLabel = (color: Color, lang: Language): string =>
  lang === "ru" ? `${colour(color, lang, true)} ячейка` : `${colour(color, lang, false)} slot`;

/** What a showing says of a part, after what the state says: "would come", "number 3", "answer". */
export const shownLook = (
  shown: { readonly comes: boolean; readonly number: number | undefined; readonly answer: boolean },
  lang: Language,
): string =>
  [
    shown.comes ? words[lang].comes : "",
    shown.number === undefined ? "" : `${words[lang].number} ${shown.number}`,
    shown.answer ? words[lang].answer : "",
  ]
    .filter((said) => said !== "")
    .join(", ");
