// The panel of bars over points, worked out with no DOM from the scene, the state and the width: a
// row for each kind, its name with what a head of it brings over its heads as cards on a tray, and
// at the name's right the points of the row's heads now where the scene tells the kinds apart; the
// covered heads in one row under the names of both; the heads of a third kind in a row of their
// own; under them the points now and the total told, on one line; and the options. Each tray has a
// place for every head it may hold, so that a swap moves a card from a row's end to the other row's
// and nothing else; past twelve places a tray lays them in two lines, the first filled first. What a tap on a card does and where the keys come back to are here too.
import { hiddenOptions, optionPart } from "../../kinds/bars/parts.js";
import {
  type Apart,
  type HeadKind,
  mostSwapped,
  type PointsMove,
  type PointsScene,
  type PointsState,
  pointsAt,
  pointsChosen,
  pointsOfKinds,
  swappedOf,
} from "../../kinds/bars/points.js";
import { COVERED, headPart, kindSum, SUM_PART, TOTAL_PART } from "../../kinds/bars/pointsParts.js";
import { maxHeads, type Option } from "../../kinds/bars/scene.js";
import { type Device, device, reckon } from "../cards/picture.js";
import type { Box } from "../frame.js";
import { type Aimed, type LaidPill, type PillSizes, pillsUnder } from "../panel.js";
import { lineBeside } from "./modePanel.js";
import { apartLabel, kindSaid, type Language, sumLabel, totalLabel } from "./pointsText.js";
import { STRIP_SIZES } from "./strips.js";

/** What a phone's panel and an iPad's are measured by, in CSS px. */
interface Sizes {
  /** The room at the panel's sides, and above and below what it lays. */
  readonly edge: number;
  readonly top: number;
  /** A kind's name: its type, the least it goes to, and the room it takes. */
  readonly name: { readonly size: number; readonly least: number; readonly room: number };
  /** A card: its height, the widest its place is, the room between two, its number's type. */
  readonly card: {
    readonly height: number;
    readonly widest: number;
    readonly gap: number;
    readonly face: number;
  };
  /** Between a row and the next. */
  readonly between: number;
  /** The line of the points: the room above it, its height, its words' type and its numbers'. */
  readonly line: {
    readonly above: number;
    readonly height: number;
    readonly words: number;
    readonly number: number;
    readonly gap: number;
  };
  readonly pill: PillSizes;
}

export const POINT_SIZES: Readonly<Record<Device, Sizes>> = {
  phone: {
    edge: 5,
    top: 6,
    name: { size: 14, least: 11, room: 21 },
    card: { height: 36, widest: 38, gap: 3, face: 17 },
    between: 7,
    line: { above: 8, height: 28, words: 15, number: 18, gap: 8 },
    pill: STRIP_SIZES.phone.pill,
  },
  ipad: {
    edge: 12,
    top: 12,
    name: { size: 18, least: 14, room: 28 },
    card: { height: 54, widest: 50, gap: 5, face: 24 },
    between: 14,
    line: { above: 14, height: 38, words: 19, number: 24, gap: 12 },
    pill: STRIP_SIZES.ipad.pill,
  },
};

/** How many heads a tray lays in a line: all of them, or, past what a phone's width takes, half. */
const inLine = (places: number): number => (places > maxHeads ? Math.ceil(places / 2) : places);

/** The room of the triangle before a kind's name, and of the answer's number after it. */
export const SIGN = 16;
const ANSWER = 34;

/** A text from its left end at its middle height, with the room its words keep to. */
export interface LaidText {
  readonly text: string;
  readonly x: number;
  readonly y: number;
  readonly size: number;
  readonly room: number;
}

/** A head as it stands: its place on the tray, a finger's width, the card within it. */
export interface LaidHead {
  readonly id: string;
  readonly n: number;
  readonly box: Box;
  readonly card: Box;
}

/** A row: its kind, 0, 1 or 2, null for the covered heads; its tray, none for a name alone. */
export interface LaidKind {
  readonly at: number | null;
  readonly kind: HeadKind | null;
  readonly name: LaidText | null;
  readonly tray: Box | null;
  readonly heads: readonly LaidHead[];
  readonly box: Box;
  /** Where the answer's number stands, its middle. */
  readonly answer: { readonly x: number; readonly y: number };
}

/** A number of the line under the heads, with the words before it, or of a row, with none. */
export interface LaidNumber {
  readonly id: string;
  readonly words: readonly LaidText[];
  readonly number: number;
  readonly frame: Box;
  readonly size: number;
  readonly box: Box;
}

export interface PointsLayout {
  readonly width: number;
  readonly height: number;
  readonly device: Device;
  readonly kinds: readonly LaidKind[];
  readonly numbers: readonly LaidNumber[];
  readonly options: readonly LaidPill<Option>[];
  readonly chosen: string | null;
  /** The type of a card's number. */
  readonly face: number;
  readonly swap: boolean;
}

