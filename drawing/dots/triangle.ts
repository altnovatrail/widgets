// Where the panel of dots lays a triangle in its rectangle, or two side by side, in CSS pixels, from
// the scene and the width alone: each rectangle to scale, the height's length beside the last, the
// base's under each; the places the first one's top slides to, a dot at each a finger can tap apart
// from the next; the room of the lengths the height cuts the base in; the line of the answer's sum;
// and the button that draws the height. A state lays the triangle by where its top stands, and the
// height, unless the scene draws it from the start, dashed. No area is written: the learner works
// it out. Nothing here names the DOM.
import type { Scene } from "../../kinds/dots/kind.js";
import {
  HEIGHT_BUTTON,
  HEIGHT_PART,
  rectanglePart,
  type Triangle,
  type TrianglePart,
  topPart,
  trianglePart,
} from "../../kinds/dots/triangle.js";
import type { Device } from "../cards/picture.js";
import { type Box, boxAround, type Point } from "../frame.js";
import { circle, type Drawn, path, rect, words } from "../line/shapes.js";
import { wordsWidth } from "../line/words.js";
import type { StagePart } from "../panel.js";
import { pathOf } from "./geometry.js";
import { LENGTH_SIZE, lengthWords } from "./plane.js";
import { fillLook } from "./squares.js";
import {
  type Language,
  rectangleLabel,
  said,
  spanLook,
  topLabel,
  topLook,
  triangleLabel,
} from "./text.js";
import {
  buttonFace,
  buttonFigures,
  type LaidButton,
  layButton,
  laySum,
  type SumLine,
  sumRoom,
  sumWords,
} from "./under.js";

/** The most the rectangles take together, the room between two, and their height on a phone over a row. */
const ROOM = {
  phone: { width: 240, height: 180, between: 20 },
  ipad: { width: 400, height: 260, between: 36 },
} as const;
const OVER_OPTIONS = 124;
/** The room between a rectangle and its lengths, and between a length and the next. */
const OFF = 6;
const BESIDE = 4;
/**
 * Half the square of a place the top slides to, which is its room over the rectangle, and the discs
 * of a place and of the top there.
 */
const HALF = 12;
/** The most half a place's target is, where the next one tapped leaves the room: a finger's whole. */
const FINGER = 22;
const PLACE = 3;
const TOP = 6;
/** The side of the small square where the height meets the base. */
const SQUARE = 8;

/** A place the top slides to: where it lies, and whether a finger taps it. */
export interface LaidPlace {
  readonly at: number;
  readonly box: Box;
  /** What a finger taps it in, half way to the next one tapped; null where the place lies too near another. */
  readonly target: Box | null;
}

export interface LaidTriangles {
  readonly given: Triangle;
  readonly scale: number;
  readonly rectangles: readonly Box[];
  readonly size: number;
  readonly places: readonly LaidPlace[];
  /** Whether the scene draws the height, whose lengths along the base then have a row of their own. */
  readonly draws: boolean;
  readonly sum: SumLine | null;
  /** The rectangle's sum the answer writes; null where the goal asks no area. */
  readonly answer: string | null;
  readonly button: LaidButton | null;
  readonly bottom: number;
}

/** The answer of a goal as a sum: a base by the height, and half of it. */
function answerOf({ base, height, tops }: Triangle, scene: Scene): string | null {
  const { goal, figured } = scene;
  if (goal === null || !("triangle" in goal) || figured === null) return null;
  const { triangle: of } = goal;
  const [top] = tops as readonly [number];
  const wide = of.startsWith("left") ? top : of.startsWith("right") ? base - top : base;
  const halved = of === "triangle" || of.endsWith("half");
  return `${wide} × ${height}${halved ? " ÷ 2" : ""} = ${figured.value}`;
}

/** A length down to a fraction of a pixel a sum of them holds exactly: a tap's square is a finger's whole. */
const whole = (length: number): number => Math.floor(length * 1024) / 1024;

/**
 * The places a finger taps apart from one another: the two ends, the one the scene stands the top
 * at, and then each other from the left that is far enough from those.
 */
function tapped({ base, tops }: Triangle, scale: number): number[] {
  const taken: number[] = [];
  const [top] = tops as readonly [number];
  for (const at of [0, base, top, ...Array.from({ length: base }, (_, i) => i)]) {
    if (taken.every((one) => Math.abs(one - at) * scale >= 2 * HALF)) taken.push(at);
  }
  return taken;
}

/** The least room between two places that are tapped, in lengths of the base. */
const gapOf = (places: readonly number[]): number => {
  const sorted = [...places].sort((a, b) => a - b);
  return Math.min(...sorted.slice(1).map((at, i) => at - (sorted[i] as number)));
};

