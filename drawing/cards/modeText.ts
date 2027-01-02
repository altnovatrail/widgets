// The words of the panels of cards' modes with a root member of their own, in the text language:
// what stands under a card and over a heap, the list and its button, the places of a date and a
// time, what a tap did and why the rules refused one, and the parts' labels for a screen reader.
import type { Pair } from "../../kinds/cards/places.js";
import type { Language } from "./text.js";

/** What every mode says of itself: the panel's name and what the keys do. */
interface Named {
  readonly panel: string;
  readonly keys: string;
}

export interface ModeText {
  readonly heaps: Named;
  readonly set: Named;
  readonly places: Named;
  readonly reasons: Readonly<Record<string, string>>;
  readonly refused: string;
  /** The caption of what stands under the cards, before a tap wrote any and after. */
  readonly primes: string;
  readonly showPrimes: string;
  readonly rests: (by: number) => string;
  readonly showRests: (by: number) => string;
  readonly under: (card: number) => string;
  readonly untold: string;
  readonly rest: (left: number, by: number) => string;
  readonly heap: (n: number) => string;
  readonly shares: (n: number) => string;
  readonly product: string;
  readonly sum: string;
  readonly tooLarge: string;
  readonly empty: string;
  readonly inHeap: (name: string) => string;
  readonly taken: string;
  readonly goes: string;
  readonly answer: string;
  readonly heapFirst: string;
  readonly slotFirst: string;
  /** The primes that no heap shares, and what there is to say where no laying is right. */
  readonly lone: string;
  readonly noLaying: string;
  readonly stand: string;
  readonly picked: string;
  readonly place: (n: number) => string;
  readonly keep: string;
  readonly list: (found: number) => string;
  readonly begins: (digit: string) => string;
  readonly kept: string;
  readonly notKept: string;
  readonly orders: (n: number) => string;
  readonly stands: string;
  readonly without: (digit: number, left: number, more: number) => string;
  readonly missed: string;
  readonly pairs: Readonly<Record<Pair, string>>;
  readonly spare: string;
  readonly given: string;
  readonly wrong: Readonly<Record<string, (pair: string) => string>>;
}

const en: ModeText = {
  heaps: {
    panel: "Number cards and heaps.",
    keys: "Arrows move among the cards and the heaps; Enter or Space taps there; Escape lets a card go.",
  },
  set: {
    panel: "Digits to pick, and the number they make.",
    keys: "Arrows move among the digits; Enter or Space picks a digit or lets it go.",
  },
  places: {
    panel: "Digit cards and the places to lay them in.",
    keys: "Arrows move among the cards and the places; Enter or Space taps there; Escape lets a card go.",
  },
  reasons: {
    "not-choosable": "This card is not one to choose.",
    "no-part": "There is no such card.",
    "zero-first": "No number begins with 0.",
    "set-full": "Let one digit go first.",
    "not-full": "Fill every place first.",
    "kept-already": "It is in the list already.",
    "all-kept": "The list has them all.",
    "no-month": "There is no such month.",
    "no-day": "No month has such a day.",
    "no-hour": "There is no such hour.",
    "no-minute": "There are no such minutes.",
    "day-past-month": "That month has no such day.",
    "no-way": "The other cards fit nothing here.",
    "not-open": "This place is not filled now.",
    "not-laid": "No card lies there.",
  },
  refused: "That tap is not allowed.",
  primes: "Under each card: its primes",
  showPrimes: "Tap a card to show the primes",
  rests: (by) => `Under each card: what is left over by ${by}`,
  showRests: (by) => `Tap a card: what is left over by ${by}?`,
  under: (card) => `under ${card}`,
  untold: "not shown yet",
  rest: (left, by) => `${left} left over by ${by}`,
  heap: (n) => `Heap ${n}`,
  shares: (n) => (n === 1 ? "1 share" : `${n} shares`),
  product: "product",
  sum: "sum",
  tooLarge: "too large",
  empty: "empty",
  inHeap: (name) => `in ${name}`,
  taken: "taken up",
  goes: "goes",
  answer: "the answer",
  heapFirst: "First tap a card, then a heap.",
  slotFirst: "First tap a card, then a place.",
  lone: "no partner:",
  noLaying: "These cards make no such heaps",
  stand: "They fall into the heaps",
  picked: "picked",
  place: (n) => `place ${n}`,
  keep: "Write down",
  list: (found) => `In the list: ${found}`,
  begins: (digit) => `begin with ${digit}`,
  kept: "found",
  notKept: "not found yet",
  orders: (n) => `${n} orders, one and the same picking`,
  stands: "stands as the rule says",
  without: (digit, left, more) => `Without ${digit}: ${left}. With ${digit}: ${more} more`,
  missed: "forgotten",
  pairs: { day: "day", month: "month", hours: "hours", minutes: "minutes" },
  spare: "not asked",
  given: "laid already",
  wrong: {
    "no-day": (pair) => `${pair} is no day`,
    "no-month": (pair) => `${pair} is no month`,
    "no-hour": (pair) => `${pair} is no hour`,
    "no-minute": (pair) => `${pair} is no number of minutes`,
    "day-past-month": (pair) => `that month has no day ${pair}`,
  },
};

