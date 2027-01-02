// A slanting square and four right triangles on the flat panel of cells: laid round it they make a
// straight frame, laid within it they go round a hole, and two of them moved leave the squares on
// the two short sides. The picture stands in the square of the frame, whatever the state, its short
// sides along the bottom and the left; a triangle the slanting square's corner would cut off shows
// them, dashed, while no triangle is laid there. Drawn to scale where the scene tells the sides;
// where they are asked, a picture of other sides stands for it and says so, as a ruler would answer.
import type { Move } from "../../kinds/cells/kind.js";
import {
  areasOf,
  type Legs,
  PINWHEEL,
  type Pinwheel,
  type PinwheelOptions,
  pinwheelOf,
} from "../../kinds/cells/pinwheel.js";
import type { State } from "../../kinds/cells/sheet.js";
import type { Device } from "../cards/picture.js";
import { type Box, boxAround, type Point } from "../frame.js";
import { bar, path, rect } from "../line/shapes.js";
import { eased, type StagePart } from "../panel.js";
import {
  type AlonePicture,
  button,
  buttonRow,
  type Fitted,
  type Margins,
  said,
} from "./alonePicture.js";
import { type AloneWords, aloneWords, inEach, sum } from "./aloneText.js";

/** The sizes of the picture in CSS px: the frame, its labels and the lines under it. */
const SIZES = {
  phone: { frame: 190, side: 30, row: 22, line: 20, scale: 14, type: 16, text: 14, small: 11 },
  ipad: { frame: 300, side: 44, row: 30, line: 28, scale: 20, type: 22, text: 18, small: 14 },
} as const;

/** How long the two triangles glide, in milliseconds. */
export const GLIDE_MS = 700;

/** The short sides a picture is drawn with where the scene asks them. */
const STAND_IN: Legs = [3, 7];

/** A corner on the picture in units of the short sides, from the frame's left bottom corner. */
type Corner = readonly [number, number];

/** A triangle by its corners, and how far it goes as it is moved. */
interface Triangle {
  readonly corners: readonly [Corner, Corner, Corner];
  readonly goes: Corner;
}

/** The slanting square's corners, from the lowest the way counter to the clock. */
const slantOf = ([a, b]: Legs): readonly [Corner, Corner, Corner, Corner] => [
  [a, 0],
  [a + b, a],
  [b, a + b],
  [0, b],
];

/**
 * The four triangles, the two that move first. Round the square each lies in a corner of the frame
 * and two go over to the others, each pair a rectangle; within it each lies on a side, and two go
 * over to the sides across.
 */
function trianglesOf([a, b]: Legs, inside: boolean): readonly Triangle[] {
  const [low, right, high, left] = slantOf([a, b]);
  const still: Corner = [0, 0];
  const side = a + b;
  return inside
    ? [
        { corners: [low, right, [a, a]], goes: [-a, b] },
        { corners: [right, high, [b, a]], goes: [-b, -a] },
        { corners: [high, left, [b, b]], goes: still },
        { corners: [left, low, [a, b]], goes: still },
      ]
    : [
        { corners: [low, right, [side, 0]], goes: [-a, b] },
        { corners: [right, high, [side, side]], goes: [-b, -a] },
        { corners: [high, left, [0, side]], goes: still },
        { corners: [left, low, [0, 0]], goes: still },
      ];
}

/** The two squares on the short sides once the triangles are moved, the lesser first. */
const squaresOf = ([a, b]: Legs, inside: boolean): readonly [Corner, Corner] =>
  inside
    ? [
        [0, 0],
        [0, a],
      ]
    : [
        [b, b],
        [a, 0],
      ];

const plays = (move: { readonly [name: string]: string }): Move => ({ [PINWHEEL]: move });

/** The line of an area supposed, as it is counted from what is laid. */
export function countedSum(options: PinwheelOptions, suppose: Pinwheel["suppose"]): string {
  const [a, b] = options.legs;
  const { side, frame, hole, triangles, slant } = areasOf(options.legs);
  if (suppose === "frame") return sum(`${side} × ${side}`, frame);
  if (suppose === "slant") {
    return options.inside === true
      ? sum(`${triangles} + ${hole * hole}`, slant)
      : sum(`${frame} − ${triangles}`, slant);
  }
  // Four triangles of a half apiece are written as the two rectangles they pair into.
  return (a * b) % 2 === 0 ? sum(`4 × ${(a * b) / 2}`, triangles) : sum(`2 × ${a * b}`, triangles);
}