/** The triangles of a scene from a height down; null on any other scene. */
export function layTriangles(
  scene: Scene,
  on: Device,
  edge: number,
  width: number,
  top: number,
  hosted: boolean,
): LaidTriangles | null {
  const { triangle } = scene;
  if (triangle === null) return null;
  const { base, height, tops, unit } = triangle;
  const size = LENGTH_SIZE[on];
  const slides = scene.plays.has("slide");
  const draws = scene.plays.has("height");
  const { width: most, height: tall, between } = ROOM[on];
  const beside = Math.ceil(wordsWidth(lengthWords(height, unit), size)) + OFF;
  const gaps = (tops.length - 1) * between;
  const wide = Math.min(most, width - 2 * (edge + HALF) - beside) - gaps;
  const high = on === "phone" && scene.box.length > 0 ? OVER_OPTIONS : tall;
  const scale = Math.max(1 / base, whole(Math.min(wide / (tops.length * base), high / height)));
  const [w, h] = [base * scale, height * scale];
  const left = whole((width - tops.length * w - gaps - beside) / 2);
  // The dots' room is kept where the height is drawn, so the picture stands in one place in both.
  const y = top + (slides || draws ? HALF : 2);
  const rectangles = tops.map((_, i) => ({ x: left + i * (w + between), y, width: w, height: h }));
  const [first] = rectangles as [Box];
  const fingers = slides ? tapped(triangle, scale) : [];
  const half = Math.min(HALF, scale / 2);
  const reach = Math.min(FINGER, whole(gapOf(fingers) * scale) / 2);
  const answer = answerOf(triangle, scene);
  const foot = y + h + (draws ? 2 : 1) * (size + OFF);
  const under = foot + (answer === null ? 0 : sumRoom(size));
  const button =
    draws && !hosted
      ? layButton(HEIGHT_BUTTON, { lay: "drawHeight", take: "takeHeight" }, on, width, under)
      : null;
  return {
    given: triangle,
    scale,
    rectangles,
    size,
    places: slides
      ? Array.from({ length: base + 1 }, (_, at) => {
          const x = first.x + at * scale;
          const wide = (to: number): Box => {
            return { x: x - to, y: y - HALF, width: 2 * to, height: 2 * HALF };
          };
          // Over the rectangle there is the dots' room alone, and in it no other target.
          const target = { x: x - reach, y: y - HALF, width: 2 * reach, height: HALF + reach };
          return {
            at,
            box: wide(fingers.includes(at) ? HALF : half),
            target: fingers.includes(at) ? target : null,
          };
        })
      : [],
    draws,
    sum: answer === null ? null : laySum(size, edge, width, foot),
    answer,
    button,
    bottom: button === null ? under : button.box.y + button.box.height,
  };
}

/** What a state lays of the triangles: the height, where each top stands, and an option's area. */
export interface TrianglesHeld {
  readonly height: boolean;
  readonly tops: readonly number[];
  readonly rectangle: boolean;
}

/** The corners of a part of the first rectangle's picture, or of a triangle of any. */
function cornersOf(
  laid: LaidTriangles,
  { x, y, width, height }: Box,
  top: number,
  of: TrianglePart | "triangle",
): Point[] {
  const foot = y + height;
  const right = x + width;
  const tip = { x: x + top * laid.scale, y };
  const under = { x: tip.x, y: foot };
  const [a, b] = [
    { x, y: foot },
    { x: right, y: foot },
  ];
  if (of === "triangle") return [tip, b, a];
  if (of === "left-half") return [tip, under, a];
  if (of === "right-half") return [tip, b, under];
  if (of === "left") return [{ x, y }, tip, under, a];
  if (of === "right") return [tip, { x: right, y }, b, under];
  return [{ x, y }, { x: right, y }, b, a];
}

/** A length in the middle of a stretch of the base, kept to its own side of the height. */
function baseWords(laid: LaidTriangles, from: number, to: number, row: number): Drawn {
  const [box] = laid.rectangles as readonly [Box];
  const { base, unit } = laid.given;
  const said = lengthWords(to - from, unit);
  const half = wordsWidth(said, laid.size) / 2;
  const [x1, x2] = [box.x + from * laid.scale, box.x + to * laid.scale];
  const middle = (x1 + x2) / 2;
  // The words of a short stretch pass its far end, not the height, where the next begin.
  const x =
    from > 0
      ? Math.max(middle, x1 + half + BESIDE)
      : to < base
        ? Math.min(middle, x2 - half - BESIDE)
        : middle;
  return words(row === 0 ? "length cut" : "length", x, rowAt(laid, box, row), laid.size, said);
}

const rowAt = ({ size }: LaidTriangles, box: Box, row: number): number =>
  box.y + box.height + OFF + size / 2 + row * (size + OFF);

/** The height at a state, with the square at its foot and the lengths it cuts the base in. */
function heightFigures(laid: LaidTriangles, top: number): Drawn[] {
  const [box] = laid.rectangles as readonly [Box];
  const { base } = laid.given;
  return [
    ...heightLine(laid, box, top, ""),
    ...(top === 0 || top === base
      ? []
      : [baseWords(laid, 0, top, 0), baseWords(laid, top, base, 0)]),
  ];
}

