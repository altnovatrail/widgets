// Where the panel of cycle lays a ring of places, in CSS pixels, from the scene and the width
// alone: the places round a hairline ring from the top and on clockwise, and at its right a column
// of buttons — a jump of each size, in the colour of its arcs; or the next last digit, the whole
// rounds and one place on —; under a ring of rests a strip with a room for each jump the scene
// takes, and under one of last digits, where the times taken are given, a line for the rounds in
// them. A ring of last digits has room for four places, the most any digit comes round in, so that
// the panel tells a learner nothing of how many there are. A child's task whose touches the host
// takes lays no buttons and no room for them. The digits, the arcs and the token are
// ringShowing.ts's. Nothing here names the DOM.

import { jumpPart, jumpsPart, roundPart } from "../../kinds/cycle/parts.js";
import { maxDigits, placePart } from "../../kinds/cycle/ring.js";
import { type RingMove, roundsOffered } from "../../kinds/cycle/ringPlay.js";
import type { RingScene } from "../../kinds/cycle/ringScene.js";
import { type Box, boxAround, type Point } from "../frame.js";
import { circle, type Drawn, rect, words } from "../line/shapes.js";
import { wordsIn } from "./drift.js";
import { atAngle, EDGE, type PanelPart, SIZED } from "./layout.js";
import { type Language, ringButtonLabel, ringSaid } from "./text.js";

/** The sizes of the panel at a width, in CSS px. */
interface Sizes {
  /** The ring with its places, across; a place of rests and one of last digits. */
  readonly across: number;
  readonly rest: number;
  readonly digit: number;
  /** The column of buttons and the room before it; a button's height and the room under it. */
  readonly column: number;
  readonly aside: number;
  readonly button: number;
  readonly under: number;
  /** The size a button's face is written at, and the words over the rounds. */
  readonly face: number;
  readonly caption: number;
  /** The strip's cell at its widest, its height, and the line of the rounds. */
  readonly cell: number;
  readonly strip: number;
  readonly line: number;
  /** The length of an arrow's head. */
  readonly head: number;
}

const SIZES: { readonly phone: Sizes; readonly ipad: Sizes } = {
  phone: {
    across: 186,
    rest: 32,
    digit: 42,
    column: 92,
    aside: 10,
    button: 40,
    under: 8,
    face: 18,
    caption: 13,
    cell: 40,
    strip: 34,
    line: 20,
    head: 9,
  },
  ipad: {
    across: 280,
    rest: 44,
    digit: 60,
    column: 132,
    aside: 28,
    button: 48,
    under: 12,
    face: 22,
    caption: 16,
    cell: 52,
    strip: 44,
    line: 28,
    head: 12,
  },
};

/** The sizes at a width: a phone's, an iPad's, or between the two in proportion, with no step. */
function sizesAt(width: number): Sizes {
  const { phone, ipad } = SIZES;
  const share = Math.min(1, Math.max(0, (width - SIZED.narrow) / (SIZED.wide - SIZED.narrow)));
  const at = (size: keyof Sizes): number => phone[size] + (ipad[size] - phone[size]) * share;
  return {
    across: at("across"),
    rest: at("rest"),
    digit: at("digit"),
    column: at("column"),
    aside: at("aside"),
    button: at("button"),
    under: at("under"),
    face: at("face"),
    caption: at("caption"),
    cell: at("cell"),
    strip: at("strip"),
    line: at("line"),
    head: at("head"),
  };
}

/** The room under the panel's top edge and between the ring and what lies under it. */
const TOP = 6;
const GAP = 6;
/** The room between the buttons of the rounds, side by side, and their shares of the rest of it. */
const BESIDE = 4;
const SHARES = [8, 9, 11] as const;

/** A place of the ring: its part's number, its middle and its angle on the ring from the top. */
export interface LaidPlace {
  readonly place: number;
  readonly at: Point;
  readonly angle: number;
}

/** A button of the ring: its part, its move, its box, its face, and the colour of a jump's arcs. */
export interface RingButton {
  readonly id: string;
  readonly move: RingMove;
  readonly box: Box;
  readonly face: string;
  /** Which of the jumps' sizes it is, from 0; none on a button that is no jump. */
  readonly size: number | null;
}

export interface RingLayout {
  readonly sizes: Sizes;
  readonly width: number;
  readonly height: number;
  readonly ring: RingScene;
  readonly centre: Point;
  /** From the centre to a place's middle, and a place's radius. */
  readonly radius: number;
  readonly place: number;
  readonly places: readonly LaidPlace[];
  readonly buttons: readonly RingButton[];
  /** Where the words over the buttons of the rounds stand; none where there are none. */
  readonly caption: Box | null;
  /** The strip's cells, one for each jump the scene takes, and its box; none of last digits. */
  readonly cells: readonly Box[];
  readonly strip: Box | null;
  /** The line of the whole rounds in the times taken; none where the scene gives no times. */
  readonly line: Box | null;
  /** What no state and no language changes: the ring, the strip's rooms, the buttons. */
  readonly figures: readonly Drawn[];
}

type Faced = Omit<RingButton, "box">;

/** The rows of the buttons, from the top: each a button or the buttons of the rounds side by side. */
function rowsOf(scene: RingScene): readonly (readonly Faced[])[] {
  if (scene.mode === "rests") {
    return (scene.jump?.by ?? []).map((by, size) => [
      { id: jumpPart(by), move: { jump: { by } }, face: `+${by}`, size },
    ]);
  }
  const { writes, counts, ring } = scene;
  const plain = (id: string, move: RingMove, face: string): Faced => ({
    id,
    move,
    face,
    size: null,
  });
  const rounds = roundsOffered(scene).map((n) =>
    plain(roundPart(n), { jump: { rounds: n } }, String(n)),
  );
  return [
    ...(writes ? [[plain("times", { times: 1 }, `× ${ring.times}`)]] : []),
    ...(counts ? [rounds, [plain("on", { jump: { by: 1 } }, "+1")]] : []),
  ];
}

