// The words of the panel of expr for a scene with a letter, in the text language: an expression as it
// is written and as a screen reader says it, the line over the picture, and the parts' labels and
// looks. Ones come before letters in a row and a wall, where they are added up, and after them in a
// machine, which starts with the letter. The learner is of no gender.
import type { Cell, Expr, Form, Letter, LetterOp } from "../../kinds/expr/letter.js";
import type { LetterScene } from "../../kinds/expr/letterScene.js";
import { type Language, opWords } from "./text.js";

const words = {
  en: {
    machines: "Two machines that take one number, called by a letter, to the same amount.",
    row: "A row of boxes, each from the third the two before it together; the last is told.",
    wall: "A wall of bricks, each the two it rests on together; the top one is told.",
    keys: "Arrows move among the boxes and the cards; Enter or Space taps there, Escape lets a box go.",
    empty: "empty",
    told: "told",
    chosen: "chosen",
    wrong: "not as told",
    shown: "shown",
    put: "in place of the letter",
    sure: "This cannot be done here.",
    unnamed: "First name a box #.",
    large: "Too large a sum for a box here.",
  },
  ru: {
    machines: "Две машины: одно число, названное буквой, приходит в них к одному и тому же.",
    row: "Ряд окошек: каждое с третьего — сумма двух перед ним; последнее сказано.",
    wall: "Стена из кирпичей: на каждом сумма двух под ним; верхний сказан.",
    keys: "Стрелки ведут по окошкам и карточкам; Enter или пробел нажимает там, Escape снимает выбор.",
    empty: "пусто",
    told: "сказано",
    chosen: "выбрано",
    wrong: "не столько, сколько сказано",
    shown: "показано",
    put: "вместо буквы",
    sure: "Здесь так нельзя.",
    unnamed: "Сначала назови #.",
    large: "Слишком большая сумма.",
  },
} as const;

export const letterWords = (lang: Language) => words[lang];

/** So many letters as they are written: x, 2x; none where there are none. */
export const lettersText = (count: number, letter: Letter): string =>
  count === 0 ? "" : `${count === 1 ? "" : count}${letter}`;

/** An expression on one line: 5 + 2x, or 2x + 5 where a machine made it of the letter. */
export function exprText({ ones, letters }: Expr, { letter, form }: LetterScene): string {
  const counts = [ones === 0 && letters > 0 ? "" : String(ones), lettersText(letters, letter)];
  const said = counts.filter((text) => text !== "");
  return (form === "machines" ? said.reverse() : said).join(" + ");
}

/** What the line over the picture says of a state. */
export type Line =
  /** What the learner does next: a box to name, two to add, the other of two, a machine's next box. */
  | { readonly says: "name" | "add" | "build" }
  /** No two boxes left to add while some hold nothing: a wrong box was named. */
  | { readonly says: "stuck" }
  | { readonly says: "other"; readonly expr: string }
  /** The amount said two ways: the box told, or the two ends of the machines. */
  | { readonly says: "told"; readonly expr: string; readonly told: number }
  | { readonly says: "both"; readonly exprs: readonly [string, string] }
  /** What a number in place of the letter makes of them. */
  | { readonly says: "stands"; readonly put: number }
  | { readonly says: "comes"; readonly put: number; readonly to: number; readonly told: number }
  | { readonly says: "ends"; readonly put: number; readonly ends: readonly [number, number] };

const toDo = {
  en: {
    name: { row: "Tap an empty box to name it #.", wall: "Tap an empty brick to name it #." },
    add: { row: "Tap two boxes to add them.", wall: "Tap two bricks side by side to add." },
    last: { row: "Last box", wall: "Top brick" },
  },
  ru: {
    name: { row: "Назови #: нажми на пустое окошко.", wall: "Назови #: нажми на пустой кирпич." },
    add: { row: "Нажми на два окошка, чтобы сложить.", wall: "Нажми на два соседних кирпича." },
    last: { row: "В последнем", wall: "На верхнем" },
  },
} as const;

/** The line in words. */
export function lineText(line: Line, letter: Letter, form: Form, lang: Language): string {
  const ru = lang === "ru";
  const w = toDo[lang];
  const on = form === "wall" ? "wall" : "row";
  switch (line.says) {
    case "name":
      return w.name[on].replace("#", letter);
    case "add":
      return w.add[on];
    case "build":
      return ru ? "Нажми на следующее окошко." : "Tap the next empty box.";
    case "stuck":
      return ru ? "Складывать нечего: отмени шаг." : "Nothing left to add: undo a step.";
    case "other":
      return ru ? `${line.expr} и что ещё?` : `${line.expr} and which other?`;
    case "told":
      return ru
        ? `${w.last[on]} ${line.expr}. Сказано: ${line.told}.`
        : `${w.last[on]}: ${line.expr}. Told: ${line.told}.`;
    case "both": {
      const [one, other] = line.exprs;
      return ru
        ? `${one} и ${other}: одно и то же число.`
        : `${one} and ${other}: the same amount.`;
    }
    case "stands":
      return ru ? `${line.put} вместо ${letter} везде.` : `${line.put} for ${letter}, everywhere.`;
    case "comes": {
      const { put, to, told } = line;
      if (ru) {
        const got = `${put} вместо ${letter}: ${w.last[on].toLowerCase()} ${to}`;
        return to === told ? `${got}, как сказано.` : `${got}, а не ${told}.`;
      }
      const got = `With ${put} for ${letter} the ${w.last[on].toLowerCase()} is ${to}`;
      return to === told ? `${got}, as told.` : `${got}, not ${told}.`;
    }
    case "ends": {
      const [one, other] = line.ends;
      const same = one === other;
      if (ru) {
        const end = same ? "одно и то же" : "числа разные";
        return `${line.put} вместо ${letter}: ${one} и ${other}, ${end}.`;
      }
      return `With ${line.put} for ${letter}: ${one} and ${other}, ${same ? "" : "not "}the same.`;
    }
  }
}

/** Why the rules refused a tap, by their reason. */
export function refusalText(reason: string, letter: Letter, lang: Language): string {
  const w = words[lang];
  if (reason === "no-letter") return w.unnamed.replace("#", letter);
  return reason === "too-large" ? w.large : w.sure;
}

/** A box's label: its place in the picture. */
export function cellLabel({ line, place }: Cell, form: Form, lang: Language): string {
  const ru = lang === "ru";
  if (form === "row") return ru ? `Окошко ${place}` : `Box ${place}`;
  if (form === "wall") {
    return ru
      ? `Кирпич ${place} в ряду ${line} снизу`
      : `Brick ${place} of row ${line} from the bottom`;
  }
  return ru ? `Машина ${line}, окошко ${place}` : `Machine ${line}, tile ${place}`;
}

/** A machine's box: what it does. */
export const opLabel = (line: number, op: LetterOp, lang: Language): string =>
  `${lang === "ru" ? "Машина" : "Machine"} ${line}: ${opWords(op, lang)}`;
