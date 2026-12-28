// The panel of percents of bars, worked out with no DOM from the scene, the state and the width: a
// strip for the number at first and one for each change of it, each under a line with what it is and
// its number, told, found or asked; the strip of now cut into parts, each labelled with its percent
// of that strip, a strip no one has cut with "100 %" in its middle on an arrow from end to end, for
// it is of the whole and never of the end a change put on; under the strip a change is of, the
// place of the number the goal asks of that change or of one part; the cards that cut, the button
// that moves a part and the one that takes a move back; and the options. The strips stand to one
// scale, that of their numbers, and a strip a move lays lies where its line says, so that nothing
// moves as the learner plays: only parts put on past the change make the scale smaller. With no
// cut in the scene every strip is there from the start. A number supposed at the "?" of a strip
// draws it as long as it says, the scale smaller where it is past them all, up to twice the longest.
import { chosenIn } from "../../kinds/bars/choice.js";
import { hiddenOptions, optionPart } from "../../kinds/bars/parts.js";
import {
  intoFor,
  intos,
  mostParts,
  type PercentMove,
  type PercentScene,
  type PercentState,
  type Step,
  stepsOf,
  supposedAt,
  type Tried,
  type Turn,
  triedPercent,
} from "../../kinds/bars/percent.js";
import {
  asksUnder,
  countPart,
  dividePart,
  hiddenDivides,
  numbered,
  SHIFT_PART,
  UNDO_SHIFT,
} from "../../kinds/bars/percentParts.js";
import { ASKED_PART } from "../../kinds/bars/ratioParts.js";
import type { Option } from "../../kinds/bars/scene.js";
import { type Device, device, reckon } from "../cards/picture.js";
import type { Box } from "../frame.js";
import { type LaidPill, type PillSizes, pillsUnder } from "../panel.js";
import {
  FIGURE,
  type LaidCard,
  type Line,
  lineIn,
  lineWidth,
  type ModeLook,
  type ModeTarget,
  type NumberPlace,
  pillTargets,
} from "./modePanel.js";
import {
  askedText,
  cutText,
  type Language,
  percentText,
  shiftText,
  titleText,
} from "./percentText.js";
import { STRIP_SIZES } from "./strips.js";

/** What a phone's panel and an iPad's are measured by, in CSS px. */
interface Sizes {
  readonly edge: number;
  readonly top: number;
  /** The line over a strip: its words' type, its number's, and the room it takes. */
  readonly line: { readonly size: number; readonly number: number; readonly room: number };
  readonly strip: number;
  readonly between: number;
  /** The type of a percent in a part, at most. */
  readonly face: number;
  /** The cards and the buttons: the room above, their size, the room between two, their type. */
  readonly card: {
    readonly above: number;
    readonly width: number;
    readonly height: number;
    readonly gap: number;
    readonly face: number;
  };
  readonly pill: PillSizes;
}

export const PERCENT_SIZES: Readonly<Record<Device, Sizes>> = {
  phone: {
    edge: 5,
    top: 8,
    line: { size: 14, number: 17, room: 23 },
    strip: 30,
    between: 9,
    face: 13,
    card: { above: 10, width: 36, height: 34, gap: 7, face: 15 },
    pill: STRIP_SIZES.phone.pill,
  },
  ipad: {
    edge: 12,
    top: 12,
    line: { size: 18, number: 22, room: 32 },
    strip: 44,
    between: 14,
    face: 18,
    card: { above: 14, width: 52, height: 44, gap: 10, face: 18 },
    pill: STRIP_SIZES.ipad.pill,
  },
};

/** The least type a percent in a part is written in; smaller, it is left out. */
export const LEAST_FACE = 9;

/** A part of a strip, or the whole of one no one has cut: its box, and its percent where it fits. */
export interface LaidPart {
  readonly box: Box;
  readonly text: string | null;
  readonly size: number;
  /** Whether the change of this strip put it on the next one or took it off. */
  readonly moved: boolean;
}

