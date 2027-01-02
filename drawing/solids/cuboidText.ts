// The words of a closed box in the text language: the box by its lengths, the pairs of its faces a
// learner lays flat, the two short sides of a way and the square of it, and the button that draws
// the line.
import {
  type Cuboid,
  type Laying,
  legsOf,
  squareOver,
  type WaySupposed,
} from "../../kinds/solids/cuboid.js";
import type { Language } from "../line/text.js";

const words = {
  en: {
    box: "Box",
    long: "long",
    wide: "wide",
    high: "high",
    lay: "Lay two faces flat",
    pair: {
      "front-top": "The front and the top",
      "front-right": "The front and the right",
      "left-top": "The left and the top",
    },
    flat: "Laid flat",
    opened: "laid flat",
    shown: "on the picture",
    and: "and",
    sides: "Short sides",
    squares: "Squares",
    line: "straight line",
    along: {
      edges: "a way along the edges",
      front: "a way over the front and along an edge",
      top: "a way along an edge and over the top",
      right: "a way along an edge and over the right",
    },
    draw: "Straight over the edge",
    clear: "Take the line away",
  },
  ru: {
    box: "Коробка",
    long: "длина",
    wide: "ширина",
    high: "высота",
    lay: "Развернуть две грани",
    pair: {
      "front-top": "Передняя и верхняя грани",
      "front-right": "Передняя и правая грани",
      "left-top": "Левая и верхняя грани",
    },
    flat: "Развёрнуто",
    opened: "развёрнуто",
    shown: "на рисунке",
    and: "и",
    sides: "Короткие стороны",
    squares: "Квадраты",
    line: "прямая",
    along: {
      edges: "путь по рёбрам",
      front: "путь по передней грани и ребру",
      top: "путь по ребру и верхней грани",
      right: "путь по ребру и правой грани",
    },
    draw: "Прямо через ребро",
    clear: "Убрать прямую",
  },
} as const;

/** The words of a closed box that are no part's own, in a language. */
export const cuboidSaid = (lang: Language) => words[lang];

/** What the button that draws the straight line says: what it did is undone by it. */
export const wayWords = (drawn: boolean, lang: Language): string =>
  drawn ? words[lang].clear : words[lang].draw;

/** A length with the scene's unit, which no line breaks off it. */
export const edgeWords = (length: number, unit: string | null): string =>
  unit === null ? String(length) : `${length}\u00a0${unit}`;

/** A box by its caption, or the kind's own word, and its three lengths. */
export function cuboidLabel({ long, wide, high, unit, label }: Cuboid, lang: Language): string {
  const w = words[lang];
  const own = [
    [w.long, long],
    [w.wide, wide],
    [w.high, high],
  ] as const;
  const sides = own.map(([name, length]) =>
    lang === "ru" ? `${name} ${edgeWords(length, unit)}` : `${edgeWords(length, unit)} ${name}`,
  );
  return `${label ?? w.box}: ${sides.join(", ")}`;
}

/** What is drawn over a box: a way a fork's option supposes, or the straight line. */
export function wayLook(along: WaySupposed["along"] | null, drawn: boolean, lang: Language) {
  const w = words[lang];
  if (along !== null && along in w.along) return w.along[along as keyof typeof w.along];
  return along !== null || drawn ? w.line : "";
}

/** The two short sides of the way over a pair of faces: "6 and 8". */
export function sidesWords(box: Cuboid, laying: Laying, lang: Language): string {
  const [foot, side] = legsOf(box, laying);
  return `${foot} ${words[lang].and} ${side}`;
}

/** The square of the way over a pair of faces by its short sides', on a line or on two. */
export function squaresLines(box: Cuboid, laying: Laying, rows: 1 | 2): readonly string[] {
  const [foot, side] = legsOf(box, laying);
  const lines = [`${foot * foot} + ${side * side}`, `= ${squareOver(box, laying)}`];
  return rows === 2 ? lines : [lines.join(" ")];
}

/** The square of the way over a pair of faces: "36 + 64 = 100". */
export const squaresWords = (box: Cuboid, laying: Laying): string =>
  squaresLines(box, laying, 1).join("");
