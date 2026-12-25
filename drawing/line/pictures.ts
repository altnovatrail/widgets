// The set of pictures a thing of line may be — the toys, the garland, the band, the clothes, the
// fruit, the animals and the children of the rows of the topics of patterns, order and
// alternation, the food, clothes, toys, animals and things of a desk that the balances of the topic
// balance weigh, the fruit, flowers, balls, birds and animals the cards of the topic of counting
// are, the treats, clothes, toys, flowers and places of a row the tables of the topic who has what
// match, the vegetables, the bread, the plants, the penguin and the snail the sheets of the
// lessons of positions and paths hold, and the berries, the food, the sky's stickers, the sea's
// animals, the clothes, a cupboard's things, the trees and a map's landmarks of the sheets of
// positions, paths and rows and columns, with the cherry and the nut of a cake and a bar to share,
// the log of a walk, the star and the envelope that mark a date, and the chestnut, the flower and
// the saucer of the rows of the topic of comparing groups, the daisy of the topic of ways, the
// medal, the magnet, the die, the scissors and the orange that the balances of grade 2 weigh, and
// the train, the hockey stick and the glass of water of grade 4's tables of three lists — each flat, the repository's own figures in a square of 100 by 100, painted by the paints of the
// style: no font, no file and nothing fetched. Nothing here names the DOM.

import type { Picture } from "../../kinds/line/things.js";
import { bar as band, circle, type Drawn, ellipse, path, rect, ring } from "./shapes.js";
import type { Paint } from "./thing.js";

const c = (p: Paint, cx: number, cy: number, r: number) => circle(`p-${p}`, cx, cy, r);
const e = (p: Paint, cx: number, cy: number, rx: number, ry: number) =>
  ellipse(`p-${p}`, cx, cy, rx, ry);
const r = (p: Paint, x: number, y: number, w: number, h: number, rx = 0) =>
  rect(`p-${p}`, x, y, w, h, rx);
const d = (p: Paint, data: string) => path(`p-${p}`, data);
const b = (p: Paint, x1: number, y1: number, x2: number, y2: number, w: number) =>
  band(`p-${p}`, x1, y1, x2, y2, w);
const o = (p: Paint, cx: number, cy: number, outer: number, inner: number) =>
  ring(`p-${p}`, cx, cy, outer, inner);

// A pair of eyes, each a dark dot, a set apart about the middle.
const eyes = (x: number, y: number, apart: number, size = 3): Drawn[] => [
  c("dark", x - apart, y, size),
  c("dark", x + apart, y, size),
];

// An upright loop, half circles about a centre line from one height to another, as a subpath:
// two of them in one path fill the band between them, as a paperclip's wire.
const loop = (x: number, top: number, bottom: number, radius: number): string =>
  `M${x - radius} ${top} A${radius} ${radius} 0 0 1 ${x + radius} ${top} L${x + radius} ${bottom} A${radius} ${radius} 0 0 1 ${x - radius} ${bottom} Z`;

// A point at a distance and an angle in degrees from a centre, clockwise from the top, to a tenth.
const at = (cx: number, cy: number, radius: number, degrees: number): [number, number] => {
  const a = (degrees * Math.PI) / 180;
  const tenth = (n: number) => Math.round(n * 10) / 10;
  return [tenth(cx + radius * Math.sin(a)), tenth(cy - radius * Math.cos(a))];
};

// A pentagon round a centre, its first corner at the angle given: a football's patch.
const pentagon = (cx: number, cy: number, radius: number, turn: number): string =>
  `${[0, 72, 144, 216, 288]
    .map((step, i) => `${i === 0 ? "M" : "L"}${at(cx, cy, radius, turn + step).join(" ")}`)
    .join(" ")} Z`;

// A football: a white ball, a dark patch in its middle and five round its edge, a seam from each
// corner of the middle one to the patch beyond it.
const football = (): Drawn[] => {
  const corners = [0, 72, 144, 216, 288];
  return [
    c("white", 50, 50, 40),
    ...corners.map((a) => b("dark", ...at(50, 50, 15, a), ...at(50, 50, 24, a), 2.5)),
    d("dark", pentagon(50, 50, 15, 0)),
    ...corners.map((a) => d("dark", pentagon(...at(50, 50, 31, a), 9, a))),
  ];
};

// A wheel: a dark tyre and a grey hub.
const wheel = (x: number, y: number, size: number): Drawn[] => [
  c("dark", x, y, size),
  c("grey", x, y, size * 0.42),
];

// A lollipop's swirl: four curved wedges from the middle of the sweet to its rim.
const swirl = (cx: number, cy: number, radius: number): Drawn[] =>
  [0, 90, 180, 270].map((a) =>
    d(
      "white",
      `M${cx} ${cy} Q${at(cx, cy, radius * 0.6, a - 30).join(" ")} ${at(cx, cy, radius, a).join(" ")} A${radius} ${radius} 0 0 1 ${at(cx, cy, radius, a + 40).join(" ")} Q${at(cx, cy, radius * 0.6, a + 15).join(" ")} ${cx} ${cy} Z`,
    ),
  );

// A castle's tower from its left side and its top to the ground: a wall 28 wide under three
// merlons with a narrow gap between two.
const tower = (x: number, top: number): Drawn[] => [
  r("grey", x, top + 8, 28, 84 - top),
  ...[0, 10, 20].map((dx) => r("grey", x + dx, top, 8, 9)),
];

// A clover's leaf: a heart whose point is at a centre, its notch away from it at an angle.
const heart = (cx: number, cy: number, turn: number): string => {
  const p = (radius: number, degrees: number) => at(cx, cy, radius, turn + degrees).join(" ");
  return `M${cx} ${cy} Q${p(24, -58)} ${p(30, -32)} Q${p(38, -16)} ${p(26, 0)} Q${p(38, 16)} ${p(30, 32)} Q${p(24, 58)} ${cx} ${cy} Z`;
};

// A circle as a subpath: a second one within a first in one path is a hole through it, as a
// button's.
const disc = (cx: number, cy: number, radius: number): string =>
  `M${cx} ${cy - radius} A${radius} ${radius} 0 1 0 ${cx} ${cy + radius} A${radius} ${radius} 0 1 0 ${cx} ${cy - radius} Z`;

// A polygon by its corners about a centre, each at a distance and an angle.
const polygon = (cx: number, cy: number, corners: readonly (readonly [number, number])[]): string =>
  `${corners
    .map(([radius, a], i) => `${i === 0 ? "M" : "L"}${at(cx, cy, radius, a).join(" ")}`)
    .join(" ")} Z`;

// The corners of a star of points about its centre, each point at a distance and each notch
// between two at another.
const starCorners = (points: number, outer: number, inner: number): [number, number][] =>
  Array.from({ length: points * 2 }, (_, i): [number, number] => [
    i % 2 === 0 ? outer : inner,
    (i * 180) / points,
  ]);

// The crown a blueberry keeps of its flower, a cell of a honeycomb, and a star beside the moon.
const STAR = starCorners(5, 7, 3);
const HEXAGON = starCorners(3, 10, 10);
const SPARK = starCorners(4, 11, 4);

// A half ring over a centre line, a rainbow's band, from its outer radius to its inner one.
const arch = (cx: number, cy: number, outer: number, inner: number): string =>
  `M${cx - outer} ${cy} A${outer} ${outer} 0 0 1 ${cx + outer} ${cy} L${cx + inner} ${cy} A${inner} ${inner} 0 0 0 ${cx - inner} ${cy} Z`;

// A glove from the left side of its hand, its thumb at the left, or at the right where it is the
// pair's other one: four fingers over a palm and a cuff.
const glove = (left: number, other: boolean): Drawn[] => {
  const x = (dx: number, width = 0) => (other ? left + 34 - dx - width : left + dx);
  return [
    ...[24, 16, 18, 26].map((top, i) => r("red", x(i * 8.75, 7.75), top, 7.75, 40, 3.8)),
    r("red", x(0, 34), 46, 34, 32, 6),
    b("red", x(4), 64, x(-7), 47, 9),
    c("red", x(-7), 47, 4.5),
    r("blue", x(0, 34), 74, 34, 14, 3),
  ];
};

// A sock from the left side of its leg, its foot to the right: a cuff, a heel and a toe.
const sock = (x: number): Drawn[] => [
  d(
    "green",
    `M${x} 14 L${x + 18} 14 L${x + 18} 54 L${x + 32} 64 Q${x + 42} 72 ${x + 36} 82 Q${x + 30} 91 ${x + 18} 85 L${x + 5} 77 Q${x} 73 ${x} 66 Z`,
  ),
  d("yellow", `M${x} 60 Q${x + 9} 62 ${x + 12} 70 L${x + 7} 78 Q${x} 74 ${x} 66 Z`),
  d(
    "yellow",
    `M${x + 30} 62.6 Q${x + 42} 72 ${x + 36} 82 Q${x + 33} 86 ${x + 29} 87 Q${x + 34} 74 ${x + 30} 62.6 Z`,
  ),
  r("yellow", x - 2, 10, 22, 11, 3),
];

