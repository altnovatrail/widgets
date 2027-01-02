// Where the tag «Hint» stands beside the parts a hint shows: on the edge of their outline or next to
// it, where it covers no words of the panel and as little as it can of the other parts. Nothing here
// names the DOM: what the panel has laid is measured, and the tag laid, by `hintTagDrawing.ts`.
import type { Box } from "./frame.js";
import type { Language } from "./line/text.js";

const WORDS: Readonly<Record<Language, string>> = { en: "Hint", ru: "Подсказка" };

/** What the tag says, in the text language. */
export const hintWord = (lang: Language): string => WORDS[lang];

/** What the panel holds, in the screen's pixels. */
export interface TagRoom {
  /** What the tag stays within. */
  readonly panel: Box;
  /** The boxes of the parts shown, the first named first. */
  readonly named: readonly Box[];
  /** The outline laid round each of them, in their order. */
  readonly shown: readonly Box[];
  /** The words the panel has written, which the tag covers only where it has no other place. */
  readonly words: readonly Box[];
  /** The boxes of the panel's parts, which it covers as little as it can. */
  readonly parts: readonly Box[];
}

/** A tag's place, and whether it covers no words there. */
export interface TagPlace {
  readonly box: Box;
  readonly free: boolean;
}

type Sides = Pick<Box, "width" | "height">;

/** The air kept round the words and within the panel's edge. */
const AIR = 1;
/** The air of an outline round a part that no mark is laid round. */
const ROUND = 3;
/** How far off the outline the tag sits: its line's half and a hair, past the host's rings on the part. */
const OFF = 1.5;
/**
 * The search further off: its step, how far from an outline a tag still reads as the outline's own,
 * and how far it goes, past which a tag names nothing.
 */
const SEARCH = Object.freeze({ step: 4, close: 24, reach: 64 });
/** The most of the tag, and of an outline, that the one may lie on the other: an edge's half and a little. */
const INWARDS = Object.freeze({ tag: 0.6, outline: 0.5 });

const shared = (a: Box, b: Box): number =>
  Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));

const covered = (box: Box, all: readonly Box[]): number =>
  all.reduce((sum, each) => sum + shared(box, each), 0);

const grown = (b: Box, by: number): Box => ({
  x: b.x - by,
  y: b.y - by,
  width: b.width + 2 * by,
  height: b.height + 2 * by,
});

const holds = (a: Box, b: Box): boolean =>
  a.x <= b.x && a.y <= b.y && a.x + a.width >= b.x + b.width && a.y + a.height >= b.y + b.height;

/** The gap between two boxes, 0 where they meet. */
const between = (a: Box, b: Box): number =>
  Math.hypot(
    Math.max(0, b.x - (a.x + a.width), a.x - (b.x + b.width)),
    Math.max(0, b.y - (a.y + a.height), a.y - (b.y + b.height)),
  );

/**
 * The outline laid round a part: the smallest mark that holds the part's box, as one round a run of
 * parts does; the box with an outline's air where no mark holds it, as on a canvas or where the mark
 * goes along the sides of a figure.
 */
export function outlineOf(part: Box, marks: readonly Box[]): Box {
  const [round] = marks
    .filter((mark) => holds(grown(mark, AIR), part))
    .sort((a, b) => a.width * a.height - b.width * b.height);
  return round ?? grown(part, ROUND);
}

/** The places along an outline at some heights: at its middle, its start and its end. */
const along = (of: Box, { width, height }: Sides, heights: readonly number[]): readonly Box[] =>
  heights.flatMap((y) =>
    [of.x + (of.width - width) / 2, of.x, of.x + of.width - width].map((x) => ({
      x,
      y,
      width,
      height,
    })),
  );

/** The places a tag sits at outside an outline: on its top, then under its foot. */
const sitting = (of: Box, size: Sides): readonly Box[] =>
  along(of, size, [of.y - size.height - OFF, of.y + of.height + OFF]);

/** The places astride an outline's edge: its top, then its foot. */
const astride = (of: Box, size: Sides): readonly Box[] =>
  along(of, size, [of.y - size.height / 2, of.y + of.height - size.height / 2]);

/** The places at an outline's sides: its end, then its start. */
const aside = (of: Box, { width, height }: Sides): readonly Box[] =>
  [of.x + of.width + OFF, of.x - width - OFF].map((x) => ({
    x,
    y: of.y + (of.height - height) / 2,
    width,
    height,
  }));

