// Where words go on a picture of lines: a room that knows the lines, the marks and the words laid
// already, and the first of some places for the next words that is clear of them all, or, where none
// is, the place that lies over the least. Nothing here names the DOM.
import type { Box, Point } from "../frame.js";

/** The air kept between words and a line, and between two words, and the least of it. */
const AIR = 2.5;
export const TIGHT = 1;

const grown = ({ x, y, width, height }: Box, by: number): Box => ({
  x: x - by,
  y: y - by,
  width: width + 2 * by,
  height: height + 2 * by,
});

/** The box of a size round its middle. */
export const boxAt = (at: Point, size: Pick<Box, "width" | "height">): Box => ({
  x: at.x - size.width / 2,
  y: at.y - size.height / 2,
  ...size,
});

/** How much of a straight line lies in a box, in pixels. */
export function within(a: Point, b: Point, box: Box): number {
  // The line at t, from 0 to 1, is in the box between the last side it comes in by and the first it
  // goes out by.
  let [from, to] = [0, 1];
  for (const [start, step, low, high] of [
    [a.x, b.x - a.x, box.x, box.x + box.width],
    [a.y, b.y - a.y, box.y, box.y + box.height],
  ] as const) {
    if (step === 0) {
      if (start <= low || start >= high) return 0;
      continue;
    }
    const ends = [(low - start) / step, (high - start) / step];
    from = Math.max(from, Math.min(...ends));
    to = Math.min(to, Math.max(...ends));
  }
  return Math.max(0, to - from) * Math.hypot(b.x - a.x, b.y - a.y);
}

const shared = (a: Box, b: Box): number =>
  Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));

export class Clear {
  readonly #lines: (readonly [Point, Point])[] = [];
  readonly #boxes: Box[] = [];

  /** A path that words keep off, by its points. */
  line(points: readonly Point[]): void {
    for (const [i, b] of points.slice(1).entries()) this.#lines.push([points[i] as Point, b]);
  }

  /** A box that words keep off. */
  box(box: Box): void {
    this.#boxes.push(box);
  }

  /** How much of what is laid a box lies over: 0 where it is clear. */
  over(box: Box, air = AIR): number {
    const wide = grown(box, air);
    return (
      this.#lines.reduce((sum, [a, b]) => sum + within(a, b, wide), 0) +
      // Words on words are read as neither, so they weigh more than a line through them.
      this.#boxes.reduce((sum, one) => sum + shared(wide, one), 0) * 2
    );
  }

  /** Whether a straight line runs through a box that words keep off. */
  through(a: Point, b: Point): boolean {
    return this.#boxes.some((box) => within(a, b, box) > 0);
  }

  /** Whether a line runs across the way between two points. */
  cut(a: Point, b: Point): boolean {
    const side = (p: Point, q: Point, r: Point) =>
      Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x));
    return this.#lines.some(
      ([p, q]) => side(p, q, a) !== side(p, q, b) && side(a, b, p) !== side(a, b, q),
    );
  }

  /** The same room, to try words in that may be laid otherwise. */
  copy(): Clear {
    const room = new Clear();
    room.#lines.push(...this.#lines);
    room.#boxes.push(...this.#boxes);
    return room;
  }

  /** The first place clear of all, which the words take; undefined where none is. */
  find(places: Iterable<Point>, size: Pick<Box, "width" | "height">, air = AIR): Point | undefined {
    for (const at of places) {
      if (this.over(boxAt(at, size), air) > 0) continue;
      this.box(boxAt(at, size));
      return at;
    }
    return undefined;
  }

  /** The first place clear of all, or the one over the least, which the words then take. */
  take(places: Iterable<Point>, size: Pick<Box, "width" | "height">, air = AIR): Point | undefined {
    let best: { readonly at: Point; readonly over: number } | undefined;
    for (const at of places) {
      const over = this.over(boxAt(at, size), air);
      if (best === undefined || over < best.over) best = { at, over };
      if (over === 0) break;
    }
    if (best !== undefined) this.box(boxAt(best.at, size));
    return best?.at;
  }
}
