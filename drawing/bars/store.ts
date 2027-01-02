// The panel of a store that is refilled of bars, worked out with no DOM from the scene, the state and
// the width: for each story told its takers and its time over a strip of the pieces they took, its
// number at the strip's end; what came in its days laid off the end of the strip once a growth is set,
// so that what stays is the store, and a line down both strips where the two stores are one; the
// count of what comes in; the last story, its takers as tokens with those set apart in the look of
// what comes in, over the store, which the others take so many a day; the count of those set apart;
// the number asked, in the story's own words where it is its time; and the options. Every strip
// stands to one scale. A time supposed lays what the last takers take over what there is for them,
// and rings what is left over or lacks.
import { chosenIn } from "../../kinds/bars/choice.js";
import { ASKED_PART } from "../../kinds/bars/ratioParts.js";
import type { Option } from "../../kinds/bars/scene.js";
import {
  apartOf,
  daysSupposed,
  growthOf,
  isKnown,
  type StoreMove,
  type StoreScene,
  type StoreState,
  takenIn,
} from "../../kinds/bars/store.js";
import { APART_PARTS, GROWTH_PARTS, storePart, takenPart } from "../../kinds/bars/storeParts.js";
import { type Device, device } from "../cards/picture.js";
import type { Box } from "../frame.js";
import type { LaidPill } from "../panel.js";
import { askLine, counterLine, counterWidth, type LaidAsk, type LaidCounter } from "./counter.js";
import { endNumber, optionsUnder } from "./laidNumbers.js";
import {
  type Line,
  lineBeside,
  lineIn,
  type ModeLook,
  type ModeTarget,
  pillTargets,
} from "./modePanel.js";
import { type LaidNumber, PERCENT_SIZES } from "./percent.js";
import { apartText, comesText, firstText, storyText, takersText } from "./storeText.js";

/** A strip of pieces: those of the store, those that came in after them, and where each day ends. */
export interface LaidPieces {
  readonly box: Box;
  readonly store: Box;
  readonly came: Box | null;
  readonly days: readonly number[];
}

/** A story told, laid. */
export interface LaidStory {
  /** The place, from 1. */
  readonly at: number;
  readonly title: Line;
  readonly pieces: LaidPieces;
  /** How many it took, at the strip's end; null where the step hides it. */
  readonly taken: LaidNumber | null;
  /** What stays once the growth is off, written in the store; null with no growth set or hidden. */
  readonly store: { readonly n: number; readonly box: Box } | null;
  readonly box: Box;
}

/** A number told with its words: the store at first, what comes in. */
export interface LaidTold {
  readonly words: Line;
  readonly number: LaidNumber;
}

/** The last story laid: its takers, those set apart, and what they take. */
export interface LaidLast {
  readonly title: Line;
  readonly tokens: readonly { readonly box: Box; readonly apart: boolean }[];
  /** The store with the bites of a day; null while it is not known. */
  readonly pieces: LaidPieces | null;
  readonly place: Box;
  /** Under a time supposed, what the takers take, and how the two differ. */
  readonly tried: {
    readonly taken: Box;
    readonly takes: number;
    readonly there: number;
    readonly numbers: readonly [LaidNumber, LaidNumber];
    readonly broken: Box | null;
  } | null;
  readonly box: Box;
}

export interface StoreLayout {
  readonly width: number;
  readonly height: number;
  readonly device: Device;
  readonly told: readonly LaidTold[];
  readonly stories: readonly LaidStory[];
  /** Where both stories leave one store, the line over the end of each. */
  readonly even: {
    readonly x: number;
    readonly runs: readonly (readonly [number, number])[];
  } | null;
  readonly growth: LaidCounter | null;
  readonly last: LaidLast | null;
  readonly apart: LaidCounter | null;
  readonly asked: LaidAsk | null;
  readonly options: readonly LaidPill<Option>[];
  readonly chosen: string | null;
}

/** What a strip of a phone's panel and an iPad's is measured by, and its number's room. */
const STRIPS = {
  phone: { strip: 22, token: 15, number: 38, between: 5 },
  ipad: { strip: 32, token: 22, number: 52, between: 10 },
} as const;
/** The least width between two days' ends that is drawn. */
const LEAST_DAY = 3;

/** A strip of a store and of what came in after it, with the ends of its days. */
function piecesAt(
  { x, y, unit, height }: { x: number; y: number; unit: number; height: number },
  { store, came, bite, days }: { store: number; came: number; bite: number; days: number },
  from: "store" | "came",
): LaidPieces {
  const wide = store * unit;
  const start = from === "came" ? x + wide : x;
  const ends =
    bite * unit < LEAST_DAY
      ? []
      : Array.from({ length: Math.max(0, days - 1) }, (_, i) => start + (i + 1) * bite * unit);
  const own = { x, y, width: wide, height };
  return {
    box: { ...own, width: (store + came) * unit },
    store: own,
    came: came === 0 ? null : { ...own, x: x + wide, width: came * unit },
    days: ends,
  };
}

