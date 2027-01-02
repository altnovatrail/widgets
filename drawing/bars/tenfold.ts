// The panel of a point moved of bars, worked out with no DOM from the scene, the state and the width:
// the short strip, one share, with its name and its number beside it; the long one under it, to the
// same scale, ten such shares or one and ninety-nine more, of which the strip then leaves out the
// middle; the line of the number told, with how many shares are painted; the numbers to write as
// cards; how many shares, where they are asked; and the options. Every number is a whole count of
// tenths or hundredths and is written as the decimal it is by the one rule of the widgets. A number
// supposed stands at its "?" and brings the other strip's, and the line of the number told says what
// the two come to.
import { chosenIn } from "../../kinds/bars/choice.js";
import { ASKED_PART } from "../../kinds/bars/ratioParts.js";
import type { Option } from "../../kinds/bars/scene.js";
import { numberPart } from "../../kinds/bars/stripsParts.js";
import {
  markedOf,
  marksOf,
  shiftSupposed,
  type TenfoldMove,
  type TenfoldScene,
  type TenfoldState,
  writtenOf,
} from "../../kinds/bars/tenfold.js";
import { MARKED_PART, ONE_PART, TOLD_PART, tenthPart } from "../../kinds/bars/tenfoldParts.js";
import { type Device, device, reckon } from "../cards/picture.js";
import { decimalText } from "../decimal.js";
import type { Box } from "../frame.js";
import type { Language } from "../line/text.js";
import type { LaidPill } from "../panel.js";
import { askLine, type LaidAsk } from "./counter.js";
import { endNumber, numberCards, optionsUnder } from "./laidNumbers.js";
import {
  type LaidCard,
  type Line,
  lineBeside,
  lineIn,
  type ModeLook,
  type ModeTarget,
  pillTargets,
} from "./modePanel.js";
import { type LaidNumber, PERCENT_SIZES } from "./percent.js";
import {
  comesText,
  moreText,
  sharesText,
  shiftedText,
  toldText,
  writeText,
} from "./tenfoldText.js";

/** A piece of a strip: one share, or the ninety-nine past the first. */
export interface LaidShare {
  /** The place on the long strip, from 1; 0 for the short strip. */
  readonly at: number;
  readonly box: Box;
  readonly shares: number;
  readonly painted: boolean;
  /** What a tap on it paints, or null where the told number never covers it. */
  readonly mark: number | null;
  readonly text: string | null;
}

/** A strip's line: its name, its number, and the number's place where one stands there or is asked. */
export interface LaidName {
  readonly name: Line;
  readonly number: LaidNumber | null;
}

export interface TenfoldLayout {
  readonly width: number;
  readonly height: number;
  readonly device: Device;
  readonly names: readonly [LaidName, LaidName];
  readonly short: LaidShare;
  readonly long: readonly LaidShare[];
  readonly told: { readonly words: Line; readonly number: LaidNumber; readonly box: Box } | null;
  /** How many shares are painted, or what the two strips come to under a number supposed. */
  readonly marked: { readonly words: Line; readonly n: number; readonly box: Box } | null;
  readonly comes: {
    readonly words: Line;
    readonly number: LaidNumber;
    readonly fits: boolean;
  } | null;
  readonly writeWords: Line | null;
  readonly cards: readonly LaidCard[];
  /** How many shares, asked on a line of its own; a strip's number is asked on the strip's. */
  readonly asked: LaidAsk | null;
  readonly options: readonly LaidPill<Option>[];
  readonly chosen: string | null;
}

/** The room of a strip's number at the end of its line. */
const NUMBER = { phone: 76, ipad: 110 } as const;
/** The room the words beside the cards keep. */
const WRITE_WORDS = 52;

/** The number of a strip and of both, each as so many parts by so many digits after the point. */
interface Reckoned {
  readonly one: string;
  readonly ten: string;
  readonly comes: string;
  readonly fits: boolean;
}