/** The line of a height in its rectangle, with the square at its foot. */
function heightLine(laid: LaidTriangles, box: Box, top: number, look: string): Drawn[] {
  const x = box.x + top * laid.scale;
  const foot = box.y + box.height;
  const side = top === laid.given.base ? x - SQUARE : x + SQUARE;
  return [
    path(
      `height-line${look}`,
      pathOf(
        [
          { x, y: box.y },
          { x, y: foot },
        ],
        false,
      ),
    ),
    path(
      "square-corner",
      pathOf(
        [
          { x, y: foot - SQUARE },
          { x: side, y: foot - SQUARE },
          { x: side, y: foot },
        ],
        false,
      ),
    ),
  ];
}

/** A triangle in the pale colour of every one, or in its own with an outline over it. */
const paintedTriangle = (d: string, color: Triangle["color"]): Drawn[] =>
  color === null ? [path("triangle", d)] : [path(fillLook(color), d), path("figure-line", d)];

/** The rectangles and their triangles at a state, the lengths, the top's places and the button. */
export function triangleFigures(laid: LaidTriangles, held: TrianglesHeld, lang: Language): Drawn[] {
  const { given, rectangles, size, places, button, draws } = laid;
  const last = rectangles[rectangles.length - 1] as Box;
  const beside = lengthWords(given.height, given.unit);
  return [
    ...rectangles.flatMap((box, i) => {
      const top = held.tops[i] as number;
      return [
        rect(`plane${held.rectangle ? " supposed" : ""}`, box.x, box.y, box.width, box.height),
        ...paintedTriangle(pathOf(cornersOf(laid, box, top, "triangle"), true), given.color),
        ...(given.dashed ? heightLine(laid, box, top, " dashed") : []),
        words(
          "length",
          box.x + box.width / 2,
          rowAt(laid, box, draws ? 1 : 0),
          size,
          lengthWords(given.base, given.unit),
        ),
      ];
    }),
    words(
      "length",
      last.x + last.width + OFF + wordsWidth(beside, size) / 2,
      last.y + last.height / 2,
      size,
      beside,
    ),
    ...(held.height ? heightFigures(laid, held.tops[0] as number) : []),
    ...places
      .filter((place) => place.target !== null)
      .map(({ box }) => circle("top-place", box.x + box.width / 2, last.y, PLACE)),
    ...(places.length === 0
      ? []
      : [
          circle(
            "top-now",
            (rectangles[0] as Box).x + (held.tops[0] as number) * laid.scale,
            last.y,
            TOP,
          ),
        ]),
    ...(button === null ? [] : buttonFigures(button, held.height, lang)),
  ];
}

/** The area the tutor shows: which, with where the top stands. */
export interface AreaShown {
  readonly of: TrianglePart | "triangle";
  readonly tops: readonly number[];
}

/** The area asked tinted in the solver's green on each rectangle, and its sum under them. */
export const triangleShown = (laid: LaidTriangles, { of, tops }: AreaShown): Drawn[] => [
  ...laid.rectangles.map((box, i) =>
    path("area-shown", pathOf(cornersOf(laid, box, tops[i] as number, of), true)),
  ),
  ...(laid.answer === null || laid.sum === null ? [] : [sumWords("told", laid.sum, laid.answer)]),
];

/** Every part of the picture at a state, in the kind's order, with what it shows. */
export function triangleStageParts(
  laid: LaidTriangles,
  held: TrianglesHeld,
  lang: Language,
): StagePart[] {
  const w = said(lang);
  const { given, rectangles, places, button, draws } = laid;
  const lengths = spanLook(
    { across: lengthWords(given.base, given.unit), down: lengthWords(given.height, given.unit) },
    lang,
  );
  const [top] = held.tops as readonly [number];
  const [box] = rectangles as readonly [Box];
  const x = box.x + top * laid.scale;
  return [
    ...rectangles.flatMap((one, i) => {
      const at = held.tops[i] as number;
      const corners = cornersOf(laid, one, at, "triangle");
      return [
        {
          id: rectanglePart(i + 1),
          label: rectangleLabel(i + 1, lang),
          look: `${lengths}${held.rectangle ? `; ${w.counted}` : ""}`,
          box: one,
        },
        {
          id: trianglePart(i + 1),
          label: triangleLabel(i + 1, given.color, lang),
          look: topLook(lengthWords(at, given.unit), lang),
          box: boxAround(corners, 0),
          outline: [corners],
        },
      ];
    }),
    ...places.map(({ at, box: place }) => ({
      id: topPart(at),
      label: topLabel(at, lang),
      look: at === top ? w.topHere : "",
      box: place,
    })),
    ...(draws || (given.dashed && rectangles.length === 1)
      ? [
          {
            id: HEIGHT_PART,
            label: w.height,
            look: held.height || given.dashed ? lengthWords(given.height, given.unit) : w.undrawn,
            box: boxAround(
              [
                { x, y: box.y },
                { x, y: box.y + box.height },
              ],
              HALF / 2,
            ),
          },
          ...(button === null
            ? []
            : [
                {
                  id: HEIGHT_BUTTON,
                  label: buttonFace(button, held.height, lang),
                  look: "",
                  box: button.box,
                },
              ]),
        ]
      : []),
  ];
}
