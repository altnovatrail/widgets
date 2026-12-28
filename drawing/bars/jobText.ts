// The words of the panel of a job of bars in the text language: what each who does it needs alone,
// what is counted in hours, minutes or days, the place of the number asked, the labels of the parts
// for a screen reader and the log of calls, what each shows, and why the rules refused a tap. A
// language it lacks falls back to English.
import type { JobGoal, JobScene, TimeUnit, Worker } from "../../kinds/bars/job.js";
import type { Language } from "../line/text.js";
import { filled } from "./modePanel.js";

const words = {
  en: {
    panel: "A job as one strip, and what each does in it.",
    keys: "Arrows move along what a tap acts on; Enter or Space taps there.",
    does: "{name}: all in {n}",
    drains: "{name}: undoes all in {n}",
    drainsShort: "{name}: undoes in {n}",
    late: "starts {n} later",
    hour: {
      counted: "Hours:",
      one: "{n} h",
      many: "{n} h",
      next: "one hour on",
      back: "one hour back",
    },
    minute: {
      counted: "Minutes:",
      one: "{n} min",
      many: "{n} min",
      next: "one minute on",
      back: "one minute back",
    },
    day: {
      counted: "Days:",
      one: "{n} day",
      many: "{n} days",
      next: "one day on",
      back: "one day back",
    },
    rate: {
      hour: "{name}, in an hour of {n}:",
      minute: "{name}, in a minute of {n}:",
      day: "{name}, in a day of {n}:",
    },
    all: "Together",
    job: "the job",
    piece: "part {n} of the job",
    whole: "not cut",
    parts: "parts: {n}",
    done: "done: {n}",
    past: "past the end",
    left: "not done in this time",
    nothing: "not done",
    by: "done by: {name}",
    into: "cut the strip into {n} equal parts",
    hours: "the time played",
    refused: "That tap is not allowed.",
    "not-cut": "First cut the strip into parts.",
    "not-whole": "{name}: not a whole number of parts.",
    "not-begun": "Nothing is done yet.",
    "all-done": "The whole job is done.",
  },
  ru: {
    panel: "Работа одной полоской и доля каждого в ней.",
    keys: "Стрелки ведут по тому, на что можно нажать; Enter или пробел нажимает.",
    does: "{name}: всё за {n}",
    drains: "{name}: убирает всё за {n}",
    drainsShort: "{name}: убирает за {n}",
    late: "начало через {n}",
    hour: { counted: "Часов:", one: "{n} ч", many: "{n} ч", next: "час вперёд", back: "час назад" },
    minute: {
      counted: "Минут:",
      one: "{n} мин",
      many: "{n} мин",
      next: "минута вперёд",
      back: "минута назад",
    },
    day: {
      counted: "Дней:",
      one: "{n} дн.",
      many: "{n} дн.",
      next: "день вперёд",
      back: "день назад",
    },
    rate: {
      hour: "{name}, за час из {n}:",
      minute: "{name}, за минуту из {n}:",
      day: "{name}, за день из {n}:",
    },
    all: "Вместе",
    job: "вся работа",
    piece: "часть работы {n}",
    whole: "не разрезана",
    parts: "частей: {n}",
    done: "сделано: {n}",
    past: "дальше конца",
    left: "за это время не готово",
    nothing: "не сделана",
    by: "кто делает: {name}",
    into: "разрезать полоску на равные части: {n}",
    hours: "сколько прошло",
    refused: "Так нажать нельзя.",
    "not-cut": "Сначала разрежь полоску на части.",
    "not-whole": "{name}: не целое число частей.",
    "not-begun": "Ещё ничего не сделано.",
    "all-done": "Вся работа уже сделана.",
  },
} as const;

/** The panel's name and what the keys do on it. */
export const jobSaid = (lang: Language): { readonly panel: string; readonly keys: string } =>
  words[lang];

/** A time in short, as "4 h". */
const timeText = (n: number, unit: TimeUnit, lang: Language): string =>
  filled(n === 1 ? words[lang][unit].one : words[lang][unit].many, { n });

/** What one does with the time it takes alone, in full and in short, and how much later it starts. */
export function workerTexts(
  { label, alone, drains, late }: Worker,
  unit: TimeUnit,
  lang: Language,
): { readonly does: readonly [string, string]; readonly late: string | null } {
  const w = words[lang];
  const said = (form: string) => filled(form, { name: label, n: timeText(alone, unit, lang) });
  return {
    does: drains ? [said(w.drains), said(w.drainsShort)] : [said(w.does), said(w.does)],
    late: late === 0 ? null : filled(w.late, { n: timeText(late, unit, lang) }),
  };
}

export const countedText = (unit: TimeUnit, lang: Language): string => words[lang][unit].counted;

/** What the number asked is of. */
export function jobAsked(
  goal: JobGoal,
  { workers, unit }: Pick<JobScene, "workers" | "unit">,
  lang: Language,
): string {
  if (goal.of === "together") return countedText(unit, lang);
  const w = words[lang];
  const name = goal.worker === null ? w.all : (workers[goal.worker - 1] as Worker).label;
  return filled(w.rate[unit], { name, n: goal.into });
}

export const jobLabel = (label: string | null, lang: Language): string => label ?? words[lang].job;
export const pieceLabel = (n: number, lang: Language): string => filled(words[lang].piece, { n });
export const pieceLook = (name: string | null, lang: Language): string =>
  name === null ? words[lang].nothing : filled(words[lang].by, { name });
export const sliceLabel = (n: number, lang: Language): string => filled(words[lang].into, { n });
export const hoursLabel = (lang: Language): string => words[lang].hours;
export const stepLabel = (by: 1 | -1, unit: TimeUnit, lang: Language): string =>
  by > 0 ? words[lang][unit].next : words[lang][unit].back;

/** The strip's look: whole, or its parts and how many are done. */
export const jobLook = (into: number | null, done: number, lang: Language): string =>
  into === null
    ? words[lang].whole
    : `${filled(words[lang].parts, { n: into })}, ${filled(words[lang].done, { n: done })}`;
export const brokenLook = (past: boolean, lang: Language): string =>
  past ? words[lang].past : words[lang].left;

const codes = ["not-cut", "not-begun", "all-done"] as const;
const partly = /^not-whole-(\d)$/;

/** Why the rules refused a tap; of parts that are no whole number, whose they are. */
export function jobRefusal(reason: string, lang: Language, scene?: JobScene): string {
  const w = words[lang];
  const who = scene?.workers[Number(partly.exec(reason)?.[1] ?? 0) - 1];
  if (who !== undefined) return filled(w["not-whole"], { name: who.label });
  const known = codes.find((code) => code === reason);
  return known === undefined ? w.refused : w[known];
}

/** Every refusal a tap on a scene played by the hour may bring. */
export const jobRefusals = (scene: JobScene, lang: Language): string[] => [
  ...codes.map((code) => words[lang][code]),
  ...scene.workers.map((_, i) => jobRefusal(`not-whole-${i + 1}`, lang, scene)),
];
