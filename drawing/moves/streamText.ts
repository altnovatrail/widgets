// The words of a river with its stream in the text language: the panel's name, the two views, the
// stream's pace, the minutes the boats went out and back, the button that runs them, and what stands
// on the river for a screen reader. A language it lacks falls back to English.
import type { ViewFrom } from "../../kinds/moves/stream.js";
import type { Boat, Floating } from "../../kinds/moves/streamScene.js";
import { RAFT } from "../../kinds/moves/streamScene.js";
import { type Language, thingName } from "../line/text.js";

type Minutes = (n: number | string) => string;

interface Words {
  readonly panel: string;
  readonly riddle: string;
  readonly views: Readonly<Record<ViewFrom, string>>;
  readonly view: string;
  readonly pace: Minutes;
  readonly metres: Minutes;
  readonly out: Minutes;
  readonly back: Minutes;
  readonly all: Minutes;
  readonly button: (n: number) => string;
  readonly met: string;
  readonly bridge: string;
  readonly raft: string;
  /** What the numbers are for a screen reader. */
  readonly paceSaid: string;
  readonly metresSaid: string;
  readonly minutesSaid: string;
  readonly upstream: string;
  readonly downstream: string;
}

/** «минута», «минуты» or «минут» by the number before it. */
function minutesRu(n: number): string {
  const [ten, one] = [Math.floor(n / 10) % 10, n % 10];
  if (ten === 1 || one === 0 || one > 4) return "минут";
  return one === 1 ? "минута" : "минуты";
}

const words: Readonly<Record<Language, Words>> = {
  en: {
    panel: "A river with its stream and all that goes along it.",
    riddle: "A river with its stream and numbers to choose among.",
    views: { bank: "From the bank", water: "From the water" },
    view: "from where the river is seen",
    pace: (n) => `Stream: ${n} m a minute →`,
    metres: (n) => `${n} m`,
    out: (n) => `out ${n}`,
    back: (n) => `back ${n}`,
    all: (n) => `in all ${n} min`,
    button: (n) => `+${n} ${n === 1 ? "minute" : "minutes"}`,
    met: "They are together again.",
    bridge: "the bridge",
    raft: "raft",
    paceSaid: "the stream",
    metresSaid: "from the bridge to where they meet",
    minutesSaid: "minutes",
    upstream: "up the stream",
    downstream: "down the stream",
  },
  ru: {
    panel: "Река с течением и всё, что по ней плывёт.",
    riddle: "Река с течением и числа на выбор.",
    views: { bank: "С берега", water: "С воды" },
    view: "откуда видно реку",
    pace: (n) => `Течение: ${n} м в минуту →`,
    metres: (n) => `${n} м`,
    out: (n) => `туда ${n}`,
    back: (n) => `обратно ${n}`,
    all: (n) => `всего ${n} мин`,
    button: (n) => `+${n} ${minutesRu(n)}`,
    met: "Они снова вместе.",
    bridge: "мост",
    raft: "плот",
    paceSaid: "течение",
    metresSaid: "от моста до места встречи",
    minutesSaid: "минуты",
    upstream: "против течения",
    downstream: "по течению",
  },
};

export const streamSaid = (lang: Language): Words => words[lang];

/** What floats, by its picture, or a raft. */
export const floatsSaid = (floats: Floating, lang: Language): string =>
  floats === RAFT ? words[lang].raft : thingName({ picture: floats }, lang);

/** A boat by its name, or by its picture. */
export const boatSaid = ({ name, picture }: Boat, lang: Language): string =>
  name ?? thingName({ picture }, lang);