/** A strip laid: its box, its parts, the added end of it, and what was taken off past its end. */
export interface LaidWhole {
  readonly box: Box;
  readonly parts: readonly LaidPart[];
  readonly came: Box | null;
  readonly gone: Box | null;
  /**
   * Its percent in all, in its middle, while no one has cut it, and half the room its words take;
   * null where it is too short for it.
   */
  readonly all: {
    readonly text: string;
    readonly x: number;
    readonly size: number;
    readonly half: number;
  } | null;
  readonly trying: boolean;
}

/** The number of a strip as its line says it. */
export interface LaidNumber {
  readonly place: NumberPlace;
  readonly text: string;
  readonly is: "told" | "asked" | "trying";
  readonly box: Box;
}

/** A strip's place on the panel, from 1: its line, its number where the panel writes it, the strip. */
export interface LaidSlot {
  readonly at: number;
  readonly title: Line;
  readonly titleBox: Box;
  readonly number: LaidNumber | null;
  readonly whole: LaidWhole | null;
}

/** The button that moves a part and the one that takes a move back. */
export interface LaidButton {
  readonly id: string;
  readonly box: Box;
  /** What it says; null for the arrow back. */
  readonly face: string | null;
  /** Whether nothing is left for it to do. */
  readonly spent: boolean;
}

export interface PercentLayout {
  readonly width: number;
  readonly height: number;
  readonly device: Device;
  readonly slots: readonly LaidSlot[];
  /** The place of the number asked of a change or of a part, with the words before it. */
  readonly asked: { readonly words: Line; readonly number: LaidNumber } | null;
  readonly cutWords: Line | null;
  readonly cards: readonly LaidCard[];
  readonly buttons: readonly LaidButton[];
  readonly options: readonly LaidPill<Option>[];
  readonly chosen: string | null;
  readonly tried: Tried | null;
}

/** How many times the longest strip a number supposed is drawn as long as it says, at most. */
const TIMES = 2;

/** How long each strip is now, the first as its number: those laid, by the parts moved. */
export function lengthsOf(scene: PercentScene, steps: readonly Step[]): number[] {
  if (!scene.divides) return [...scene.numbers];
  const lengths = [scene.numbers[0] as number];
  for (const [k, { into, parts }] of steps.entries()) {
    if (parts === 0) break;
    const { up } = scene.changes[k] as Turn;
    const share = (into + (up ? parts : -parts)) / into;
    lengths.push((lengths.at(-1) as number) * share);
  }
  return lengths;
}

/** The steps a panel shows made: the learner's, or, with no cut in the scene, the changes told. */
const shownSteps = (scene: PercentScene, state: PercentState): readonly Step[] =>
  scene.divides
    ? stepsOf(scene, state)
    : scene.changes.map(({ percent }) => {
        const into = intoFor(percent);
        return { into, parts: (percent * into) / 100 };
      });

/** The percent of a part, in the type its width takes: with its sign, bare where that is too wide. */
function partFace(percent: number, width: number, most: number, lang: Language) {
  for (const text of [percentText(percent, lang), String(percent)]) {
    const size = Math.min(most, (width - 3) / reckon(text));
    if (size >= LEAST_FACE) return { text, size };
  }
  return { text: null, size: 0 };
}

/** A strip as laid: `was` as long as the one it was made of. */
function wholeOf(
  scene: PercentScene,
  { at, step, length, was }: { at: number; step: Step | undefined; length: number; was: number },
  { x, y, scale, room }: { x: number; y: number; scale: number; room: number },
  s: Sizes,
  lang: Language,
): Omit<LaidWhole, "trying"> {
  const box = (from: number, to: number): Box => ({
    x: x + from,
    y,
    width: to - from,
    height: s.strip,
  });
  const width = Math.min(room, length * scale);
  const before = Math.min(room, was * scale);
  const into = step?.into ?? 1;
  const each = width / into;
  const turn = scene.changes[at - 1];
  const text = percentText(100, lang);
  const size = Math.min(s.face, (width - 6) / reckon(text));
  const parts = Array.from({ length: step === undefined ? 0 : into }, (_, n): LaidPart => {
    // What goes up is taken as it was from the left; what goes down leaves from the end.
    const moved = turn?.up === true ? n < (step?.parts ?? 0) : n >= into - (step?.parts ?? 0);
    return {
      box: box(n * each, (n + 1) * each),
      ...partFace(100 / into, each, s.face, lang),
      moved,
    };
  });
  return {
    box: box(0, width),
    parts,
    came: at > 1 && width > before ? box(before, width) : null,
    gone: at > 1 && width < before ? box(width, before) : null,
    all:
      step === undefined && size >= LEAST_FACE
        ? { text, size, x: x + width / 2, half: (reckon(text) * size) / 2 }
        : null,
  };
}

