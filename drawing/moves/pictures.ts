// The figures of moves, worked out with no DOM: a jug with its water, drawn as a straight glass one
// with a lip and no marks; the tap and the sink, in a square of 100 by 100, large beside the jugs and
// small in the log; a jug's sign in the log, a small jug with its litres or its letter; and a mover's
// picture, one of the line's set, turned the way it goes where it is drawn from the side.
import type { Way } from "../../kinds/moves/road.js";
import type { MoverPicture } from "../../kinds/moves/scene.js";
import { reckon } from "../cards/picture.js";
import type { Stamp } from "../cells/flatThings.js";
import type { Box } from "../frame.js";
import { PICTURES } from "../line/pictures.js";
import { circle, type Drawn, path, rect, words } from "../line/shapes.js";

const round = (value: number): number => Math.round(value * 10) / 10;

/** The radius of a jug's two lower corners, by its width. */
const corner = (box: Box): number => Math.min(box.width / 6, box.height / 3);

/** A jug's body, open at its top: down its left side, along its bottom and up its right one. */
function outline(box: Box, r: number): string {
  const [left, right] = [round(box.x), round(box.x + box.width)];
  const [top, bottom] = [round(box.y), round(box.y + box.height)];
  const c = round(r);
  return `M${left} ${top} L${left} ${round(bottom - c)} Q${left} ${bottom} ${round(left + c)} ${bottom} L${round(right - c)} ${bottom} Q${right} ${bottom} ${right} ${round(bottom - c)} L${right} ${top}`;
}

/** An empty jug in its box: its glass and its walls, the lip along its rim. */
export const jugFigures = (box: Box): Drawn[] => [
  path("jug-glass", `${outline(box, corner(box))} Z`),
  path("jug-wall", outline(box, corner(box))),
  rect("jug-lip", box.x - 3, box.y - 2, 9, 4, 2),
  rect("jug-lip", box.x + box.width - 6, box.y - 2, 9, 4, 2),
];

/** The water of a jug, a share of it from 0 to 1, within its walls; none in an empty one. */
export function waterFigures(box: Box, share: number): Drawn[] {
  if (share <= 0) return [];
  const inside: Box = { x: box.x + 1.5, y: box.y, width: box.width - 3, height: box.height - 1.5 };
  const height = inside.height * Math.min(1, share);
  const water: Box = { ...inside, y: inside.y + inside.height - height, height };
  return [
    path("water", `${outline(water, Math.min(corner(box), height))} Z`),
    rect("water-top", water.x, water.y, water.width, Math.min(2, height), 0),
  ];
}

/** The tap over the jugs, a drop under its spout. */
export const TAP_FIGURES: readonly Drawn[] = [
  rect("metal", 4, 26, 12, 32, 4),
  rect("metal", 14, 34, 46, 16, 4),
  path("metal", "M54 34 L64 34 Q82 34 82 52 L82 62 L66 62 L66 54 Q66 50 60 50 L54 50 Z"),
  rect("metal", 34, 18, 8, 18, 2),
  rect("metal", 22, 12, 32, 9, 4),
  path("drop", "M74 68 Q85 82 85 88 Q85 98 74 98 Q63 98 63 88 Q63 82 74 68 Z"),
];

/** The sink the water is emptied into, a drop falling to its drain. */
export const SINK_FIGURES: readonly Drawn[] = [
  path("drop", "M50 6 Q61 20 61 27 Q61 37 50 37 Q39 37 39 27 Q39 20 50 6 Z"),
  path("basin", "M10 48 L90 48 Q90 82 62 82 L38 82 Q10 82 10 48 Z"),
  rect("metal", 4, 42, 92, 10, 5),
  rect("metal", 42, 82, 16, 14, 3),
  circle("metal", 50, 74, 4),
];

export const tapAt = (box: Box): Stamp => ({ look: "kit", box, figures: TAP_FIGURES });
export const sinkAt = (box: Box): Stamp => ({ look: "kit", box, figures: SINK_FIGURES });

/** A jug's sign in the log: a small jug with what names it, its litres or its letter. */
export function jugSign(box: Box, name: string): Drawn[] {
  const size = Math.min(box.height * 0.68, (box.width - 4) / Math.max(1, reckon(name)));
  return [
    path("sign-jug", `${outline(box, corner(box))} Z`),
    words("sign-face", box.x + box.width / 2, box.y + box.height * 0.54, round(size), name),
  ];
}

/** Which way each picture seen from the side looks as it is drawn; one not named looks ahead. */
const LOOKS: Partial<Record<MoverPicture, Way>> = {
  turtle: "left",
  snail: "left",
  hedgehog: "left",
  horse: "left",
  elephant: "left",
  camel: "left",
  tractor: "left",
  mouse: "right",
  bicycle: "right",
  scooter: "right",
  car: "right",
  bus: "right",
  lorry: "right",
};

/** Whether a picture is drawn turned over, its left side right, as its mover goes the other way. */
export const turnedOver = (picture: MoverPicture, goes: Way): boolean =>
  (LOOKS[picture] ?? goes) !== goes;

/** A mover's picture in its box, turned the way it goes. */
export const moverAt = (box: Box, picture: MoverPicture, goes: Way): Stamp => ({
  look: "thing",
  box,
  figures: PICTURES[picture],
  ...(turnedOver(picture, goes) ? { within: "matrix(-1 0 0 1 100 0)" } : {}),
});
