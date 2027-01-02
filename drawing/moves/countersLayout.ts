// Where the panel of moves lays beads of three colours, in CSS pixels, from the scene and the width:
// a tray for each colour, its number over its beads, five in a line; under them, where the scene
// shows them, the three gaps and what is left over of each, a line of words over either. A tray
// keeps room for as many beads as its colour may ever have, so nothing moves as they are changed.
import { gaps } from "../../kinds/moves/counters.js";
import type { CountersScene } from "../../kinds/moves/scene.js";
import type { Box } from "../frame.js";

/** The sizes of the trays and of what stands under them, in CSS px. */
export interface CountersSizes {
  /** The room of a bead at most, the tray's edge round the beads and the room between two trays. */
  readonly pitch: number;
  readonly pad: number;
  readonly gap: number;
  /** The line of a tray's number and its type. */
  readonly number: number;
  readonly numberSize: number;
  /** A line of words and its type, and the room over it. */
  readonly words: number;
  readonly wordsSize: number;
  readonly above: number;
  /**
   * The height of a gap and the side of a bead in it; the height of a rest's box, one a tap writes
   * in and one that is only read, and its width.
   */
  readonly between: number;
  readonly mini: number;
  readonly rest: number;
  readonly restRead: number;
  readonly restWidth: number;
  /** The type of a gap and of a rest. */
  readonly size: number;
}

export interface LaidTray {
  readonly box: Box;
  readonly number: Box;
  /** The room of each bead it may have, from the upper left, line by line. */
  readonly beads: readonly Box[];
}

export interface LaidCounters {
  readonly mode: "counters";
  readonly trays: readonly LaidTray[];
  /** The line of words over the gaps, and a box for each; none where the scene shows none. */
  readonly gapsSaid: Box | null;
  readonly gaps: readonly Box[];
  readonly restsSaid: Box | null;
  readonly rests: readonly Box[];
}

/** How many beads stand in a line of a tray. */
export const IN_LINE = 5;

/** The most beads of one colour a scene may come to: all of them, but where none is ever changed. */
export function mostBeads({ counters, moves, ways }: CountersScene): number {
  const counts = counters.colors.map(({ count }) => count);
  const changes = moves.includes("change") || ways !== null;
  return changes ? counts.reduce((sum, n) => sum + n, 0) : Math.max(...counts);
}

/** The trays from a top in the middle of the width, and what stands under them. */
export function layCounters(
  scene: CountersScene,
  width: number,
  top: number,
  edge: number,
  s: CountersSizes,
): { laid: LaidCounters; bottom: number } {
  const count = scene.counters.colors.length;
  const room = width - 2 * edge - 2 - (count - 1) * s.gap - 2 * count * s.pad;
  const pitch = Math.min(s.pitch, room / (count * IN_LINE));
  const own = IN_LINE * pitch + 2 * s.pad;
  const left = (width - count * own - (count - 1) * s.gap) / 2;
  const most = mostBeads(scene);
  const height = s.number + Math.ceil(most / IN_LINE) * pitch + 2 * s.pad;
  const columns = scene.counters.colors.map((_, i) => left + i * (own + s.gap));
  const trays = columns.map(
    (x): LaidTray => ({
      box: { x, y: top, width: own, height },
      number: { x: x + s.pad, y: top + s.pad / 2, width: own - 2 * s.pad, height: s.number },
      beads: Array.from({ length: most }, (_, n) => ({
        x: x + s.pad + (n % IN_LINE) * pitch,
        y: top + s.pad + s.number + Math.floor(n / IN_LINE) * pitch,
        width: pitch,
        height: pitch,
      })),
    }),
  );
  let bottom = top + height;
  const said = (): Box => {
    const box = { x: edge, y: bottom + s.above, width: width - 2 * edge, height: s.words };
    bottom = box.y + s.words;
    return box;
  };
  const under = (wide: number, high: number): readonly Box[] => {
    const y = bottom + 2;
    bottom = y + high;
    return gaps.map((_, i) => ({
      x: (columns[i] as number) + (own - wide) / 2,
      y,
      width: wide,
      height: high,
    }));
  };
  const gapsSaid = scene.gaps ? said() : null;
  const between = scene.gaps ? under(own, s.between) : [];
  const restsSaid = scene.rests ? said() : null;
  const high = scene.moves.includes("rest") ? s.rest : s.restRead;
  const rests = scene.rests ? under(s.restWidth, high) : [];
  return {
    laid: { mode: "counters", trays, gapsSaid, gaps: between, restsSaid, rests },
    bottom,
  };
}
