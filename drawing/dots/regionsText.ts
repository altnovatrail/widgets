// The words of a picture of areas, on the panel of dots, in the text language: a figure by its points;
// what a figure, a line and a height show — asked, not drawn yet, passed on, how many equal parts a
// line has —; the panel's name; and what the panel says of a tap the rules refuse there. A number
// follows a colon, so that no language bends a word by it.
import type { Language } from "../line/text.js";

const words = {
  en: {
    triangle: "Triangle",
    figure: "Figure",
    asked: "asked",
    notYet: "not drawn yet",
    passed: "passed on",
    parts: "equal parts",
    drawnTo: "lines to",
    place: "the tip at place",
    added: "added",
    lessened: "taken away",
    panel: "A picture with areas.",
    "line-there": "These points are joined already. Tap two others.",
    crosses: "This line would cross another where no point is.",
    "no-base": "These two triangles do not have bases on one line.",
    "no-area": "Neither area is known yet. Tap a piece with a number.",
    "has-area": "Both areas are known already.",
  },
  ru: {
    triangle: "Треугольник",
    figure: "Фигура",
    asked: "спрошено",
    notYet: "ещё не проведено",
    passed: "передано",
    parts: "равные части",
    drawnTo: "линии к точкам",
    place: "вершина на месте",
    added: "прибавлено",
    lessened: "отнято",
    panel: "Чертёж с площадями.",
    "line-there": "Эти точки уже соединены. Нажми на две другие.",
    crosses: "Эта линия пересечёт другую там, где нет точки.",
    "no-base": "У этих треугольников основания не на одной прямой.",
    "no-area": "Обе площади пока неизвестны. Нажми на часть с числом.",
    "has-area": "Обе площади уже известны.",
  },
} as const;

/** The words of a picture of areas that are no part's label, in a language. */
export const regionsSaid = (lang: Language) => words[lang];

/** A figure, by its points all round: "Triangle ABD". */
export const figureLabel = (figure: string, lang: Language): string =>
  `${words[lang][figure.length === 3 ? "triangle" : "figure"]} ${figure}`;

/** The refusals of a picture of areas, by the codes of the rules. */
const refusals = ["line-there", "crosses", "no-base", "no-area", "has-area"] as const;

/** What the panel says of a tap refused on a picture of areas; undefined of any other refusal. */
export function regionRefusal(reason: string, lang: Language): string | undefined {
  const code = refusals.find((one) => one === reason);
  return code === undefined ? undefined : words[lang][code];
}