/** What the last takers take in a time supposed, and how much there is for them. */
function triedOf(scene: StoreScene, state: StoreState) {
  const supposed = daysSupposed(scene, state);
  if (supposed === null || scene.who === null) return null;
  return {
    days: supposed,
    takes: scene.who * supposed,
    there: scene.first + scene.growth * supposed,
  };
}

/** The most pieces a strip of the panel lays. */
function mostOf(scene: StoreScene, tried: ReturnType<typeof triedOf>): number {
  const stories = scene.stories.map(takenIn);
  return Math.max(scene.first, ...stories, tried?.takes ?? 0, tried?.there ?? 0);
}

interface Frame {
  readonly s: (typeof PERCENT_SIZES)["phone"];
  readonly own: (typeof STRIPS)["phone"] | (typeof STRIPS)["ipad"];
  readonly from: number;
  readonly to: number;
  readonly unit: number;
  readonly shown: (id: string) => boolean;
  readonly look: ModeLook;
}

/** A story told, from a height down. */
function storyAt(scene: StoreScene, growth: number, i: number, top: number, f: Frame): LaidStory {
  const { s, own, from, to, unit, shown } = f;
  const { line } = s;
  const story = scene.stories[i] as StoreScene["stories"][number];
  const taken = takenIn(story);
  const came = growth * story.days;
  const words = storyText(scene, story.who, story.days, f.look.lang);
  const title = lineIn(words, from, top + line.room / 2, to - from, line.size);
  const y = top + line.room;
  const pieces = piecesAt(
    { x: from, y, unit, height: own.strip },
    { store: taken - came, came, bite: growth, days: story.days },
    "came",
  );
  const number = endNumber(
    String(taken),
    "told",
    { to, y: y + (own.strip - line.room) / 2, width: own.number },
    s,
  );
  return {
    at: i + 1,
    title,
    pieces,
    taken: shown(takenPart(i + 1)) ? number : null,
    store: growth > 0 && shown(storePart(i + 1)) ? { n: taken - came, box: pieces.store } : null,
    box: { x: from, y: top, width: to - from, height: line.room + own.strip },
  };
}

/** What a time supposed lays in the last story: what is taken over what there is. */
function triedAt(
  scene: StoreScene,
  { days, takes, there }: NonNullable<ReturnType<typeof triedOf>>,
  y: number,
  f: Frame,
): { readonly tried: LaidLast["tried"]; readonly pieces: LaidPieces } {
  const { s, own, from, to, unit } = f;
  const below = y + own.token + 3;
  const taken = { x: from, y, width: takes * unit, height: own.token };
  const pieces = piecesAt(
    { x: from, y: below, unit, height: own.strip },
    { store: scene.first, came: there - scene.first, bite: scene.growth, days },
    "came",
  );
  const number = (n: number, top: number, height: number) =>
    endNumber(String(n), "told", { to, y: top + (height - s.line.room) / 2, width: own.number }, s);
  const numbers = [number(takes, y, own.token), number(there, below, own.strip)] as const;
  const [less, more] = takes < there ? [taken, pieces.box] : [pieces.box, taken];
  const broken =
    takes === there
      ? null
      : { ...more, x: from + less.width, width: Math.max(3, more.width - less.width) };
  return { tried: { taken, takes, there, numbers, broken }, pieces };
}

/**
 * What a piece of the last story's store holds: what the others take in a day, once those set apart
 * take just what comes in; each piece of a store told by no story; or 0, for a store left whole.
 */
function biteOf(scene: StoreScene, who: number, apart: number): number {
  if (scene.sets && apart === scene.growth) return who - apart;
  return scene.stories.length === 0 ? 1 : 0;
}

/** The last story, from a height down. */
function lastAt(
  scene: StoreScene,
  who: number,
  state: StoreState,
  top: number,
  f: Frame,
): LaidLast {
  const { s, own, from, to, unit } = f;
  const { line } = s;
  const room = to - from;
  const asks = scene.goal === "days";
  const words = asks ? storyText(scene, who, null, f.look.lang) : takersText(scene, who);
  const title = lineBeside(words, from, top + line.room / 2, room - 40, line.size);
  const y = top + line.room;
  const apart = apartOf(scene, state);
  const each = Math.min(own.token, (room - (who - 1) * 2) / who);
  const gap = who === 1 ? 0 : Math.min(4, each / 4, (room - who * each) / (who - 1));
  const tokens = Array.from({ length: who }, (_, i) => ({
    box: { x: from + i * (each + gap), y: y + (own.token - each) / 2, width: each, height: each },
    apart: i >= who - apart,
  }));
  const below = y + own.token + 3;
  const place = { x: from, y: below, width: scene.first * unit, height: own.strip };
  const box = { x: from, y: top, width: room, height: below + own.strip - top };
  const tried = triedOf(scene, state);
  if (tried !== null) {
    return { title, tokens: [], place, box, ...triedAt(scene, tried, y, f) };
  }
  const bite = biteOf(scene, who, apart);
  const pieces = isKnown(scene, state)
    ? piecesAt(
        { x: from, y: below, unit, height: own.strip },
        { store: scene.first, came: 0, bite, days: bite === 0 ? 0 : scene.first / bite },
        "store",
      )
    : null;
  return { title, tokens, pieces, place, tried: null, box };
}

