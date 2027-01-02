// The words of a beam at the mean in the text language: what stands on it, each number joined to its
// unit so that no line parts them, the parts' labels for a screen reader, what the keys do and what
// the panel says after a tap. Nothing here names the DOM.
import type { End, Lever } from "../../kinds/balance/lever.js";
import type { Language } from "../line/text.js";

/** A space no line breaks at, between a number and its unit. */
const NBSP = "\u00a0";

const words = {
  en: {
    panel: "Two groups on a beam, its pivot at the mean of all.",
    keys: {
      distance: "Arrows move among the distances and the numbers; Enter or Space taps there.",
      shift: "Arrows move among the buttons; Enter or Space taps there.",
    },
    mean: "mean",
    all: "mean of all",
    together: "together",
    below: "{n} below",
    above: "{n} above",
    inAll: "{n} in all",
    group: { left: "Left group", right: "Right group" },
    size: "how many",
    distance: "how far from the mean of all",
    turning: "turns the beam by",
    beam: "Beam",
    pivot: "Pivot",
    total: "How many in all",
    tilts: { left: "its left side is lower", right: "its right side is lower", level: "level" },
    unknown: "not known",
    move: { left: "{n} to the left", right: "{n} to the right" },
    grow: { left: "{n} fewer", right: "{n} more" },
    chosen: "chosen",
    notNow: "not now",
    first: "Tap a distance first, then its number.",
    refused: "That move does not work here.",
    why: {
      "none-left": "There are not so many to take away.",
      "too-many": "A group holds at most a hundred.",
      "off-the-beam": "The mean of all lies between the two means.",
    },
  },
  ru: {
    panel: "Две группы на качелях, опора стоит на среднем всех.",
    keys: {
      distance: "Стрелки ведут по расстояниям и числам; Enter или пробел нажимает там.",
      shift: "Стрелки ведут по кнопкам; Enter или пробел нажимает там.",
    },
    mean: "среднее",
    all: "среднее всех",
    together: "вместе",
    below: "на {n} ниже",
    above: "на {n} выше",
    inAll: "всего {n}",
    group: { left: "Левая группа", right: "Правая группа" },
    size: "сколько",
    distance: "насколько далеко от среднего всех",
    turning: "поворачивает балку на",
    beam: "Балка",
    pivot: "Опора",
    total: "Сколько всего",
    tilts: { left: "левая сторона ниже", right: "правая сторона ниже", level: "ровно" },
    unknown: "неизвестно",
    move: { left: "{n} влево", right: "{n} вправо" },
    grow: { left: "на {n} меньше", right: "на {n} больше" },
    chosen: "выбрано",
    notNow: "сейчас нельзя",
    first: "Сначала нажми на расстояние, потом на число.",
    refused: "Здесь так не получится.",
    why: {
      "none-left": "Столько убрать нельзя: их меньше.",
      "too-many": "В группе не больше ста.",
      "off-the-beam": "Среднее всех лежит между двумя средними.",
    },
  },
} as const;

/** The words of a beam, in a language. */
export const leverWords = (lang: Language) => words[lang];

/** Why the rules refused a move on a beam. */
export function leverRefused(reason: string, lang: Language): string {
  const why: Readonly<Record<string, string>> = words[lang].why;
  return why[reason] ?? words[lang].refused;
}

const said = (pattern: string, n: number | string): string =>
  pattern.replace("{n}", String(n)).replaceAll(" ", NBSP);

/** A number with its unit, as "15 %", or a "?" in place of one not known. */
const withUnit = (n: number | null, unit: string | null): string =>
  unit === null ? String(n ?? "?") : `${n ?? "?"}${NBSP}${unit}`;

/** A group's own mean, "mean 14"; what is a percent is no mean but the strength itself, "5 %". */
export const meanText = (mean: number, { unit }: Lever, lang: Language): string =>
  unit === "%" ? withUnit(mean, unit) : `${words[lang].mean}${NBSP}${withUnit(mean, unit)}`;

/** The mean of all under the pivot, "mean of all 16", or "together 15 %". */
export const allText = (mean: number | null, { unit }: Lever, lang: Language): string => {
  const w = words[lang];
  return `${unit === "%" ? w.together : w.all} ${withUnit(mean, unit)}`;
};

/** How far a group's mean is from the mean of all, "2 below"; "? above" where it is not written. */
export const distanceText = (n: number | null, end: End, lang: Language): string =>
  said(end === "left" ? words[lang].below : words[lang].above, n ?? "?");

/** What a side turns the beam by, "20 × 2 = 40", with a "?" for what is not known and no product then. */
export const turningText = (count: number | null, distance: number | null): string => {
  const factors = `${count ?? "?"}${NBSP}×${NBSP}${distance ?? "?"}`;
  return count === null || distance === null
    ? factors
    : `${factors}${NBSP}=${NBSP}${count * distance}`;
};

export const sizeText = (count: number | null, { amount }: Lever): string =>
  withUnit(count, amount);

export const totalText = (total: number, { amount }: Lever, lang: Language): string =>
  said(words[lang].inAll, withUnit(total, amount));

/** The button that moves so many to a side, "5 →", or lets one group grow by so many, "+5". */
export const stepFace = (to: End, by: number, grows: boolean): string => {
  if (grows) return to === "left" ? `−${by}` : `+${by}`;
  return to === "left" ? `←${NBSP}${by}` : `${by}${NBSP}→`;
};

/** What the button does, for a screen reader. */
export const stepLabel = (to: End, by: number, grows: boolean, lang: Language): string => {
  const w = words[lang];
  return (grows ? w.grow : w.move)[to].replace("{n}", String(by));
};