/** A span moved into a room, its middle at the room's where it is the longer. */
const into = (at: number, size: number, from: number, room: number): number =>
  size >= room ? from + (room - size) / 2 : Math.min(Math.max(at, from), from + room - size);

function within(box: Box, panel: Box): Box {
  const room = grown(panel, -AIR);
  return {
    ...box,
    x: into(box.x, box.width, room.x, room.width),
    y: into(box.y, box.height, room.y, room.height),
  };
}

interface Further {
  readonly box: Box;
  readonly far: number;
}

/** The places of a grid round an outline that the panel holds, the nearest first. */
function around(of: Box, { width, height }: Sides, panel: Box): readonly Further[] {
  const { step, reach } = SEARCH;
  const found: Further[] = [];
  for (let y = of.y - height - reach; y <= of.y + of.height + reach; y += step) {
    for (let x = of.x - width - reach; x <= of.x + of.width + reach; x += step) {
      const box = { x, y, width, height };
      const far = between(of, box);
      if (far <= reach && holds(panel, box)) found.push({ box, far });
    }
  }
  return found.sort((a, b) => a.far - b.far);
}

/** The first of some places that costs the least. */
function least(places: readonly Box[], cost: (box: Box) => number): Box | undefined {
  let found: { readonly box: Box; readonly cost: number } | undefined;
  for (const box of places) {
    const own = cost(box);
    if (found === undefined || own < found.cost) found = { box, cost: own };
  }
  return found?.box;
}

/**
 * The tag's place: the first by an outline that covers no words, no other part and no more of the
 * one shown than an edge has it, where it sits outside the outline before it stands astride its edge,
 * which the host's rings and the learner's pen run along; else the nearest such place close by; else
 * the one astride an edge that covers no words and the least of the other parts, as a tag half on a
 * neighbour says more than one far from what it names; else the nearest place clear of all further
 * off; else the one that covers no words and the least of the parts; and where the panel has none,
 * the one that covers the least of the words, told as not free. None where nothing shown is in
 * sight. `was` is where the tag stands by the same outlines: it stays there while it covers no
 * words, and does not jump as the learner acts elsewhere.
 */
export function tagPlace(
  size: Sides,
  { panel, named, shown: outlines, words, parts }: TagRoom,
  was?: Box,
): TagPlace | undefined {
  // A part the camera has left out of sight has no place for a tag.
  const shown = outlines.filter((each) => shared(each, panel) > 0);
  const [first] = shown;
  if (first === undefined) return undefined;
  const written = words.map((each) => grown(each, AIR));
  const clear = (box: Box) => covered(box, written) === 0;
  if (was !== undefined && clear(was)) return { box: was, free: true };
  // What holds a part shown, as a row its cells, lies under the tag wherever it stands, and what
  // lies within one is the part shown itself.
  const others = parts.filter(
    (part) =>
      !named.some((each) => holds(grown(part, AIR), each)) &&
      !shown.some((each) => holds(each, part)),
  );
  const outwards = (box: Box) =>
    shown.every(
      (each) =>
        shared(box, each) <=
        Math.min(
          size.width * size.height * INWARDS.tag,
          each.width * each.height * INWARDS.outline,
        ),
    );
  const open = (box: Box) => clear(box) && outwards(box) && covered(box, others) < 1;
  const placed = (by: (of: Box, size: Sides) => readonly Box[]) =>
    shown.flatMap((of) => by(of, size).map((box) => within(box, panel)));
  const edge = placed(astride);
  const near = [...placed(sitting), ...edge, ...placed(aside)];
  const far = around(first, size, panel);
  const further = far.map(({ box }) => box);
  const byParts = (box: Box) => covered(box, others);
  const free =
    near.find(open) ??
    far.find(({ box, far }) => far <= SEARCH.close && open(box))?.box ??
    least(
      edge.filter((box) => clear(box) && outwards(box)),
      byParts,
    ) ??
    further.find(open) ??
    least([...near, ...further].filter(clear), byParts);
  if (free !== undefined) return { box: free, free: true };
  const box = least(near, (each) => covered(each, written));
  return box === undefined ? undefined : { box, free: false };
}
