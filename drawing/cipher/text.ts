// The words of the panel of cipher in the interface language: a sign's name for a screen reader
// and the log of calls — a shape by its colour and its shape, as the line names it, a digit by
// itself, an arrow by the way it points, a dot, a dash, and a sign rain smudged. A language it
// lacks falls back to English.

import { SMUDGE } from "../../kinds/cipher/goals.js";
import type { Arrow, Sign } from "../../kinds/cipher/signs.js";
import { type Language, thingName } from "../line/text.js";
import { codedSign } from "./signs.js";

export { type Language, language } from "../line/text.js";

const words = {
  en: {
    arrows: {
      left: "arrow left",
      right: "arrow right",
      up: "arrow up",
      down: "arrow down",
    } satisfies Record<Arrow, string>,
    dot: "dot",
    dash: "dash",
    smudged: "smudged",
  },
  ru: {
    arrows: {
      left: "стрелка влево",
      right: "стрелка вправо",
      up: "стрелка вверх",
      down: "стрелка вниз",
    } satisfies Record<Arrow, string>,
    dot: "точка",
    dash: "тире",
    smudged: "смазан",
  },
} as const;

/** A sign's name: "red heart", "3", "arrow left", "dot". */
export function signName(sign: Sign, lang: Language): string {
  if ("shape" in sign) return thingName(sign, lang);
  if ("digit" in sign) return String(sign.digit);
  if ("arrow" in sign) return words[lang].arrows[sign.arrow];
  return words[lang][sign.mark];
}

/** The name of a sign of a code by its ID among the scene's signs, a smudged one "smudged". */
export function codedName(id: string, signs: ReadonlyMap<string, Sign>, lang: Language): string {
  const sign = codedSign(id, signs);
  return sign === SMUDGE ? words[lang].smudged : signName(sign, lang);
}