const sharesRu = (n: number): string => (n === 1 ? "1 доля" : n < 5 ? `${n} доли` : `${n} долей`);

const ru: ModeText = {
  heaps: {
    panel: "Карточки с числами и кучки.",
    keys: "Стрелки ходят по карточкам и кучкам; Enter или пробел — касание; Escape отпускает карточку.",
  },
  set: {
    panel: "Цифры на выбор и число из них.",
    keys: "Стрелки ходят по цифрам; Enter или пробел берёт цифру или отпускает её.",
  },
  places: {
    panel: "Карточки с цифрами и места для них.",
    keys: "Стрелки ходят по карточкам и местам; Enter или пробел — касание; Escape отпускает карточку.",
  },
  reasons: {
    "not-choosable": "Эту карточку не выбирают.",
    "no-part": "Такой карточки нет.",
    "zero-first": "Число не начинается с 0.",
    "set-full": "Сначала отпусти одну цифру.",
    "not-full": "Сначала заполни все места.",
    "kept-already": "Это уже есть в списке.",
    "all-kept": "В списке уже всё.",
    "no-month": "Такого месяца нет.",
    "no-day": "Такого дня нет ни в одном месяце.",
    "no-hour": "Такого часа нет.",
    "no-minute": "Столько минут не бывает.",
    "day-past-month": "В этом месяце нет такого дня.",
    "no-way": "Остальные карточки не подходят.",
    "not-open": "Это место сейчас не заполняют.",
    "not-laid": "Там нет карточки.",
  },
  refused: "Так коснуться нельзя.",
  primes: "Под карточкой — её простые множители",
  showPrimes: "Коснись карточки: показать простые",
  rests: (by) => `Под карточкой — остаток от деления на ${by}`,
  showRests: (by) => `Коснись карточки: остаток от деления на ${by}`,
  under: (card) => `под ${card}`,
  untold: "ещё не показано",
  rest: (left, by) => `остаток от деления на ${by}: ${left}`,
  heap: (n) => `Кучка ${n}`,
  shares: sharesRu,
  product: "произведение",
  sum: "сумма",
  tooLarge: "слишком большое",
  empty: "пусто",
  inHeap: (name) => `лежит: ${name}`,
  taken: "взята",
  goes: "лишняя",
  answer: "ответ",
  heapFirst: "Сначала карточка, потом кучка.",
  slotFirst: "Сначала карточка, потом место.",
  lone: "без пары:",
  noLaying: "Из этих карточек таких кучек не сложить",
  stand: "Раскладываются по кучкам",
  picked: "взята",
  place: (n) => `место ${n}`,
  keep: "Записать",
  list: (found) => `В списке: ${found}`,
  begins: (digit) => `начинаются с ${digit}`,
  kept: "найдено",
  notKept: "ещё не найдено",
  orders: (n) => `${n === 2 ? "2 порядка" : `${n} порядков`} — один и тот же набор`,
  stands: "стоит по правилу",
  without: (digit, left, more) => `Без ${digit}: ${left}. А с ${digit} — ещё ${more}`,
  missed: "забыто",
  pairs: { day: "день", month: "месяц", hours: "часы", minutes: "минуты" },
  spare: "не спрашивают",
  given: "уже лежит",
  wrong: {
    "no-day": (pair) => `${pair} — не день`,
    "no-month": (pair) => `${pair} — не месяц`,
    "no-hour": (pair) => `${pair} — не час`,
    "no-minute": (pair) => `${pair} — столько минут не бывает`,
    "day-past-month": (pair) => `в этом месяце нет дня ${pair}`,
  },
};

const texts: Readonly<Record<Language, ModeText>> = { en, ru };

/** The words of the modes in a language. */
export const modeText = (lang: Language): ModeText => texts[lang];

/** Why the rules refused a tap, in the words of a child; any other reason, that the tap is none. */
export const whyRefused = ({ reasons, refused }: ModeText, reason: string): string =>
  reasons[reason] ?? refused;
