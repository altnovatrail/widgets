// The drawing's words in the interface language: the parts' labels for a screen reader and the
// log of calls, the bar's buttons and the jumps', the counters' names, what it says of a move
// the rules refused, and what it says of the solver where a lesson's step or the tutor asks. A
// language it lacks falls back to English.

export type Language = "en" | "ru";

/** The drawing's language for an interface language's tag, by its primary subtag. */
export function language(tag: string): Language {
  return tag.toLowerCase().split("-")[0] === "ru" ? "ru" : "en";
}

const reasons: Record<Language, Record<string, string>> = {
  en: {
    "no-place": "There is no such place on the line.",
    taken: "A post stands there already.",
    end: "An end of the line is no place to cut.",
    cut: "It is cut there already.",
    "not-a-jump": "The jumper jumps forward or back.",
    "no-back": "The jumper does not jump back here.",
    "off-line": "That jump would land off the line.",
  },
  ru: {
    "no-place": "Такого места на линии нет.",
    taken: "Там уже стоит столб.",
    end: "Конец линии не пилят.",
    cut: "Там уже распилено.",
    "not-a-jump": "Прыгают только вперёд или назад.",
    "no-back": "Назад здесь не прыгают.",
    "off-line": "Этот прыжок уведёт с линии.",
  },
};

const counters: Record<Language, Record<string, string>> = {
  en: {
    posts: "Posts",
    gaps: "Gaps",
    length: "Length",
    cuts: "Cuts",
    pieces: "Pieces",
    at: "Place",
    distance: "Distance",
  },
  ru: {
    posts: "Столбы",
    gaps: "Промежутки",
    length: "Длина",
    cuts: "Распилы",
    pieces: "Куски",
    at: "Место",
    distance: "Расстояние",
  },
};

const words = {
  en: {
    undo: "Undo",
    reset: "Start again",
    refused: "That move is not allowed.",
    spacing: "Between places",
    most: "the most",
    least: "the least",
    jump: (back: boolean, upright: boolean): string =>
      upright ? (back ? "Jump down" : "Jump up") : back ? "Jump back" : "Jump forward",
    line: (places: number, first: number, last: number, shape: string) =>
      `${shape === "upright" ? "An upright line" : shape === "row" ? "A line" : "A ring"} of ${places} places, from ${first} to ${last}.`,
    keys: "Arrows move along the places.",
    enter: (what: "post" | "cut" | "jump"): string =>
      what === "post"
        ? "Enter puts a post on the place."
        : what === "cut"
          ? "Enter cuts the line at the place."
          : "Enter on a place the jumper lands on jumps there.",
    shiftCut: "Shift and Enter cut the line at the place.",
    cutHow: "To cut the line, draw across it at a place.",
    place: (n: number) => `Place ${n}`,
    post: "a post",
    cutAt: "cut",
    start: "the jumper's start",
    gap: (a: number, b: number): string =>
      a === b ? `The gap round from ${a} back to it` : `The gap from ${a} to ${b}`,
    jumper: (n: number) => `The jumper, on place ${n}`,
    distance: (n: number) => (n === 0 ? "The goal is met." : `Moves left to the goal: ${n}`),
    unreachable: "The goal cannot be met from here.",
    counted: (n: number) =>
      n === 0 ? "This state is counted." : `Moves left to a state counted: ${n}`,
    noneCounted: "No state counted is left to reach.",
    best: (n: number) => (n === 0 ? "The best is reached." : `Moves left to the best: ${n}`),
    metShort: "The goal is met, but its best is out of reach now.",
    short: "The goal can still be met, but not at its best.",
    layered: "States by moves from the start",
  },
  ru: {
    undo: "Отменить",
    reset: "Заново",
    refused: "Так ходить нельзя.",
    spacing: "Между местами",
    most: "наибольшее",
    least: "наименьшее",
    jump: (back: boolean, upright: boolean): string =>
      upright ? (back ? "Прыжок вниз" : "Прыжок вверх") : back ? "Прыжок назад" : "Прыжок вперёд",
    line: (places: number, first: number, last: number, shape: string) =>
      `${shape === "upright" ? "Вертикальная линия" : shape === "row" ? "Линия" : "Кольцо"} из ${places} мест, от ${first} до ${last}.`,
    keys: "Стрелки ведут по местам.",
    enter: (what: "post" | "cut" | "jump"): string =>
      what === "post"
        ? "Enter ставит столб на место."
        : what === "cut"
          ? "Enter пилит линию у места."
          : "Enter на месте, куда прыгун попадает, — прыжок туда.",
    shiftCut: "Shift и Enter пилят линию у места.",
    cutHow: "Чтобы распилить линию, проведите поперёк неё у места.",
    place: (n: number) => `Место ${n}`,
    post: "столб",
    cutAt: "распил",
    start: "старт прыгуна",
    gap: (a: number, b: number): string =>
      a === b ? `Промежуток по кругу от ${a} к нему же` : `Промежуток от ${a} до ${b}`,
    jumper: (n: number) => `Прыгун на месте ${n}`,
    distance: (n: number) => (n === 0 ? "Цель выполнена." : `Осталось ходов до цели: ${n}`),
    unreachable: "Отсюда цель не выполнить.",
    counted: (n: number) =>
      n === 0 ? "Это состояние засчитано." : `Осталось ходов до засчитанного: ${n}`,
    noneCounted: "Засчитанного состояния отсюда не достичь.",
    best: (n: number) => (n === 0 ? "Лучшее достигнуто." : `Осталось ходов до лучшего: ${n}`),
    metShort: "Цель выполнена, но лучшего теперь не достичь.",
    short: "Цель ещё выполнима, но не лучшим образом.",
    layered: "Состояния по числу ходов от начала",
  },
};

export type Words = (typeof words)["en"];

/** The drawing's words in a language. */
export function text(lang: Language): Words {
  return words[lang];
}

/** What the drawing says of a move the rules refused, by its short code. */
export function refusal(reason: string, lang: Language): string {
  return reasons[lang][reason] ?? words[lang].refused;
}

/** A counter's name, the code itself for a counter the words lack. */
export function counterName(name: string, lang: Language): string {
  return counters[lang][name] ?? name;
}
