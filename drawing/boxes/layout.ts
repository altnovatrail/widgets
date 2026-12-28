// Where the panel of boxes lays a scene, in CSS pixels, from the scene and the width, top to bottom:
// the bag — its look's holder, as wide as its longest row with its pads, centred — with its balls
// inside, a row for each colour in the scene's order, every ball counted from the left; a hairline;
// the table, a box for each colour in the same order, the boxes stacked and centred together; the
// button where the scene plays draw, its width its own whatever its words; and the options, pills in
// centred lines. Every ball keeps its place whatever the state: a ball taken leaves the ring of its
// size where it stood and fills a slot laid already, so nothing moves under a mark. An option a
// lesson's step hides is not laid, its room left empty, and the options' last lines hidden whole
// take none, as nothing lies under them, so the panel grows at its bottom alone. What a state lays
// on it is shown.ts's. Nothing here names the DOM.

import { hiddenOptions } from "../../kinds/boxes/parts.js";
import {
  type BallName,
  ballName,
  type Color,
  type Option,
  optionPart,
  type Scene,
} from "../../kinds/boxes/scene.js";
import { type Device, device } from "../cards/picture.js";
import { holderSizes } from "../cards/things.js";
import type { Stamp } from "../cells/flatThings.js";
import type { Box } from "../frame.js";
import { type Drawn, rect } from "../line/shapes.js";
import { type LaidPill, type PillSizes, pillsUnder } from "../panel.js";
import {
  BUTTON,
  type ButtonSizes,
  bagFigures,
  buttonWidth,
  type LaidButton,
  type LaidTray,
  layButton,
  layTray,
  TRAY,
  type TraySizes,
} from "./pictures.js";
import { handLetter, type Language } from "./text.js";

/** The sizes of the panel on a phone and on an iPad, in CSS px. */
export interface Sizes {
  /** How far the panel keeps what it lays from its sides, and the room above and under all. */
  readonly edge: number;
  readonly top: number;
  /**
   * The bag: a ball and the pitch of balls in a row, a row's height and the room between two rows,
   * the room between the holder's sides and its rows, and its least width, so a bag of few balls
   * still reads as a jar, a box or a basket.
   */
  readonly bag: {
    readonly ball: number;
    readonly pitch: number;
    readonly row: number;
    readonly between: number;
    readonly pad: number;
    readonly least: number;
  };
  /** The room above and under the hairline between the bag and the table. */
  readonly rule: number;
  /** The table: a box's sizes, and the room between two boxes. */
  readonly tray: TraySizes;
  readonly trays: number;
  /** The button and the room above it. */
  readonly button: ButtonSizes;
  readonly above: number;
  readonly option: PillSizes;
}

/**
 * The sizes of the lesson's brief: on a phone of 390 CSS px, whose panel is 298 wide, balls of 22
 * at a pitch of 24 in rows 26 high, so a row of twelve takes 288 within a bag of 298; a box's slots
 * 22 at 24 in a tray 26 high; the button 36 high; the options 44 by 36, six of them in one line. On
 * an iPad, at the test host's 640, balls and slots 36 at 40 in rows and trays 42 high, the button
 * and the options 44 high.
 */
export const SIZES: Readonly<Record<Device, Sizes>> = {
  phone: {
    edge: 0,
    top: 8,
    bag: { ball: 22, pitch: 24, row: 26, between: 2, pad: 5, least: 120 },
    rule: 8,
    tray: TRAY.phone,
    trays: 6,
    button: BUTTON.phone,
    above: 10,
    option: { above: 10, height: 36, least: 44, pad: 10, size: 15, gap: 6 },
  },
  ipad: {
    edge: 8,
    top: 12,
    bag: { ball: 36, pitch: 40, row: 42, between: 4, pad: 10, least: 200 },
    rule: 12,
    tray: TRAY.ipad,
    trays: 8,
    button: BUTTON.ipad,
    above: 14,
    option: { above: 14, height: 44, least: 56, pad: 14, size: 18, gap: 12 },
  },
};

