// The panel's words in the interface language: the tags of the card chosen and of a card the
// tutor shows, what a thing's number and a faded thing say, the parts' labels for a screen reader and the log of calls, what the panel says to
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
    "not-countable": "That is no count to lay here.",
  },
  ru: {
    "not-choosable": "Эту карточку не выбирают.",
    "no-part": "Такой карточки нет.",
    "not-countable": "Такого счёта здесь нет.",
  },
};

// What a language says in words of its own; the rest of the panel's words are put together from
// them alike in every language.
interface Phrases {
  readonly chosenTag: string;
  readonly pipShows: string;
  readonly chosen: string;
  /** Leads a thing's number, as a count or the taps lay it. */
  readonly numbered: string;
  /** A thing a count of kinds leaves faded. */
  readonly faded: string;
  readonly refused: string;
  readonly panel: string;
  readonly keys: string;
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
}

function wordsOf(said: Phrases) {
  const left = (n: number) => `${said.left} ${n}`;
  return {
    ...said,
    row: (card: string) => `${said.row} ${card}`,
    number: (n: number) => `${said.numbered} ${n}`,
    cell: (card: string, column: string) => `${card}, ${column}`,
    distance: (n: number) => (n === 0 ? said.metShort : `${said.toAnswer} ${n}`),
    counted: left,
    noneCounted: said.unreachable,
    best: left,
  };
}

const words = {
  en: wordsOf({
    chosenTag: "my choice",
    pipShows: "Pip shows",
    chosen: "chosen",
    numbered: "number",
    faded: "faded",
    refused: "That tap is not allowed.",
    panel: "Cards.",
    keys: "Arrows move among what a tap chooses or counts by; Enter or Space taps there: it chooses or lets go, lays a count or takes it back.",
    table: "Table of signs",
    row: "Row",
    toAnswer: "Taps left to the answer:",
    left: "Taps left:",
    unreachable: "The answer cannot be chosen from here.",
    readOff: "No tap here chooses the answer: it is read off the cards.",
    metShort: "The answer is chosen.",
    short: "The answer can still be chosen.",
    layered: "Choices by taps from the start",
  }),
  ru: wordsOf({
    chosenTag: "мой выбор",
    pipShows: "Пип показывает",
    chosen: "выбрано",
    numbered: "номер",
    faded: "бледная",
    refused: "Так выбрать нельзя.",
    panel: "Карточки.",
    keys: "Стрелки ведут по тому, что выбирают или чем считают касанием; Enter или пробел касается там: выбирает или снимает выбор, кладёт счёт или убирает его.",
    table: "Таблица признаков",
    row: "Строка",
    toAnswer: "Касаний до ответа:",
    left: "Осталось касаний:",
    unreachable: "Отсюда ответ не выбрать.",
    readOff: "Касанием ответ здесь не выбрать: его читают по карточкам.",
    metShort: "Ответ выбран.",
    short: "Ответ ещё можно выбрать.",
    layered: "Выборы по числу касаний от начала",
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
