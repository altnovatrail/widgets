// The words of a picture of lines with angles marked, on the panel of dots, in the text language: an
// angle by its three points; what an angle and a side show — asked, not drawn yet, led on, ticked,
// how many arcs mark an angle as equal to another, and the number an option's two equal sides leave
// across from one of them —; the panel's name; and what the panel says of a tap the rules refuse
// there. A number follows a colon, so that no language bends a word by it.
import type { Language } from "../line/text.js";

const words = {
  en: {
    angle: "Angle",
    asked: "asked",
    notYet: "not drawn yet",
    ledOn: "led on",
    arcs: "arcs",
    tickedEqual: "ticked as equal",
    across: "across from a side ticked",
    panel: "Lines with angles marked.",
    "nothing-ahead": "There is nowhere to lead this side on.",
    led: "This side is led on already.",
    "not-led": "Lead the side on first.",
    "corner-first": "First tap an angle, then a number.",
    "no-angle": "Neither angle is known yet. Tap one with a number or a letter.",
    known: "This angle is known already.",
    "not-equal": "Nothing says that these angles are equal.",
  },
  ru: {
    angle: "Угол",
    asked: "спрошено",
    notYet: "ещё не проведено",
    ledOn: "продолжена",
    arcs: "дуги",
    tickedEqual: "отмечена как равная",
    across: "напротив отмеченной стороны",
    panel: "Линии с отмеченными углами.",
    "nothing-ahead": "Эту сторону продолжать некуда.",
    led: "Эта сторона уже продолжена.",
    "not-led": "Сначала продолжи сторону.",
    "corner-first": "Сначала нажми на угол, потом на число.",
    "no-angle": "Оба угла пока неизвестны. Нажми на угол с числом или буквой.",
    known: "Этот угол уже известен.",
    "not-equal": "Ниоткуда не следует, что эти углы равны.",
  },
} as const;

/** The words of a picture of angles that are no part's label, in a language. */
export const anglesSaid = (lang: Language) => words[lang];

/** An angle, by its three points: "Angle BAC". */
export const angleLabel = (at: string, lang: Language): string => `${words[lang].angle} ${at}`;

/** The refusals of a picture of angles, by the codes of the rules and of a tap. */
const refusals = [
  "nothing-ahead",
  "led",
  "not-led",
  "corner-first",
  "no-angle",
  "known",
  "not-equal",
] as const;

/** What the panel says of a tap refused on a picture of angles; undefined of any other refusal. */
export function angleRefusal(reason: string, lang: Language): string | undefined {
  const code = refusals.find((one) => one === reason);
  return code === undefined ? undefined : words[lang][code];
}