/** What the strips are under a number of a share or of the long strip, exact in its finest digits. */
function reckoned(scene: TenfoldScene, n: number, of: "one" | "ten", lang: Language): Reckoned {
  const { times, tells, told } = scene;
  // A share of a number in tenths may run a place or two past them, so all counts in those.
  const places = scene.places + (times === 10 ? 1 : 2);
  const one = of === "one" ? n * times : n;
  const ten = one * times;
  const comes = tells === "gap" ? ten - one : ten + one;
  const says = (count: number) => decimalText(count, places, lang);
  return { one: says(one), ten: says(ten), comes: says(comes), fits: comes === told * times };
}

/** What stands for the strips' numbers: those supposed, those written, or none. */
function numbersOf(scene: TenfoldScene, state: TenfoldState, lang: Language) {
  const supposed = shiftSupposed(scene, state);
  const written = writtenOf(scene, state);
  if (supposed !== null) {
    const own = reckoned(scene, supposed, scene.goal === "ten" ? "ten" : "one", lang);
    return { now: own, is: "trying", supposed: true } as const;
  }
  const now = written === null ? null : reckoned(scene, written, "one", lang);
  return { now, is: "told", supposed: false } as const;
}

/** The long strip's pieces: ten shares, or a share and what is past it to the strip's end. */
function longBoxes({ bites }: TenfoldScene, x: number, y: number, each: number, room: number) {
  let at = x;
  return bites.map((shares): Box => {
    const width = shares === 1 ? each : room - (at - x);
    const box = { x: at, y, width, height: 0 };
    at += width;
    return box;
  });
}

/** How many shares a tap on each piece of the long strip paints, from the left. */
function marksFrom(scene: TenfoldScene): readonly number[] {
  const marks = marksOf(scene);
  return scene.tells === "gap" ? [...marks].reverse() : marks.slice(1);
}

/** Whether a piece of the long strip is painted, by what a tap on it paints. */
const isPainted = (marked: number, mark: number): boolean => marked >= mark;