/** The least side of what a tap acts on. */
export const TARGET = 24;

/** The balls of a row or a box: their name, their colour and the letter of their hand, if any. */
interface Named {
  readonly name: BallName;
  readonly color: Color;
  readonly letter?: string;
}

/** A colour's row in the bag, or a hand's of it: its balls, its box — a pitch for each ball —, and each ball's box from the left. */
export interface LaidRow extends Named {
  readonly box: Box;
  readonly balls: readonly Box[];
}

/** A colour's box on the table, its tray laid. */
export interface LaidBox extends LaidTray, Named {}

/** The balls of each row and box of a scene, in its order. */
const namedBalls = (
  scene: Scene,
  lang: Language,
): readonly (Named & { readonly count: number })[] =>
  scene.balls.map((ball) => ({
    name: ballName(ball),
    color: ball.color,
    count: ball.count,
    ...(ball.hand === undefined ? {} : { letter: handLetter(ball.hand, lang) }),
  }));

export interface Layout {
  readonly device: Device;
  readonly width: number;
  readonly height: number;
  /** The bag's box, its holder drawn in it. */
  readonly bag: Box;
  readonly rows: readonly LaidRow[];
  readonly boxes: readonly LaidBox[];
  /** The button, where the scene plays draw. */
  readonly button: LaidButton | null;
  readonly options: readonly LaidPill<Option>[];
  /** What no state changes: the bag, the hairline, the trays, the button and the pills. */
  readonly figures: readonly Drawn[];
  /** The trays' tags and the button's hidden ball, each in the square it is scaled to. */
  readonly stamps: readonly Stamp[];
}

/** How far a basket's sides lean in at its foot, at most, as the shared holder draws them. */
const BASKET_LEAN = { share: 0.06, most: 10 };

/**
 * The room between the bag's sides and its rows: the bag's pad, or, in a basket, whose sides lean
 * in towards its foot, what keeps the middle of the lowest row's balls inside them.
 */
function sidePad(scene: Scene, room: number, height: number, s: Sizes): number {
  if (scene.look !== "basket") return s.bag.pad;
  const lowest = height - s.bag.pad - s.bag.row / 2;
  const lean = Math.min(BASKET_LEAN.share * room, BASKET_LEAN.most) * (lowest / height);
  return Math.max(s.bag.pad, Math.ceil(lean));
}

/**
 * The pitch of balls in a row: the brief's, or narrower where the longest row with the bag's pads
 * would pass the room, at half a pixel, never below a ball's side.
 */
function pitchOf(scene: Scene, room: number, side: number, s: Sizes): number {
  const longest = Math.max(...scene.balls.map((b) => b.count));
  const fits = Math.floor(((room - 2 * side) / longest) * 2) / 2;
  return Math.max(s.bag.ball, Math.min(s.bag.pitch, fits));
}

/** The bag from a top, centred: its box, holding a row for each colour, and the rows laid in it. */
function layBag(
  scene: Scene,
  width: number,
  top: number,
  on: Device,
  s: Sizes,
  lang: Language,
): { bag: Box; rows: LaidRow[] } {
  const b = s.bag;
  const room = width - 2 * s.edge;
  const rim = holderSizes(on).edge;
  const rowsHeight = scene.balls.length * (b.row + b.between) - b.between;
  const height = rim + 2 * b.pad + rowsHeight;
  const side = sidePad(scene, room, height, s);
  const pitch = pitchOf(scene, room, side, s);
  const longest = Math.max(...scene.balls.map((balls) => balls.count)) * pitch;
  const bagWidth = Math.min(room, Math.max(b.least, longest + 2 * side));
  const bag: Box = { x: (width - bagWidth) / 2, y: top, width: bagWidth, height };
  const left = bag.x + (bagWidth - longest) / 2;
  const inset = (pitch - b.ball) / 2;
  const rows = namedBalls(scene, lang).map(({ count, ...named }, i): LaidRow => {
    const y = top + rim + b.pad + i * (b.row + b.between);
    return {
      ...named,
      box: { x: left, y, width: count * pitch, height: b.row },
      balls: Array.from(
        { length: count },
        (_, k): Box => ({
          x: left + k * pitch + inset,
          y: y + (b.row - b.ball) / 2,
          width: b.ball,
          height: b.ball,
        }),
      ),
    };
  });
  return { bag, rows };
}