export interface PointsLook {
  readonly lang: Language;
  readonly hidden?: readonly string[];
}

/** How wide the frame of the points now is, of three figures whatever they come to. */
const framedWide = ({ line }: Sizes): number => line.number * 0.66 * 3 + 8;

/** The line of by how many the points of one kind pass the other's; less where a step hides it. */
function apartOf(
  scene: PointsScene,
  apart: Apart,
  y: number,
  width: number,
  { edge, line }: Sizes,
  { lang, hidden = [] }: PointsLook,
): LaidNumber[] {
  if (hidden.includes(TOTAL_PART)) return [];
  const wide = line.number * 0.66 * String(apart.by).length + 4;
  const middle = y + line.height / 2;
  const said = width - 2 * edge - wide - line.gap;
  const words = lineBeside(apartLabel(scene, apart, lang), edge, middle, said, line.words);
  const x = edge + words.room + line.gap;
  const frame = { x, y, width: wide, height: line.height };
  return [
    {
      id: TOTAL_PART,
      words: [words],
      number: apart.by,
      frame,
      size: line.number,
      box: { ...frame, x: edge, width: x + wide - edge },
    },
  ];
}

/** The line of the points now and the total, in the room of the panel; less what a step hides. */
function lineOf(
  scene: PointsScene,
  state: PointsState,
  y: number,
  width: number,
  s: Sizes,
  look: PointsLook,
): LaidNumber[] {
  if (scene.apart !== null) return apartOf(scene, scene.apart, y, width, s, look);
  const { edge, line } = s;
  const { lang, hidden = [] } = look;
  const middle = y + line.height / 2;
  // The points now keep the room of their frame; the total is always one number.
  const framed = framedWide(s);
  const toldWide = line.number * 0.66 * String(scene.total ?? 0).length + 4;
  const must = totalLabel(lang);
  const told = scene.total !== null;
  // With no points now between them, a colon parts what is counted from the words of the total.
  const counted = `${sumLabel(scene, lang)}${scene.sum ? "" : ":"}`;
  const fixed =
    (scene.sum ? framed + line.gap : 0) +
    (told ? reckon(must) * line.words + toldWide + (scene.sum ? 3 : 2) * line.gap : 0);
  const room = width - 2 * edge - fixed;
  const size = Math.min(line.words, room / reckon(counted));
  const label: LaidText = { text: counted, x: edge, y: middle, size, room };
  const numbers: LaidNumber[] = [];
  let x = edge + reckon(counted) * size + line.gap;
  const put = (
    id: string,
    words: readonly LaidText[],
    from: number,
    number: number,
    wide: number,
  ): void => {
    const frame = { x, y, width: wide, height: line.height };
    const box = { x: from, y, width: x + wide - from, height: line.height };
    numbers.push({ id, words, number, frame, size: line.number, box });
    x += wide + 2 * line.gap;
  };
  if (scene.sum) put(SUM_PART, [label], edge, pointsAt(scene, swappedOf(scene, state)), framed);
  if (scene.total !== null) {
    const own = reckon(must) * line.words;
    const after: LaidText = { text: must, x, y: middle, size: line.words, room: own };
    const from = scene.sum ? x : edge;
    x += own + line.gap;
    put(TOTAL_PART, scene.sum ? [after] : [label, after], from, scene.total, toldWide);
  }
  return numbers.filter(({ id }) => !hidden.includes(id));
}

