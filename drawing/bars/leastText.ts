// The words of the panel of the least there can be of bars in the text language: the rule of a strip
// beside its name, the line of all of them, the place of the number asked, the labels of the parts for
// a screen reader and the log of calls, what each shows, and why the rules refused a tap. A language
// it lacks falls back to English.
import type { LeastScene } from "../../kinds/bars/least.js";
import type { Language } from "../line/text.js";
import { refusalOf } from "./laidNumbers.js";
import { filled } from "./modePanel.js";

const words = {
  en: {
    panel: "Strips, each more than so many times the one before, and how many there are in all.",
    keys: "Arrows move along what a tap acts on; Enter or Space taps there.",
    from: "at least {n}",
    times: "more than {n} × {name}",
    sum: "In all: {n} of {total}",
    total: "In all: {total}",
    left: "left: {n}",
    over: "over by: {n}",
    asks: {
      left: "Left to place:",
      all: "The fewest in all:",
      least: "{name}, at least:",
      most: "{name}, at most:",
      row: "{name}:",
    },
    least: "the least of {name}",
    length: "how many: {name}",
    longer: "one more: {name}",
    shorter: "one fewer: {name}",
    "sum-label": "how many are laid",
    "left-label": "how many are left",
    short: "too few yet",
    enough: "enough",
    begins: "no number yet",
    refused: "That tap is not allowed.",
    "too-few": "It is too short as it is.",
    "no-room": "There are not so many in all.",
    "no-undo": "There is nothing to undo here.",
  },
  ru: {
    panel: "Полоски, каждая больше прошлой во столько-то раз с лишним, и сколько всего.",
    keys: "Стрелки ведут по тому, на что можно нажать; Enter или пробел нажимает.",
    from: "не меньше {n}",
    times: "больше, чем {n} × {name}",
    sum: "Всего: {n} из {total}",
    total: "Всего: {total}",
    left: "осталось: {n}",
    over: "лишних: {n}",
    asks: {
      left: "Осталось разложить:",
      all: "Самое меньшее всего:",
      least: "{name}, не меньше:",
      most: "{name}, не больше:",
      row: "{name}:",
    },
    least: "самое меньшее: {name}",
    length: "сколько: {name}",
    longer: "на одну больше: {name}",
    shorter: "на одну меньше: {name}",
    "sum-label": "сколько разложено",
    "left-label": "сколько осталось",
    short: "пока мало",
    enough: "хватает",
    begins: "числа ещё нет",
    refused: "Так нажать нельзя.",
    "too-few": "Короче уже некуда.",
    "no-room": "Столько всего не наберётся.",
    "no-undo": "Здесь отменять нечего.",
  },
} as const;

/** The panel's name and what the keys do on it. */
export const leastSaid = (lang: Language): { readonly panel: string; readonly keys: string } =>
  words[lang];

const nameOf = ({ lines }: Pick<LeastScene, "lines">, i: number): string => lines[i]?.label ?? "";

/** What a strip by its place from 0 is at least, or more than how many times which. */
export const ruleText = (scene: LeastScene, i: number, lang: Language): string => {
  const n = scene.lines[i]?.n ?? 0;
  return i === 0
    ? filled(words[lang].from, { n })
    : filled(words[lang].times, { n, name: nameOf(scene, i - 1) });
};

/** How many are laid of how many, or, where no strip changes, how many there are in all. */
export const sumText = (n: number | null, total: number, lang: Language): string =>
  n === null ? filled(words[lang].total, { total }) : filled(words[lang].sum, { n, total });
export const leftText = (left: number, lang: Language): string =>
  filled(left < 0 ? words[lang].over : words[lang].left, { n: Math.abs(left) });

/** What the number asked is of. */
export function boundText(scene: LeastScene, lang: Language): string {
  const { asks } = words[lang];
  const { of, row } = scene.goal ?? { of: "left", row: null };
  const name = nameOf(scene, (row ?? 1) - 1);
  return filled(of === "least" && row === null ? asks.all : asks[of], { name });
}

const named =
  (form: "least" | "length" | "longer" | "shorter") =>
  (scene: LeastScene, i: number, lang: Language): string =>
    filled(words[lang][form], { name: nameOf(scene, i) });
export const leastLabel = named("least");
export const lengthLabel = named("length");
export const longerLabel = named("longer");
export const shorterLabel = named("shorter");
export const sumLabel = (lang: Language): string => words[lang]["sum-label"];
export const leftLabel = (lang: Language): string => words[lang]["left-label"];
export const rowLook = (enough: boolean | null, lang: Language): string => {
  if (enough === null) return words[lang].begins;
  return enough ? words[lang].enough : words[lang].short;
};

const codes = ["too-few", "no-room", "no-undo"] as const;

/** Why the rules refused a tap. */
export const leastRefusal = (reason: string, lang: Language): string =>
  refusalOf(words[lang], codes, reason);

/** Every refusal a tap on a scene whose strips grow may bring. */
export const leastRefusals = (scene: LeastScene, lang: Language): string[] =>
  scene.lengthens ? codes.map((code) => words[lang][code]) : [];