/** A number at the right end of a line, or after its words, with the box of the two. */
function numberAt(
  { text, is }: Pick<LaidNumber, "text" | "is">,
  { right, y, figures }: { right: number; y: number; figures: number },
  s: Sizes,
): LaidNumber {
  const room = FIGURE * s.line.number * Math.max(2, figures);
  return {
    text,
    is,
    place: { x: right - room / 2, y, size: s.line.number, room },
    box: { x: right - room - 2, y: y - s.line.room / 2, width: room + 2, height: s.line.room },
  };
}

/** What stands at a "?": the mark, or the number supposed there. */
const atAsked = (supposed: number | null): Pick<LaidNumber, "text" | "is"> =>
  supposed === null ? { text: "?", is: "asked" } : { text: String(supposed), is: "trying" };

/** The cards, the button that moves a part and the one that takes a move back, from a height down. */
function controlsOf(
  scene: PercentScene,
  steps: readonly Step[],
  y: number,
  { from, to }: { from: number; to: number },
  { card }: Sizes,
  { lang, hidden = [] }: ModeLook,
): Pick<PercentLayout, "cutWords" | "cards" | "buttons"> {
  const gone = hiddenDivides(hidden);
  const last = steps.at(-1);
  const first = to - intos.length * (card.width + card.gap) + card.gap;
  const cards = intos
    .map((n, i): LaidCard => {
      const x = first + i * (card.width + card.gap);
      const box = { x, y, width: card.width, height: card.height };
      return { id: dividePart(n), n, box, on: last?.into === n && last.parts === 0 };
    })
    .filter(({ id }) => !gone.has(id));
  const words = lineIn(
    cutText(lang),
    from,
    y + card.height / 2,
    first - from - card.gap,
    card.face,
  );
  // A part moved is one of the last cut, on while there are more of them, whichever change it is of.
  const turn = scene.changes[Math.max(0, steps.length - 1)] as Turn;
  const left = last === undefined ? 0 : mostParts(turn, last.into) - last.parts;
  const faces = [null, ...intos].flatMap((into) =>
    scene.changes.map(({ up }) => shiftText(up, into, lang)),
  );
  const wide = Math.max(...faces.map((face) => reckon(face))) * card.face + 20;
  const line = y + card.height + card.gap;
  const buttons: LaidButton[] = [
    {
      id: SHIFT_PART,
      box: { x: to - card.width - card.gap - wide, y: line, width: wide, height: card.height },
      face: shiftText(turn.up, last?.into ?? null, lang),
      spent: left === 0,
    },
    {
      id: UNDO_SHIFT,
      box: { x: to - card.width, y: line, width: card.width, height: card.height },
      face: null,
      spent: false,
    },
  ];
  return {
    cutWords: cards.length === 0 ? null : words,
    cards,
    buttons: buttons.filter(({ id }) => !gone.has(id)),
  };
}

