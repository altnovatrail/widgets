// The panel's words in the text language: the tags of the card chosen and of a card the
// tutor shows, what a thing's number and a faded thing say, the dots of a tile and its halves, a
// joint, a gap chosen, a tile tried and a joint it breaks, the parts of the circles, a slot chosen
// for a number and the number filled in it, a tap that writes how many are outside a circle, a part's count supposed and the circle it breaks, the
// parts' labels for a screen reader and the log of calls, what the panel says to a screen reader of
// the card the keys reach and of a tap the rules refused, and what it says of the solver where a
// lesson's step asks. A language it lacks falls back to English.
import type { Half } from "../../kinds/cards/scene.js";

export type Language = "en" | "ru";

/** The panel's language for a language's tag, by its primary subtag. */
export function language(tag: string): Language {
  return tag.toLowerCase().split("-")[0] === "ru" ? "ru" : "en";
}

const reasons: Record<Language, Record<string, string>> = {
  en: {
    "not-choosable": "This card is not one to choose.",
    "no-part": "There is no such card.",
    "not-countable": "That is no count to lay here.",
    "not-placeable": "No tile is laid here.",
    "not-a-gap": "That is no gap.",
    "not-in-box": "That is not in the box.",
    "not-fillable": "No number is written here.",
    "not-supposable": "That is no way to try here.",
    "not-missable": "Nothing is written beside this circle.",
    "not-laid": "No tile lies there to turn.",
    "not-triable": "That tile is not one to try.",
  },
  ru: {
    "not-choosable": "Эту карточку не выбирают.",
    "no-part": "Такой карточки нет.",
    "not-countable": "Такого счёта здесь нет.",
    "not-placeable": "Здесь плитки не кладут.",
    "not-a-gap": "Это не пропуск.",
    "not-in-box": "Этого нет в ящике.",
    "not-fillable": "Здесь число не пишут.",
    "not-supposable": "Такого способа здесь нет.",
    "not-missable": "Рядом с этим кругом ничего не пишут.",
    "not-laid": "Там нет плитки, чтобы повернуть.",
    "not-triable": "Эту плитку не пробуют.",
  },
};

// What a language says in words of its own; the rest of the panel's words are put together from
// them alike in every language.
interface Phrases {
  readonly chosenTag: string;
  readonly hint: string;
  readonly chosen: string;
  /** Leads a thing's number, as a count or the taps lay it. */
  readonly numbered: string;
  /** A thing a count of kinds leaves faded. */
  readonly faded: string;
  readonly refused: string;
  readonly panel: string;
  readonly keys: string;
  /** What the keys and taps do besides, where a tap lays tiles. */
  readonly keysTiles: string;
  readonly table: string;
  /** Leads the label of a card's row of the table. */
  readonly row: string;
  /** Leads the count of taps left to the answer. */
  readonly toAnswer: string;
  /** Leads the count of taps left where a step counts them or asks for the best. */
  readonly left: string;
  readonly unreachable: string;
  /** Where the answer is read off the cards and no tap chooses it. */
  readonly readOff: string;
  readonly metShort: string;
  readonly short: string;
  readonly layered: string;
  /** A gap a tile is tried in, faded there. */
  readonly tried: string;
  /** A joint whose halves a tried tile leaves unequal. */
  readonly breaks: string;
  /** A gap chosen for a tile of the box. */
  readonly gapChosen: string;
  /** A tile of the box tapped with no gap chosen, where a tap lays tiles. */
  readonly gapFirst: string;
  /** A half of no dots. */
  readonly blank: string;
  readonly cloud: string;
  /** Leads a joint's label. */
  readonly joint: string;
  /** A half's dots in words, 1 to 6 of them. */
  readonly dots: (n: number) => string;
  /** What the keys and taps do besides, where a tap fills the circles. */
  readonly keysFill: string;
  /** What a tap does besides, where it writes how many are outside a circle. */
  readonly keysMiss: string;
  /** A part or a circle's total chosen to fill, and a number tapped with none chosen. */
  readonly partChosen: string;
  readonly partFirst: string;
  /** A part of two circles by the circles' labels: inside the first alone, both, the second alone, neither. */
  readonly region: (at: "in-1" | "in-1-2" | "in-2" | "out", a: string, b: string) => string;
  /** A part of three circles by the labels of the circles it lies in and of the others. */
  readonly regionOfThree: (within: readonly string[], without: readonly string[]) => string;
  /** The box of numbers to fill with, and a number filled in a part or a circle's total. */
  readonly numbers: string;
  readonly filled: string;
  /** Leads the count a supposition lays in a part. */
  readonly counted: string;
  /** What the parts of a circle hold against its total, on the tag of a circle a supposition breaks. */
  readonly holds: (holds: number, total: number) => string;
  /** A count asked, "?", and a slot not filled yet. */
  readonly asked: string;
  readonly empty: string;
}

function wordsOf(said: Phrases) {
  const left = (n: number) => `${said.left} ${n}`;
  const half = (h: Half): string =>
    h === "?" ? "?" : h === "cloud" ? said.cloud : h === 0 ? said.blank : said.dots(h);
  return {
    ...said,
    row: (card: string) => `${said.row} ${card}`,
    number: (n: number) => `${said.numbered} ${n}`,
    cell: (card: string, column: string) => `${card}, ${column}`,
    distance: (n: number) => (n === 0 ? said.metShort : `${said.toAnswer} ${n}`),
    counted: left,
    noneCounted: said.unreachable,
    best: left,
    half,
    /** A tile's label: what names it, then the dots of its halves as they show. */
    tile: (name: string, halves: readonly [Half, Half]) =>
      `${name}: ${halves.map(half).join(", ")}`,
    joint: (a: string, b: string) => `${said.joint} ${a}, ${b}`,
    /** What a part or a total shows: its count, "?" asked, a slot empty, or the number filled. */
    shows: (n: number | "?" | null, filled: number | undefined) =>
      filled !== undefined
        ? `${said.filled} ${filled}`
        : n === "?"
          ? said.asked
          : n === null
            ? said.empty
            : String(n),
    supposed: (n: number) => `${said.counted} ${n}`,
  };
}

