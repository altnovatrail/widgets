// Where the panel of moves lays a usual day and today, in CSS pixels, from the scene and the width:
// two roads one under the other on one scale, the home at their left and the school at their right;
// over each a line of words, over today's a line for the clock where they meet, and under it a line
// for how much sooner they were home and for the piece of road the car did not drive; then the two
// buttons that move the place, the undo and reset beside them. The room is the scene's alone, so
// only the car, the one on foot and the numbers beside them move.
import type { DaysScene } from "../../kinds/moves/scene.js";
import type { Box, Point } from "../frame.js";
import type { LaidPill } from "../panel.js";
import { type Foot, footUnder } from "./foot.js";
import type { Numbered } from "./layout.js";

/** The sizes of two days, in CSS px. */
export interface DaysSizes {
  readonly widest: number;
  /** A line of words and its type, and the type of the clock and of the numbers. */
  readonly line: number;
  readonly size: number;
  readonly numberSize: number;
  /** The pictures of the two ends, and of those on the road. */
  readonly end: number;
  readonly mover: number;
  /** The two lines of a road, there and back: how far apart they lie. */
  readonly lanes: number;
  /** The room between the two days, and over the buttons. */
  readonly between: number;
  readonly above: number;
}

/** A road of a day: where its way begins and ends, and the heights of its picture's floor. */
export interface LaidDay {
  readonly words: Box;
  /** The whole road with its two ends. */
  readonly box: Box;
  readonly home: Box;
  readonly school: Box;
  /** The height of the way there, over that of the way back. */
  readonly there: number;
  readonly back: number;
}

export interface LaidDays {
  readonly mode: "days";
  /** Where the car's way begins and ends, the same on both roads. */
  readonly from: number;
  readonly to: number;
  readonly usual: LaidDay;
  readonly today: LaidDay;
  /** The names of the two ends, where the scene gives them. */
  readonly ends: readonly Box[];
  /** The line of the clock; none where no time is told. */
  readonly clock: Box | null;
  /** The line of how much sooner they are home, and of the piece not driven. */
  readonly under: Box;
  /** The button that moves the place to the left, farther from the school, and that to the right. */
  readonly farther: Box | null;
  readonly nearer: Box | null;
  readonly undo: Point | null;
  readonly options: readonly LaidPill<Numbered>[];
}

/** The room between an end's picture and the way. */
const SHY = 4;

/** The two days from a top, and under them what `foot` lays. */
export function layDays(
  scene: DaysScene,
  width: number,
  top: number,
  edge: number,
  s: DaysSizes,
  foot: (y: number) => Foot,
): { laid: LaidDays; bottom: number } {
  const all = Math.min(width - 2 * edge, s.widest);
  const x = (width - all) / 2;
  const line = (y: number): Box => ({ x, y, width: all, height: s.line });
  const day = (words: number, y: number): LaidDay => {
    const floor = y + s.mover;
    const end = (at: number): Box => ({
      x: at,
      y: floor + s.lanes - s.end,
      width: s.end,
      height: s.end,
    });
    return {
      words: line(words),
      box: { x, y, width: all, height: s.mover + s.lanes + 4 },
      home: end(x),
      school: end(x + all - s.end),
      there: floor,
      back: floor + s.lanes,
    };
  };
  const usual = day(top, top + s.line);
  let bottom = usual.box.y + usual.box.height;
  const ends = scene.ends.map(
    (_, i): Box => ({ x: x + (i * all) / 2, y: bottom, width: all / 2, height: s.line }),
  );
  if (ends.length > 0) bottom += s.line;
  const words = bottom + s.between;
  const clock = scene.days.usual === null ? null : line(words + s.line);
  const today = day(words, words + s.line * (clock === null ? 1 : 2));
  const under = line(today.box.y + today.box.height);
  bottom = under.y + under.height;
  const { button: both, undo, options, bottom: end } = footUnder(bottom, s.above, foot);
  const half = both === null ? 0 : (both.width - SHY) / 2;
  return {
    laid: {
      mode: "days",
      from: x + s.end + SHY,
      to: x + all - s.end - SHY,
      usual,
      today,
      ends,
      clock,
      under,
      farther: both && { ...both, width: half },
      nearer: both && { ...both, x: both.x + both.width - half, width: half },
      undo,
      options,
    },
    bottom: end,
  };
}

/** Where on the road a place lies that is so many of the car's minutes from the home. */
export const roadAt = ({ from, to }: LaidDays, { way }: DaysScene["days"], minute: number) =>
  from + ((to - from) * minute) / way;
