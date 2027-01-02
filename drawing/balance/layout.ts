// Where the panel of balance lays each part, in CSS pixels, from the scene, the width and the text
// language alone: the balances in the scene's order, each a stand with its number, a beam through
// its pivot tilted to the lower pan or level, and two pans hanging from it, each pan's things on it
// in lines, so many of each; under them, past a hairline, the options as pills, a thing's by its
// picture and its word, a word's by its words; and under the options the row of the chain, its
// places with a ">" between each two. Beside balances asked a count, the numbers that answer it
// stand in place of the options. A scene of rows of shapes and numbers is laid by rows.ts in their
// place, the state changing there what the new row holds alone. On a scene of options the state changes nothing here, so no tap moves a part and a mark
// keeps its place; no part has a frame of its own. On a scene of moves on the balances the pans
// hold what the state holds, in the room weighRoom.ts gives them, so a move changes what lies on a
// pan and moves no balance; the "?" a goal of a count asks stands last, a balance of its own where
// a swap lays on it; a balance the learner may share has a pill under its foot that shares it; and
// what a fork supposes taken off a pan is faded, what it supposes put on it drawn there, the
// balance tipped. Where the learner weighs things alike trialLayout.ts lays the panel, and a beam at the mean leverLayout.ts. What a lesson's step hides moves no part shown either: an option hidden leaves
// its room empty, and what is hidden at the bottom with nothing shown under it — the row, the last
// lines of options, every option and the row — takes none, so the panel grows at its bottom alone.
// Nothing here names the DOM.

import { isWeighed, lowerOf } from "../../kinds/balance/level.js";
import { isLever } from "../../kinds/balance/leverKind.js";
import {
  ASKED,
  askedHidden,
  gapPart,
  hiddenNumbers,
  hiddenOptions,
  isRows,
  pansOf,
  placePart,
  rowHidden,
  weighsAsked,
} from "../../kinds/balance/parts.js";
import type { Scene, ThingLook, Word } from "../../kinds/balance/scene.js";
import { optionPart, words as wordIds } from "../../kinds/balance/scene.js";
import { isTrial } from "../../kinds/balance/trial.js";
import { type Device, device, LEADING, reckon, wrap } from "../cards/picture.js";
import type { Box } from "../frame.js";
import { bar, type Drawn, rect, words } from "../line/shapes.js";
import {
  type Hung,
  type LaidBalance,
  type LaidPan,
  laidOn,
  layBalance,
  type Named,
  type Placed,
  panCount,
  type Shape,
} from "./hang.js";
import { type LaidLever, layLever, leverNow } from "./leverLayout.js";
import { leverFigures, leverShownParts } from "./leverShown.js";
import type { Shown } from "./picture.js";
import {
  type LaidNumber,
  type LaidRows,
  layNumbers,
  layRows,
  ROW_SIZES,
  rowParts,
} from "./rows.js";
import { BESIDE_LINE, beamFor, panWidth, SIZES, type Sizes } from "./sizes.js";
import {
  askedLabel,
  askedPanLabel,
  balanceLabel,
  gapLabel,
  type Language,
  optionWords,
  panLabel,
  placeLabel,
  type Side,
  shareLabel,
  thingWord,
} from "./text.js";
import { type LaidTrial, layTrial } from "./trialLayout.js";
import { trialPanelParts } from "./trialShowing.js";
import { arrange, askedRoom, type PanRoom, perLineFor, roomsOf, sizesFor } from "./weighRoom.js";

/** The most things a pan holds where balances stand side by side: two lines of two. */
export const BESIDE = 4;

export {
  type Hung,
  type LaidBalance,
  type LaidPan,
  type Placed,
  panCount,
  panShown,
} from "./hang.js";
export { beamFor, panWidth, SIZES, type Sizes };

export interface LaidOption {
  readonly id: string;
  /** A thing's ID or a word. */
  readonly option: string;
  readonly box: Box;
  /** Its picture, for a thing's option. */
  readonly picture: Placed | null;
  /** Its words, line by line, each a text centred on its point. */
  readonly lines: readonly Drawn[];
}