const words = {
  en: wordsOf({
    chosenTag: "my choice",
    hint: "Hint",
    chosen: "chosen",
    numbered: "number",
    faded: "faded",
    refused: "That tap is not allowed.",
    panel: "Cards.",
    keys: "Arrows move among what a tap chooses or counts by; Enter or Space taps there: it chooses or lets go, lays a count or takes it back.",
    keysTiles:
      "A tap on the gap chooses it, then a tile lies there and a tap on the gap turns it; Escape lets the gap go.",
    table: "Table of signs",
    row: "Row",
    toAnswer: "Taps left to the answer:",
    left: "Taps left:",
    unreachable: "The answer cannot be chosen from here.",
    readOff: "No tap here chooses the answer: it is read off the cards.",
    metShort: "The answer is chosen.",
    short: "The answer can still be chosen.",
    layered: "Choices by taps from the start",
    tried: "tried",
    breaks: "halves differ",
    gapChosen: "The gap is chosen: tap a tile to lay it there.",
    gapFirst: "Tap the gap first.",
    blank: "blank",
    cloud: "cloud",
    joint: "joint",
    dots: (n) => (n === 1 ? "1 dot" : `${n} dots`),
    keysFill:
      "A tap on a part or a circle's total chooses it, then a number of the box is written there, the same number again takes it back; Escape lets the part go.",
    keysMiss: "A tap on a circle's name writes beside it how many are outside the circle.",
    partChosen: "The part is chosen: tap a number to write it there.",
    partFirst: "Tap a part first.",
    region: (at, a, b) =>
      at === "in-1"
        ? `${a}, not ${b}`
        : at === "in-2"
          ? `${b}, not ${a}`
          : at === "in-1-2"
            ? `both ${a} and ${b}`
            : `neither ${a} nor ${b}`,
    regionOfThree: (within, without) => {
      const [a, b, c] = within;
      if (a === undefined) return `none of ${without.join(", ")}`;
      if (b === undefined) return `${a}, not ${without.join(" and not ")}`;
      return c === undefined
        ? `both ${a} and ${b}, not ${without[0]}`
        : `all of ${a}, ${b} and ${c}`;
    },
    numbers: "Numbers",
    filled: "written",
    counted: "supposed",
    holds: (holds, total) => `${holds}, not ${total}`,
    asked: "asked",
    empty: "empty",
  }),
  ru: wordsOf({
    chosenTag: "мой выбор",
    hint: "Подсказка",
    chosen: "выбрано",
    numbered: "номер",
    faded: "бледная",
    refused: "Так выбрать нельзя.",
    panel: "Карточки.",
    keys: "Стрелки ведут по тому, что выбирают или чем считают нажатием; Enter или пробел нажимает там: выбирает или снимает выбор, кладёт счёт или убирает его.",
    keysTiles:
      "Нажатие на пропуск выбирает его, затем плитка ложится туда, а нажатие на пропуск поворачивает её; Escape снимает выбор пропуска.",
    table: "Таблица признаков",
    row: "Строка",
    toAnswer: "Касаний до ответа:",
    left: "Осталось касаний:",
    unreachable: "Отсюда ответ не выбрать.",
    readOff: "Касанием ответ здесь не выбрать: его читают по карточкам.",
    metShort: "Ответ выбран.",
    short: "Ответ ещё можно выбрать.",
    layered: "Выборы по числу касаний от начала",
    tried: "пробная",
    breaks: "половинки разные",
    gapChosen: "Пропуск выбран: нажми на плитку, чтобы положить её туда.",
    gapFirst: "Сначала нажми на пропуск.",
    blank: "пусто",
    cloud: "облако",
    joint: "стык",
    dots: (n) => `${n} ${n === 1 ? "точка" : n < 5 ? "точки" : "точек"}`,
    keysFill:
      "Нажатие на часть или итог круга выбирает их, затем число из ящика пишется туда, то же число ещё раз убирает его; Escape снимает выбор части.",
    keysMiss: "Нажатие на имя круга пишет рядом, сколько осталось вне круга.",
    partChosen: "Часть выбрана: нажми на число, чтобы написать его там.",
    partFirst: "Сначала нажми на часть.",
    region: (at, a, b) =>
      at === "in-1"
        ? `${a}, но не ${b}`
        : at === "in-2"
          ? `${b}, но не ${a}`
          : at === "in-1-2"
            ? `и ${a}, и ${b}`
            : `ни ${a}, ни ${b}`,
    regionOfThree: (within, without) => {
      if (within.length === 0) return without.map((one) => `ни ${one}`).join(", ");
      if (within.length === 1) {
        return `${within[0]}, но ${without.map((one) => `не ${one}`).join(" и ")}`;
      }
      const all = within.map((one) => `и ${one}`).join(", ");
      return without.length === 0 ? all : `${all}, но не ${without[0]}`;
    },
    numbers: "Числа",
    filled: "написано",
    counted: "предположено",
    holds: (holds, total) => `${holds}, а не ${total}`,
    asked: "спрошено",
    empty: "пусто",
  }),
};

export type Words = ReturnType<typeof wordsOf>;

/** The panel's words in a language. */
export function text(lang: Language): Words {
  return words[lang];
}

/** What the panel says of a tap the rules refused, by its short code. */
export function refusal(reason: string, lang: Language): string {
  return reasons[lang][reason] ?? words[lang].refused;
}
