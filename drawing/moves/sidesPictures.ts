// The figures of a river and of things turned over, worked out with no DOM: a cup, a card, a lamp
// and a disc in a square of 100 by 100, each in its two ways, and how one goes over from the one to
// the other; the boat's hull or the raft's logs with their seats; the oar of a rider who rows; and the sign between two who may not be left together. The pictures of the
// riders are the line's set.
import type { Vessel } from "../../kinds/moves/boat.js";
import type { Look } from "../../kinds/moves/things.js";
import type { Stamp } from "../cells/flatThings.js";
import type { Box } from "../frame.js";
import { circle, type Drawn, ellipse, path, rect, star } from "../line/shapes.js";

/** A cup that stands: its bowl open at the top, its handle and its foot. */
const CUP: readonly Drawn[] = [
  path("cup-handle", "M76 38 Q98 36 94 56 Q90 72 68 70"),
  path("p-white", "M16 24 L82 24 Q82 82 58 84 L40 84 Q16 82 16 24 Z"),
  path("p-blue", "M18 44 L80 44 L78 56 L20 56 Z"),
  ellipse("cup-mouth", 49, 24, 33, 9),
  rect("p-blue", 36, 84, 26, 6, 2),
];

/** The same cup upside down: its foot at the top, its mouth on the table, unseen. */
const CUP_OVER: readonly Drawn[] = [
  path("cup-handle", "M76 62 Q98 64 94 44 Q90 28 68 30"),
  path("p-white", "M16 78 L82 78 Q82 20 58 18 L40 18 Q16 20 16 78 Z"),
  path("p-blue", "M18 58 L80 58 L78 46 L20 46 Z"),
  rect("p-blue", 36, 12, 26, 6, 2),
];

const CARD_FACE: readonly Drawn[] = [
  rect("p-white", 20, 8, 60, 84, 8),
  star("p-orange", 50, 50, 24, 10),
];
const CARD_BACK: readonly Drawn[] = [
  rect("p-purple", 20, 8, 60, 84, 8),
  path("card-back", "M34 22 L66 22 L66 78 L34 78 Z M34 50 L50 22 L66 50 L50 78 Z"),
];

const BULB = "M50 8 Q80 8 80 38 Q80 52 66 64 L64 74 L36 74 L34 64 Q20 52 20 38 Q20 8 50 8 Z";
const lamp = (glass: string, ...light: readonly Drawn[]): readonly Drawn[] => [
  ...light,
  path(glass, BULB),
  rect("p-grey", 37, 74, 26, 8, 2),
  rect("p-dark", 40, 82, 20, 9, 3),
];
const LAMP_ON = lamp(
  "p-yellow",
  path(
    "lamp-ray",
    "M8 38 L14 38 M86 38 L92 38 M18 8 L24 14 M82 8 L76 14 M16 66 L22 62 M84 66 L78 62",
  ),
);
const LAMP_OFF = lamp("lamp-out");

const DISC_UP: readonly Drawn[] = [circle("p-red", 50, 50, 42), star("m-red", 50, 50, 20, 8)];
const DISC_DOWN: readonly Drawn[] = [circle("p-blue", 50, 50, 42)];

const FIGURES: Readonly<Record<Look, readonly [readonly Drawn[], readonly Drawn[]]>> = {
  cup: [CUP, CUP_OVER],
  card: [CARD_FACE, CARD_BACK],
  lamp: [LAMP_ON, LAMP_OFF],
  disc: [DISC_UP, DISC_DOWN],
};

/** A thing in its box, standing up or not. */
export const thingAt = (box: Box, look: Look, up: boolean): Stamp => ({
  look: "thing",
  box,
  figures: FIGURES[look][up ? 0 : 1],
});

/**
 * A thing on its way over, a share of it gone: it narrows to its edge, turns the other side and
 * widens again; a lamp only lights or goes out half way.
 */
export function thingTurning(box: Box, look: Look, up: boolean, share: number): Stamp {
  const half = share >= 0.5;
  const stamp = thingAt(box, look, half ? !up : up);
  if (look === "lamp") return stamp;
  const flat = Math.round(Math.max(0.04, Math.abs(1 - 2 * share)) * 1000) / 1000;
  const move = Math.round(50 * (1 - flat) * 1000) / 1000;
  return { ...stamp, within: `matrix(1 0 0 ${flat} 0 ${move})` };
}

const round = (value: number): number => Math.round(value * 10) / 10;

/** A raft's logs: a deck, which the load is written on, over the round ends of the logs under it. */
function raftFigures({ x, y, width, height }: Box): Drawn[] {
  const deck = height * 0.68;
  const radius = (height - deck) * 0.85;
  const logs = Math.max(3, Math.floor((width - 4) / (radius * 2.2)));
  const pitch = (width - 4) / logs;
  return [
    ...Array.from({ length: logs }, (_, i) =>
      circle("log-end", x + 2 + (i + 0.5) * pitch, y + height - radius, radius),
    ),
    rect("hull", x, y, width, deck, 3),
  ];
}

/** The deck of a raft or the whole hull of a boat, where the load is written. */
export const loadBox = (hull: Box, look: Vessel): Box =>
  look === "raft" ? { ...hull, height: hull.height * 0.68 } : hull;

/** The sign that two may not be left together, a ring crossed out, about a middle. */
export function apartSign(x: number, y: number, side: number): Drawn[] {
  const radius = side / 2 - 1.5;
  const off = round(radius * Math.SQRT1_2);
  return [
    circle("apart-ring", x, y, radius),
    path("apart-bar", `M${round(x - off)} ${round(y + off)} L${round(x + off)} ${round(y - off)}`),
  ];
}

/** The boat: its hull, pointed at both ends, or a raft; and a bench for each of its seats. */
export function hullFigures(hull: Box, seats: number, seat: number, look: Vessel): Drawn[] {
  const { x, y, width, height } = hull;
  const [right, bottom] = [round(x + width), round(y + height)];
  const lean = round(Math.min(height * 0.7, width / 5));
  const first = x + (width - seats * seat) / 2;
  const benches = Array.from({ length: seats }, (_, i) =>
    rect("seat", first + i * seat + 2, y - 5, seat - 4, 6, 2),
  );
  if (look === "raft") return [...benches, ...raftFigures(hull)];
  return [
    ...benches,
    path(
      "hull",
      `M${round(x)} ${round(y)} L${right} ${round(y)} L${round(right - lean)} ${bottom} L${round(x + lean)} ${bottom} Z`,
    ),
  ];
}

/** The oar of one who rows, in the lower corner of its picture. */
export function oarFigures(face: Box): Drawn[] {
  const side = face.width * 0.42;
  const [x, y] = [face.x + face.width - side * 0.8, face.y + face.height - side];
  const [u, v] = [round(x + side), round(y + side)];
  return [
    path("oar", `M${round(x)} ${round(y)} L${round(x + side * 0.6)} ${round(y + side * 0.6)}`),
    ellipse(
      "oar-blade",
      (u + x + side * 0.6) / 2,
      (v + y + side * 0.6) / 2,
      side * 0.2,
      side * 0.2,
    ),
  ];
}

/** The seats a rider takes, a bench each, in a line about a middle. */
export const seatMarks = (x: number, y: number, takes: number, wide: number): Drawn[] =>
  Array.from({ length: takes }, (_, i) =>
    rect("seat", x + (i - takes / 2) * (wide + 2) + 1, y - 2, wide, 5, 2),
  );
