// The words of the panel of two plans of bars in the text language: what each gets with what is left
// over or missing, the place of the number asked, the buttons, the labels of the parts for a screen
// reader and the log of calls, what each shows, and why the rules refused a tap. No number below
// zero is written or said: what is missing is told in words. A language it lacks falls back to
// English.
import type { Plan, PlanAsk, PlansScene } from "../../kinds/bars/plans.js";
import type { Language } from "../line/text.js";
import { filled } from "./modePanel.js";

const words = {
  en: {
    panel: "Two plans of sharing out the same things, one under the other.",
    keys: "Arrows move along what a tap acts on; Enter or Space taps there.",
    each: "{n} each",
    left: "{n} each, left over: {k}",
    short: "{n} each, not enough: {k}",
    named: "{name}:",
    oneMore: "For one, more by:",
    allMore: "For all, more by:",
    plan: "plan {k}: {title}",
    share: "plan {k}, share {n}",
    leftOver: "plan {k}, left over",
    missing: "plan {k}, not enough",
    shares: "shares: {n}",
    ends: "the strips end alike",
    apart: "the ends are apart by {n}",
    untold: "no one is counted yet",
    more: "one more: {name}",
    fewer: "one fewer: {name}",
    refused: "That tap is not allowed.",
    "no-room": "There is no room for more.",
    "too-few": "There can be no fewer here.",
  },
  ru: {
    panel: "Два расклада одних и тех же вещей, один под другим.",
    keys: "Стрелки ведут по тому, на что можно нажать; Enter или пробел нажимает.",
    each: "по {n}",
    left: "по {n}, осталось: {k}",
    short: "по {n}, не хватает: {k}",
    named: "{name}:",
    oneMore: "Одной доле больше на:",
    allMore: "Всем долям больше на:",
    plan: "расклад {k}: {title}",
    share: "расклад {k}, доля {n}",
    leftOver: "расклад {k}, осталось",
    missing: "расклад {k}, не хватает",
    shares: "долей: {n}",
    ends: "полоски кончаются вместе",
    apart: "концы расходятся на {n}",
    untold: "сколько долей, ещё не сказано",
    more: "на одну долю больше: {name}",
    fewer: "на одну долю меньше: {name}",
    refused: "Так нажать нельзя.",
    "no-room": "Больше здесь не помещается.",
    "too-few": "Меньше здесь быть не может.",
  },
} as const;

/** The panel's name and what the keys do on it. */
export const plansSaid = (lang: Language): { readonly panel: string; readonly keys: string } =>
  words[lang];

/** The line over a plan: how many each, and what is left over or missing. */
export function planTitle({ each, over }: Plan, lang: Language): string {
  const w = words[lang];
  const said = over === 0 ? w.each : over > 0 ? w.left : w.short;
  return filled(said, { n: each, k: Math.abs(over) });
}

/** What the number asked is of, or what is counted. */
export function planAsked(
  of: PlanAsk,
  { who, what }: Pick<PlansScene, "who" | "what">,
  lang: Language,
): string {
  const w = words[lang];
  if (of === "each") return w.oneMore;
  return of === "gap" ? w.allMore : filled(w.named, { name: of === "who" ? who : what });
}

export const planLabel = (k: number, title: string, lang: Language): string =>
  filled(words[lang].plan, { k, title });
export const shareLabel = (k: number, n: number, lang: Language): string =>
  filled(words[lang].share, { k, n });
export const overLabel = (k: number, over: number, lang: Language): string =>
  filled(over > 0 ? words[lang].leftOver : words[lang].missing, { k });
export const stepLabel = (by: 1 | -1, name: string, lang: Language): string =>
  filled(by > 0 ? words[lang].more : words[lang].fewer, { name });

/** A plan's look: its shares, or that no one is counted; and how the two strips end. */
export const planLook = (laid: number | null, lang: Language): string =>
  laid === null ? words[lang].untold : filled(words[lang].shares, { n: laid });
export const endsLook = (apart: number, lang: Language): string =>
  apart === 0 ? words[lang].ends : filled(words[lang].apart, { n: apart });

const codes = ["no-room", "too-few"] as const;

/** Why the rules refused a tap. */
export function plansRefusal(reason: string, lang: Language): string {
  const known = codes.find((code) => code === reason);
  return known === undefined ? words[lang].refused : words[lang][known];
}

/** Every refusal a tap on a scene whose groups the learner lays may bring. */
export const plansRefusals = (lang: Language): string[] => codes.map((code) => words[lang][code]);
