// The words of beads of three colours in the text language: the panel's name, the heads of its log,
// the lines over the gaps and over what is left of them, and what to tap once a colour is chosen. A
// language it lacks falls back to English.
import type { Color } from "../../kinds/line/things.js";
import { type Language, thingName } from "../line/text.js";

interface Words {
  readonly panel: string;
  readonly ways: string;
  /** The head of the two that went and of those that came. */
  readonly pair: string;
  readonly gaps: string;
  readonly gap: string;
  /** The line over what is left of the gaps, shared by so many. */
  readonly rests: (by: number) => string;
  /** What to tap once one is chosen; and that none of a colour is left. */
  readonly second: string;
  readonly none: string;
}

const words: Readonly<Record<Language, Words>> = {
  en: {
    panel: "Beads of three colours and a log of the changes.",
    ways: "Two ways to change beads, side by side.",
    pair: "change",
    gaps: "the gaps",
    gap: "gap",
    rests: (by) => `left over when shared by ${by}`,
    second: "Which colour goes with it? Tap it.",
    none: "There are none of this colour left.",
  },
  ru: {
    panel: "Бусины трёх цветов и запись обменов.",
    ways: "Два способа менять бусины, рядом.",
    pair: "обмен",
    gaps: "разности",
    gap: "разность",
    rests: (by) => `остаток от деления на ${by}`,
    second: "Какой цвет взять вместе с ним? Нажми на него.",
    none: "Этого цвета больше нет.",
  },
};

export const countersSaid = (lang: Language): Words => words[lang];

/** A colour of beads, as the line names a bead of it. */
export const beadSaid = (color: Color, lang: Language): string => thingName({ bead: color }, lang);

/** Two colours, and a third or none, for a screen reader: "red, yellow → blue, blue". */
export const changeSaidOf = (
  two: readonly Color[],
  come: readonly Color[],
  lang: Language,
): string =>
  [two, come].map((all) => all.map((color) => beadSaid(color, lang)).join(", ")).join(" → ");
