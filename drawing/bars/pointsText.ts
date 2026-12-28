// The words of the panel of bars over points in the text language: what a head of a kind brings or
// takes away, the points now and the total, the labels of the parts for a screen reader and the log
// of calls, what each shows, and why the rules refused a tap. No number below zero is written or
// said anywhere: what a kind takes away is told in words. A language it lacks falls back to English.
import type { Apart, HeadKind, PointsScene } from "../../kinds/bars/points.js";
import type { Language } from "../line/text.js";

export type { Language } from "../line/text.js";

const words = {
  en: {
    panel: "Heads of two kinds and their points.",
    keys: "Arrows move along what a tap acts on; Enter or Space taps there.",
    gives: "{kind}: gives {n}",
    takes: "{kind}: takes away {n}",
    nothing: "{kind}: gives nothing",
    head: "{kind}, card {n}",
    covered: "covered card {n}",
    cards: "cards: {n}",
    sum: "In all",
    total: "must be",
    apart: "{kind}: more by",
    now: "{kind}: now",
    chosen: "chosen",
    answer: "the answer: {n}",
    answers: "the answer",
    refused: "That tap is not allowed.",
    "below-zero": "There is not enough left to take away.",
  },
  ru: {
    panel: "Карточки двух видов и их очки.",
    keys: "Стрелки ведут по тому, на что можно нажать; Enter или пробел нажимает.",
    gives: "{kind}: даёт {n}",
    takes: "{kind}: отнимает {n}",
    nothing: "{kind}: ничего не даёт",
    head: "{kind}, карточка {n}",
    covered: "закрытая карточка {n}",
    cards: "карточек: {n}",
    sum: "Всего",
    total: "надо",
    apart: "{kind}: больше на",
    now: "{kind}: сейчас",
    chosen: "выбрано",
    answer: "ответ: {n}",
    answers: "ответ",
    refused: "Так нажать нельзя.",
    "below-zero": "Отнимать больше не из чего.",
  },
} as const;

/** A sentence with its places filled, each by its name. */
const filled = (sentence: string, places: Readonly<Record<string, string | number>>): string =>
  sentence.replace(/\{(\w+)\}/g, (whole, name: string) => String(places[name] ?? whole));

/** The panel's name and what the keys do on it. */
export const pointsSaid = (lang: Language): { readonly panel: string; readonly keys: string } =>
  words[lang];

/** A kind by its name with what a head of it brings, or takes away. */
export function kindSaid({ label, worth }: HeadKind, lang: Language): string {
  const w = words[lang];
  const said = worth === 0 ? w.nothing : worth > 0 ? w.gives : w.takes;
  return filled(said, { kind: label, n: Math.abs(worth) });
}

/** A head by its kind and its place; a covered one, of no kind, by its place alone. */
export const headLabel = (kind: string | null, n: number, lang: Language): string =>
  kind === null ? filled(words[lang].covered, { n }) : filled(words[lang].head, { kind, n });

export const cardsLook = (n: number, lang: Language): string => filled(words[lang].cards, { n });

/** What is counted, by the scene's name for it. */
export const sumLabel = (scene: Pick<PointsScene, "label">, lang: Language): string =>
  scene.label ?? words[lang].sum;
export const totalLabel = (lang: Language): string => words[lang].total;

/** Whose points pass the other's, before by how many. */
export const apartLabel = (
  { kinds }: Pick<PointsScene, "kinds">,
  { of }: Apart,
  lang: Language,
): string => filled(words[lang].apart, { kind: kinds[of].label });

/** The points now of the heads of one kind, for a screen reader. */
export const nowLabel = (kind: string, lang: Language): string => filled(words[lang].now, { kind });

export const chosenLook = (lang: Language): string => words[lang].chosen;
export const answersLook = (lang: Language): string => words[lang].answers;
export const answerNumber = (n: number, lang: Language): string =>
  filled(words[lang].answer, { n });

/** Why the rules refused a tap. */
export const pointsRefusal = (reason: string, lang: Language): string =>
  words[lang][reason === "below-zero" ? "below-zero" : "refused"];
