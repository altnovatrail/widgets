// The words of a usual day and today in the text language: the panel's name, the two roads, what is
// told over and under them, the buttons that move the place the two meet, and why it goes no
// further. A language it lacks falls back to English.
import type { Language } from "../line/text.js";

interface Words {
  readonly panel: string;
  readonly riddle: string;
  readonly usual: string;
  readonly today: (late: string | null) => string;
  /** A number of minutes, beside what it tells. */
  readonly minutes: (n: number | string) => string;
  /** When the one met set out, and how long they were on foot. */
  readonly walks: (time: string) => string;
  readonly foot: (n: string) => string;
  /** How much sooner they were home, or later, or neither. */
  readonly sooner: (n: string) => string;
  readonly later: (n: string) => string;
  readonly same: string;
  readonly home: string;
  readonly school: string;
  readonly meeting: string;
  readonly undriven: string;
  readonly car: string;
  readonly walker: string;
  readonly won: string;
  readonly clock: string;
  readonly left: string;
  readonly right: string;
  readonly roadEnds: string;
  readonly notOut: string;
  readonly farthest: string;
}

const words: Readonly<Record<Language, Words>> = {
  en: {
    panel: "The road of a usual day and, under it, the road today.",
    riddle: "The road of a usual day, the road today and numbers to choose among.",
    usual: "a usual day",
    today: (late) => (late === null ? "today" : `today, out ${late} late`),
    minutes: (n) => `${n} min`,
    walks: (time) => `on foot from ${time}`,
    foot: (n) => `on foot ${n}`,
    sooner: (n) => `home ${n} sooner`,
    later: (n) => `home ${n} later`,
    same: "home as usual",
    home: "home",
    school: "the far end of the road",
    meeting: "where they meet",
    undriven: "the road not driven",
    car: "the one who drives",
    walker: "the one on foot",
    won: "when they are home",
    clock: "the time where they meet",
    left: "meet a minute further left",
    right: "meet a minute further right",
    roadEnds: "The road ends here.",
    notOut: "Nobody was on the road on foot yet.",
    farthest: "The car turns here on a usual day.",
  },
  ru: {
    panel: "Дорога в обычный день, а под ней дорога сегодня.",
    riddle: "Дорога в обычный день, дорога сегодня и числа на выбор.",
    usual: "обычный день",
    today: (late) => (late === null ? "сегодня" : `сегодня, позже на ${late}`),
    minutes: (n) => `${n} мин`,
    walks: (time) => `пешком с ${time}`,
    foot: (n) => `пешком ${n}`,
    sooner: (n) => `дома на ${n} раньше`,
    later: (n) => `дома на ${n} позже`,
    same: "дома как обычно",
    home: "дом",
    school: "дальний конец дороги",
    meeting: "место встречи",
    undriven: "дорога, которую не проехали",
    car: "кто едет",
    walker: "кто идёт пешком",
    won: "когда они дома",
    clock: "время встречи",
    left: "встреча на минуту левее",
    right: "встреча на минуту правее",
    roadEnds: "Дорога здесь кончается.",
    notOut: "Пешком ещё никто не вышел.",
    farthest: "Здесь машина поворачивает в обычный день.",
  },
};

export const daysSaid = (lang: Language): Words => words[lang];