export function pinwheelPicture(
  options: PinwheelOptions,
  width: number,
  on: Device,
  s: Margins,
): AlonePicture {
  const z = SIZES[on];
  const inside = options.inside === true;
  const told = options.told ?? [];
  const legs = options.told === undefined ? options.legs : STAND_IN;
  const [a, b] = legs;
  const areas = areasOf(options.legs);
  const unit = z.frame / (a + b);
  const left = Math.round((width - z.frame) / 2);
  const foot = s.top + z.frame;
  const place = ([x, y]: Corner): Point => ({ x: left + x * unit, y: foot - y * unit });
  const frame: Box = { x: left, y: s.top, width: z.frame, height: z.frame };
  const squareAt = ([x, y]: Corner, side: number): Box => ({
    x: left + x * unit,
    y: foot - (y + side) * unit,
    width: side * unit,
    height: side * unit,
  });
  const triangles = trianglesOf(legs, inside);
  const [lesser, greater] = squaresOf(legs, inside);
  const squares = [squareAt(lesser, a), squareAt(greater, b)] as const;
  const hole = squareAt([a, a], b - a);
  // A label stands under its stretch of the bottom side, or left of its stretch of the left one,
  // and no narrower than a number of two digits.
  const below = (from: number, to: number): Box => {
    const wide = Math.max((to - from) * unit, z.side - 4);
    const middle = left + ((from + to) / 2) * unit;
    return { x: middle - wide / 2, y: foot, width: wide, height: z.row };
  };
  const beside = (from: number, to: number): Box => {
    const tall = Math.max((to - from) * unit, z.row);
    const middle = foot - ((from + to) / 2) * unit;
    return { x: left - z.side, y: middle - tall / 2, width: z.side - 4, height: tall };
  };
  const line: Box = { x: s.edge, y: foot + z.row, width: width - 2 * s.edge, height: z.line };
  const scale: Box = { ...line, y: line.y + z.line, height: z.scale };
  const row = buttonRow(
    [
      inEach((w) => [w.pinwheel.lay(inside, true), w.pinwheel.lay(inside, false)]),
      inEach((w) => [w.pinwheel.move(true), w.pinwheel.move(false)]),
    ],
    width,
    (told.length === 0 ? scale.y : scale.y + scale.height) + s.gap,
    on,
    s.edge,
  );
  const [layButton, moveButton] = row.boxes as readonly [Box, Box];
  const at = (state: State): Pinwheel =>
    pinwheelOf(state) ?? { laid: options.told !== undefined, moved: false };

  const shape = (look: string, corners: readonly Corner[]): Fitted =>
    path(
      look,
      `M${corners
        .map(place)
        .map(({ x, y }) => `${Math.round(x * 10) / 10} ${Math.round(y * 10) / 10}`)
        .join("L")}Z`,
    );
  const box = (look: string, r: Box): Fitted => rect(look, r.x, r.y, r.width, r.height);
  const shifted = ({ corners, goes }: Triangle, share: number): readonly Corner[] =>
    corners.map(([x, y]): Corner => [x + goes[0] * share, y + goes[1] * share]);

  const paper = (): readonly Fitted[] =>
    Array.from({ length: a + b + 1 }, (_, i) => i * unit).flatMap((along) => [
      bar("pic-paper", left + along, s.top, left + along, foot, 1),
      bar("pic-paper", left, s.top + along, left + z.frame, s.top + along, 1),
    ]);

  /**
   * What lies under the triangles: round the square they are laid on the whole frame in its colour, so
   * that whatever they leave bare is the square still, moved or not; within it they lie on the square
   * itself, and once they move the hole alone stays.
   */
  function ground({ laid }: Pinwheel, share: number): readonly Fitted[] {
    if (!inside) {
      return [laid ? box("pic-slant", frame) : shape("pic-slant", slantOf(legs))];
    }
    return [
      ...(share === 0 ? [shape("pic-slant", slantOf(legs))] : []),
      ...(laid ? [box("pic-hole", hole)] : []),
    ];
  }

  /** Where the two short sides stand as numbers, and the same two again on the frame's other ends. */
  function legBoxes(shown: Pinwheel): {
    readonly own: readonly [Box, Box];
    readonly more: readonly [Box, Box][];
  } {
    // Within the square, moved, the two squares stand on the left side, the lesser at the bottom.
    if (inside && shown.moved) return { own: [beside(0, a), beside(a, a + b)], more: [] };
    const framed = inside ? shown.suppose === "frame" : shown.laid;
    return {
      own: [below(0, a), beside(0, b)],
      more: framed ? [[beside(b, a + b), below(a, a + b)]] : [],
    };
  }

  function lined(shown: Pinwheel, w: AloneWords["pinwheel"]): string | undefined {
    if (shown.suppose !== undefined && options.told === undefined) {
      return countedSum(options, shown.suppose);
    }
    return told.includes("slant") ? w.slantTold(areas.slant) : undefined;
  }

  return {
    bottom: row.bottom,

    shown(state, lang, from) {
      const w = aloneWords(lang);
      const shown = at(state);
      const was = from === undefined ? shown : at(from.state);
      const run = from === undefined ? 1 : eased(from.share);
      const [before, now] = [was.moved ? 1 : 0, shown.moved ? 1 : 0];
      const share = before + (now - before) * run;
      const still = run === 1;
      const leg = (i: 0 | 1): string =>
        options.told === undefined ? String(options.legs[i]) : "?";
      const { own, more } = legBoxes(still ? shown : was);
      const label = (b: Box, text: string): Fitted => said("pic-label", b, z.type, text);
      const caption = lined(shown, w.pinwheel);
      const counts = (area: Pinwheel["suppose"]): string =>
        shown.suppose === area ? " counted" : "";
      const holeSaid = `${areas.hole} × ${areas.hole}`;
      // The number in the hole is written where it has the room, and no number the scene asks.
      const room = hole.width >= holeSaid.length * z.type * 0.6;
      const tells = options.told === undefined || told.includes("hole");
      return [
        ...ground(shown, share),
        // Two sides of the triangle the slanting square leaves at the corner, which carry the numbers.
        ...((shown.laid && !inside) || (inside && share > 0)
          ? []
          : [
              shape("pic-guide", [
                [0, 0],
                [a, 0],
                [0, b],
              ]),
            ]),
        ...(shown.laid
          ? [3, 2, 1, 0].map((i) =>
              shape(
                `pic-triangle${i < 2 ? " moves" : ""}${counts("triangles")}`,
                shifted(triangles[i] as Triangle, share),
              ),
            )
          : []),
        ...(options.paper === true ? paper() : []),
        ...(shown.laid && !inside ? [box(`pic-frame${counts("frame")}`, frame)] : []),
        ...(inside && shown.suppose === "frame" ? [box("pic-outline counted", frame)] : []),
        ...(shown.suppose === "slant" ? [shape("pic-frame counted", slantOf(legs))] : []),
        ...(share === 1 ? squares.map((square) => box("pic-square", square)) : []),
        label(own[0], leg(0)),
        label(own[1], leg(1)),
        ...more.flatMap(([short, long]) => [label(short, leg(0)), label(long, leg(1))]),
        ...(inside && shown.laid && share === 0 && room && tells ? [label(hole, holeSaid)] : []),
        ...(told.includes("frame")
          ? [
              bar("pic-span", left + z.frame + 8, s.top, left + z.frame + 8, foot, 1.5),
              bar("pic-span", left + z.frame + 4, s.top, left + z.frame + 12, s.top, 1.5),
              bar("pic-span", left + z.frame + 4, foot, left + z.frame + 12, foot, 1.5),
              label(
                { x: left + z.frame + 12, y: s.top, width: z.side - 4, height: z.frame },
                String(areas.side),
              ),
            ]
          : []),
        ...(caption === undefined ? [] : [said("pic-line", line, z.text, caption)]),
        ...(options.told === undefined ? [] : [said("pic-scale", scale, z.small, w.notToScale)]),
        ...button(
          layButton,
          row.type,
          w.pinwheel.lay(inside, shown.laid),
          options.told === undefined ? "" : "off",
        ),
        ...button(moveButton, row.type, w.pinwheel.move(shown.moved), shown.laid ? "" : "off"),
      ];
    },

    parts(state, lang) {
      const w = aloneWords(lang).pinwheel;
      const shown = at(state);
      const { own } = legBoxes(shown);
      const leg = (i: 0 | 1): string =>
        options.told === undefined ? String(options.legs[i]) : w.asked;
      const counted = shown.suppose === undefined ? "" : w.counted[shown.suppose];
      const frameSide = told.includes("frame") ? w.frame(areas.side) : "";
      const share = shown.moved ? 1 : 0;
      return [
        {
          id: "slant",
          label: w.slant,
          look: [lined(shown, w) ?? "", counted, frameSide]
            .filter((text) => text !== "")
            .join(", "),
          box: frame,
        },
        ...(inside ? [{ id: "hole", label: w.hole, look: "", box: hole }] : []),
        { id: "leg-short", label: w.legs["leg-short"], look: leg(0), box: own[0] },
        { id: "leg-long", label: w.legs["leg-long"], look: leg(1), box: own[1] },
        { id: "lay-triangles", label: w.lay(inside, shown.laid), look: "", box: layButton },
        { id: "move-triangles", label: w.move(shown.moved), look: "", box: moveButton },
        ...(shown.laid
          ? triangles.map(
              (triangle, i): StagePart => ({
                id: `triangle-${i + 1}`,
                label: w.triangle(i + 1),
                look: "",
                box: boxAround(shifted(triangle, share).map(place), 0),
              }),
            )
          : []),
        ...(shown.moved
          ? [
              {
                id: "square-short",
                label: w.squares["square-short"],
                look: "",
                box: squares[0],
              },
              { id: "square-long", label: w.squares["square-long"], look: "", box: squares[1] },
            ]
          : []),
      ];
    },

    targets(state) {
      const shown = state === undefined ? { laid: false, moved: false } : at(state);
      return [
        { id: "lay-triangles", box: layButton, plays: plays({ lay: shown.laid ? "off" : "on" }) },
        {
          id: "move-triangles",
          box: moveButton,
          plays: plays({ move: shown.moved ? "off" : "on" }),
        },
      ];
    },
  };
}

/** The parts a move of the triangles acts on: the slanting square they are laid to, or the two moved. */
export function pinwheelMoveParts(move: Readonly<Record<string, unknown>>): readonly string[] {
  if (move.lay !== undefined) return ["slant"];
  return move.move === undefined ? [] : ["triangle-1", "triangle-2"];
}
