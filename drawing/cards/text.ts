// The panel's words in the interface language: the tags of the card chosen and of a card the
// tutor shows, the parts' labels for a screen reader and the log of calls, what the panel says to
// a screen reader of the card the keys reach and of a tap the rules refused, and what it says of
// the solver where a lesson's step asks. A language it lacks falls back to English.

export type Language = "en" | "ru";

/** The panel's language for an interface language's tag, by its primary subtag. */
export function language(tag: string): Language {
  return tag.toLowerCase().split("-")[0] === "ru" ? "ru" : "en";
}

const reasons: Record<Language, Record<string, string>> = {
  en: {
    "not-choosable": "This card is not one to choose.",
    "no-part": "There is no such card.",
  },
  ru: {
    "not-choosable": "Эту карточку не выбирают.",
    "no-part": "Такой карточки нет.",
  },
};

const words = {
  en: {
    chosenTag: "my choice",
    pipShows: "Pip shows",
    chosen: "chosen",
    refused: "That tap is not allowed.",
    panel: "Cards.",
    keys: "Arrows move among the cards to choose; Enter or Space chooses one, or lets it go.",
    table: "Table of signs",
    row: (card: string) => `Row ${card}`,
    cell: (card: string, column: string) => `${card}, ${column}`,
    distance: (n: number) => (n === 0 ? "The answer is chosen." : `Taps left to the answer: ${n}`),
    unreachable: "The answer cannot be chosen from here.",
    counted: (n: number) => `Taps left: ${n}`,
    noneCounted: "The answer cannot be chosen from here.",
    best: (n: number) => `Taps left: ${n}`,
    metShort: "The answer is chosen.",
    short: "The answer can still be chosen.",
    layered: "Choices by taps from the start",
  },
  ru: {
    chosenTag: "мой выбор",
    pipShows: "Пип показывает",
    chosen: "выбрано",
    refused: "Так выбрать нельзя.",
    panel: "Карточки.",
    keys: "Стрелки ведут по карточкам для выбора; Enter или пробел выбирает карточку или снимает выбор.",
    table: "Таблица признаков",
    row: (card: string) => `Строка ${card}`,
    cell: (card: string, column: string) => `${card}, ${column}`,
    distance: (n: number) => (n === 0 ? "Ответ выбран." : `Касаний до ответа: ${n}`),
    unreachable: "Отсюда ответ не выбрать.",
    counted: (n: number) => `Осталось касаний: ${n}`,
    noneCounted: "Отсюда ответ не выбрать.",
    best: (n: number) => `Осталось касаний: ${n}`,
    metShort: "Ответ выбран.",
    short: "Ответ ещё можно выбрать.",
    layered: "Выборы по числу касаний от начала",
  },
};

export type Words = (typeof words)["en"];

/** The panel's words in a language. */
export function text(lang: Language): Words {
  return words[lang];
}

/** What the panel says of a tap the rules refused, by its short code. */
export function refusal(reason: string, lang: Language): string {
  return reasons[lang][reason] ?? words[lang].refused;
}
