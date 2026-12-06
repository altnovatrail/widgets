// Dice of solids laid in CSS pixels: a die in view drawn in depth as a cube of the building is,
// its top, front and right in sight, each with its dots laid as a die has them and skewed with its
// face; a die seen from above alone, its top as a square; and the flat faces beside them, each a
// square with "?" or its dots and its caption under it. A supposition lays its dots faded on a flat
// face of "?" and, where a face in sight breaks it, rings the flat face and each face that does;
// the solver's answer lays its dots there in its own look, in place of "?" or of the dots supposed.
// The dice and their flat faces stand in one line, each die followed by its own, the line broken
// where it would pass the width. Nothing here names the DOM.

import {
  type Die,
  dotsOf,
  type Face,
  facePart,
  type InSight,
  inSight,
  inView,
  sidePart,
} from "../../kinds/solids/dice.js";
import { type State, supposition } from "../../kinds/solids/kind.js";
import type { Scene } from "../../kinds/solids/scene.js";
import type { Box, Point } from "../frame.js";
import { type Drawn, path, rect, VIEW, words } from "../line/shapes.js";
import { dotsOf as dotsAt } from "../line/thing.js";
import { corners, DEPTH, projector } from "./building.js";
import { captionUnder } from "./grid.js";
import type { Sizes } from "./sizes.js";
import { dieLabel, faceLabel, flatFaceLabel, type Language } from "./text.js";

/** A dot's radius in a face's square of 100, as a card of dots has it up to six. */
export const DOT = 9;

/** A die's edge, from how far it reaches across in depth. */
export const dieEdge = (s: Pick<Sizes, "die">): number => s.die / (1 + DEPTH);

/** How far a ring stands off a face it rings; a caption under the face keeps clear of it. */
export const ringOff = (s: Pick<Sizes, "flatFace">): number => s.flatFace / 10;

// A tenth of a pixel is finer than the screen shows, and keeps a path short.
const r = (value: number): number => Math.round(value * 10) / 10;
const xy = (p: Point) => `${r(p.x)} ${r(p.y)}`;

/** A point of a face's square of 100 taken onto the face: from its top left corner along its sides. */
export type FaceMap = (u: number, v: number) => Point;

/** The map of a face's square of 100 onto its corners, from the top left round to the bottom left. */
export function faceMap(c: readonly Point[]): FaceMap {
  const [p0, p1, , p3] = c as [Point, Point, Point, Point];
  return (u, v) => ({
    x: p0.x + ((p1.x - p0.x) * u + (p3.x - p0.x) * v) / VIEW,
    y: p0.y + ((p1.y - p0.y) * u + (p3.y - p0.y) * v) / VIEW,
  });
}

// How far a cubic curve's handles stand off a quarter of a circle, of its radius.
const ARC = 0.5523;

/**
 * A dot of a face: a circle of its square of 100 taken onto the face, four cubic curves whose
 * points the map takes exactly, so a dot on a face in depth is skewed with it.
 */
export function dot(look: string, map: FaceMap, cx: number, cy: number, radius = DOT): Drawn {
  const k = ARC * radius;
  const at = (u: number, v: number) => xy(map(cx + u, cy + v));
  const d = [
    `M${at(radius, 0)}`,
    `C${at(radius, k)} ${at(k, radius)} ${at(0, radius)}`,
    `C${at(-k, radius)} ${at(-radius, k)} ${at(-radius, 0)}`,
    `C${at(-radius, -k)} ${at(-k, -radius)} ${at(0, -radius)}`,
    `C${at(k, -radius)} ${at(radius, -k)} ${at(radius, 0)} Z`,
  ].join(" ");
  return path(look, d);
}

/** The dots of a face, laid as a die has them. */
export const dotsOn = (look: string, map: FaceMap, count: number): Drawn[] =>
  dotsAt(count).map(([u, v]) => dot(look, map, u, v));

const polygon = (look: string, points: readonly Point[]): Drawn =>
  path(look, `M${points.map(xy).join(" L")} Z`);

function boxOf(points: readonly Point[]): Box {
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
}

const middleOf = (points: readonly Point[]): Point => ({
  x: points.reduce((sum, p) => sum + p.x, 0) / points.length,
  y: points.reduce((sum, p) => sum + p.y, 0) / points.length,
});

/** A face's corners moved off its middle, so a ring round it keeps clear of its edges. */
export const outset = (outline: readonly Point[], off: number): Point[] => {
  const m = middleOf(outline);
  return outline.map((p) => {
    const d = Math.hypot(p.x - m.x, p.y - m.y) || 1;
    return { x: p.x + ((p.x - m.x) * off) / d, y: p.y + ((p.y - m.y) * off) / d };
  });
};