export interface LaidRow {
  readonly box: Box;
  readonly places: readonly { readonly id: string; readonly box: Box }[];
  /** The gap between each two neighbouring places, where its ">" stands. */
  readonly gaps: readonly { readonly id: string; readonly box: Box }[];
}

export interface Layout {
  readonly device: Device;
  readonly width: number;
  readonly height: number;
  /** Whether the balances stand side by side in one line, or one under another. */
  readonly beside: boolean;
  readonly balances: readonly LaidBalance[];
  readonly options: readonly LaidOption[];
  /** The numbers beside balances asked a count; none for most scenes. */
  readonly numbers: readonly LaidNumber[];
  /** The row of the chain; none where the scene lays none, or a lesson's step hides it. */
  readonly row: LaidRow | null;
  /**
   * The rows of shapes and numbers and the row of options, where the scene is drawn as rows, in place of the
   * balances, the options and the row of the chain; none for a scene of balances.
   */
  readonly rows: LaidRows | null;
  /** The learner's own weighing, where the scene lays it in place of all the rest; none elsewhere. */
  readonly trial: LaidTrial | null;
  /** The two groups on a beam at the mean, where the scene lays them in place of the rest. */
  readonly lever: LaidLever | null;
  /**
   * What the panel draws beside the things and the options' words, back to front, in the stage's
   * pixels: each balance's stand, beam, strings and dishes, the hairline above the options, the
   * pills, the places of the row and its ">" signs; or the rows' figures that no state changes.
   */
  readonly figures: readonly Drawn[];
}

/** A part as the widget reports it, before the camera puts it on the screen. */
export interface PanelPart {
  readonly id: string;
  readonly label: string;
  readonly box: Box;
}

/** A balance standing alone in its line: its pans as wide as keep them to two lines, as the width allows. */
function aloneShape(s: Sizes, most: number, inner: number): Shape {
  let fit = BESIDE_LINE;
  while (beamFor(s, fit + 1) + 2 * s.margin <= inner) fit += 1;
  const perLine = Math.min(fit, Math.max(BESIDE_LINE, Math.ceil(most / 2)));
  return { beam: beamFor(s, perLine), perLine, lines: Math.max(1, Math.ceil(most / perLine)) };
}

/** Whether a scene is asked a count, by moves or by its numbers, so that weighRoom.ts lays it. */
export const weighed = (scene: Scene): boolean =>
  (scene.moves.length > 0 || scene.box.length > 0) && !isRows(scene);

/**
 * The balances as the panel hangs them: the scene's, the pans as the state holds them on a scene of
 * moves, one a supposition tips hanging as it would; then the "?" a goal of a count asks, level: the
 * things asked on its left pan, and on its right one what the swaps make of them, or a "?".
 */
function hungOf(scene: Scene, state: unknown, hosted: boolean): readonly (Hung & Named)[] {
  const held = pansOf(scene, state);
  const shares = !hosted && scene.moves.includes("share");
  const given = scene.suppose && isWeighed(scene, state) ? state.supposed : null;
  const balances = held.balances.map((pans, i) => {
    const supposed = given?.balance === i + 1 ? given : undefined;
    return {
      ...pans,
      tilt: supposed === undefined ? (scene.balances[i]?.tilt ?? "level") : lowerOf(supposed),
      supposed,
      id: `b${i + 1}`,
      n: i + 1,
      asked: false,
      shares,
      sign: false,
    };
  });
  if (held.asked === null) return balances;
  const n = balances.length + 1;
  const sign = !weighsAsked(scene);
  return [
    ...balances,
    { ...held.asked, tilt: "level", id: ASKED, n, asked: true, shares: false, sign },
  ];
}

/**
 * The balances of a count in lines, each line's feet at one height; under them, past a hairline
 * each, the numbers that answer it and the "?", whose room stays where a lesson's step hides it.
 */