/** The panel laid for a scene of a ring at a width. */
export function ringLayout(scene: RingScene, width: number, hosted = false): RingLayout {
  const s = sizesAt(width);
  const rests = scene.mode === "rests";
  const rows = hosted ? [] : rowsOf(scene);
  const aside = rows.length === 0 ? 0 : s.aside + s.column;
  const room = Math.max(1, width - 2 * EDGE);
  const across = Math.min(s.across, Math.max(1, room - aside));
  const place = ((rests ? s.rest : s.digit) / 2) * (across / s.across);
  const radius = across / 2 - place;
  const x0 = (width - across - aside) / 2;
  const centre = { x: x0 + across / 2, y: TOP + across / 2 };
  const count = rests ? scene.ring.places : maxDigits;
  const places = Array.from({ length: count }, (_, i): LaidPlace => {
    const angle = (2 * Math.PI * i) / count;
    return { place: rests ? i : i + 1, angle, at: atAngle(centre, angle, radius) };
  });
  const { buttons, caption } = columnOf(rows, x0 + across + s.aside, s);
  const bottom = Math.max(TOP + across, ...buttons.map(({ box }) => box.y + box.height));
  const within = rests ? (scene.jump?.within ?? 0) : 0;
  const cell = Math.min(s.cell, room / Math.max(1, within));
  const cellsX = (width - within * cell) / 2;
  const cells = Array.from({ length: within }, (_, i) => ({
    x: cellsX + i * cell,
    y: bottom + GAP,
    width: cell,
    height: s.strip,
  }));
  const strip =
    within === 0 ? null : { x: cellsX, y: bottom + GAP, width: within * cell, height: s.strip };
  const line =
    rests || scene.ring.taken === null
      ? null
      : { x: EDGE, y: bottom + GAP, width: room, height: s.line };
  const under = strip ?? line;
  return {
    sizes: s,
    width,
    height: (under === null ? bottom : under.y + under.height) + TOP,
    ring: scene,
    centre,
    radius,
    place,
    places,
    buttons,
    caption,
    cells,
    strip,
    line,
    figures: [
      circle("wheel-ring", centre.x, centre.y, radius),
      ...cells.map((c) => rect("jump-room", c.x + 1, c.y, c.width - 2, c.height, 5)),
      ...buttons.map(({ box: b }) => rect("button", b.x, b.y, b.width, b.height, 8)),
    ],
  };
}

/** The buttons in their column from the top of the ring, and the words over those of the rounds. */
function columnOf(rows: readonly (readonly Faced[])[], x: number, s: Sizes) {
  const buttons: RingButton[] = [];
  let caption: Box | null = null;
  let y = TOP;
  for (const row of rows) {
    if (row.some(({ id }) => id === roundPart(1))) {
      caption = { x, y, width: s.column, height: s.caption + 4 };
      y += caption.height;
    }
    const shares = SHARES.slice(0, row.length);
    const all = shares.reduce((sum, share) => sum + share, 0);
    const wide = s.column - (row.length - 1) * BESIDE;
    let at = x;
    for (const [i, button] of row.entries()) {
      const width = (wide * (shares[i] ?? 0)) / all;
      buttons.push({ ...button, box: { x: at, y, width, height: s.button } });
      at += width + BESIDE;
    }
    y += s.button + s.under;
  }
  return { buttons, caption };
}

/** Whether a panel's layout is of a ring. */
export const laysRing = (l: object): l is RingLayout => "ring" in l;

/** What the panel writes whatever the state: the buttons' faces and the words over the rounds. */
export function ringWords(l: RingLayout, lang: Language): Drawn[] {
  const { caption, sizes: s } = l;
  return [
    ...l.buttons.map(({ box, face, size }) =>
      wordsIn(size === null ? "button-face" : `button-face jump-${size}`, box, s.face, face),
    ),
    ...(caption === null
      ? []
      : [
          words(
            "caption rounds-caption",
            caption.x + caption.width / 2,
            caption.y + caption.height / 2 - 1,
            s.caption,
            ringSaid(lang).rounds,
          ),
        ]),
  ];
}

/** The box of a place, round it. */
export const placeBox = (l: RingLayout, at: Point): Box => boxAround([at], l.place);

/** The places the scene has as parts, whatever the state shows of each. */
export function ringPlaces(l: RingLayout): readonly LaidPlace[] {
  return l.ring.mode === "rests" ? l.places : l.places.slice(0, l.ring.ring.digits.length);
}

/** The parts no state moves but by what they show: the places, the strip and the buttons. */
export function ringParts(l: RingLayout, lang: Language): PanelPart[] {
  const w = ringSaid(lang);
  const rests = l.ring.mode === "rests";
  return [
    ...ringPlaces(l).map(({ place, at }) => ({
      id: placePart(place),
      label: rests ? w.left(place) : w.place(place),
      box: placeBox(l, at),
    })),
    ...(l.strip === null ? [] : [{ id: jumpsPart, label: w.jumps, box: l.strip }]),
    ...l.buttons.map(({ id, move, box }) => ({
      id,
      label: ringButtonLabel(move, l.ring, lang),
      box,
    })),
  ];
}
