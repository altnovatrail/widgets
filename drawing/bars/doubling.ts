// The panel of pieces that double of bars, worked out with no DOM from the scene, the state and the
// width: a line with what the pieces are; one strip of them, whose lengths grow and are to no scale,
// so that the least piece holds its number beside one a thousand times as large; before them, where
// the scene plays a helper, its place, dashed until one is put there; at each border a button that
// closes the two that meet; the helpers as cards; the number asked; and the options. What is closed
// stays as long as the pieces it was, the helper's end of it under strokes, so nothing moves. A sum
// supposed puts in front what it takes off the one piece, and what does not fit is ringed.
import { chosenIn } from "../../kinds/bars/choice.js";
import {
  closedOf,
  type DoublingMove,
  type DoublingScene,
  type DoublingState,
  firstOf,
  helperOf,
  numberText,
  sumSupposed,
  type TriedSum,
  triedSum,
} from "../../kinds/bars/doubling.js";
import { closePart, helpPart } from "../../kinds/bars/doublingParts.js";
import { ASKED_PART } from "../../kinds/bars/ratioParts.js";
import type { Option } from "../../kinds/bars/scene.js";
import { type Device, device } from "../cards/picture.js";
import type { Box } from "../frame.js";
import type { LaidPill } from "../panel.js";
import { askLine, type LaidAsk } from "./counter.js";
import { doubledText, putText, scaleText } from "./doublingText.js";
import { holding, numberCards, optionsUnder } from "./laidNumbers.js";
import {
  type LaidCard,
  type Line,
  lineIn,
  type ModeLook,
  type ModeTarget,
  pillTargets,
} from "./modePanel.js";
import { PERCENT_SIZES } from "./percent.js";
import { LEAST } from "./strips.js";

/** A piece laid: its number, or "?", and the last piece closed into it. */
export interface LaidPiece {
  /** The place of the last piece in it, from 1. */
  readonly at: number;
  readonly box: Box;
  readonly text: string;
  /** The helper's end of pieces closed into one. */
  readonly helper: Box | null;
}

export interface DoublingLayout {
  readonly width: number;
  readonly height: number;
  readonly device: Device;
  readonly title: Line | null;
  readonly note: Line;
  readonly strip: Box;
  /** The helper's place, and its number once one is there; null where none is played or it closed. */
  readonly helper: { readonly box: Box; readonly text: string | null } | null;
  readonly pieces: readonly LaidPiece[];
  readonly joints: readonly { readonly id: string; readonly at: number; readonly box: Box }[];
  /** What a sum supposed leaves that does not fit, and where. */
  readonly broken: { readonly box: Box; readonly is: "left-in" | "apart" | "past" } | null;
  readonly putWords: Line | null;
  readonly cards: readonly LaidCard[];
  readonly asked: LaidAsk | null;
  readonly options: readonly LaidPill<Option>[];
  readonly chosen: string | null;
}

/** The room the words beside the cards keep. */
const PUT_WORDS = 58;
/** The room of the note at the end of the line over the strip, by the panel. */
const NOTE = { phone: 104, ipad: 140 } as const;

/** How wide each piece is: its number's least, and a share of the rest by how large it is. */
function widths(scene: DoublingScene, helps: boolean, room: number): number[] {
  const sizes = [...(helps ? [firstOf(scene)] : []), ...scene.doubles];
  const least = sizes.map((n) => Math.max(LEAST, holding(numberText(scene, n))));
  const rest = room - least.reduce((sum, one) => sum + one, 0);
  const all = sizes.reduce((sum, n) => sum + n, 0);
  return sizes.map((n, i) => (least[i] as number) + (rest * n) / all);
}

/** What stands in front and how many pieces are closed: a sum's own, or the learner's. */
function frontOf(scene: DoublingScene, state: DoublingState, tried: TriedSum | null) {
  return tried === null
    ? { helper: helperOf(scene, state), closed: closedOf(scene, state) }
    : { helper: tried.helper, closed: tried.closed };
}

/** What a sum supposed leaves ringed: the helper left in, the two that are not alike, or all. */
function brokenOf(
  tried: TriedSum | null,
  strip: Box,
  slots: readonly Box[],
): DoublingLayout["broken"] {
  if (tried === null || tried.broken === null) return null;
  const [helper, first] = slots;
  if (tried.broken === "past" || helper === undefined || first === undefined) {
    return { box: strip, is: tried.broken };
  }
  if (tried.broken === "left-in") return { box: helper, is: tried.broken };
  return { box: { ...helper, width: helper.width + first.width }, is: tried.broken };
}