function layWeighed(
  scene: Scene,
  sizes: Sizes,
  on: Device,
  width: number,
  state: unknown,
  lang: Language,
  hidden: readonly string[],
  hosted: boolean,
) {
  const inner = width - 2 * sizes.side;
  const hung = hungOf(scene, state, hosted);
  const [balances, asked] = [hung.filter((b) => !b.asked), hung.find((b) => b.asked)];
  const holds = (b: Hung, side: Side) =>
    panCount(b, side) + laidOn(b.supposed, side).reduce((sum, item) => sum + item.count, 0);
  const more = (room: PanRoom, b: Hung): PanRoom => ({
    left: Math.max(room.left, holds(b, "left")),
    right: Math.max(room.right, holds(b, "right")),
  });
  // A state or a supposition the room does not foresee keeps every thing on its pan, at the cost
  // of the size.
  const rooms = roomsOf(scene).map((room, i) => more(room, balances[i] as Hung));
  const ownRoom =
    asked === undefined
      ? null
      : more({ left: panCount(asked, "left"), right: asked.sign ? 0 : askedRoom(scene) }, asked);
  const mostOf = (room: PanRoom) => Math.max(room.left, room.right);
  const most = Math.max(...[...rooms, ...(ownRoom === null ? [] : [ownRoom])].map(mostOf));
  const s = sizesFor(sizes, most, balances.length);
  const { inLine, perLine } = arrange(s, rooms, inner);
  const beam = beamFor(s, perLine);
  const cell = (inner - (inLine - 1) * s.between) / inLine;
  const column = Math.min(cell, Math.max(s.column, beam + 2 * s.margin));
  const laid: LaidBalance[] = [];
  let top = s.top;
  for (let start = 0; start < balances.length; start += inLine) {
    const line = balances.slice(start, start + inLine);
    const lines = Math.ceil(Math.max(...rooms.slice(start, start + inLine).map(mostOf)) / perLine);
    const x0 = (width - line.length * column - (line.length - 1) * s.between) / 2;
    const placed = line.map((b, i) =>
      layBalance(
        scene,
        b,
        b,
        s,
        { beam, perLine, lines },
        x0 + i * (column + s.between) + column / 2,
        top,
        lang,
      ),
    );
    laid.push(...placed);
    top = Math.max(...placed.map(bottomOf)) + s.section;
  }
  const figures: Drawn[] = [];
  let bottom = top - s.section;
  let numbers: readonly LaidNumber[] = [];
  const gone = hiddenNumbers(scene, hidden);
  if (scene.box.length > 0) {
    const row = layNumbers(scene.box, gone, width, top, ROW_SIZES[on]);
    figures.push(...row.figures);
    numbers = row.numbers;
    if (asked !== undefined) bottom = row.end;
    else if (numbers.length > 0) bottom = row.bottom;
  }
  if (asked !== undefined && ownRoom !== null) {
    const hair = bottom + s.section;
    const room = mostOf(ownRoom);
    const wide = perLineFor(s, room, inner);
    const shape = {
      beam: beamFor(s, wide),
      perLine: wide,
      lines: Math.ceil(room / wide),
    };
    const own = layBalance(scene, asked, asked, s, shape, width / 2, hair + 1 + s.section, lang);
    bottom = bottomOf(own);
    if (!askedHidden(scene, hidden)) {
      laid.push(own);
      figures.push(rect("hair", s.side, hair, inner, 1));
    }
  }
  return { beside: inLine >= balances.length, balances: laid, numbers, figures, bottom };
}

/** The balances, side by side where they fit and no pan holds more than two lines of two. */
function layBalances(
  scene: Scene,
  s: Sizes,
  width: number,
  state: unknown,
  lang: Language,
  hosted: boolean,
) {
  const inner = width - 2 * s.side;
  const hung = hungOf(scene, state, hosted);
  const count = hung.length;
  const most = hung.map((b) => Math.max(panCount(b, "left"), panCount(b, "right")));
  const beside =
    most.every((m) => m <= BESIDE) &&
    count * (s.beam + 2 * s.margin) + (count - 1) * s.between <= inner;
  if (beside) {
    const column = Math.min(s.column, (inner - (count - 1) * s.between) / count);
    const total = count * column + (count - 1) * s.between;
    const x0 = s.side + (inner - total) / 2;
    const lines = Math.max(...most.map((m) => Math.ceil(m / BESIDE_LINE)));
    const shape = { beam: s.beam, perLine: BESIDE_LINE, lines };
    const balances = hung.map((b, i) =>
      layBalance(scene, b, b, s, shape, x0 + i * (column + s.between) + column / 2, s.top, lang),
    );
    return { beside, balances };
  }
  let top = s.top;
  const balances = hung.map((b, i) => {
    const laid = layBalance(
      scene,
      b,
      b,
      s,
      aloneShape(s, most[i] as number, inner),
      width / 2,
      top,
      lang,
    );
    top = bottomOf(laid) + s.section;
    return laid;
  });
  return { beside, balances };
}

