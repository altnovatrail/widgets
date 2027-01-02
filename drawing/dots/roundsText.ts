// The words of half circles on the panel of dots, in the text language: a bulge and a hollow of a
// figure, a half circle on a line, its dividing points and its sums; what each shows at a state;
// the panel's name; and what the panel says of a tap the rules refuse there, a bulge tried in a
// hollow of another radius with both radii. A length in π is its sign in both languages, and a
// number follows a colon or a unit, so that no language bends a word by it.
import type { HalvesSide } from "../../kinds/dots/halves.js";
import type { Language } from "../line/text.js";

const words = {
  en: {
    arcsPanel: "A figure with half circles.",
    halvesPanel: "A line with half circles on its pieces.",
    sheet: "Figure on squared paper",
    triangle: "Triangle",
    bulge: "Bulge",
    hollow: "Hollow",
    radius: "radius",
    chosen: "chosen",
    empty: "empty",
    filledBy: "filled by bulge",
    movedTo: "moved into hollow",
    counted: "counted",
    line: "Line",
    above: "Half circle above",
    below: "Half circle below",
    dotAbove: "Dividing point above",
    dotBelow: "Dividing point below",
    sumAbove: "Way above",
    sumBelow: "Way below",
    over: "over",
    at: "at",
    asked: "no length yet",
    left: "Move left",
    right: "Move right",
    "filled-already": "This hollow is filled already.",
    "arc-first": "Tap a half circle first, then its length.",
    "dot-first": "Tap a dividing point first.",
    "known-arc": "This length is given already.",
    "half-pi": "This half circle is no whole number of π long.",
    "past-dot": "Another dividing point is in the way.",
    "line-end": "The line ends here.",
    misfit: (bulge: string, hollow: string) =>
      `Radius ${bulge} does not fit a hollow of radius ${hollow}.`,
  },
  ru: {
    arcsPanel: "Фигура с полуокружностями.",
    halvesPanel: "Отрезок с полуокружностями на его частях.",
    sheet: "Фигура на клетках",
    triangle: "Треугольник",
    bulge: "Выступ",
    hollow: "Вырез",
    radius: "радиус",
    chosen: "выбрано",
    empty: "пусто",
    filledBy: "занят выступом",
    movedTo: "стоит в вырезе",
    counted: "посчитано",
    line: "Отрезок",
    above: "Полуокружность сверху",
    below: "Полуокружность снизу",
    dotAbove: "Точка деления сверху",
    dotBelow: "Точка деления снизу",
    sumAbove: "Путь сверху",
    sumBelow: "Путь снизу",
    over: "над частью",
    at: "на месте",
    asked: "длины пока нет",
    left: "Сдвинуть влево",
    right: "Сдвинуть вправо",
    "filled-already": "Этот вырез уже занят.",
    "arc-first": "Сначала нажми на полуокружность, потом на длину.",
    "dot-first": "Сначала нажми на точку деления.",
    "known-arc": "Эта длина уже известна.",
    "half-pi": "Длина этой полуокружности — не целое число π.",
    "past-dot": "Здесь стоит другая точка деления.",
    "line-end": "Здесь отрезок кончается.",
    misfit: (bulge: string, hollow: string) =>
      `Радиус ${bulge} не подходит к вырезу радиуса ${hollow}.`,
  },
} as const;

export const roundsSaid = (lang: Language) => words[lang];

export const arcLabel = (side: HalvesSide, number: number, lang: Language): string =>
  `${words[lang][side]} ${number}`;

export const dotLabel = (side: HalvesSide, number: number, lang: Language): string =>
  `${words[lang][side === "above" ? "dotAbove" : "dotBelow"]} ${number}`;

/** Why the panel takes no tap on half circles, but for two radii that differ. */
const refusals = [
  "filled-already",
  "arc-first",
  "dot-first",
  "known-arc",
  "half-pi",
  "past-dot",
  "line-end",
] as const;
export type RoundRefusal = (typeof refusals)[number];

/** The code of a bulge tried in a hollow of another radius, with both. */
export const misfitCode = (bulge: number, hollow: number): string => `misfit:${bulge}:${hollow}`;

/** What the panel says of a tap refused on half circles; undefined of any other refusal. */
export function roundRefusal(reason: string, lang: Language): string | undefined {
  const w = words[lang];
  const [code, bulge, hollow] = reason.split(":");
  if (code === "misfit") return w.misfit(bulge as string, hollow as string);
  const known = refusals.find((one) => one === reason);
  return known === undefined ? undefined : w[known];
}