/** A face of a die in sight as laid: its part, its corners, its box and middle, its dots. */
export interface LaidFace {
  readonly id: string;
  readonly face: InSight;
  /** Its corners, from the top left as the reader sees it. */
  readonly outline: readonly Point[];
  readonly box: Box;
  readonly middle: Point;
  readonly dots: number;
  readonly label: string;
}

/** A die as laid: its part, its faces in sight, its figures with its caption. */
export interface LaidDie {
  readonly id: string;
  readonly label: string;
  /** The die and its caption. */
  readonly box: Box;
  /** The die alone, round its faces in sight. */
  readonly shape: Box;
  readonly faces: readonly LaidFace[];
  readonly figures: readonly Drawn[];
}

function laidFace(die: Die, face: InSight, outline: readonly Point[], lang: Language): LaidFace {
  const dots = die.shows[face] ?? 0;
  return {
    id: sidePart(die.id, face),
    face,
    outline,
    box: boxOf(outline),
    middle: middleOf(outline),
    dots,
    label: faceLabel(face, dots, lang),
  };
}

/**
 * A die laid from its top left corner: in view, drawn in depth, its edge and half of it across and
 * up; seen from above alone, its top a square of its edge; its caption under it.
 */
export function layDie(die: Die, s: Sizes, at: Point, lang: Language): LaidDie {
  const edge = dieEdge(s);
  let outlines: [InSight, Point[]][];
  if (inView(die)) {
    const project = projector(edge, at.x + DEPTH * edge, at.y + edge);
    outlines = inSight.map((face) => [face, corners({ x: 0, y: 0, z: 0 }, face, project)]);
  } else {
    const { x, y } = at;
    outlines = [
      [
        "top",
        [
          { x, y },
          { x: x + edge, y },
          { x: x + edge, y: y + edge },
          { x, y: y + edge },
        ],
      ],
    ];
  }
  const faces = outlines.map(([face, outline]) => laidFace(die, face, outline, lang));
  const figures = faces.flatMap((f) => [
    polygon(`die-face die-${f.face}`, f.outline),
    ...dotsOn("die-dot", faceMap(f.outline), f.dots),
  ]);
  const shape = boxOf(faces.flatMap((f) => f.outline));
  const under = die.label === null ? shape : { ...shape, height: shape.height + ringOff(s) };
  const captioned = captionUnder(under, die.label, s);
  return {
    id: die.id,
    label: dieLabel(die.label, lang),
    box: captioned.box,
    shape,
    faces,
    figures: [...figures, ...captioned.figures],
  };
}

/** A flat face as laid: its part, its square, its dots laid or supposed, its caption under it. */
export interface LaidFlat {
  readonly id: string;
  readonly face: string;
  readonly label: string;
  /** The square and its caption. */
  readonly box: Box;
  /** The square alone. */
  readonly shape: Box;
  /** Its dots where they are laid; null for a face of "?". */
  readonly dots: number | null;
  /** The dots a supposition lays faded on a face of "?"; null where none does. */
  readonly supposed: number | null;
  readonly figures: readonly Drawn[];
}

/**
 * A flat face laid from its top left corner: a square, "?", its dots or those supposed, faded; on
 * a face of "?" the dots of the solver's answer, where one is shown, in place of either.
 */
export function layFlat(
  face: Face,
  die: Die,
  supposed: number | null,
  s: Sizes,
  at: Point,
  lang: Language,
  answer: number | null = null,
): LaidFlat {
  const side = s.flatFace;
  const shape = { x: at.x, y: at.y, width: side, height: side };
  const outline = [
    { x: at.x, y: at.y },
    { x: at.x + side, y: at.y },
    { x: at.x + side, y: at.y + side },
    { x: at.x, y: at.y + side },
  ];
  const dots = face.dots ? dotsOf(die, face.face) : null;
  const laidSupposed = dots === null ? supposed : null;
  const map = faceMap(outline);
  const inside: Drawn[] =
    dots !== null
      ? dotsOn("die-dot", map, dots)
      : answer !== null
        ? dotsOn("die-dot answer", map, answer)
        : laidSupposed !== null
          ? dotsOn("die-dot faded", map, laidSupposed)
          : [words("flat-ask", at.x + side / 2, at.y + side / 2, side / 2, "?")];
  const captioned = captionUnder({ ...shape, height: side + ringOff(s) }, face.label, s);
  return {
    id: facePart(face.id),
    face: face.id,
    label: flatFaceLabel(face.label, dots, laidSupposed, lang),
    box: captioned.box,
    shape,
    dots,
    supposed: laidSupposed,
    figures: [
      rect("flat-face", at.x, at.y, side, side, side / 10),
      ...inside,
      ...captioned.figures,
    ],
  };
}