/** The bottom of a balance, its share's pill under it where it has one. */
const bottomOf = (b: LaidBalance): number =>
  b.share === null ? b.box.y + b.box.height : b.share.box.y + b.share.box.height;

/** An option before it is placed: its size, and where its picture and lines lie within it. */
interface Pill {
  readonly option: string;
  readonly width: number;
  readonly height: number;
  readonly look: ThingLook | null;
  readonly lines: readonly string[];
}

/** An option's words: a thing's name where the scene gives one, a word's words, the interface's where it gives none. */
export function optionText(scene: Scene, option: string, lang: Language): string | null {
  if ((wordIds as readonly string[]).includes(option)) {
    const word = option as Word;
    return scene.words[word] ?? optionWords(word, lang);
  }
  const look = scene.things.get(option);
  return look !== undefined && "name" in look && look.name !== undefined ? look.name : null;
}

function pill(scene: Scene, option: string, s: Sizes, inner: number, lang: Language): Pill {
  const o = s.option;
  const look = scene.things.get(option) ?? null;
  const text = optionText(scene, option, lang);
  const picture = look === null ? 0 : o.picture + (text === null ? 0 : o.inner);
  const most = inner - 2 * o.pad - picture;
  const lines = text === null ? [] : wrap(text, most, o.size);
  const words = Math.max(0, ...lines.map((line) => reckon(line) * o.size));
  const width = Math.min(inner, Math.max(o.least, 2 * o.pad + picture + words));
  const height = Math.max(o.height, lines.length * o.size * LEADING + 2 * o.vpad);
  return { option, width, height, look, lines };
}

/**
 * The options as pills in centred lines, the things' first, the words' from a line of their own.
 * An option in `gone` is not laid, its room left empty; its bottom is that of the last line with
 * an option laid, or of every line where `kept`, as something shown lies under them, or null where
 * none is laid and nothing is kept.
 */
function layOptions(
  scene: Scene,
  s: Sizes,
  width: number,
  top: number,
  lang: Language,
  gone: ReadonlySet<string>,
  kept: boolean,
) {
  const o = s.option;
  const inner = width - 2 * s.side;
  const pills = scene.options.map((option) => pill(scene, option, s, inner, lang));
  const lines: Pill[][] = [];
  let thing: boolean | undefined;
  for (const p of pills) {
    const last = lines.at(-1);
    const used = last === undefined ? 0 : last.reduce((sum, q) => sum + q.width + o.gap, 0);
    if (last === undefined || (p.look !== null) !== thing || used + p.width > inner) {
      lines.push([p]);
    } else {
      last.push(p);
    }
    thing = p.look !== null;
  }
  const laid: LaidOption[] = [];
  const figures: Drawn[] = [];
  let y = top;
  let bottom: number | null = null;
  for (const line of lines) {
    const total = line.reduce((sum, p) => sum + p.width, 0) + (line.length - 1) * o.gap;
    const height = Math.max(...line.map((p) => p.height));
    let x = (width - total) / 2;
    for (const p of line) {
      const box = { x, y: y + (height - p.height) / 2, width: p.width, height: p.height };
      const id = optionPart(p.option);
      if (gone.has(id)) {
        x += p.width + o.gap;
        continue;
      }
      bottom = y + height;
      const middle = box.y + box.height / 2;
      const pictured = p.look !== null && p.lines.length > 0;
      const picture: Placed | null =
        p.look === null
          ? null
          : {
              id,
              shown: p.look,
              box: {
                x: pictured ? box.x + o.pad : box.x + (box.width - o.picture) / 2,
                y: middle - o.picture / 2,
                width: o.picture,
                height: o.picture,
              },
            };
      const left = pictured ? o.pad + o.picture + o.inner : o.pad;
      const cx = box.x + left + (box.width - left - o.pad) / 2;
      const lead = o.size * LEADING;
      const first = middle - ((p.lines.length - 1) * lead) / 2;
      figures.push(
        rect("pill", box.x, box.y, box.width, box.height, Math.min(box.height, o.height) / 2),
      );
      laid.push({
        id,
        option: p.option,
        box,
        picture,
        lines: p.lines.map((text, i) => words("option-words", cx, first + i * lead, o.size, text)),
      });
      x += p.width + o.gap;
    }
    y += height + o.line;
  }
  return { options: laid, figures, bottom: kept ? y - o.line : bottom };
}