/**
 * The table from a top: a box for each colour, one under another, the widest centred and the
 * others from the same left, each at the pitch it keeps in the room. Laid once to measure the
 * widest, then from the block's left with the room from there, which keeps every pitch.
 */
function layTable(
  scene: Scene,
  width: number,
  top: number,
  s: Sizes,
  lang: Language,
): { boxes: LaidBox[]; bottom: number } {
  const room = width - 2 * s.edge;
  const at = (i: number): number => top + i * (s.tray.height + s.trays);
  const widest = Math.max(
    ...scene.balls.map(
      ({ color, count }, i) =>
        layTray(color, count, { x: s.edge, y: at(i) }, s.tray, room).box.width,
    ),
  );
  const left = s.edge + (room - widest) / 2;
  const boxes = namedBalls(scene, lang).map(
    ({ count, ...named }, i): LaidBox => ({
      ...named,
      ...layTray(
        named.color,
        count,
        { x: left, y: at(i) },
        s.tray,
        s.edge + room - left,
        named.letter,
      ),
    }),
  );
  return { boxes, bottom: at(scene.balls.length) - s.trays };
}

/**
 * The options as pills under a top, their figures and the foot of what they take, without those a
 * lesson's step hides: every option shown lies where it lies with none hidden, and the foot is that
 * of the last line with an option shown — the top itself where every one is hidden.
 */
function optionsUnder(
  scene: Scene,
  width: number,
  top: number,
  s: Sizes,
  hidden: readonly string[],
): { laid: LaidPill<Option>[]; figures: Drawn[]; bottom: number } {
  const gone = hiddenOptions(scene, hidden);
  return pillsUnder(
    scene.options,
    width,
    s.edge,
    top,
    s.option,
    (o) => !gone.has(optionPart(o.id)),
  );
}

/**
 * The panel laid for a scene at a width, without the options a lesson's step hides, by `hidden`, and,
 * `hosted`, on a child's task whose touches the host takes, without the button and its room; the
 * letters of left and right balls in the language now.
 */
export function layout(
  scene: Scene,
  width: number,
  hidden: readonly string[] = [],
  hosted = false,
  lang: Language = "en",
): Layout {
  const on = device(width);
  const s = SIZES[on];
  const { bag, rows } = layBag(scene, width, s.top, on, s, lang);
  const figures: Drawn[] = [...bagFigures(scene.look, bag, holderSizes(on).edge)];
  const rule = bag.y + bag.height + s.rule;
  figures.push(rect("rule", s.edge, rule, width - 2 * s.edge, 1, 0));
  const table = layTable(scene, width, rule + 1 + s.rule, s, lang);
  const stamps: Stamp[] = [];
  for (const box of table.boxes) {
    figures.push(...box.figures);
    stamps.push(box.chip);
  }
  let bottom = table.bottom;
  let button: LaidButton | null = null;
  if (scene.draw !== null && !hosted) {
    const room = width - 2 * s.edge;
    const across = buttonWidth(scene.draw.label, s.button, room);
    button = layButton(
      scene.draw.label,
      { x: (width - across) / 2, y: bottom + s.above },
      s.button,
      across,
    );
    figures.push(...button.figures);
    stamps.push(button.icon);
    bottom = button.box.y + button.box.height;
  }
  const options = optionsUnder(scene, width, bottom, s, hidden);
  figures.push(...options.figures);
  return {
    device: on,
    width,
    height: options.bottom + s.top,
    bag,
    rows,
    boxes: table.boxes,
    button,
    options: options.laid,
    figures,
    stamps,
  };
}