/** The panel of a scene of points at a state, a width and a language. */
export function pointsLayout(
  scene: PointsScene,
  state: PointsState,
  width: number,
  look: PointsLook,
): PointsLayout {
  const on = device(width);
  const s = POINT_SIZES[on];
  const { edge, card } = s;
  const room = width - 2 * edge;
  const place = Math.min(
    card.widest,
    room / Math.max(inLine(scene.free), inLine(scene.kept?.count ?? 0)),
  );
  const swapped = swappedOf(scene, state);
  const rows: {
    at: LaidKind["at"];
    kind: HeadKind | null;
    places: number;
    held: number;
  }[] = [];
  const counts = [scene.free - swapped, swapped];
  scene.kinds.forEach((kind, at) => {
    const places = scene.covered ? 0 : scene.free;
    rows.push({ at, kind, places, held: scene.covered ? 0 : (counts[at] as number) });
  });
  if (scene.covered) rows.push({ at: null, kind: null, places: scene.free, held: scene.free });
  if (scene.kept !== null) {
    const { count } = scene.kept;
    rows.push({ at: 2, kind: scene.kept, places: count, held: count });
  }
  // The points of each kind now, beside its name.
  const each = scene.sum && scene.apart !== null ? pointsOfKinds(scene, swapped) : null;
  const beside = each === null ? 0 : framedWide(s) + s.line.gap;
  const sums: LaidNumber[] = [];
  let y = s.top;
  const kinds = rows.map(({ at, kind, places, held }, i): LaidKind => {
    const top = y;
    const middle = y + s.name.room / 2;
    let name: LaidText | null = null;
    let answer = 0;
    if (kind !== null) {
      const text = kindSaid(kind, look.lang);
      const sign = kind.worth === 0 ? 0 : SIGN;
      const now = at === null ? undefined : each?.[at];
      if (now !== undefined && look.hidden?.includes(kindSum(kind.id)) !== true) {
        const wide = framedWide(s);
        const frame = { x: edge + room - wide, y, width: wide, height: s.name.room - 3 };
        const id = kindSum(kind.id);
        sums.push({ id, words: [], number: now, frame, size: s.name.size, box: frame });
      }
      const own = room - sign - ANSWER - beside;
      const size = Math.min(s.name.size, Math.max(s.name.least, own / reckon(text)));
      name = { text, x: edge + sign, y: middle, size, room: own };
      // At the end of the tray, past the name, within the panel.
      const said = edge + sign + Math.min(own, reckon(text) * size) + ANSWER / 2;
      const last = edge + room - beside - ANSWER / 2;
      answer = Math.min(last, Math.max(said, edge + inLine(places) * place - ANSWER / 2));
      y += s.name.room;
    }
    const columns = inLine(places);
    const high = places === 0 ? 0 : Math.ceil(places / columns) * card.height;
    const tray = places === 0 ? null : { x: edge, y, width: columns * place, height: high };
    const heads = Array.from({ length: held }, (_, k): LaidHead => {
      const box = {
        x: edge + (k % columns) * place,
        y: y + Math.floor(k / columns) * card.height,
        width: place,
        height: card.height,
      };
      const inside = {
        x: box.x + card.gap / 2,
        y: box.y + card.gap / 2,
        width: place - card.gap,
        height: card.height - card.gap,
      };
      return { id: headPart(kind?.id ?? COVERED, k + 1), n: k + 1, box, card: inside };
    });
    y += high;
    const box = { x: edge, y: top, width: room, height: y - top };
    if (i < rows.length - 1) y += tray === null ? 0 : s.between;
    return {
      at,
      kind,
      name,
      tray,
      heads,
      box,
      answer: { x: answer, y: middle },
    };
  });
  const lined = scene.sum || scene.total !== null || scene.apart !== null;
  const under = lined ? lineOf(scene, state, y + s.line.above, width, s, look) : [];
  if (lined) y += s.line.above + s.line.height;
  const gone = hiddenOptions(scene, look.hidden ?? []);
  const { laid, bottom } = pillsUnder(
    scene.options,
    width,
    edge,
    y,
    s.pill,
    (option) => !gone.has(optionPart(option.id)),
  );
  return {
    width,
    height: bottom + s.top,
    device: on,
    kinds,
    numbers: [...sums, ...under],
    options: laid,
    chosen: pointsChosen(scene, state),
    face: Math.min(card.face, (place - card.gap) / 1.2),
    swap: scene.swap,
  };
}

/** A target: what a tap on it plays, and what it does, by which the keys find their place again. */
export interface PointsTarget extends Aimed {
  readonly move: PointsMove;
  readonly role: string;
}

/** The targets of the panel, in the order the keys walk them. */
export const pointsTargets = (l: PointsLayout): PointsTarget[] => [
  ...(l.swap ? l.kinds : []).flatMap(({ at, heads }): PointsTarget[] =>
    at === 0 || at === 1
      ? heads.map(({ id, box }) => {
          const count = at === 0 ? 1 : -1;
          return { id, box, move: { swap: { count } }, role: `swap ${count}` };
        })
      : [],
  ),
  ...l.options.map(({ option, box }): PointsTarget => {
    const id = optionPart(option.id);
    return { id, box, move: { choose: option.id }, role: id };
  }),
];

/** Where the keys stand after a move: on the same part where it still does the same, or the nearest that does. */
export const keptTarget = (
  targets: readonly PointsTarget[],
  before: Pick<PointsTarget, "id" | "role">,
): PointsTarget | undefined => {
  const same = targets.filter(({ role }) => role === before.role);
  return same.find(({ id }) => id === before.id) ?? same.at(-1);
};

/**
 * The parts a move's tap lands on, which a lesson's next tap marks, by the state it leads to: the
 * last head the first kind had for one swapped, the second had for one given back, or the option.
 */
export const movedIn =
  (scene: PointsScene) =>
  ({ move, state }: { readonly move: PointsMove; readonly state: PointsState }): string[] => {
    if ("choose" in move) return [optionPart(move.choose)];
    const swapped = swappedOf(scene, state);
    const [first, second] = scene.kinds;
    const { count } = move.swap;
    return [
      count > 0
        ? headPart(first.id, scene.free - swapped + count)
        : headPart(second.id, swapped - count),
    ];
  };

/** Whether the rules may refuse a tap: a swap that would take the points below zero. */
export const mayFall = (scene: PointsScene): boolean =>
  scene.swap && mostSwapped(scene) < scene.free;