/** The row of the chain, its places centred, a ">" in each gap. */
function layRow(places: number, s: Sizes, width: number, top: number) {
  const total = places * s.place + (places - 1) * s.sign;
  const x0 = (width - total) / 2;
  const figures: Drawn[] = [];
  const laid = Array.from({ length: places }, (_, i) => {
    const box = { x: x0 + i * (s.place + s.sign), y: top, width: s.place, height: s.place };
    figures.push(rect("place", box.x, box.y, box.width, box.height, s.place / 6));
    return { id: placePart(i + 1), box };
  });
  const arm = s.sign / 4;
  const gaps = laid.slice(1).map((place, i) => {
    const box = { x: place.box.x - s.sign, y: top, width: s.sign, height: s.place };
    const [cx, cy] = [box.x + s.sign / 2, top + s.place / 2];
    figures.push(
      bar("sign", cx - arm, cy - 1.5 * arm, cx + arm, cy, s.sign / 8),
      bar("sign", cx + arm, cy, cx - arm, cy + 1.5 * arm, s.sign / 8),
    );
    return { id: gapPart(i + 1), box };
  });
  return {
    row: { box: { x: x0, y: top, width: total, height: s.place }, places: laid, gaps },
    figures,
  };
}

/**
 * The panel laid for the scene at a width, its words in the text language. `hidden` is a
 * lesson's step's hidden parts, by their IDs, as `parts` of the kind reads them: every part shown
 * lies where it lies with nothing hidden. A row of the chain the step hides takes no room, nor do
 * options hidden with no row shown under them; under a row shown they keep theirs, the hairline
 * above them too, so the row lies where it does with every option shown — but outside a lesson,
 * `closed`, where no later step shows them.
 */
export function layout(
  scene: Scene,
  width: number,
  lang: Language,
  hidden: readonly string[] = [],
  state?: unknown,
  closed = false,
  hosted = false,
): Layout {
  const on = device(width);
  if (isTrial(scene)) {
    const trial = layTrial(scene, width, on, lang, hidden, state, hosted);
    return {
      device: on,
      width,
      height: trial.height,
      beside: false,
      balances: [],
      options: [],
      numbers: [],
      row: null,
      rows: null,
      trial,
      lever: null,
      figures: trial.figures,
    };
  }
  if (isLever(scene)) {
    const now = leverNow(scene, state, hidden, hosted);
    const lever = layLever(scene, width, on, now, hidden, hosted);
    return {
      device: on,
      width,
      height: lever.height,
      beside: false,
      balances: [],
      options: [],
      numbers: [],
      row: null,
      rows: null,
      trial: null,
      lever,
      figures: leverFigures(scene, lever, lang),
    };
  }
  if (isRows(scene)) {
    const rows = layRows(scene, width, on, hidden, state, { hosted, closed });
    return {
      device: on,
      width,
      height: rows.height,
      beside: false,
      balances: [],
      options: [],
      numbers: [],
      row: null,
      rows,
      trial: null,
      lever: null,
      figures: rows.figures,
    };
  }
  const s = SIZES[on];
  if (weighed(scene)) {
    const laid = layWeighed(scene, s, on, width, state, lang, hidden, hosted);
    return {
      device: on,
      width,
      height: laid.bottom + s.bottom,
      beside: laid.beside,
      balances: laid.balances,
      options: [],
      numbers: laid.numbers,
      row: null,
      rows: null,
      trial: null,
      lever: null,
      figures: [...laid.balances.flatMap((b) => b.figures), ...laid.figures],
    };
  }
  const { beside, balances } = layBalances(scene, s, width, state, lang, hosted);
  const figures: Drawn[] = balances.flatMap((b) => b.figures);
  let bottom = Math.max(...balances.map(bottomOf));
  let options: LaidOption[] = [];
  const rowShown = scene.places > 0 && !rowHidden(scene, hidden);
  if (scene.options.length > 0) {
    const hair = bottom + s.section;
    const gone = hiddenOptions(scene, hidden);
    const keeps = rowShown && !closed;
    const laid = layOptions(scene, s, width, hair + 1 + s.section, lang, gone, keeps);
    if (laid.bottom !== null) {
      // Options hidden whole over the row shown keep their room with no hairline of their own.
      if (laid.options.length > 0) figures.push(rect("hair", s.side, hair, width - 2 * s.side, 1));
      figures.push(...laid.figures);
      options = laid.options;
      bottom = laid.bottom;
    }
  }
  let row: LaidRow | null = null;
  if (rowShown) {
    const laid = layRow(scene.places, s, width, bottom + s.section);
    bottom = laid.row.box.y + laid.row.box.height;
    figures.push(...laid.figures);
    row = laid.row;
  }
  return {
    device: on,
    width,
    height: bottom + s.bottom,
    beside,
    balances,
    options,
    numbers: [],
    row,
    rows: null,
    trial: null,
    lever: null,
    figures,
  };
}