/** The dice and their flat faces as laid, and the rings a supposition lays. */
export interface LaidDice {
  readonly box: Box;
  readonly dice: readonly LaidDie[];
  readonly flats: readonly LaidFlat[];
  readonly figures: readonly Drawn[];
}

type Item = { kind: "die"; die: Die } | { kind: "flat"; face: Face; die: Die };

/**
 * The scene's dice and flat faces laid from a top, in lines centred in a width: each die followed
 * by its flat faces, a line broken before a figure that would pass the width, the figures of a line
 * standing on one middle and their captions under them; the state's supposition laid faded, and
 * rung where a face in sight breaks it; the dots of the solver's answer on each flat face it
 * names, by the face's ID, in place of a supposition there, whose rings go with its dots.
 */
export function layDice(
  scene: Scene,
  state: State,
  s: Sizes,
  width: number,
  top: number,
  lang: Language,
  answer: Readonly<Record<string, number>> = {},
): LaidDice {
  const supposed = supposition(scene, state);
  // A face's ID may be the name of a member every object has, which is no answer.
  const answered = (id: string): number | null =>
    Object.hasOwn(answer, id) ? (answer[id] ?? null) : null;
  const items: Item[] = scene.dice.flatMap((die): Item[] => [
    { kind: "die", die },
    ...scene.faces
      .filter((f) => f.of === die.id)
      .map((face): Item => ({ kind: "flat", face, die })),
  ]);
  const lay = (item: Item, at: Point): LaidDie | LaidFlat =>
    item.kind === "die"
      ? layDie(item.die, s, at, lang)
      : layFlat(
          item.face,
          item.die,
          supposed?.face === facePart(item.face.id) ? supposed.dots : null,
          s,
          at,
          lang,
          answered(item.face.id),
        );
  // Room for a ring round every side of the lines, so a ring lies within the box laid.
  const off = ringOff(s);
  const room = width - 2 * off;
  const sized = items.map((item) => ({ item, laid: lay(item, { x: 0, y: 0 }) }));
  const lines: (typeof sized)[] = [];
  let used = 0;
  for (const one of sized) {
    const line = lines.at(-1);
    const more = line === undefined || line.length === 0 ? 0 : s.diceGap;
    if (line === undefined || (line.length > 0 && used + more + one.laid.box.width > room)) {
      lines.push([one]);
      used = one.laid.box.width;
    } else {
      line.push(one);
      used += more + one.laid.box.width;
    }
  }
  const dice: LaidDie[] = [];
  const flats: LaidFlat[] = [];
  let y = top + off;
  let end = top;
  let widest = 0;
  for (const line of lines) {
    const lineWidth =
      line.reduce((sum, one) => sum + one.laid.box.width, 0) + (line.length - 1) * s.diceGap;
    widest = Math.max(widest, lineWidth);
    const tallest = Math.max(...line.map((one) => one.laid.shape.height));
    let x = (width - lineWidth) / 2;
    let bottom = y;
    for (const one of line) {
      const { box, shape } = one.laid;
      const at = { x: x + (shape.x - box.x), y: y + (tallest - shape.height) / 2 };
      const laid = lay(one.item, at);
      if (one.item.kind === "die") dice.push(laid as LaidDie);
      else flats.push(laid as LaidFlat);
      bottom = Math.max(bottom, laid.box.y + laid.box.height);
      x += box.width + s.diceGap;
    }
    end = bottom + off;
    y = bottom + s.diceGap;
  }
  const figures: Drawn[] = [];
  const covered = scene.faces.some(
    (f) => facePart(f.id) === supposed?.face && answered(f.id) !== null,
  );
  if (supposed !== null && supposed.breaks.length > 0 && !covered) {
    const flat = flats.find((f) => f.id === supposed.face);
    if (flat !== undefined) {
      const b = flat.shape;
      figures.push(
        rect("ring", b.x - off, b.y - off, b.width + 2 * off, b.height + 2 * off, 2 * off),
      );
    }
    for (const face of dice.flatMap((d) => d.faces)) {
      if (supposed.breaks.includes(face.id))
        figures.push(polygon("ring", outset(face.outline, off)));
    }
  }
  return {
    box: { x: (width - widest) / 2 - off, y: top, width: widest + 2 * off, height: end - top },
    dice,
    flats,
    figures,
  };
}