/** The panel of a scene of percents at a state, a width and a language. */
export function percentLayout(
  scene: PercentScene,
  state: PercentState,
  width: number,
  look: ModeLook,
): PercentLayout {
  const { lang, hidden = [], hosted = false } = look;
  const on = device(width);
  const s = PERCENT_SIZES[on];
  const ends = { from: s.edge, to: width - s.edge };
  const room = ends.to - ends.from;
  const { goal, numbers } = scene;
  const steps = shownSteps(scene, state);
  const supposed = supposedAt(scene, state);
  const tried = supposed === null ? null : triedPercent(scene, supposed);
  const lengths = lengthsOf(scene, steps);
  const written = numbered(scene);
  const of = goal?.of === "strip" ? goal.at : null;
  const longest = Math.max(...numbers, ...lengths);
  const guess = of === null ? 0 : Math.min(supposed ?? 0, TIMES * longest);
  const scale = room / Math.max(longest, guess);
  // The strips as drawn: the one supposed as long as it is supposed.
  const drawn = lengths.map((length, i) => (i + 1 === of ? (supposed ?? length) : length));
  const numberSaid = (at: number): Pick<LaidNumber, "text" | "is"> =>
    at === of ? atAsked(supposed) : { text: String(numbers[at - 1]), is: "told" };
  const figuresOf = (n: number | null) => String(Math.max(n ?? 0, supposed ?? 0)).length;

  let y = s.top;
  let foot = y;
  let asked: PercentLayout["asked"] = null;
  const slots = numbers.map((_, i): LaidSlot => {
    const at = i + 1;
    if (i > 0) y += s.between;
    const middle = y + s.line.room / 2;
    const own = written.includes(at) ? numberSaid(at) : null;
    const figures = figuresOf(numbers[i] as number);
    const number = own && numberAt(own, { right: ends.to, y: middle, figures }, s);
    const wide = (number?.box.x ?? ends.to) - ends.from - 8;
    const title = lineIn(titleText(scene, at, lang), s.edge, middle, wide, s.line.size);
    const titleBox = { x: s.edge, y, width: lineWidth(title), height: s.line.room };
    y += s.line.room;
    const trying = at === of && supposed !== null;
    const length = trying ? supposed : lengths[i];
    let whole: LaidWhole | null = null;
    if (length !== undefined) {
      // A strip supposed before the one it is made of is laid stands beside that one's number, where
      // the panel writes it, or beside nothing.
      const known = written.includes(i) ? numbers[i - 1] : undefined;
      const was = drawn[i - 1] ?? known ?? length;
      const strip = { at, step: trying && at > lengths.length ? undefined : steps[i], length, was };
      whole = { ...wholeOf(scene, strip, { x: s.edge, y, scale, room }, s, lang), trying };
    }
    y += s.strip;
    foot = y;
    if (asksUnder(scene) && goal?.at === at) {
      const y2 = y + s.line.room / 2 + 2;
      const place = { right: ends.to, y: y2, figures: figuresOf(scene.answer) };
      const said = numberAt(atAsked(supposed), place, s);
      const text = askedText(goal, scene.changes, lang);
      // The words end where the number's place begins.
      const end = said.box.x - 2;
      const words = lineIn(text, end, y2, end - s.edge, s.line.size);
      y += s.line.room + 2;
      if (!hidden.includes(ASKED_PART)) {
        asked = { words, number: said };
        foot = y;
      }
    }
    return { at, title, titleBox, number: hidden.includes(countPart(at)) ? null : number, whole };
  });

  let controls: Pick<PercentLayout, "cutWords" | "cards" | "buttons"> = {
    cutWords: null,
    cards: [],
    buttons: [],
  };
  if (scene.divides && !hosted) {
    y += s.card.above;
    controls = controlsOf(scene, steps, y, ends, s, look);
    y += 2 * s.card.height + s.card.gap;
    const boxes = [...controls.cards, ...controls.buttons].map(({ box }) => box.y + box.height);
    foot = Math.max(foot, ...boxes);
  }
  const noOption = hiddenOptions(scene, hidden);
  const options = pillsUnder(
    scene.options,
    width,
    s.edge,
    y,
    s.pill,
    (option) => !noOption.has(optionPart(option.id)),
  ).laid;
  return {
    width,
    height: Math.max(foot, ...options.map(({ box }) => box.y + box.height)) + s.top,
    device: on,
    slots,
    asked,
    ...controls,
    options,
    chosen: chosenIn(scene, state),
    tried,
  };
}

/** The targets of the panel, in the order the keys walk them. */
export const percentTargets = (l: PercentLayout): ModeTarget<PercentMove>[] => [
  ...l.cards.map(({ id, n, box }) => ({ id, box, move: { divide: n } })),
  ...l.buttons.map(({ id, box, face }) => ({
    id,
    box,
    move: face === null ? null : { shift: 1 },
  })),
  ...pillTargets(l.options),
];