/** The panel of a scene of pieces that double at a state, a width and a language. */
export function doublingLayout(
  scene: DoublingScene,
  state: DoublingState,
  width: number,
  look: ModeLook,
): DoublingLayout {
  const { lang, hidden = [], hosted = false } = look;
  const on = device(width);
  const s = PERCENT_SIZES[on];
  const { card, line } = s;
  const ends = { from: s.edge, to: width - s.edge };
  const room = ends.to - ends.from;
  const shown = (id: string) => !hidden.includes(id);
  const supposed = sumSupposed(scene, state);
  const tried = supposed === null ? null : triedSum(scene, supposed);
  const { helper, closed } = frontOf(scene, state, tried);

  let y = s.top;
  const note = NOTE[on];
  const middle = y + line.room / 2;
  const title =
    scene.label === null
      ? null
      : lineIn(scene.label, s.edge, middle, room - note - card.gap, line.size);
  const quiet = { ...lineIn(scaleText(lang), 0, middle, note, line.size - 2), x: ends.to };
  y += line.room;

  const helps = scene.helpers !== null || scene.suppose;
  const strip = { x: s.edge, y, width: room, height: s.strip };
  let x = s.edge;
  const slots = widths(scene, helps, room).map((wide): Box => {
    const box = { x, y, width: wide, height: s.strip };
    x += wide;
    return box;
  });
  const own = helps ? slots.slice(1) : slots;
  const [front] = slots;
  const pieces = scene.doubles.slice(Math.max(0, closed - 1)).map((n, i): LaidPiece => {
    const at = Math.max(1, closed) + i;
    const box = own[at - 1] as Box;
    if (at !== closed || front === undefined) {
      return { at, box, text: numberText(scene, n), helper: null };
    }
    const all = at === scene.doubles.length && scene.goal === "piece" && supposed === null;
    return {
      at,
      box: { ...box, x: s.edge, width: box.x + box.width - s.edge },
      text: all ? "?" : numberText(scene, 2 * n),
      helper: front,
    };
  });
  y += s.strip;
  let foot = y;

  let joints: DoublingLayout["joints"] = [];
  if (scene.closes) {
    y += 4;
    if (!hosted) {
      joints = own
        .map((box, i) => ({
          id: closePart(i + 1),
          at: i + 1,
          box: { x: box.x - LEAST / 2, y, width: LEAST, height: card.height - 6 },
        }))
        // A sum supposed closes none of the learner's pieces, so every button stays.
        .filter(({ id, at }) => at > closedOf(scene, state) && shown(id));
    }
    y += card.height - 6;
    if (joints.length > 0) foot = y;
  }

  let putWords: Line | null = null;
  let cards: readonly LaidCard[] = [];
  if (scene.helpers !== null) {
    y += card.above;
    const numbers = scene.helpers.map((n) => ({ id: helpPart(n), n, text: numberText(scene, n) }));
    const at = { from: ends.from + PUT_WORDS, to: ends.to, y };
    const laid = numberCards(numbers, tried === null ? helper : null, at, s);
    cards = hosted ? [] : laid.cards.filter(({ id }) => shown(id));
    if (cards.length > 0) {
      const beside = laid.from - ends.from - card.gap;
      putWords = lineIn(putText(lang), ends.from, y + card.height / 2, beside, card.face);
    }
    y += card.height;
    if (cards.length > 0) foot = y;
  }

  let asked: LaidAsk | null = null;
  if (scene.goal !== null) {
    y += 4;
    if (shown(ASKED_PART)) {
      const at = { x: s.edge, y, width: room };
      const writes = (n: number) => numberText(scene, n);
      asked = askLine(doubledText(scene.goal, lang), supposed, scene.answer, at, s, writes);
    }
    y += line.room;
    if (asked !== null) foot = y;
  }
  return {
    width,
    device: on,
    title,
    note: quiet,
    strip,
    helper:
      helps && closed === 0
        ? { box: front as Box, text: helper === null ? null : numberText(scene, helper) }
        : null,
    pieces,
    joints,
    broken: brokenOf(tried, strip, slots),
    putWords,
    cards,
    asked,
    ...optionsUnder(scene, { hidden, width, top: y, foot }, s),
    chosen: chosenIn(scene, state),
  };
}

/** The targets of the panel, in the order the keys walk them. */
export const doublingTargets = (l: DoublingLayout): ModeTarget<DoublingMove>[] => [
  ...l.joints.map(({ id, at, box }) => ({ id, box, move: { close: at } })),
  ...l.cards.map(({ id, n, box }) => ({ id, box, move: { help: n } })),
  ...pillTargets(l.options),
];