/** Each picture of the set, its figures back to front. */
export const PICTURES: Readonly<Record<Picture, readonly Drawn[]>> = {
  balloon: [
    d("dark", "M49 70 Q42 82 50 95 L52 95 Q45 82 51 70 Z"),
    d("red", "M45 66 L55 66 L50 72 Z"),
    e("red", 50, 38, 25, 29),
    e("shine", 40, 26, 6, 9),
  ],
  bell: [
    c("yellow", 50, 12, 6),
    c("orange", 50, 80, 9),
    d(
      "yellow",
      "M50 14 C34 14 28 28 28 44 L28 60 L18 72 L82 72 L72 60 L72 44 C72 28 66 14 50 14 Z",
    ),
    e("shine", 40, 36, 4, 12),
  ],
  bicycle: [
    o("dark", 24, 64, 17, 12),
    o("dark", 76, 64, 17, 12),
    b("red", 24, 64, 42, 40, 5),
    b("red", 42, 40, 70, 40, 5),
    b("red", 70, 40, 50, 64, 5),
    b("red", 42, 40, 50, 64, 5),
    b("red", 24, 64, 50, 64, 5),
    b("red", 70, 40, 76, 64, 5),
    b("dark", 70, 40, 68, 28, 4),
    b("dark", 62, 28, 74, 28, 4),
    r("dark", 34, 33, 14, 5, 2),
    c("dark", 50, 64, 4),
  ],
  boat: [
    b("brown", 50, 16, 50, 66, 3),
    d("white", "M53 18 L53 60 L82 60 Z"),
    d("red", "M47 26 L47 60 L22 60 Z"),
    d("brown", "M10 64 L90 64 L76 82 L24 82 Z"),
    d(
      "blue",
      "M6 88 Q17 82 28 88 Q39 94 50 88 Q61 82 72 88 Q83 94 94 88 L94 92 Q83 98 72 92 Q61 86 50 92 Q39 98 28 92 Q17 86 6 92 Z",
    ),
  ],
  bus: [
    r("yellow", 8, 26, 84, 46, 8),
    r("glass", 14, 32, 16, 14, 2),
    r("glass", 34, 32, 16, 14, 2),
    r("glass", 54, 32, 16, 14, 2),
    r("glass", 76, 32, 11, 24, 2),
    r("orange", 8, 54, 66, 5),
    ...wheel(26, 74, 10),
    ...wheel(70, 74, 10),
  ],
  car: [
    d("red", "M8 66 L8 52 Q10 46 18 46 L30 46 L38 30 L64 30 L74 46 L84 46 Q92 48 92 56 L92 66 Z"),
    d("glass", "M41 35 L50 35 L50 46 L35 46 Z"),
    d("glass", "M54 35 L62 35 L69 46 L54 46 Z"),
    ...wheel(28, 68, 11),
    ...wheel(72, 68, 11),
  ],
  drum: [
    b("brown", 28, 16, 44, 36, 4),
    b("brown", 72, 16, 56, 36, 4),
    r("red", 18, 40, 64, 40, 4),
    d("yellow", "M18 48 L34 70 L50 48 L66 70 L82 48 L82 56 L66 78 L50 56 L34 78 L18 56 Z"),
    e("yellow", 50, 80, 32, 6),
    e("white", 50, 40, 32, 9),
  ],
  flag: [
    b("grey", 22, 10, 22, 92, 5),
    c("yellow", 22, 9, 5),
    d("red", "M25 14 L84 14 L70 32 L84 50 L25 50 Z"),
  ],
  gift: [
    r("red", 18, 44, 64, 46, 3),
    r("red", 13, 32, 74, 14, 3),
    r("yellow", 45, 32, 10, 58),
    d("yellow", "M50 32 C38 14 24 20 34 31 Z"),
    d("yellow", "M50 32 C62 14 76 20 66 31 Z"),
  ],
  helicopter: [
    b("dark", 12, 24, 84, 24, 3),
    b("dark", 48, 24, 48, 38, 4),
    b("blue", 60, 50, 92, 44, 7),
    b("dark", 90, 34, 90, 54, 3),
    e("blue", 44, 54, 28, 18),
    d("glass", "M20 50 Q22 41 34 40 L40 40 L40 54 L18 54 Z"),
    b("dark", 34, 70, 32, 80, 3),
    b("dark", 56, 70, 58, 80, 3),
    b("dark", 22, 80, 70, 80, 3),
  ],
  kite: [
    d("dark", "M49 72 Q57 82 49 90 Q43 96 50 98 L52 97 Q47 95 52 90 Q60 82 51 72 Z"),
    d("red", "M46 82 L42 78 L42 86 Z"),
    d("red", "M54 90 L58 86 L58 94 Z"),
    d("orange", "M50 8 L78 38 L50 74 L22 38 Z"),
    d("yellow", "M50 8 L78 38 L50 38 Z"),
    d("yellow", "M50 38 L50 74 L22 38 Z"),
  ],
  robot: [
    b("dark", 50, 4, 50, 14, 2),
    c("red", 50, 5, 4),
    r("grey", 30, 12, 40, 28, 5),
    r("glass", 35, 18, 30, 14, 3),
    ...eyes(50, 25, 7, 3.5),
    r("grey", 12, 46, 12, 28, 5),
    r("grey", 76, 46, 12, 28, 5),
    r("grey", 33, 76, 12, 18, 2),
    r("grey", 55, 76, 12, 18, 2),
    r("blue", 24, 42, 52, 36, 5),
    r("yellow", 38, 50, 24, 10, 2),
    c("red", 42, 68, 3),
    c("green", 50, 68, 3),
    c("yellow", 58, 68, 3),
  ],
  ship: [
    r("red", 54, 18, 12, 22, 1),
    r("dark", 54, 18, 12, 6, 1),
    r("white", 26, 38, 46, 20, 2),
    c("glass", 36, 48, 4),
    c("glass", 49, 48, 4),
    c("glass", 62, 48, 4),
    d("blue", "M6 58 L94 58 L80 82 L20 82 Z"),
    r("white", 10, 62, 80, 4),
  ],
  "teddy-bear": [
    c("tan", 30, 22, 10),
    c("tan", 70, 22, 10),
    c("brown", 30, 22, 5),
    c("brown", 70, 22, 5),
    c("tan", 26, 70, 8),
    c("tan", 74, 70, 8),
    c("tan", 38, 90, 8),
    c("tan", 62, 90, 8),
    e("tan", 50, 74, 22, 19),
    e("skin", 50, 76, 12, 11),
    c("tan", 50, 38, 22),
    e("skin", 50, 46, 10, 8),
    e("dark", 50, 43, 4, 3),
    ...eyes(50, 33, 8),
  ],
  tractor: [
    r("green", 44, 16, 28, 28, 3),
    r("glass", 50, 22, 16, 14, 2),
    b("dark", 34, 22, 34, 40, 4),
    r("green", 22, 40, 52, 24, 3),
    ...wheel(66, 70, 21),
    ...wheel(24, 76, 13),
  ],
  trophy: [
    d("yellow", "M28 18 L14 18 Q12 42 32 46 L32 38 Q22 36 21 25 L28 25 Z"),
    d("yellow", "M72 18 L86 18 Q88 42 68 46 L68 38 Q78 36 79 25 L72 25 Z"),
    d("yellow", "M26 10 L74 10 L74 30 Q74 58 50 60 Q26 58 26 30 Z"),
    r("yellow", 44, 58, 12, 14),
    r("brown", 30, 72, 40, 9, 2),
    r("brown", 24, 80, 52, 12, 2),
    e("shine", 38, 28, 4, 12),
  ],
  trumpet: [
    r("yellow", 26, 34, 6, 14, 2),
    r("yellow", 37, 34, 6, 14, 2),
    r("yellow", 48, 34, 6, 14, 2),
    c("yellow", 29, 32, 4),
    c("yellow", 40, 32, 4),
    c("yellow", 51, 32, 4),
    o("yellow", 42, 58, 14, 8),
    r("yellow", 14, 46, 52, 9, 3),
    d("yellow", "M60 50 L92 28 L92 72 Z"),
    r("orange", 6, 44, 10, 13, 3),
  ],
  dress: [
    d("pink", "M38 8 L44 8 L46 22 L54 22 L56 8 L62 8 L64 30 L84 90 L16 90 L36 30 Z"),
    r("purple", 34, 30, 32, 7, 3),
    d("white", "M20 80 L80 80 L84 90 L16 90 Z"),
  ],
  "t-shirt": [
    d(
      "blue",
      "M36 12 L44 12 Q50 22 56 12 L64 12 L90 30 L79 46 L70 39 L70 90 L30 90 L30 39 L21 46 L10 30 Z",
    ),
    r("white", 30, 54, 40, 7),
  ],
  lemon: [
    d("green", "M50 28 Q56 12 74 13 Q66 28 50 28 Z"),
    d(
      "yellow",
      "M6 54 Q12 48 17 46 Q29 28 50 28 Q71 28 83 46 Q88 48 94 54 Q88 60 83 62 Q71 80 50 80 Q29 80 17 62 Q12 60 6 54 Z",
    ),
    e("shine", 36, 44, 10, 4),
  ],
  pear: [
    b("brown", 50, 24, 55, 8, 4),
    d("green", "M55 14 Q68 4 78 12 Q66 22 55 14 Z"),
    d(
      "yellow",
      "M50 22 Q61 22 61 37 Q61 45 71 55 Q83 69 73 83 Q63 94 50 94 Q37 94 27 83 Q17 69 29 55 Q39 45 39 37 Q39 22 50 22 Z",
    ),
    e("shine", 38, 70, 5, 10),
  ],
  "maple-leaf": [
    b("brown", 50, 64, 50, 95, 4),
    d(
      "red",
      "M50 6 L58 26 L68 20 L66 40 L84 32 L78 46 L92 50 L70 62 L74 72 L54 66 L50 70 L46 66 L26 72 L30 62 L8 50 L22 46 L16 32 L34 40 L32 20 L42 26 Z",
    ),
    b("orange", 50, 68, 50, 22, 2),
  ],
  rock: [
    d("grey", "M10 78 Q8 54 24 42 Q36 26 56 30 Q78 30 88 50 Q96 68 86 80 Z"),
    d("shine", "M30 44 Q40 34 54 36 Q42 40 34 50 Z"),
  ],
  shell: [
    r("pink", 40, 76, 20, 12, 4),
    d("pink", "M50 84 L18 58 Q12 28 50 14 Q88 28 82 58 Z"),
    b("shine", 50, 80, 30, 30, 3),
    b("shine", 50, 80, 50, 20, 3),
    b("shine", 50, 80, 70, 30, 3),
  ],
  house: [
    r("brown", 64, 18, 10, 22),
    r("yellow", 20, 46, 60, 46),
    d("red", "M10 50 L50 12 L90 50 Z"),
    r("brown", 44, 64, 14, 28, 2),
    r("glass", 26, 56, 13, 13, 2),
    r("glass", 63, 56, 11, 13, 2),
  ],
  tent: [
    b("dark", 50, 8, 50, 20, 3),
    d("orange", "M8 88 L50 16 L92 88 Z"),
    d("brown", "M50 44 L36 88 L64 88 Z"),
    b("dark", 4, 89, 96, 89, 3),
  ],
  "juice-box": [
    b("red", 58, 22, 68, 4, 4),
    d("orange", "M28 22 L36 14 L70 14 L70 82 L64 90 L28 90 Z"),
    r("orange", 28, 22, 36, 68, 2),
    r("white", 32, 40, 28, 34, 3),
    c("orange", 46, 59, 9),
    d("green", "M46 50 Q50 42 56 44 Q52 50 46 50 Z"),
  ],
  girl: [
    d("brown", "M24 40 Q24 12 50 12 Q76 12 76 40 L80 66 L20 66 Z"),
    d("pink", "M36 58 L64 58 L78 94 L22 94 Z"),
    c("skin", 50, 38, 18),
    d("brown", "M31 32 Q38 16 50 20 Q62 16 69 32 Q60 24 50 27 Q40 24 31 32 Z"),
    ...eyes(50, 38, 7, 2.5),
    d("red", "M44 46 Q50 51 56 46 Q50 49 44 46 Z"),
    c("pink", 34, 22, 5),
  ],
  boy: [
    d("blue", "M30 60 Q50 54 70 60 L76 94 L24 94 Z"),
    c("skin", 31, 40, 4),
    c("skin", 69, 40, 4),
    c("skin", 50, 38, 19),
    d("brown", "M30 36 Q28 14 50 14 Q72 14 70 36 Q64 24 50 25 Q36 24 30 36 Z"),
    ...eyes(50, 38, 7, 2.5),
    d("red", "M44 46 Q50 51 56 46 Q50 49 44 46 Z"),
  ],
  bear: [
    c("brown", 26, 26, 12),
    c("brown", 74, 26, 12),
    c("tan", 26, 26, 6),
    c("tan", 74, 26, 6),
    c("brown", 50, 54, 34),
    e("tan", 50, 68, 15, 12),
    e("dark", 50, 62, 6, 4),
    ...eyes(50, 48, 12, 4),
  ],
  camel: [
    b("tan", 84, 50, 90, 64, 3),
    b("tan", 44, 60, 44, 90, 6),
    b("tan", 54, 62, 54, 90, 6),
    b("tan", 68, 62, 68, 90, 6),
    b("tan", 78, 60, 78, 90, 6),
    c("tan", 52, 42, 10),
    c("tan", 72, 42, 10),
    e("tan", 62, 54, 25, 14),
    b("tan", 40, 52, 26, 26, 10),
    e("tan", 20, 24, 12, 8),
    c("dark", 18, 21, 2),
  ],
  chick: [
    b("orange", 46, 82, 44, 94, 3),
    b("orange", 58, 82, 60, 94, 3),
    c("yellow", 54, 60, 27),
    c("yellow", 38, 34, 17),
    d("orange", "M58 58 Q72 50 78 62 Q68 72 58 64 Z"),
    d("orange", "M22 32 L8 37 L22 42 Z"),
    c("dark", 34, 30, 3),
  ],
  cow: [
    d("grey", "M30 30 L18 12 L38 24 Z"),
    d("grey", "M70 30 L82 12 L62 24 Z"),
    e("white", 20, 40, 10, 6),
    e("white", 80, 40, 10, 6),
    e("white", 50, 50, 26, 30),
    e("dark", 38, 34, 8, 10),
    e("dark", 64, 44, 7, 6),
    e("pink", 50, 72, 20, 13),
    c("dark", 43, 72, 3),
    c("dark", 57, 72, 3),
    ...eyes(50, 46, 10),
  ],
  crab: [
    b("red", 26, 62, 10, 70, 4),
    b("red", 28, 68, 14, 80, 4),
    b("red", 74, 62, 90, 70, 4),
    b("red", 72, 68, 86, 80, 4),
    b("red", 30, 52, 18, 38, 5),
    b("red", 70, 52, 82, 38, 5),
    d("red", "M8 34 Q8 18 22 18 L18 30 L28 28 Q26 42 14 42 Q8 40 8 34 Z"),
    d("red", "M92 34 Q92 18 78 18 L82 30 L72 28 Q74 42 86 42 Q92 40 92 34 Z"),
    b("red", 42, 46, 40, 30, 3),
    b("red", 58, 46, 60, 30, 3),
    e("red", 50, 60, 28, 18),
    c("white", 40, 28, 5),
    c("white", 60, 28, 5),
    c("dark", 40, 28, 2.5),
    c("dark", 60, 28, 2.5),
  ],
  duck: [
    d("blue", "M4 86 Q16 80 28 86 Q40 92 52 86 Q64 80 76 86 Q88 92 96 86 L96 92 L4 92 Z"),
    e("white", 56, 66, 32, 17),
    d("white", "M70 56 L94 46 L86 64 Z"),
    c("white", 30, 38, 14),
    d("orange", "M18 36 L4 41 L18 46 Z"),
    d("grey", "M46 62 Q62 54 76 64 Q62 72 46 66 Z"),
    c("dark", 28, 34, 2.5),
  ],
  elephant: [
    r("grey", 34, 64, 11, 26, 3),
    r("grey", 66, 64, 11, 26, 3),
    e("grey", 58, 56, 32, 24),
    b("grey", 86, 50, 94, 62, 3),
    b("grey", 22, 48, 14, 80, 8),
    c("grey", 30, 40, 17),
    e("grey", 42, 40, 13, 17),
    e("pink", 43, 40, 8, 11),
    d("white", "M26 54 Q20 62 28 66 Z"),
    c("dark", 24, 36, 2.5),
  ],
  fox: [
    d("orange", "M12 32 L22 6 L40 30 Z"),
    d("orange", "M88 32 L78 6 L60 30 Z"),
    d("dark", "M20 26 L24 14 L32 27 Z"),
    d("dark", "M80 26 L76 14 L68 27 Z"),
    d("orange", "M10 30 Q50 22 90 30 L50 84 Z"),
    d("white", "M26 50 Q38 56 50 56 Q62 56 74 50 L50 84 Z"),
    c("dark", 50, 80, 5),
    ...eyes(50, 42, 13, 3.5),
  ],
  frog: [
    c("green", 30, 36, 13),
    c("green", 70, 36, 13),
    e("green", 50, 60, 36, 25),
    c("white", 30, 35, 8),
    c("white", 70, 35, 8),
    ...eyes(50, 35, 20, 4),
    d("dark", "M32 64 Q50 76 68 64 L68 67 Q50 79 32 67 Z"),
    c("pink", 24, 62, 5),
    c("pink", 76, 62, 5),
  ],
  giraffe: [
    b("yellow", 52, 66, 50, 94, 5),
    b("yellow", 60, 68, 60, 94, 5),
    b("yellow", 76, 68, 78, 94, 5),
    b("yellow", 84, 64, 88, 94, 5),
    e("yellow", 68, 60, 22, 12),
    b("yellow", 52, 58, 34, 18, 11),
    b("brown", 28, 12, 26, 2, 2),
    b("brown", 34, 12, 36, 2, 2),
    e("yellow", 26, 16, 13, 8),
    c("brown", 64, 58, 4),
    c("brown", 76, 62, 4),
    c("brown", 44, 40, 3.5),
    c("brown", 38, 28, 3),
    c("dark", 26, 13, 2),
  ],
  goat: [
    d("grey", "M38 30 Q30 10 18 12 Q30 16 34 34 Z"),
    d("grey", "M62 30 Q70 10 82 12 Q70 16 66 34 Z"),
    e("white", 24, 44, 11, 5),
    e("white", 76, 44, 11, 5),
    d("white", "M42 74 L50 94 L58 74 Z"),
    e("white", 50, 52, 19, 27),
    e("pink", 50, 68, 7, 5),
    ...eyes(50, 46, 8),
  ],
  grasshopper: [
    b("green", 52, 52, 74, 30, 5),
    b("green", 74, 30, 88, 76, 4),
    b("green", 30, 62, 22, 78, 3),
    b("green", 42, 62, 42, 78, 3),
    b("green", 20, 42, 30, 12, 2),
    b("green", 24, 42, 42, 16, 2),
    e("green", 50, 56, 30, 10),
    c("green", 20, 50, 11),
    c("dark", 17, 47, 3),
  ],
  hedgehog: [
    d(
      "brown",
      "M16 66 L12 52 L22 48 L18 36 L30 36 L30 24 L42 28 L46 16 L54 24 L62 14 L66 28 L76 24 L76 38 L88 38 L82 52 L92 60 L84 72 Z",
    ),
    d("tan", "M6 70 Q12 52 32 54 Q46 56 48 74 Z"),
    c("dark", 7, 68, 3),
    c("dark", 26, 61, 2.5),
    r("tan", 20, 72, 8, 8, 3),
    r("tan", 62, 70, 8, 10, 3),
  ],
  kangaroo: [
    b("tan", 58, 80, 94, 92, 7),
    d("tan", "M44 74 L36 94 L62 94 L60 76 Z"),
    e("tan", 52, 60, 16, 22),
    b("tan", 40, 28, 46, 44, 9),
    b("tan", 40, 52, 30, 58, 4),
    b("tan", 40, 18, 42, 4, 5),
    b("tan", 44, 18, 50, 6, 5),
    e("tan", 34, 24, 12, 8),
    e("skin", 54, 66, 7, 9),
    c("dark", 30, 21, 2),
    c("dark", 23, 25, 2),
  ],
  koala: [
    c("grey", 22, 34, 16),
    c("grey", 78, 34, 16),
    c("white", 22, 34, 9),
    c("white", 78, 34, 9),
    e("grey", 50, 56, 29, 27),
    e("dark", 50, 60, 7, 10),
    ...eyes(50, 50, 13),
  ],
  monkey: [
    c("brown", 18, 48, 10),
    c("brown", 82, 48, 10),
    c("skin", 18, 48, 6),
    c("skin", 82, 48, 6),
    c("brown", 50, 46, 31),
    c("skin", 40, 42, 11),
    c("skin", 60, 42, 11),
    e("skin", 50, 60, 20, 16),
    ...eyes(50, 43, 10),
    c("dark", 46, 56, 1.5),
    c("dark", 54, 56, 1.5),
    d("dark", "M42 64 Q50 70 58 64 L58 66 Q50 72 42 66 Z"),
  ],
  owl: [
    d("brown", "M22 30 L24 8 L42 22 Z"),
    d("brown", "M78 30 L76 8 L58 22 Z"),
    e("brown", 50, 56, 31, 37),
    e("tan", 50, 68, 19, 21),
    c("white", 37, 40, 12),
    c("white", 63, 40, 12),
    ...eyes(50, 40, 13, 5),
    d("orange", "M45 50 L55 50 L50 60 Z"),
    d("orange", "M36 92 L40 86 L44 92 Z"),
    d("orange", "M56 92 L60 86 L64 92 Z"),
  ],
  panda: [
    c("dark", 24, 26, 11),
    c("dark", 76, 26, 11),
    c("white", 50, 52, 33),
    e("dark", 37, 50, 9, 11),
    e("dark", 63, 50, 9, 11),
    c("white", 38, 48, 3),
    c("white", 62, 48, 3),
    e("dark", 50, 64, 6, 4),
    d("dark", "M44 72 Q50 76 56 72 L56 74 Q50 78 44 74 Z"),
  ],
  pig: [
    d("pink", "M22 34 L20 10 L42 24 Z"),
    d("pink", "M78 34 L80 10 L58 24 Z"),
    c("pink", 50, 54, 33),
    e("skin", 50, 64, 14, 10),
    e("dark", 45, 64, 2.5, 3.5),
    e("dark", 55, 64, 2.5, 3.5),
    ...eyes(50, 46, 12),
  ],
  rabbit: [
    e("white", 38, 22, 8, 20),
    e("white", 62, 22, 8, 20),
    e("pink", 38, 22, 4, 14),
    e("pink", 62, 22, 4, 14),
    c("white", 50, 60, 26),
    ...eyes(50, 56, 9),
    d("pink", "M45 65 L55 65 L50 71 Z"),
    b("dark", 50, 71, 50, 76, 1.5),
  ],
  sheep: [
    r("dark", 36, 74, 7, 20, 2),
    r("dark", 57, 74, 7, 20, 2),
    c("white", 28, 44, 15),
    c("white", 50, 34, 17),
    c("white", 72, 44, 15),
    c("white", 32, 64, 15),
    c("white", 68, 64, 15),
    c("white", 50, 66, 17),
    e("dark", 34, 48, 8, 4),
    e("dark", 66, 48, 8, 4),
    e("dark", 50, 54, 12, 16),
    c("white", 45, 51, 2.5),
    c("white", 55, 51, 2.5),
  ],
  tiger: [
    c("orange", 24, 26, 11),
    c("orange", 76, 26, 11),
    c("dark", 24, 26, 5),
    c("dark", 76, 26, 5),
    c("orange", 50, 54, 33),
    d("dark", "M50 22 L45 36 L55 36 Z"),
    d("dark", "M18 48 L34 51 L18 56 Z"),
    d("dark", "M82 48 L66 51 L82 56 Z"),
    d("dark", "M20 64 L32 63 L22 70 Z"),
    d("dark", "M80 64 L68 63 L78 70 Z"),
    e("white", 50, 68, 15, 11),
    ...eyes(50, 48, 11, 3.5),
    d("pink", "M45 60 L55 60 L50 66 Z"),
  ],
  zebra: [
    d("white", "M34 22 L30 4 L44 18 Z"),
    d("white", "M66 22 L70 4 L56 18 Z"),
    d("dark", "M42 16 L50 4 L58 16 Z"),
    e("white", 50, 46, 19, 30),
    b("dark", 33, 34, 45, 36, 4),
    b("dark", 67, 34, 55, 36, 4),
    b("dark", 32, 46, 42, 46, 4),
    b("dark", 68, 46, 58, 46, 4),
    b("dark", 44, 24, 56, 24, 4),
    e("dark", 50, 74, 15, 11),
    c("grey", 45, 74, 2),
    c("grey", 55, 74, 2),
    ...eyes(50, 42, 9),
  ],
  egg: [
    d("white", "M50 10 Q78 12 78 58 Q78 90 50 90 Q22 90 22 58 Q22 12 50 10 Z"),
    e("shine", 38, 42, 5, 11),
  ],
  cake: [
    e("grey", 50, 88, 44, 7),
    r("brown", 16, 50, 68, 36, 4),
    r("white", 16, 70, 68, 5),
    d(
      "pink",
      "M16 48 L84 48 L84 62 Q78 68 72 62 Q66 68 60 62 Q54 68 48 62 Q42 68 36 62 Q30 68 24 62 Q18 68 16 62 Z",
    ),
    r("blue", 47, 28, 6, 20, 1),
    d("orange", "M50 12 Q57 21 50 28 Q43 21 50 12 Z"),
  ],
  pie: [
    d("grey", "M8 58 L92 58 L82 82 L18 82 Z"),
    d("tan", "M12 60 Q12 32 50 30 Q88 32 88 60 Z"),
    r("orange", 8, 56, 84, 7, 3),
    b("brown", 30, 46, 36, 40, 3),
    b("brown", 47, 44, 53, 38, 3),
    b("brown", 64, 46, 70, 40, 3),
  ],
  apple: [
    b("brown", 50, 32, 54, 12, 4),
    d("green", "M54 18 Q66 6 80 14 Q68 26 54 18 Z"),
    d(
      "red",
      "M50 30 Q36 20 24 30 Q10 44 16 64 Q24 92 42 90 Q46 88 50 86 Q54 88 58 90 Q76 92 84 64 Q90 44 76 30 Q64 20 50 30 Z",
    ),
    e("shine", 32, 48, 5, 10),
  ],
  banana: [
    b("brown", 22, 24, 18, 12, 5),
    d("yellow", "M18 22 Q12 72 62 86 Q80 90 92 80 Q86 74 76 74 Q44 70 30 24 Z"),
    d("orange", "M24 30 Q30 64 66 78 Q36 70 24 30 Z"),
    c("brown", 90, 79, 3),
  ],
  peach: [
    d("green", "M50 26 Q40 8 22 12 Q32 30 50 26 Z"),
    c("orange", 50, 60, 34),
    d("pink", "M60 28 Q86 36 84 62 Q82 88 56 93 Q74 66 60 28 Z"),
    d("red", "M50 27 Q40 58 50 93 Q45 58 52 27 Z"),
    e("shine", 34, 50, 4, 9),
  ],
  strawberry: [
    d(
      "red",
      "M50 94 Q18 72 16 44 Q16 26 34 26 Q42 26 50 32 Q58 26 66 26 Q84 26 84 44 Q82 72 50 94 Z",
    ),
    d("green", "M28 28 L38 14 L44 22 L50 8 L56 22 L62 14 L72 28 Q50 36 28 28 Z"),
    c("yellow", 34, 46, 2.5),
    c("yellow", 50, 46, 2.5),
    c("yellow", 66, 46, 2.5),
    c("yellow", 42, 60, 2.5),
    c("yellow", 58, 60, 2.5),
    c("yellow", 50, 74, 2.5),
  ],
  hat: [
    e("blue", 50, 72, 44, 10),
    d("blue", "M26 72 L30 32 Q50 24 70 32 L74 72 Z"),
    r("red", 28, 56, 44, 9),
  ],
  boot: [
    d("brown", "M30 18 L58 18 L58 60 L82 68 Q92 72 92 88 L26 88 L28 58 Z"),
    r("tan", 28, 10, 32, 10, 2),
    r("dark", 24, 86, 70, 8, 3),
  ],
  scarf: [
    // The turn round a neck, wider than high, so that it reads as no medal's ring; the end that
    // hangs behind, then the long one before it, each with its stripes and its fringe.
    d(
      "red",
      "M12 28 C12 8 88 8 88 28 C88 50 12 50 12 28 Z M28 25 C28 35 72 35 72 25 C72 16 28 16 28 25 Z",
    ),
    d("red", "M56 38 L75 34 L84 70 L65 75 Z"),
    b("white", 62.5, 60, 81.5, 55, 6),
    b("red", 67.5, 73, 70, 82, 3),
    b("red", 74.5, 72, 77, 80, 3),
    b("red", 81, 70, 83.5, 78, 3),
    d("red", "M28 34 L53 38 L50 86 L24 84 Z"),
    b("white", 27, 56, 51.8, 58, 6),
    b("white", 25.8, 71, 50.8, 73, 6),
    b("red", 26.5, 83, 26, 95, 3.5),
    b("red", 37, 84, 36.5, 96, 3.5),
    b("red", 47.5, 85, 47, 97, 3.5),
  ],
  rocket: [
    d("orange", "M40 80 L50 98 L60 80 Z"),
    d("red", "M35 58 L20 84 L37 78 Z"),
    d("red", "M65 58 L80 84 L63 78 Z"),
    d("white", "M50 4 Q70 24 66 80 L34 80 Q30 24 50 4 Z"),
    d("red", "M50 4 Q61 13 65 26 L35 26 Q39 13 50 4 Z"),
    c("grey", 50, 46, 10),
    c("glass", 50, 46, 7),
  ],
  "nesting-doll": [
    d("red", "M50 8 Q72 8 72 32 Q86 54 80 76 Q74 92 50 92 Q26 92 20 76 Q14 54 28 32 Q28 8 50 8 Z"),
    c("skin", 50, 30, 14),
    e("white", 50, 68, 17, 18),
    c("yellow", 50, 68, 7),
    c("red", 50, 68, 3),
    ...eyes(50, 28, 5, 2),
    c("pink", 41, 34, 2.5),
    c("pink", 59, 34, 2.5),
  ],
  guitar: [
    b("brown", 50, 12, 50, 50, 7),
    r("dark", 43, 4, 14, 12, 3),
    c("orange", 50, 72, 22),
    c("orange", 50, 46, 15),
    c("dark", 50, 60, 6),
    r("brown", 41, 78, 18, 5, 1),
  ],
  basketball: [
    c("orange", 50, 50, 40),
    b("dark", 10, 50, 90, 50, 2.5),
    b("dark", 50, 10, 50, 90, 2.5),
    d("dark", "M22 22 Q36 50 22 78 L20 76 Q33 50 20 24 Z"),
    d("dark", "M78 22 Q64 50 78 78 L80 76 Q67 50 80 24 Z"),
  ],
  brick: [
    d("orange", "M10 42 L22 30 L94 30 L82 42 Z"),
    d("brown", "M82 42 L94 30 L94 66 L82 78 Z"),
    r("red", 10, 42, 72, 36),
    e("shine", 30, 52, 12, 3),
  ],
  cat: [
    d("grey", "M18 44 L20 10 L44 28 Z"),
    d("grey", "M82 44 L80 10 L56 28 Z"),
    d("pink", "M24 34 L25 18 L37 28 Z"),
    d("pink", "M76 34 L75 18 L63 28 Z"),
    e("grey", 50, 56, 34, 30),
    c("green", 37, 50, 5),
    c("green", 63, 50, 5),
    e("dark", 37, 50, 1.5, 4),
    e("dark", 63, 50, 1.5, 4),
    d("pink", "M45 62 L55 62 L50 68 Z"),
    b("dark", 30, 66, 8, 62, 1.2),
    b("dark", 30, 70, 8, 74, 1.2),
    b("dark", 70, 66, 92, 62, 1.2),
    b("dark", 70, 70, 92, 74, 1.2),
  ],
  mouse: [
    d("pink", "M18 78 Q4 76 6 60 Q8 48 18 46 L19 50 Q12 52 11 61 Q10 72 20 74 Z"),
    d("grey", "M16 80 Q16 46 48 44 Q72 44 90 72 Q92 80 84 80 Z"),
    c("grey", 56, 38, 13),
    c("pink", 56, 38, 8),
    c("dark", 72, 58, 3),
    c("pink", 90, 74, 3),
    b("dark", 86, 68, 96, 62, 1),
  ],
  "alarm-clock": [
    c("yellow", 24, 22, 11),
    c("yellow", 76, 22, 11),
    b("dark", 30, 82, 22, 94, 4),
    b("dark", 70, 82, 78, 94, 4),
    c("red", 50, 56, 36),
    c("white", 50, 56, 27),
    b("dark", 50, 56, 50, 38, 3),
    b("dark", 50, 56, 62, 62, 3),
    c("dark", 50, 56, 3),
  ],
  paperclip: [
    d("grey", `${loop(50, 24, 72, 18)} ${loop(50, 24, 72, 13)}`),
    d("grey", `${loop(50, 36, 64, 10)} ${loop(50, 36, 64, 5)}`),
  ],
  key: [
    o("yellow", 28, 28, 20, 8),
    b("yellow", 40, 40, 86, 86, 9),
    b("yellow", 64, 64, 72, 56, 7),
    b("yellow", 78, 78, 86, 70, 7),
  ],
  pencil: [
    b("yellow", 72, 28, 34, 66, 16),
    d("tan", "M39.7 71.7 L28.3 60.3 L19.9 80.1 Z"),
    d("dark", "M26.8 77.2 L22.8 73.2 L19.9 80.1 Z"),
    b("grey", 72, 28, 78, 22, 16),
    b("pink", 78, 22, 86, 14, 16),
  ],
  crayon: [
    d("blue", "M38 38 L44 14 Q50 9 56 14 L62 38 Z"),
    r("blue", 36, 36, 28, 56, 2),
    r("dark", 36, 46, 28, 4),
    r("dark", 36, 80, 28, 4),
    r("white", 40, 56, 20, 14, 2),
  ],
  ruler: [
    r("yellow", 6, 36, 88, 28, 3),
    ...[14, 22, 30, 38, 46, 54, 62, 70, 78, 86].map((x, i) =>
      r("dark", x - 1, 36, 2, i % 2 === 0 ? 13 : 8),
    ),
  ],
  carrot: [
    d("green", "M42 30 L32 6 L46 22 L50 4 L54 22 L68 6 L58 30 Z"),
    d("orange", "M34 30 Q50 26 66 30 L52 94 Q50 97 48 94 Z"),
    b("red", 40, 46, 48, 46, 2),
    b("red", 52, 60, 58, 60, 2),
    b("red", 45, 74, 50, 74, 2),
  ],
  pineapple: [
    d("green", "M50 40 L34 10 L46 22 L50 4 L54 22 L66 10 Z"),
    e("orange", 50, 66, 24, 30),
    ...[
      [38, 52],
      [50, 52],
      [62, 52],
      [44, 64],
      [56, 64],
      [38, 76],
      [50, 76],
      [62, 76],
      [44, 88],
      [56, 88],
    ].map(([x, y]) => c("yellow", x as number, y as number, 3)),
  ],
  teapot: [
    o("blue", 20, 58, 14, 8),
    d("blue", "M72 58 L90 38 L95 42 L80 72 Z"),
    r("blue", 34, 78, 28, 8, 2),
    e("blue", 48, 60, 30, 24),
    r("white", 22, 57, 52, 6),
    e("blue", 48, 36, 15, 5),
    c("blue", 48, 30, 5),
  ],
  cup: [
    e("white", 50, 82, 40, 8),
    o("red", 76, 54, 13, 6),
    d("red", "M20 38 L80 38 Q78 78 50 80 Q22 78 20 38 Z"),
    e("brown", 50, 38, 30, 5),
  ],
  spoon: [
    b("grey", 50, 40, 50, 92, 7),
    c("grey", 50, 92, 4),
    e("grey", 50, 26, 16, 22),
    e("shine", 44, 20, 4, 9),
  ],
  basket: [
    o("brown", 50, 50, 36, 30),
    d("tan", "M10 50 L90 50 L80 92 L20 92 Z"),
    r("brown", 8, 46, 84, 8, 3),
    b("brown", 15, 66, 85, 66, 3),
    b("brown", 18, 79, 82, 79, 3),
  ],
  melon: [
    b("green", 50, 26, 54, 16, 4),
    e("yellow", 50, 58, 42, 32),
    d("orange", "M50 26 Q24 58 50 90 Q30 58 50 26 Z"),
    d("orange", "M50 26 Q76 58 50 90 Q70 58 50 26 Z"),
    e("shine", 34, 46, 10, 4),
  ],
  potato: [
    d(
      "brown",
      "M14 56 Q12 32 38 30 Q52 24 68 30 Q90 34 88 58 Q86 80 60 80 Q42 84 26 76 Q14 70 14 56 Z",
    ),
    c("tan", 34, 46, 2.5),
    c("tan", 58, 40, 2.5),
    c("tan", 72, 60, 2.5),
    c("tan", 44, 66, 2.5),
  ],
  cucumber: [
    r("brown", 88, 47, 8, 6, 2),
    r("green", 6, 37, 84, 26, 13),
    e("shine", 44, 44, 26, 3),
    ...[20, 36, 52, 68].map((x) => c("yellow", x, 54, 1.8)),
  ],
  onion: [
    d("green", "M47 20 L42 4 L50 14 L58 4 L53 20 Z"),
    b("brown", 44, 88, 41, 96, 1.5),
    b("brown", 50, 88, 50, 97, 1.5),
    b("brown", 56, 88, 59, 96, 1.5),
    d(
      "tan",
      "M50 18 Q54 34 70 44 Q88 58 76 78 Q66 90 50 90 Q34 90 24 78 Q12 58 30 44 Q46 34 50 18 Z",
    ),
    d("brown", "M50 26 Q32 50 44 88 L46 88 Q36 50 50 26 Z"),
    d("brown", "M50 26 Q68 50 56 88 L54 88 Q64 50 50 26 Z"),
  ],
  book: [
    r("white", 24, 18, 60, 72, 2),
    r("blue", 16, 12, 62, 74, 3),
    r("dark", 16, 12, 8, 74, 2),
    r("yellow", 34, 26, 34, 12, 2),
  ],
  notebook: [
    r("green", 18, 16, 64, 78, 4),
    ...[28, 39, 50, 61, 72].map((x) => o("grey", x, 16, 5, 2.5)),
    r("white", 30, 40, 40, 16, 2),
    b("grey", 34, 48, 66, 48, 2),
  ],
  // An apple of the other colour, told from the red one by its outline too, as a child who does not
  // tell red from green sees it: round, with a leaf on each side of an upright stem.
  "green-apple": [
    d("green", "M48 22 Q34 6 18 12 Q30 28 48 22 Z"),
    d("green", "M52 22 Q66 6 82 12 Q70 28 52 22 Z"),
    b("brown", 50, 34, 50, 10, 4),
    c("green", 50, 61, 33),
    e("shine", 36, 56, 5, 10),
  ],
  kiwi: [
    c("brown", 50, 50, 40),
    c("green", 50, 50, 33),
    c("white", 50, 50, 11),
    ...[0, 45, 90, 135, 180, 225, 270, 315].map((a) => c("dark", ...at(50, 50, 19, a), 2.2)),
  ],
  mango: [
    b("brown", 54, 22, 58, 10, 3),
    d("green", "M58 14 Q72 4 86 12 Q72 22 58 14 Z"),
    d("yellow", "M50 20 Q82 16 86 50 Q88 86 52 92 Q20 94 16 66 Q14 44 30 34 Q40 26 50 20 Z"),
    d("red", "M58 22 Q80 24 84 48 Q70 36 58 22 Z"),
    d("orange", "M86 54 Q84 86 52 92 Q76 80 86 54 Z"),
    e("shine", 34, 60, 5, 10),
  ],
  watermelon: [
    d("green", "M6 40 L94 40 A44 44 0 0 1 6 40 Z"),
    d("white", "M11 40 L89 40 A39 39 0 0 1 11 40 Z"),
    d("red", "M15 40 L85 40 A35 35 0 0 1 15 40 Z"),
    ...[
      [32, 50],
      [50, 56],
      [68, 50],
      [40, 64],
      [60, 64],
    ].map(([x, y]) => e("dark", x as number, y as number, 2, 3)),
  ],
  tomato: [
    e("red", 50, 58, 40, 32),
    d(
      "green",
      "M50 28 L42 20 L44 30 L30 28 L42 36 L36 44 L50 38 L64 44 L58 36 L70 28 L56 30 L58 20 Z",
    ),
    b("green", 50, 30, 52, 16, 3),
    e("shine", 28, 52, 5, 9),
  ],
  croissant: [
    d("orange", "M6 74 Q18 20 50 20 Q82 20 94 74 Q76 52 50 54 Q24 52 6 74 Z"),
    d("tan", "M6 74 Q10 50 24 36 L26 56 Q14 60 6 74 Z"),
    d("tan", "M94 74 Q90 50 76 36 L74 56 Q86 60 94 74 Z"),
    b("brown", 25, 36, 26, 56, 3),
    b("brown", 75, 36, 74, 56, 3),
    b("brown", 40, 25, 40, 53, 3),
    b("brown", 60, 25, 60, 53, 3),
    e("shine", 50, 30, 7, 3),
  ],
  doughnut: [
    o("tan", 50, 52, 40, 12),
    o("pink", 50, 52, 33, 15),
    b("yellow", 30, 40, 36, 36, 3),
    b("blue", 62, 32, 68, 36, 3),
    b("white", 70, 56, 74, 62, 3),
    b("green", 34, 64, 40, 68, 3),
    b("red", 52, 74, 58, 72, 3),
    b("purple", 46, 28, 52, 29, 3),
  ],
  rose: [
    b("green", 50, 50, 50, 96, 5),
    d("green", "M50 76 Q30 62 20 72 Q34 86 50 80 Z"),
    d("green", "M50 66 Q70 52 80 62 Q66 76 50 70 Z"),
    c("red", 50, 32, 24),
    d("pink", "M30 26 Q32 48 50 54 Q36 46 30 26 Z"),
    d("pink", "M70 26 Q68 48 50 54 Q64 46 70 26 Z"),
    o("pink", 50, 30, 12, 8),
    c("red", 50, 30, 5),
  ],
  football: football(),
  volleyball: [
    c("white", 50, 50, 40),
    d("blue", "M14 34 Q50 34 70 84 L62 88 Q46 44 12 42 Z"),
    d("yellow", "M86 34 Q50 40 38 88 L31 84 Q44 32 82 28 Z"),
    d("blue", "M42 11 Q58 30 56 50 L50 50 Q50 30 35 13 Z"),
    e("shine", 34, 26, 8, 4),
  ],
  "tennis-ball": [
    c("yellow", 50, 50, 40),
    d("white", "M18 26 Q42 50 18 74 L22 78 Q48 50 22 22 Z"),
    d("white", "M82 26 Q58 50 82 74 L78 78 Q52 50 78 22 Z"),
    e("shine", 40, 28, 7, 4),
  ],
  scooter: [
    b("red", 76, 74, 66, 16, 6),
    b("dark", 56, 16, 78, 16, 5),
    r("red", 18, 68, 58, 8, 3),
    b("red", 76, 74, 80, 82, 5),
    ...wheel(22, 82, 9),
    ...wheel(80, 82, 9),
  ],
  bee: [
    e("white", 40, 28, 12, 16),
    e("white", 60, 26, 12, 16),
    e("yellow", 50, 58, 30, 20),
    b("dark", 44, 41, 44, 75, 6),
    b("dark", 58, 41, 58, 75, 6),
    d("dark", "M79 58 L92 53 L92 63 Z"),
    b("dark", 16, 46, 10, 32, 2),
    c("dark", 20, 56, 11),
    c("white", 16, 53, 3),
  ],
  bird: [
    d("blue", "M70 58 L94 46 L92 66 Z"),
    b("orange", 50, 78, 48, 92, 2.5),
    b("orange", 58, 78, 60, 92, 2.5),
    e("blue", 54, 60, 26, 20),
    e("yellow", 46, 68, 16, 10),
    d("dark", "M48 54 Q64 46 78 56 Q64 66 48 60 Z"),
    c("blue", 30, 40, 14),
    d("orange", "M18 38 L6 42 L18 46 Z"),
    c("dark", 27, 36, 2.5),
  ],
  butterfly: [
    d("purple", "M48 46 Q30 8 10 18 Q2 40 46 52 Z"),
    d("purple", "M52 46 Q70 8 90 18 Q98 40 54 52 Z"),
    d("pink", "M48 54 Q20 60 22 80 Q34 92 48 62 Z"),
    d("pink", "M52 54 Q80 60 78 80 Q66 92 52 62 Z"),
    c("yellow", 26, 28, 5),
    c("yellow", 74, 28, 5),
    b("dark", 48, 34, 40, 16, 2),
    b("dark", 52, 34, 60, 16, 2),
    c("dark", 40, 16, 3),
    c("dark", 60, 16, 3),
    e("dark", 50, 54, 4, 22),
  ],
  fish: [
    d("yellow", "M30 32 Q46 16 62 32 Z"),
    d("orange", "M70 50 L94 30 L88 50 L94 70 Z"),
    e("orange", 44, 50, 32, 22),
    b("white", 38, 32, 38, 68, 5),
    b("white", 56, 33, 56, 67, 5),
    c("white", 22, 44, 5),
    c("dark", 21, 44, 2.5),
  ],
  hen: [
    d("white", "M64 52 L88 24 L90 60 Z"),
    b("orange", 46, 76, 44, 92, 3),
    b("orange", 60, 76, 62, 92, 3),
    e("white", 54, 58, 28, 22),
    d("grey", "M48 56 Q64 48 74 60 Q62 72 48 62 Z"),
    c("white", 30, 34, 13),
    d("red", "M22 24 Q22 14 28 18 Q30 10 36 16 Q42 14 40 24 Z"),
    e("red", 22, 46, 3, 5),
    d("orange", "M18 32 L8 36 L18 40 Z"),
    c("dark", 28, 32, 2.5),
  ],
  horse: [
    d("brown", "M46 40 L76 30 L80 92 L44 92 Z"),
    d("brown", "M54 22 L58 4 L66 20 Z"),
    d("brown", "M60 16 Q68 30 58 44 L34 62 Q28 68 18 66 Q8 62 12 52 L36 26 Q48 14 60 16 Z"),
    d("dark", "M62 12 Q84 22 86 50 L86 90 L80 90 L78 50 Q74 30 62 22 Z"),
    e("tan", 18, 60, 8, 6),
    c("dark", 14, 58, 1.8),
    c("dark", 44, 32, 3),
  ],
  parrot: [
    d("blue", "M46 66 L42 96 L58 96 L56 66 Z"),
    e("green", 52, 56, 18, 24),
    d("yellow", "M56 44 Q72 54 64 76 Q56 64 56 44 Z"),
    b("grey", 46, 78, 46, 86, 3),
    b("grey", 56, 78, 56, 86, 3),
    c("red", 50, 28, 16),
    d("yellow", "M36 22 Q24 24 28 40 Q32 33 40 33 Z"),
    c("white", 54, 24, 5),
    c("dark", 54, 24, 2.5),
  ],
  swan: [
    d("blue", "M4 86 Q16 80 28 86 Q40 92 52 86 Q64 80 76 86 Q88 92 96 86 L96 92 L4 92 Z"),
    d("white", "M30 72 Q30 56 50 54 Q74 52 92 40 Q90 72 70 82 L40 82 Q30 80 30 72 Z"),
    d("white", "M36 64 Q22 44 28 28 L36 28 Q32 44 44 62 Z"),
    c("white", 30, 22, 8),
    d("orange", "M24 19 L10 26 L25 27 Z"),
    c("dark", 31, 20, 2),
    d("grey", "M50 60 Q70 54 84 50 Q78 68 58 72 Z"),
  ],
  // A small cake in a pleated paper case, told from the cake by its case and its cherry.
  cupcake: [
    d("tan", "M22 56 L78 56 L70 92 L30 92 Z"),
    b("brown", 35, 58, 38, 90, 3),
    b("brown", 50, 58, 50, 90, 3),
    b("brown", 65, 58, 62, 90, 3),
    d(
      "pink",
      "M16 60 Q10 46 26 42 Q24 26 42 26 Q50 16 58 26 Q76 26 74 42 Q90 46 84 60 Q76 66 68 60 Q59 66 50 60 Q41 66 32 60 Q24 66 16 60 Z",
    ),
    c("red", 50, 17, 9),
    e("shine", 36, 40, 7, 3),
  ],
  lollipop: [b("tan", 50, 60, 50, 96, 5), c("red", 50, 36, 31), ...swirl(50, 36, 31)],
  umbrella: [
    b("dark", 50, 6, 50, 16, 3),
    b("brown", 50, 40, 50, 84, 4),
    d("brown", "M48 82 L52 82 L52 86 Q52 96 42 96 Q33 96 33 87 L37 87 Q37 92 42 92 Q48 92 48 86 Z"),
    d(
      "purple",
      "M6 52 Q8 14 50 14 Q92 14 94 52 Q86 42 79 52 Q72 42 64.5 52 Q57 42 50 52 Q43 42 35.5 52 Q28 42 21 52 Q14 42 6 52 Z",
    ),
    d("yellow", "M35.5 52 Q36 26 50 14 Q64 26 64.5 52 Q57 42 50 52 Q43 42 35.5 52 Z"),
  ],
  // A cap with a peak on one side, as the hat has a brim all round.
  cap: [
    d("yellow", "M62 56 Q88 56 96 70 Q96 76 88 75 L58 70 Z"),
    d("green", "M8 70 Q8 26 42 26 Q74 26 76 70 Z"),
    b("dark", 8, 69, 76, 69, 4),
    c("yellow", 42, 25, 5),
  ],
  // A yo-yo hangs by its string from a loop for a finger.
  "yo-yo": [
    b("grey", 50, 12, 50, 40, 2.5),
    o("grey", 50, 9, 7, 4),
    c("blue", 50, 64, 30),
    o("yellow", 50, 64, 21, 15),
    c("yellow", 50, 64, 6),
    e("shine", 36, 46, 7, 4),
  ],
  turtle: [
    r("green", 26, 68, 13, 22, 6),
    r("green", 62, 68, 13, 22, 6),
    d("green", "M84 66 L97 74 L84 78 Z"),
    b("green", 20, 58, 34, 68, 11),
    e("green", 15, 55, 12, 10),
    d("brown", "M22 76 Q22 32 55 30 Q88 32 90 76 Z"),
    e("tan", 40, 60, 8, 7),
    e("tan", 56, 44, 8, 7),
    e("tan", 72, 60, 8, 7),
    c("dark", 11, 52, 2.5),
  ],
  // A cup of three points on a stem with two long leaves, as the rose is a round head.
  tulip: [
    b("green", 50, 48, 50, 96, 5),
    d("green", "M50 94 Q24 86 20 54 Q42 66 50 86 Z"),
    d("green", "M50 94 Q76 86 80 54 Q58 66 50 86 Z"),
    d("purple", "M26 12 L40 28 L50 8 L60 28 L74 12 Q80 54 50 54 Q20 54 26 12 Z"),
    d("pink", "M50 8 L60 28 Q62 46 50 54 Q38 46 40 28 Z"),
  ],
  sunflower: [
    b("green", 50, 56, 50, 96, 5),
    d("green", "M50 86 Q30 70 18 80 Q32 96 50 90 Z"),
    ...[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((a) =>
      c("yellow", ...at(50, 34, 22, a), 8),
    ),
    c("brown", 50, 34, 17),
    ...[0, 72, 144, 216, 288].map((a) => c("tan", ...at(50, 34, 8, a), 2.2)),
  ],
  castle: [
    b("dark", 50, 4, 50, 16, 2.5),
    d("red", "M51 4 L68 9 L51 14 Z"),
    ...tower(6, 34),
    ...tower(66, 34),
    ...tower(36, 16),
    r("grey", 30, 56, 40, 36),
    d("brown", "M41 92 L41 74 Q50 60 59 74 L59 92 Z"),
    r("dark", 17, 52, 6, 12, 3),
    r("dark", 77, 52, 6, 12, 3),
    r("dark", 47, 34, 6, 12, 3),
  ],
  // An island: a hill of sand in the sea with one palm.
  island: [
    b("brown", 56, 64, 48, 30, 6),
    d("green", "M48 30 Q30 12 10 24 Q30 24 44 38 Z"),
    d("green", "M48 30 Q68 10 90 22 Q70 22 54 38 Z"),
    d("green", "M48 32 Q26 34 18 52 Q34 40 50 40 Z"),
    d("green", "M50 32 Q72 34 82 50 Q66 40 48 40 Z"),
    d("green", "M44 32 Q40 12 52 4 Q54 18 54 34 Z"),
    d("yellow", "M10 84 Q50 40 90 84 Z"),
    d("blue", "M4 82 Q16 76 28 82 Q40 88 52 82 Q64 76 76 82 Q88 88 96 82 L96 94 L4 94 Z"),
  ],
  // A mountain: a peak of rock under snow before a lower one, as the tent is a plain triangle.
  mountain: [
    d("brown", "M44 90 L72 40 L98 90 Z"),
    d("grey", "M2 90 L42 12 L82 90 Z"),
    d("white", "M42 12 L56 39 L49 35 L42 44 L35 35 L28 39 Z"),
    r("green", 2, 86, 96, 8, 4),
  ],
  // A long fruit that hangs from a cap of green points, as the pear has a stalk and a leaf.
  aubergine: [
    b("green", 58, 20, 68, 6, 6),
    d("purple", "M56 24 Q80 34 82 62 Q82 94 52 94 Q22 94 22 66 Q22 44 44 32 Z"),
    d("green", "M40 34 Q46 18 60 18 Q72 22 72 38 L64 32 L60 46 L54 32 L44 42 Z"),
    e("shine", 38, 68, 5, 12),
  ],
  // Florets on a thick stalk that forks, the whole stalk paler than the florets by a shine laid
  // over it once: no trunk of a tree.
  broccoli: [
    ...(["green", "shine"] as const).map((p) =>
      d(p, "M42 94 L41 79 L22 60 L31 52 L50 71 L69 52 L78 60 L59 79 L58 94 Z"),
    ),
    c("green", 28, 46, 17),
    c("green", 72, 46, 17),
    c("green", 50, 30, 20),
    c("green", 40, 52, 13),
    c("green", 60, 52, 13),
    e("shine", 44, 22, 7, 4),
    e("shine", 22, 40, 5, 3),
    e("shine", 68, 38, 5, 3),
  ],
  // An ear of corn upright in its husk, the grains in rows.
  corn: [
    e("yellow", 50, 42, 19, 37),
    ...[16, 27, 38, 49, 60].flatMap((y) => [41, 50, 59].map((x) => c("orange", x, y, 3))),
    d("green", "M50 96 Q16 88 20 40 Q36 62 50 96 Z"),
    d("green", "M50 96 Q84 88 80 40 Q64 62 50 96 Z"),
    r("green", 45, 86, 10, 11, 3),
  ],
  // A bulb of cloves under a narrow neck, as the onion is one smooth bulb with green shoots.
  garlic: [
    b("tan", 43, 88, 40, 96, 2),
    b("tan", 50, 88, 50, 97, 2),
    b("tan", 57, 88, 60, 96, 2),
    d(
      "white",
      "M44 8 L56 8 Q54 26 64 34 Q90 48 88 68 Q86 88 66 90 Q58 92 50 88 Q42 92 34 90 Q14 88 12 68 Q10 48 36 34 Q46 26 44 8 Z",
    ),
    d("grey", "M49 30 Q32 56 41 89 L44 89 Q37 56 51 30 Z"),
    d("grey", "M51 30 Q68 56 59 89 L56 89 Q63 56 49 30 Z"),
    r("tan", 43, 5, 14, 5, 2),
  ],
  mushroom: [
    d("skin", "M40 50 Q40 78 32 88 Q50 97 68 88 Q60 78 60 50 Z"),
    d("brown", "M6 56 Q8 12 50 12 Q92 12 94 56 Q72 62 50 62 Q28 62 6 56 Z"),
    e("tan", 32, 32, 8, 6),
    e("tan", 58, 24, 6, 4),
    e("tan", 72, 42, 7, 5),
  ],
  // A bell pepper: square shoulders, three lobes below and a bent stalk, as the tomato is round
  // under a star of leaves.
  pepper: [
    d("green", "M45 28 Q44 12 58 6 L63 13 Q54 18 55 28 Z"),
    d(
      "red",
      "M50 24 Q60 18 72 22 Q90 30 86 56 Q84 80 72 90 Q62 96 56 88 Q50 94 44 88 Q38 96 28 90 Q16 80 14 56 Q10 30 28 22 Q40 18 50 24 Z",
    ),
    d("orange", "M40 24 Q33 56 43 89 L46 89 Q38 56 43 24 Z"),
    d("orange", "M60 24 Q67 56 57 89 L54 89 Q62 56 57 24 Z"),
    e("shine", 26, 48, 4, 13),
  ],
  // A slice of a loaf, the crumb within its crust, as the croissant is a crescent.
  bread: [
    d(
      "brown",
      "M10 40 Q10 16 34 16 L66 16 Q90 16 90 40 Q90 52 82 56 L82 86 Q82 92 76 92 L24 92 Q18 92 18 86 L18 56 Q10 52 10 40 Z",
    ),
    d(
      "skin",
      "M18 40 Q18 24 34 24 L66 24 Q82 24 82 40 Q82 48 74 52 L74 84 L26 84 L26 52 Q18 48 18 40 Z",
    ),
    c("tan", 38, 42, 3.5),
    c("tan", 60, 36, 2.5),
    c("tan", 56, 58, 3.5),
    c("tan", 40, 70, 2.5),
  ],
  // A clover of four leaves, as the topic's tasks name it, each a heart with a vein.
  clover: [
    d("green", "M48 44 Q56 70 44 95 L51 96 Q63 70 54 44 Z"),
    ...[45, 135, 225, 315].map((a) => d("green", heart(50, 42, a))),
    ...[45, 135, 225, 315].map((a) => b("shine", ...at(50, 42, 6, a), ...at(50, 42, 22, a), 2.5)),
  ],
  // A cactus of the desert, a trunk with two arms that turn up and a flower on its top.
  cactus: [
    r("green", 12, 30, 13, 34, 6.5),
    r("green", 12, 52, 30, 13, 6.5),
    r("green", 75, 40, 13, 34, 6.5),
    r("green", 58, 62, 30, 13, 6.5),
    r("green", 37, 14, 26, 82, 13),
    b("shine", 50, 26, 50, 90, 3),
    b("shine", 18.5, 36, 18.5, 54, 2.5),
    b("shine", 81.5, 46, 81.5, 64, 2.5),
    c("pink", 50, 13, 8),
    c("yellow", 50, 13, 3),
  ],
  penguin: [
    e("orange", 38, 92, 11, 4.5),
    e("orange", 62, 92, 11, 4.5),
    d(
      "dark",
      "M50 7 Q72 7 72 29 Q72 37 68 42 Q92 60 88 80 Q82 75 76 68 Q74 92 50 92 Q26 92 24 68 Q18 75 12 80 Q8 60 32 42 Q28 37 28 29 Q28 7 50 7 Z",
    ),
    e("white", 50, 64, 18, 26),
    e("white", 42, 28, 8, 9),
    e("white", 58, 28, 8, 9),
    ...eyes(50, 28, 8, 2.5),
    d("orange", "M43 35 L57 35 L50 45 Z"),
  ],
  // A snail: a coiled shell on a foot, the head up at the left with an eye on each horn.
  snail: [
    b("tan", 15, 50, 9, 31, 3.5),
    b("tan", 24, 50, 27, 31, 3.5),
    c("dark", 9, 29, 3.5),
    c("dark", 27, 29, 3.5),
    d("tan", "M10 86 Q4 58 16 46 Q30 44 31 60 L36 80 Z"),
    d("tan", "M8 90 Q4 80 14 78 L82 76 Q94 78 97 90 Z"),
    c("brown", 60, 52, 29),
    o("orange", 60, 52, 24, 17),
    o("orange", 60, 52, 11, 5),
  ],
  // Three large berries, each with the crown of its flower, as the grapes are a bunch of many.
  blueberries: [
    d("green", "M52 26 Q60 6 82 8 Q76 28 54 30 Z"),
    ...(
      [
        [32, 46],
        [68, 52],
        [44, 74],
      ] as const
    ).flatMap(([x, y]) => [
      c("blue", x, y, 20),
      d("dark", polygon(x, y - 2, STAR)),
      e("shine", x - 10, y - 9, 4, 3),
    ]),
  ],
  // Two cherries on stalks that meet under a leaf.
  cherries: [
    d("brown", "M49 12 Q30 30 27 54 L31 55 Q34 33 52 15 Z"),
    d("brown", "M49 15 Q66 30 69 56 L73 55 Q70 27 52 12 Z"),
    d("green", "M50 14 Q62 2 84 8 Q72 24 50 14 Z"),
    c("red", 29, 72, 20),
    c("red", 71, 74, 20),
    e("shine", 21, 64, 4, 6),
    e("shine", 63, 66, 4, 6),
  ],
  // One cherry, which a part of a cake holds: a round fruit on a long stalk, as the apple is a
  // heart with a short one.
  cherry: [
    d("brown", "M47 40 Q48 20 66 6 L70 10 Q54 22 53 40 Z"),
    d("green", "M66 10 Q80 2 94 12 Q80 24 66 10 Z"),
    c("red", 50, 64, 28),
    e("shine", 38, 54, 5, 9),
  ],
  // A whole coconut: a rough ball with its three eyes and a tuft, as the kiwi is a slice.
  coconut: [
    d("tan", "M40 20 L44 6 L50 16 L57 5 L60 20 Z"),
    e("brown", 50, 56, 39, 37),
    b("tan", 22, 50, 30, 74, 2),
    b("tan", 72, 44, 78, 66, 2),
    b("tan", 44, 78, 60, 84, 2),
    c("dark", 40, 38, 4.5),
    c("dark", 58, 38, 4.5),
    c("dark", 49, 52, 4.5),
  ],
  grapes: [
    b("brown", 50, 26, 54, 6, 4),
    d("green", "M54 14 Q68 2 88 10 Q76 28 56 22 Z"),
    ...(
      [
        [23, 36],
        [41, 36],
        [59, 36],
        [77, 36],
        [32, 52],
        [50, 52],
        [68, 52],
        [41, 68],
        [59, 68],
        [50, 84],
      ] as const
    ).flatMap(([x, y]) => [c("purple", x, y, 10.5), c("shine", x - 3, y - 4, 2.5)]),
  ],
  // A hazelnut, which a part of a chocolate bar holds: a pale cap over a body that ends in a point.
  nut: [
    d("brown", "M50 95 Q20 78 14 50 Q12 22 50 18 Q88 22 86 50 Q80 78 50 95 Z"),
    d("tan", "M20 36 Q50 4 80 36 Q50 50 20 36 Z"),
    e("shine", 32, 60, 5, 12),
  ],
  // A round biscuit with a wavy edge and chips, as the doughnut is a ring.
  biscuit: [
    ...[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((a) =>
      c("tan", ...at(50, 50, 33, a), 9),
    ),
    c("tan", 50, 50, 34),
    c("brown", 36, 36, 5),
    c("brown", 60, 32, 4),
    c("brown", 68, 54, 5),
    c("brown", 44, 58, 4),
    c("brown", 56, 72, 4.5),
    c("brown", 30, 62, 3.5),
  ],
  // A wedge of cheese with its holes, its top face paler by a shine.
  cheese: [
    d("yellow", "M8 54 L72 20 L92 54 L92 84 L8 84 Z"),
    d("shine", "M8 54 L72 20 L92 54 Z"),
    c("orange", 28, 68, 7),
    c("orange", 56, 72, 5),
    c("orange", 78, 66, 6),
    e("orange", 64, 42, 6, 4),
  ],
  // A jar of honey under its lid, a cell of the comb on its label.
  honey: [
    d(
      "orange",
      "M22 36 Q22 28 30 28 L70 28 Q78 28 78 36 L82 78 Q82 92 68 92 L32 92 Q18 92 18 78 Z",
    ),
    r("brown", 24, 12, 52, 16, 4),
    r("white", 30, 46, 40, 30, 5),
    d("yellow", polygon(50, 61, HEXAGON)),
    e("shine", 76, 60, 2.5, 14),
  ],
  // A bottle of milk under its cap, as the box of juice has a straw.
  milk: [
    d(
      "white",
      "M40 20 L60 20 L60 34 Q76 42 76 58 L76 88 Q76 94 70 94 L30 94 Q24 94 24 88 L24 58 Q24 42 40 34 Z",
    ),
    r("blue", 37, 8, 26, 13, 3),
    r("blue", 24, 58, 52, 20),
    c("white", 50, 68, 6),
  ],
  // A slice of pizza, its point down under the crust, as the cheese lies on its side.
  pizza: [
    d("yellow", "M12 30 Q50 18 88 30 L50 95 Z"),
    d("tan", "M8 28 Q50 4 92 28 L88 38 Q50 20 12 38 Z"),
    c("red", 38, 42, 7),
    c("red", 60, 46, 7),
    c("red", 50, 66, 6),
    c("green", 50, 34, 3),
    c("green", 44, 54, 3),
  ],
  // A cloud of one outline, so that the edge a white figure has runs round it once.
  cloud: [
    d(
      "white",
      "M24 78 Q6 78 6 62 Q6 48 20 46 Q20 24 40 24 Q54 24 60 36 Q66 30 74 32 Q88 34 88 50 Q96 54 94 66 Q92 78 78 78 Z",
    ),
    d("glass", "M26 72 Q14 72 13 62 Q22 68 40 68 L76 68 Q86 68 89 60 Q90 72 78 72 Z"),
  ],
  // A fir of three tiers on a short trunk, as the tree is a round crown.
  "fir-tree": [
    r("brown", 43, 78, 14, 18, 2),
    d("green", "M50 4 L70 30 L60 30 L78 54 L66 54 L88 80 L12 80 L34 54 L22 54 L40 30 L30 30 Z"),
    b("shine", 50, 12, 38, 28, 3),
    b("shine", 46, 34, 30, 52, 3),
    b("shine", 42, 58, 22, 77, 3),
  ],
  rainbow: (["red", "orange", "yellow", "green", "blue", "purple"] as const).map((p, i) =>
    d(p, arch(50, 78, 46 - i * 6, 40 - i * 6)),
  ),
  snowflake: [
    ...[0, 60, 120].map((a) => b("blue", ...at(50, 50, 44, a), ...at(50, 50, 44, a + 180), 5)),
    ...[0, 60, 120, 180, 240, 300].flatMap((a) =>
      [-22, 22].map((turn) => b("blue", ...at(50, 50, 24, a), ...at(50, 50, 38, a + turn), 4)),
    ),
    c("glass", 50, 50, 6),
  ],
  // A disc with eight rays and no stem, as the sunflower stands on one.
  sun: [
    ...[0, 45, 90, 135, 180, 225, 270, 315].map((a) =>
      d(
        "orange",
        polygon(50, 50, [
          [28, a - 13],
          [47, a],
          [28, a + 13],
        ]),
      ),
    ),
    c("yellow", 50, 50, 27),
    e("shine", 40, 40, 7, 5),
  ],
  // A dog's face: ears that hang, a patch over one eye and a tongue, as the fox's stand.
  dog: [
    e("tan", 50, 50, 30, 32),
    d("brown", "M26 22 Q6 26 7 56 Q9 76 22 72 Q30 52 36 26 Z"),
    d("brown", "M74 22 Q94 26 93 56 Q91 76 78 72 Q70 52 64 26 Z"),
    e("brown", 62, 43, 9, 10),
    d("red", "M44 74 L56 74 Q57 90 50 90 Q43 90 44 74 Z"),
    e("white", 50, 66, 17, 13),
    e("dark", 50, 59, 6.5, 4.5),
    ...eyes(50, 43, 12, 3.5),
  ],
  // A dolphin leaping: an arched body with a beak, a fin on its back and a tail of two flukes.
  dolphin: [
    d("blue", "M84 54 L98 60 L90 68 L88 84 L78 66 Z"),
    d("blue", "M48 26 Q58 6 72 8 Q66 20 68 34 Z"),
    d(
      "blue",
      "M4 64 L18 54 Q24 30 52 24 Q78 24 88 56 L80 64 Q70 46 52 48 Q38 52 30 66 Q16 72 4 64 Z",
    ),
    d("blue", "M40 52 Q38 70 50 76 Q48 62 52 50 Z"),
    d("white", "M8 64 L20 58 Q32 56 40 52 Q34 60 30 66 Q18 70 8 64 Z"),
    c("dark", 27, 48, 2.5),
  ],
  // An octopus: a round head over its eight arms, which a child counts.
  octopus: [
    ...(
      [
        [28, 54, 8, 68],
        [33, 60, 17, 85],
        [40, 63, 31, 93],
        [47, 64, 44, 95],
        [53, 64, 56, 95],
        [60, 63, 69, 93],
        [67, 60, 83, 85],
        [72, 54, 92, 68],
      ] as const
    ).flatMap(([x1, y1, x2, y2]) => [b("purple", x1, y1, x2, y2, 7), c("purple", x2, y2, 3.5)]),
    e("purple", 50, 40, 31, 29),
    c("white", 39, 42, 8),
    c("white", 61, 42, 8),
    ...eyes(50, 43, 11, 3.5),
    d("dark", "M43 56 Q50 62 57 56 L57 58 Q50 65 43 58 Z"),
    e("shine", 36, 22, 7, 4),
  ],
  // A whale: a great head, a pale belly, a tail up behind and a spout over it.
  whale: [
    d("glass", "M34 32 Q34 16 20 8 Q30 20 29 32 Z"),
    d("glass", "M36 32 Q36 16 50 8 Q40 20 41 32 Z"),
    d("blue", "M86 48 Q70 38 68 22 Q82 24 87 38 Q90 24 97 22 Q99 38 90 48 Z"),
    d(
      "blue",
      "M5 60 Q5 34 38 34 Q62 34 74 54 Q80 56 84 44 L92 46 Q90 66 74 78 Q60 88 40 88 Q5 88 5 60 Z",
    ),
    d("white", "M7 68 Q30 78 62 74 Q54 88 40 88 Q12 88 7 68 Z"),
    c("dark", 24, 56, 3),
  ],
  gloves: [...glove(14, false), ...glove(52, true)],
  socks: [...sock(8), ...sock(54)],
  // A lion's face in its mane, as the tiger has stripes and the sunflower a stem.
  lion: [
    ...[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((a) =>
      c("brown", ...at(50, 52, 30, a), 13),
    ),
    c("tan", 28, 30, 8),
    c("tan", 72, 30, 8),
    c("tan", 50, 54, 26),
    e("skin", 50, 66, 12, 9),
    d("dark", "M44 58 L56 58 L50 65 Z"),
    ...eyes(50, 47, 10, 3),
  ],
  // A bucket with its handle down across its front, as the basket's stands over it.
  bucket: [
    d("blue", "M14 34 L86 34 L76 90 Q50 96 24 90 Z"),
    e("blue", 50, 34, 36, 9),
    e("glass", 50, 34, 31, 6),
    d("grey", "M17 42 Q50 88 83 42 L79 42 Q50 80 21 42 Z"),
    c("grey", 19, 43, 3.5),
    c("grey", 81, 43, 3.5),
    e("shine", 30, 62, 3, 14),
  ],
  // A candle alight in a dish with a ring to hold it by.
  candle: [
    o("grey", 82, 80, 9, 5),
    e("grey", 46, 86, 32, 7),
    r("red", 36, 36, 20, 48, 3),
    b("dark", 46, 30, 46, 38, 2),
    d("orange", "M46 6 Q58 20 46 34 Q34 20 46 6 Z"),
    d("yellow", "M46 16 Q52 24 46 32 Q40 24 46 16 Z"),
    e("shine", 41, 58, 2.5, 14),
  ],
  crown: [
    d("yellow", "M10 80 L10 30 L30 54 L50 20 L70 54 L90 30 L90 80 Z"),
    c("yellow", 10, 28, 5.5),
    c("yellow", 50, 18, 5.5),
    c("yellow", 90, 28, 5.5),
    r("orange", 10, 70, 80, 14, 2),
    c("red", 50, 77, 4.5),
    c("blue", 28, 77, 3.5),
    c("blue", 72, 77, 3.5),
  ],
  // A lantern: a flame behind glass between a roof with a ring and a foot.
  lantern: [
    o("dark", 50, 13, 9, 5),
    r("glass", 30, 34, 40, 46, 2),
    d("orange", "M50 42 Q62 58 50 74 Q38 58 50 42 Z"),
    d("yellow", "M50 54 Q56 62 50 72 Q44 62 50 54 Z"),
    r("dark", 28, 34, 5, 46),
    r("dark", 67, 34, 5, 46),
    d("dark", "M26 36 L38 20 L62 20 L74 36 Z"),
    r("dark", 24, 78, 52, 13, 3),
  ],
  // A lorry: a box for its load behind a cab, as the bus is one long body of windows.
  lorry: [
    r("grey", 8, 62, 84, 10, 2),
    r("blue", 6, 24, 56, 42, 3),
    r("white", 6, 40, 56, 7),
    d("red", "M64 36 L80 36 Q84 36 86 40 L94 54 L94 68 L64 68 Z"),
    d("glass", "M69 41 L80 41 L87 54 L69 54 Z"),
    ...wheel(22, 76, 10),
    ...wheel(46, 76, 10),
    ...wheel(80, 76, 10),
  ],
  // A ladybird from above: red wing cases with spots, a dark head and six legs, as the bee is
  // striped under wings.
  ladybird: [
    ...(
      [
        [24, 46, 8, 38],
        [19, 60, 5, 60],
        [24, 74, 8, 84],
      ] as const
    ).flatMap(([x1, y1, x2, y2]) => [
      b("dark", x1, y1, x2, y2, 3),
      b("dark", 100 - x1, y1, 100 - x2, y2, 3),
    ]),
    b("dark", 44, 16, 38, 6, 2.5),
    b("dark", 56, 16, 62, 6, 2.5),
    c("dark", 50, 28, 16),
    e("red", 50, 60, 32, 30),
    b("dark", 50, 31, 50, 90, 3),
    c("dark", 36, 48, 6),
    c("dark", 64, 48, 6),
    c("dark", 31, 66, 5),
    c("dark", 69, 66, 5),
    c("dark", 40, 80, 4.5),
    c("dark", 60, 80, 4.5),
    c("white", 43, 21, 3.5),
    c("white", 57, 21, 3.5),
  ],
  // A palm alone: a bent trunk under its leaves with two nuts, as the island has sand and sea.
  "palm-tree": [
    d("brown", "M38 95 Q38 62 48 36 L58 38 Q52 64 56 95 Z"),
    d("green", "M52 38 Q30 14 6 26 Q30 26 46 44 Z"),
    d("green", "M52 38 Q74 12 96 24 Q74 26 58 44 Z"),
    d("green", "M52 40 Q24 40 12 62 Q32 48 54 48 Z"),
    d("green", "M54 40 Q80 40 90 60 Q72 48 52 48 Z"),
    d("green", "M48 40 Q42 14 56 4 Q58 22 58 42 Z"),
    c("brown", 46, 46, 5),
    c("brown", 56, 48, 5),
  ],
  // A piece of a jigsaw: a knob at its top and at its right, a socket at its foot and at its left.
  "puzzle-piece": [
    d(
      "purple",
      "M16 32 L34 32 A10 10 0 1 1 50 32 L68 32 L68 50 A10 10 0 1 1 68 66 L68 84 L50 84 A10 10 0 1 0 34 84 L16 84 L16 66 A10 10 0 1 0 16 50 Z",
    ),
    e("shine", 58, 42, 5, 3),
  ],
  // A tree of leaves: one round crown on a brown trunk, as the broccoli's stalk is green and forks.
  tree: [
    d("brown", "M42 95 L44 54 L56 54 L58 95 Z"),
    e("green", 50, 38, 38, 33),
    b("brown", 50, 70, 50, 52, 5),
    b("brown", 50, 60, 38, 48, 4),
    b("brown", 50, 56, 62, 44, 4),
    e("shine", 34, 24, 9, 5),
  ],
  // A snowman: three balls of snow, each over the one below, a hat, a carrot and arms of sticks.
  snowman: [
    b("brown", 36, 50, 12, 38, 3),
    b("brown", 64, 50, 88, 38, 3),
    c("white", 50, 76, 20),
    c("white", 50, 50, 15),
    c("white", 50, 28, 11),
    r("dark", 41, 5, 18, 13, 2),
    r("dark", 35, 16, 30, 4, 2),
    ...eyes(50, 26, 4, 1.8),
    d("orange", "M50 29 L63 32 L50 34 Z"),
    r("red", 39, 37, 22, 5, 2),
    c("dark", 50, 47, 2),
    c("dark", 50, 55, 2),
    c("dark", 50, 74, 2.5),
  ],
  // A crescent with two stars beside it, as the shape of a moon has its colour's mark and none.
  moon: [
    d("yellow", "M50.3 16.6 A36 36 0 1 0 77.4 65.4 A28 28 0 1 1 50.3 16.6 Z"),
    d("yellow", polygon(78, 26, SPARK)),
    d(
      "yellow",
      polygon(
        90,
        50,
        SPARK.map(([radius, a]) => [radius * 0.6, a] as const),
      ),
    ),
  ],
  glasses: [
    b("dark", 9, 46, 3, 34, 4),
    b("dark", 91, 46, 97, 34, 4),
    d("dark", "M43 50 Q50 40 57 50 L57 55 Q50 46 43 55 Z"),
    c("glass", 27, 56, 17),
    c("glass", 73, 56, 17),
    o("dark", 27, 56, 21, 16),
    o("dark", 73, 56, 21, 16),
    e("shine", 21, 50, 4, 6),
    e("shine", 67, 50, 4, 6),
  ],
  // A low shoe with laces on a pale sole, as the boot has a tall shaft.
  shoe: [
    d("red", "M10 38 L34 38 Q40 52 54 56 L80 62 Q92 66 92 78 L10 78 Z"),
    d("blue", "M10 38 L20 38 L20 78 L10 78 Z"),
    r("white", 8, 76, 86, 11, 5),
    b("white", 40, 52, 48, 44, 3),
    b("white", 49, 57, 57, 49, 3),
    b("white", 58, 61, 66, 53, 3),
  ],
  // A backpack from its front: a loop to hang it by, a pocket and a strap at each side.
  backpack: [
    o("dark", 50, 15, 11, 6),
    r("grey", 10, 42, 12, 40, 5),
    r("grey", 78, 42, 12, 40, 5),
    d("blue", "M20 42 Q20 16 50 16 Q80 16 80 42 L80 84 Q80 92 72 92 L28 92 Q20 92 20 84 Z"),
    r("yellow", 30, 56, 40, 26, 6),
    b("dark", 30, 44, 70, 44, 3),
    r("dark", 46, 62, 8, 6, 2),
  ],
  // A ring for a finger with a stone, as the key's ring has a bit.
  ring: [
    o("yellow", 50, 64, 30, 22),
    d("blue", "M36 26 L43 14 L57 14 L64 26 L50 44 Z"),
    d("shine", "M43 14 L57 14 L50 26 Z"),
  ],
  // A button of four holes, each a hole through it.
  button: [
    d(
      "pink",
      [disc(50, 50, 40), disc(40, 40, 5), disc(60, 40, 5), disc(40, 60, 5), disc(60, 60, 5)].join(
        " ",
      ),
    ),
    o("shine", 50, 50, 31, 27),
  ],
  // An aeroplane from its side, flying left: a row of windows, a wing each side and a tail.
  aeroplane: [
    d("grey", "M46 42 L60 16 L68 16 L62 42 Z"),
    d("blue", "M72 42 L88 14 L97 16 L90 50 Z"),
    d("white", "M4 52 Q8 40 30 38 L84 38 Q96 40 96 47 Q96 58 80 60 L28 60 Q8 62 4 52 Z"),
    d("glass", "M12 47 Q16 42 25 42 L25 48 Z"),
    ...[36, 46, 56, 66, 76].map((x) => c("glass", x, 47, 2.6)),
    d("grey", "M42 54 L64 88 L74 88 L62 54 Z"),
  ],
  // A log on its side: the rings of its cut end and the stub of a branch.
  log: [
    d("brown", "M62 36 L66 22 L76 22 L74 36 Z"),
    e("tan", 71, 22, 5, 2.5),
    d("brown", "M20 34 L82 34 Q93 34 93 52 Q93 70 82 70 L20 70 Z"),
    e("tan", 20, 52, 12, 18),
    e("brown", 20, 52, 7.5, 11.5),
    e("tan", 20, 52, 4.5, 7),
    b("tan", 42, 44, 60, 44, 2),
    b("tan", 54, 60, 78, 60, 2),
  ],
  // A star a page puts on a date: a gold star within an orange rim, as the shape of a star has its
  // colour's mark and none.
  star: [
    d("orange", polygon(50, 54, starCorners(5, 47, 20))),
    d("yellow", polygon(50, 54, starCorners(5, 38, 16))),
    e("shine", 42, 40, 4, 6),
  ],
  // An envelope from its back, its flap closed by a red seal.
  envelope: [
    r("white", 6, 22, 88, 58, 5),
    b("grey", 9, 77, 42, 54, 2.5),
    b("grey", 91, 77, 58, 54, 2.5),
    d("grey", "M6 24 L50 60 L94 24 L94 30 L50 66 L6 30 Z"),
    c("red", 50, 62, 8),
    c("shine", 47, 59, 2.5),
  ],
  // A horse chestnut: a glossy round body, a little point at its top and a pale patch at its base,
  // as the nut is pale at its top and ends in a point below.
  chestnut: [
    d(
      "brown",
      "M50 12 Q56 16 60 18 Q90 26 90 56 Q90 90 50 92 Q10 90 10 56 Q10 26 40 18 Q44 16 50 12 Z",
    ),
    d("tan", "M16 68 Q50 56 84 68 Q78 88 50 90 Q22 88 16 68 Z"),
    e("shine", 32, 38, 7, 12),
  ],
  // A flower as a child draws one: five round petals about a yellow middle on a stem with a leaf,
  // as the tulip is a cup, the rose a round head and the sunflower a ring of yellow.
  flower: [
    b("green", 50, 46, 50, 96, 5),
    d("green", "M50 84 Q66 62 88 68 Q76 90 50 86 Z"),
    ...[0, 72, 144, 216, 288].map((a) => c("pink", ...at(50, 32, 17, a), 13)),
    c("yellow", 50, 32, 10),
  ],
  // A saucer a cup stands on, seen from a little above: a white dish with a blue rim, its well in
  // the middle and its foot below.
  saucer: [
    r("white", 38, 72, 24, 12, 4),
    e("blue", 50, 60, 46, 20),
    e("white", 50, 58, 42, 16),
    e("grey", 50, 58, 20, 7),
    e("white", 50, 59, 17, 5.5),
  ],
  // A daisy: a ring of twelve narrow white petals about a small yellow middle on a stem with a leaf,
  // as the flower has five round pink petals and the sunflower yellow ones about a brown middle.
  daisy: [
    b("green", 50, 50, 50, 96, 5),
    d("green", "M50 82 Q34 62 14 70 Q26 90 50 86 Z"),
    ...[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((a) => {
      const [x0, y0] = at(50, 34, 7, a);
      const [x1, y1] = at(50, 34, 31, a);
      const [lx, ly] = at(50, 34, 20, a - 22);
      const [rx, ry] = at(50, 34, 20, a + 22);
      return d("white", `M${x0} ${y0} Q${lx} ${ly} ${x1} ${y1} Q${rx} ${ry} ${x0} ${y0} Z`);
    }),
    c("yellow", 50, 34, 9),
  ],
  // A medal on a ribbon of two colours: a gold disc with a star, as the trophy is a gold cup.
  medal: [
    d("red", "M28 4 L44 4 L58 46 L46 52 Z"),
    d("blue", "M72 4 L56 4 L42 46 L54 52 Z"),
    c("orange", 50, 66, 29),
    c("yellow", 50, 66, 23),
    d("orange", polygon(50, 67, starCorners(5, 14, 6))),
    e("shine", 40, 56, 4, 7),
  ],
  // A horseshoe magnet, its two poles grey at the top of a red bend.
  magnet: [
    d("red", "M12 22 L36 22 L36 54 A14 14 0 0 0 64 54 L64 22 L88 22 L88 54 A38 38 0 0 1 12 54 Z"),
    r("grey", 12, 6, 24, 18, 2),
    r("grey", 64, 6, 24, 18, 2),
    e("shine", 20, 62, 3, 9),
  ],
  // A die seen from a corner: five pips on its face, one on its top and two on its side, so that
  // it is no card of dots.
  die: [
    d("white", "M10 26 L26 10 L90 10 L74 26 Z"),
    d("grey", "M74 26 L90 10 L90 74 L74 90 Z"),
    r("white", 10, 26, 64, 64, 4),
    e("dark", 50, 18, 6, 3),
    e("dark", 79, 38, 2.5, 4.5),
    e("dark", 85, 62, 2.5, 4.5),
    ...[
      [24, 40],
      [60, 40],
      [42, 58],
      [24, 76],
      [60, 76],
    ].map(([x, y]) => c("dark", x as number, y as number, 6)),
  ],
  // A pair of scissors, open: two grey blades crossed at a pivot over two red rings to hold.
  scissors: [
    b("grey", 37, 60, 72, 8, 8),
    b("grey", 63, 60, 28, 8, 8),
    o("red", 30, 76, 15, 8),
    o("red", 70, 76, 15, 8),
    c("dark", 50, 40.6, 4),
  ],
  // An orange, whole, with the pores of its peel, a green calyx and one leaf: a peach has a seam and
  // two colours, a tomato a green star.
  orange: [
    d("green", "M52 20 Q62 2 84 10 Q74 26 52 20 Z"),
    c("orange", 50, 56, 38),
    ...[
      [68, 44],
      [74, 62],
      [58, 66],
      [38, 74],
      [60, 82],
      [46, 52],
    ].map(([x, y]) => c("tan", x as number, y as number, 2)),
    d("green", "M50 26 L42 18 L48 18 L50 10 L54 18 L60 20 Z"),
    e("shine", 32, 42, 5, 9),
  ],
  // A steam engine from its side, going left: a funnel with its smoke, a long boiler and a cab over
  // three wheels on a rail, as the tractor has one great wheel and the lorry a box for its load.
  train: [
    c("grey", 34, 9, 6),
    c("grey", 47, 7, 4.5),
    d("dark", "M16 20 L36 20 L32 28 L32 40 L20 40 L20 28 Z"),
    c("yellow", 47, 38, 8),
    r("red", 8, 38, 58, 28, 9),
    r("yellow", 38, 38, 5, 28),
    r("blue", 60, 22, 32, 46, 2),
    r("dark", 55, 15, 42, 8, 3),
    r("glass", 67, 29, 18, 16, 2),
    r("dark", 8, 64, 86, 8, 2),
    d("grey", "M8 70 L18 70 L18 88 L2 88 Z"),
    ...wheel(30, 78, 10),
    ...wheel(53, 78, 10),
    ...wheel(78, 78, 10),
    r("brown", 2, 89, 96, 5, 2),
  ],
  // A hockey stick, its shaft from the upper right to a taped blade on the ice, and the puck.
  "hockey-stick": [
    b("brown", 86, 9, 46, 76, 9),
    d(
      "dark",
      "M41 68 L52 73 L46 84 Q43 90 36 90 L10 90 Q5 90 5 85 L5 80 Q5 76 10 76 L34 76 Q37 76 38 74 Z",
    ),
    b("white", 20, 77, 20, 89, 4),
    b("white", 30, 77, 30, 89, 4),
    b("red", 86, 9, 78, 22.4, 9),
    r("dark", 62, 77, 32, 13, 5),
    e("grey", 78, 79, 14, 3.5),
  ],
  // A glass of water: a tall glass, wider at its top, filled under the rim, as the milk is a bottle
  // and the cup has a handle.
  water: [
    d("glass", "M18 8 L82 8 L73 88 Q72 94 66 94 L34 94 Q28 94 27 88 Z"),
    d("blue", "M23 30 L77 30 L70.5 84 Q70 88 66 88 L34 88 Q30 88 29.5 84 Z"),
    e("shine", 50, 30, 25, 4),
    d("shine", "M31 38 L38 38 L41 80 L36 80 Z"),
  ],
};