/** The line over the end of both stores where the two stories leave one, clear of the words. */
function evenOf(scene: StoreScene, state: StoreState, stories: readonly LaidStory[]) {
  const [one, two] = stories;
  if (one === undefined || two === undefined || !isKnown(scene, state)) return null;
  const stores = [one.pieces.store, two.pieces.store];
  return {
    x: (stores[0] as Box).x + (stores[0] as Box).width,
    runs: stores.map(({ y, height }) => [y - 3, y + height + 3] as const),
  };
}

/** The panel of a scene of a store that is refilled at a state, a width and a language. */
export function storeLayout(
  scene: StoreScene,
  state: StoreState,
  width: number,
  look: ModeLook,
): StoreLayout {
  const { lang, hidden = [], hosted = false } = look;
  const on = device(width);
  const s = PERCENT_SIZES[on];
  const own = STRIPS[on];
  const { card, line } = s;
  const ends = { from: s.edge, to: width - s.edge };
  const room = ends.to - ends.from;
  const shown = (id: string) => !hidden.includes(id);
  const supposed = daysSupposed(scene, state);
  const unit = (room - own.number - 4) / mostOf(scene, triedOf(scene, state));
  const f: Frame = { s, own, ...ends, unit, shown, look };
  const growth = growthOf(scene, state);

  let y = s.top;
  let foot = y;
  const told: LaidTold[] = [];
  const tell = (text: string, n: number) => {
    const words = lineBeside(text, ends.from, y + line.room / 2, room - 50, line.size);
    const at = { to: words.x + words.room + 8 + own.number, y, width: own.number };
    told.push({ words, number: endNumber(String(n), "told", at, s) });
    y += line.room;
    foot = y;
  };
  if (scene.stories.length === 0) tell(firstText(lang), scene.first);
  // Nothing that comes in is a store that is only emptied, and needs no line.
  if (scene.told && scene.growth > 0) tell(comesText(scene.unit, lang), scene.growth);
  const stories = scene.stories.map((_, i): LaidStory => {
    const laid = storyAt(scene, growth, i, y, f);
    foot = y + laid.box.height;
    y = foot + own.between;
    return laid;
  });

  let asked: LaidAsk | null = null;
  /** A count between its buttons; a goal that asks that very number stands on its line. */
  const count = (
    ids: readonly [string, string, string],
    text: string,
    n: number,
    most: number,
    asks: boolean,
  ): LaidCounter => {
    y += card.above - own.between;
    const middle = y + (card.height - line.room) / 2;
    if (asks && shown(ASKED_PART)) {
      const at = { x: ends.from, y: middle, width: room - counterWidth(s) - card.gap };
      asked = askLine(text, null, scene.answer, at, s);
    }
    const laid = counterLine(
      asks && asked !== null ? null : text,
      n,
      { ...ends, y },
      { ids, spent: [n <= 0, n >= most], shown: (id) => shown(id) && (id === ids[1] || !hosted) },
      s,
    );
    y += card.height;
    if (laid.steps.length > 0 || laid.count !== null || (asks && asked !== null)) foot = y;
    return laid;
  };
  const grows = scene.grows
    ? count(GROWTH_PARTS, comesText(scene.unit, lang), growth, scene.most, scene.goal === "growth")
    : null;

  let last: LaidLast | null = null;
  if (scene.who !== null) {
    y += own.between;
    last = lastAt(scene, scene.who, state, y, f);
    if (scene.goal === "days" && shown(ASKED_PART)) {
      const { title } = last;
      // At the end of the line stands how much does not fit.
      const at = { x: ends.from, y, width: room - (scene.suppose ? own.number : 0) };
      asked = askLine(title.text, supposed, scene.answer, at, s);
    }
    foot = y + last.box.height;
    y = foot + own.between;
  }
  const sets =
    scene.sets && scene.who !== null
      ? count(APART_PARTS, apartText(lang), apartOf(scene, state), scene.who - 1, false)
      : null;
  const alone = scene.goal === "store" || (scene.goal === "growth" && !scene.grows);
  if (alone) {
    if (shown(ASKED_PART)) {
      const text = scene.goal === "store" ? firstText(lang) : comesText(scene.unit, lang);
      asked = askLine(text, null, scene.answer, { x: ends.from, y, width: room }, s);
      foot = y + line.room;
    }
    y += line.room;
  }
  return {
    width,
    device: on,
    told,
    stories,
    even: evenOf(scene, state, stories),
    growth: grows,
    last,
    apart: sets,
    asked,
    ...optionsUnder(scene, { hidden, width, top: y, foot }, s),
    chosen: chosenIn(scene, state),
  };
}

/** The targets of the panel, in the order the keys walk them. */
export const storeTargets = (l: StoreLayout): ModeTarget<StoreMove>[] => [
  ...(l.growth?.steps ?? []).map(({ id, box, by }) => ({ id, box, move: { growth: by } })),
  ...(l.apart?.steps ?? []).map(({ id, box, by }) => ({ id, box, move: { takers: by } })),
  ...pillTargets(l.options),
];