/** The panel of a scene of a point moved at a state, a width and a language. */
export function tenfoldLayout(
  scene: TenfoldScene,
  state: TenfoldState,
  width: number,
  look: ModeLook,
): TenfoldLayout {
  const { lang, hidden = [], hosted = false } = look;
  const on = device(width);
  const s = PERCENT_SIZES[on];
  const { card, line } = s;
  const ends = { from: s.edge, to: width - s.edge };
  const room = ends.to - ends.from;
  const shown = (id: string) => !hidden.includes(id);
  const writes = (n: number) => decimalText(n, scene.places, lang);
  const marked = markedOf(scene, state);
  const { now, is, supposed } = numbersOf(scene, state, lang);
  const text = now?.one ?? null;
  const number = NUMBER[on];

  /** A strip's number: what stands there, the "?", or nothing. */
  const numberOn = (of: "one" | "ten", y: number): LaidNumber | null => {
    const asked = scene.goal === of && shown(ASKED_PART);
    const at = { to: ends.to, y, width: number };
    if (now !== null) return endNumber(now[of], is, at, s);
    return asked ? endNumber("?", "asked", at, s) : null;
  };

  let y = s.top;
  const each = room / 10;
  const both = scene.tells === "both";
  const short: LaidShare = {
    at: 0,
    box: { x: ends.from, y, width: each, height: s.strip },
    shares: 1,
    painted: both && isPainted(marked, 1),
    mark: both && scene.marks ? 1 : null,
    text,
  };
  const beside = ends.from + each + 8;
  const above = y + (s.strip - line.room) / 2;
  const first: LaidName = {
    name: lineIn(scene.names[0], beside, y + s.strip / 2, ends.to - number - beside - 4, line.size),
    number: numberOn("one", above),
  };
  y += s.strip + s.between;
  const second: LaidName = {
    name: lineIn(scene.names[1], ends.from, y + line.room / 2, room - number - 4, line.size),
    number: numberOn("ten", y),
  };
  y += line.room;
  const marks = marksFrom(scene);
  const long = longBoxes(scene, ends.from, y, each, room).map((box, i): LaidShare => {
    const shares = scene.bites[i] as number;
    const mark = marks[i] as number;
    return {
      at: i + 1,
      box: { ...box, height: s.strip },
      shares,
      painted: isPainted(marked, mark),
      mark: scene.marks ? mark : null,
      text: shares === 1 ? text : moreText(shares, lang),
    };
  });
  y += s.strip + 5;
  let foot = y - 5;

  const middle = y + line.room / 2;
  let told: TenfoldLayout["told"] = null;
  const half = room / 2 - 4;
  if (shown(TOLD_PART)) {
    const says = writes(scene.told);
    const wide = Math.max(line.number, reckon(says) * line.number) + 4;
    const own = lineBeside(toldText(scene.tells, lang), ends.from, middle, half - wide, line.size);
    const x = own.x + own.room + 4;
    const place = { x: x + wide / 2, y: middle, size: line.number, room: wide };
    const box = { x, y, width: wide, height: line.room };
    told = {
      words: own,
      number: { place, text: says, is: "told", box },
      box: { ...box, x: own.x, width: x + wide - own.x },
    };
    foot = y + line.room;
  }
  let count: TenfoldLayout["marked"] = null;
  let comes: TenfoldLayout["comes"] = null;
  const right = ends.to - half;
  const end = half - number + 20;
  if (supposed && now !== null) {
    const at = { to: ends.to, y, width: number - 20 };
    comes = {
      words: lineIn(comesText(lang), right, middle, end - 4, line.size),
      number: endNumber(now.comes, "trying", at, s),
      fits: now.fits,
    };
    foot = y + line.room;
  } else if (scene.marks && shown(MARKED_PART)) {
    const words = lineBeside(sharesText(lang), right, middle, half - 40, line.size);
    count = { words, n: marked, box: { x: right, y, width: half, height: line.room } };
    foot = y + line.room;
  }
  y += line.room;

  let writeWords: Line | null = null;
  let cards: readonly LaidCard[] = [];
  if (scene.numbers !== null) {
    y += card.above;
    const numbers = scene.numbers.map((n) => ({ id: numberPart(n), n, text: writes(n) }));
    const at = { from: ends.from + WRITE_WORDS, to: ends.to, y };
    const laid = numberCards(numbers, writtenOf(scene, state), at, s);
    cards = hosted ? [] : laid.cards.filter(({ id }) => shown(id));
    if (cards.length > 0) {
      const space = laid.from - ends.from - card.gap;
      writeWords = lineIn(writeText(lang), ends.from, y + card.height / 2, space, card.face);
    }
    y += card.height;
    if (cards.length > 0) foot = y;
  }

  let asked: LaidAsk | null = null;
  if (scene.goal === "shares") {
    y += 4;
    if (shown(ASKED_PART)) {
      const at = { x: s.edge, y, width: room };
      asked = askLine(shiftedText("shares", scene, lang), null, scene.answer, at, s);
      foot = y + line.room;
    }
    y += line.room;
  }
  // A count of shares is a whole number, and every other option one of the scene's tenths.
  const options =
    scene.goal === "shares" || scene.options === null
      ? scene.options
      : scene.options.map(({ id }) => ({ id, label: writes(Number(id)) }));
  return {
    width,
    device: on,
    names: [first, second],
    short,
    long,
    told,
    marked: count,
    comes,
    writeWords,
    cards,
    asked,
    ...optionsUnder({ options }, { hidden, width, top: y, foot }, s),
    chosen: chosenIn(scene, state),
  };
}

/** The targets of the panel, in the order the keys walk them. */
export const tenfoldTargets = (l: TenfoldLayout): ModeTarget<TenfoldMove>[] => [
  ...[l.short, ...l.long].flatMap(({ at, box, mark }) =>
    mark === null ? [] : [{ id: at === 0 ? ONE_PART : tenthPart(at), box, move: { mark } }],
  ),
  ...l.cards.map(({ id, n, box }) => ({ id, box, move: { write: n } })),
  ...pillTargets(l.options),
];