/** Every thing on the pans, those a supposition puts there too, and every option's picture. */
export const placed = (l: Layout): Placed[] => [
  ...l.balances.flatMap((b) => b.pans.flatMap((p) => [...p.things, ...p.laid])),
  ...l.options.flatMap((o) => (o.picture === null ? [] : [o.picture])),
];

/**
 * Every part in its order, with its label in the text language: each balance, then its left
 * pan and its things, its right pan and its things, and its share's pill where it has one; the
 * numbers beside the balances and the "?" after them; the options; the places of the row, each
 * followed by the gap after it. Rows of shapes and numbers are their own parts, as `rowParts` lays
 * them, and so are the learner's weighing and a beam.
 */
export function panelParts(scene: Scene, l: Layout, lang: Language): PanelPart[] {
  if (l.rows !== null) return rowParts(scene, l.rows, lang);
  if (l.trial !== null) return trialPanelParts(l.trial, lang);
  if (isLever(scene) && l.lever !== null) return leverShownParts(scene, l.lever, lang, null);
  const word = (shown: Shown) => thingWord(shown, lang);
  const partsOf = (b: LaidBalance): PanelPart[] => {
    const pan = (p: LaidPan) =>
      b.asked ? askedPanLabel(p.side, lang) : panLabel(b.n, p.side, b.tilt, lang);
    return [
      { id: b.id, label: b.asked ? askedLabel(lang) : balanceLabel(b.n, lang), box: b.box },
      ...b.pans.flatMap((p) => [
        { id: p.id, label: pan(p), box: p.box },
        ...p.things.map((t) => ({ id: t.id, label: word(t.shown), box: t.box })),
      ]),
      ...(b.share === null ? [] : [{ ...b.share, label: shareLabel(b.n, lang) }]),
    ];
  };
  const balances = [
    ...l.balances.filter((b) => !b.asked).flatMap(partsOf),
    ...l.numbers.map((n) => ({ id: n.id, label: String(n.n), box: n.box })),
    ...l.balances.filter((b) => b.asked).flatMap(partsOf),
  ];
  const options = l.options.map((o) => {
    const look = scene.things.get(o.option);
    const label = look === undefined ? (optionText(scene, o.option, lang) as string) : word(look);
    return { id: o.id, label, box: o.box };
  });
  const row = (l.row?.places ?? []).flatMap((p, i) => {
    const gap = l.row?.gaps[i];
    return [
      { id: p.id, label: placeLabel(i + 1, lang), box: p.box },
      ...(gap === undefined ? [] : [{ id: gap.id, label: gapLabel(i + 1, lang), box: gap.box }]),
    ];
  });
  return [...balances, ...options, ...row];
}
