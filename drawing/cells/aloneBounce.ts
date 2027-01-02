// A table with a pocket in each corner on the flat panel of cells, and a ball that runs over its
// squares from a corner and bounces off the sides. Where the scene lets the table be mirrored, the
// panel keeps from the start the square room of the whole straight way: the table stands in its
// middle, large, and as it is mirrored it shrinks into the room's corner, where the sheets lie side
// by side, each the mirror of its neighbour. The table's upper side and its right one are drawn bold,
// each in its own colour, on every sheet, so that the corner the straight way ends in can be read off.
import {
  BOUNCE,
  type Bounce,
  type BounceOptions,
  bounceOf,
  type Corner,
  corners,
  courseOf,
  crossed,
  isLeft,
  isUpper,
} from "../../kinds/cells/bounce.js";
import type { State } from "../../kinds/cells/sheet.js";
import type { Device } from "../cards/picture.js";
import { type Box, boxAround, type Point } from "../frame.js";
import { bar, circle, rect } from "../line/shapes.js";
import { eased, type StagePart } from "../panel.js";
import {
  type AlonePicture,
  button,
  buttonRow,
  type Fitted,
  type Margins,
  type PictureTarget,
  said,
} from "./alonePicture.js";
import { aloneWords, inEach } from "./aloneText.js";

/**
 * The sizes in CSS px: the side of the room of a straight way, the most a square's side is, the room
 * the pockets and the bold sides take round the table, and the line of count with its type.
 */
const SIZES = {
  phone: { room: 228, most: 80, round: 8, line: 22, type: 14 },
  ipad: { room: 330, most: 120, round: 10, line: 30, type: 18 },
} as const;

/** How long the ball runs to a side, and how long the table takes to be mirrored, in milliseconds. */
export const RUN_MS = 420;
export const MIRROR_MS = 900;

const still: Bounce = { legs: 0, straight: false };
const between = (a: number, b: number, share: number): number => a + (b - a) * share;
const within = (share: number): number => Math.min(1, Math.max(0, share));

export function bouncePicture(
  options: BounceOptions,
  width: number,
  on: Device,
  s: Margins,
): AlonePicture {
  const z = SIZES[on];
  const { rows, cols, from } = options;
  const course = courseOf(options);
  const last = course.stops.length;
  const free = width - 2 * Math.max(s.edge, z.round);
  // The square of the table as it lies alone, and as it lies among its sheets.
  const room = options.unfold === true ? Math.min(z.room, free) : free;
  const large = Math.min(z.most, room / cols, z.room / rows);
  const little = Math.min(large, room / course.squares);
  const tall = options.unfold === true ? room : large * rows;
  const wide = options.unfold === true ? room : large * cols;
  const field: Box = { x: (width - wide) / 2, y: s.top + 2, width: wide, height: tall };
  // The way goes away from its corner: to the right from the left one, up from the lower one.
  const [right, up] = [isLeft(from) ? 1 : -1, isUpper(from) ? 1 : -1];

  const line: Box = {
    x: s.edge,
    y: field.y + tall + s.gap / 2,
    width: width - 2 * s.edge,
    height: options.count === true ? z.line : 0,
  };
  const row = buttonRow(
    [
      inEach((w) => [w.bounce.run]),
      ...(options.unfold === true ? [inEach((w) => [w.bounce.unfold])] : []),
      inEach((w) => [w.bounce.back]),
    ],
    width,
    line.y + line.height + s.gap / 2,
    on,
    s.edge,
  );
  const [runButton, ...others] = row.boxes as readonly [Box, ...Box[]];
  const backButton = others.at(-1) as Box;
  const mirrorButton = options.unfold === true ? others[0] : undefined;
  const shownAt = (state: State): Bounce => bounceOf(options, state) ?? still;

  /** Where the picture stands: the side of a square and the start's corner, by how far it shrank. */
  function frameAt(shrunk: number) {
    const unit = between(large, little, shrunk);
    const corner = (wideAt: number, tallAt: number): Point => ({
      x: field.x + (right > 0 ? 0 : field.width) + right * wideAt,
      y: field.y + (up > 0 ? 0 : field.height) + up * tallAt,
    });
    const middled = corner((field.width - cols * large) / 2, (field.height - rows * large) / 2);
    const cornered = corner(0, 0);
    const x = between(middled.x, cornered.x, shrunk);
    const y = between(middled.y, cornered.y, shrunk);
    return {
      unit,
      place: (across: number, upward: number): Point => ({
        x: x + right * across * unit,
        y: y + up * upward * unit,
      }),
    };
  }
  type Frame = ReturnType<typeof frameAt>;

  /** How far from the start's side a way is after so many squares, as it bounces between two sides. */
  const bent = (squares: number, long: number): number => {
    const over = squares % (2 * long);
    return over > long ? 2 * long - over : over;
  };
  /** Where the ball is after so many squares, the way by so much straightened. */
  const ballAt = ({ place }: Frame, squares: number, straight: number): Point =>
    place(
      between(bent(squares, cols), squares, straight),
      between(bent(squares, rows), squares, straight),
    );

  /** A sheet: its squares, and on it the table's upper side and its right one, each bold. */
  function sheet(frame: Frame, across: number, upward: number): readonly Fitted[] {
    const { place, unit } = frame;
    const box = boxAround(
      [place(across * cols, upward * rows), place((across + 1) * cols, (upward + 1) * rows)],
      0,
    );
    const along = (look: string, a: Point, b: Point, thick: number): Fitted =>
      bar(look, a.x, a.y, b.x, b.y, thick);
    const hairs = [
      ...Array.from({ length: cols - 1 }, (_, i) => box.x + (i + 1) * unit).map((x) =>
        along("pic-paper", { x, y: box.y }, { x, y: box.y + box.height }, 1),
      ),
      ...Array.from({ length: rows - 1 }, (_, i) => box.y + (i + 1) * unit).map((y) =>
        along("pic-paper", { x: box.x, y }, { x: box.x + box.width, y }, 1),
      ),
    ];
    // Every other sheet lies mirrored, so its far side is the one the table has at the start.
    const far = (sheets: number, farOnTable: boolean): number =>
      sheets + ((sheets % 2 === 0) === farOnTable ? 1 : 0);
    const upper = far(upward, !isUpper(from)) * rows;
    const righter = far(across, isLeft(from)) * cols;
    const ends = [across * cols, (across + 1) * cols] as const;
    const heights = [upward * rows, (upward + 1) * rows] as const;
    return [
      rect("pic-face", box.x, box.y, box.width, box.height),
      ...hairs,
      along("pic-upper", place(ends[0], upper), place(ends[1], upper), 4),
      along("pic-right", place(righter, heights[0]), place(righter, heights[1]), 4),
      ...ends.flatMap((x) =>
        heights.map((y) => {
          const at = place(x, y);
          return circle("pic-pocket", at.x, at.y, Math.min(6, Math.max(3.5, unit * 0.16)));
        }),
      ),
    ];
  }

  /** The sheets the straight way passes over in so many sides, the table itself the first. */
  const passed = (legs: number): readonly (readonly [number, number])[] =>
    course.stops.slice(0, legs).map((_, leg) => {
      const middle = (crossed(course, leg) + crossed(course, leg + 1)) / 2;
      return [Math.floor(middle / cols), Math.floor(middle / rows)] as const;
    });

  /** A corner of the table where it lies alone. */
  const cornerAt = ({ place }: Frame, corner: Corner): Point =>
    place(isLeft(corner) === isLeft(from) ? 0 : cols, isUpper(corner) === isUpper(from) ? 0 : rows);

  const counted = ({ legs }: Bounce): readonly [number, number] => [
    legs === last ? last - 1 : legs,
    crossed(course, legs),
  ];

  function moving(was: Bounce, now: Bounce, run: number) {
    // The table shrinks first and the way straightens then; laid back, the other way about.
    const mirrored = between(was.straight ? 1 : 0, now.straight ? 1 : 0, run);
    return {
      frame: frameAt(within(2 * mirrored)),
      straight: within(2 * mirrored - 1),
      squares: between(crossed(course, was.legs), crossed(course, now.legs), run),
      legs: Math.max(was.legs, now.legs),
    };
  }

  return {
    bottom: row.bottom,

    shown(state, lang, before) {
      const w = aloneWords(lang).bounce;
      const now = shownAt(state);
      const was = before === undefined ? now : shownAt(before.state);
      const { frame, straight, squares, legs } = moving(
        was,
        now,
        before === undefined ? 1 : eased(before.share),
      );
      const stops = [0, ...course.stops.filter((stop) => stop < squares), squares];
      const way = stops.map((stop) => ballAt(frame, stop, straight));
      const ball = way.at(-1) as Point;
      const bold = Math.min(3, Math.max(2, frame.unit * 0.12));
      const ringed = now.suppose === undefined ? undefined : cornerAt(frame, now.suppose);
      const button_ = (b: Box, text: string, off: boolean): readonly Fitted[] =>
        button(b, row.type, text, off ? "off" : "");
      // A corner supposed is let go by the next tap, and the ball starts anew.
      const at = now.suppose === undefined ? now : still;
      return [
        ...(straight > 0 ? passed(legs) : [[0, 0] as const]).flatMap(([across, upward]) =>
          sheet(frame, across, upward),
        ),
        ...way
          .slice(1)
          .map((p, i) => bar("pic-way", (way[i] as Point).x, (way[i] as Point).y, p.x, p.y, bold)),
        ...way.slice(1, -1).map((p) => circle("pic-way", p.x, p.y, bold)),
        circle("pic-start", (way[0] as Point).x, (way[0] as Point).y, 6),
        ...(ringed === undefined ? [] : [circle("pic-supposed", ringed.x, ringed.y, 7)]),
        circle("pic-ball", ball.x, ball.y, Math.min(8, Math.max(5, frame.unit * 0.22))),
        ...(options.count === true
          ? [said("pic-line", line, z.type, w.counts(...counted(now)))]
          : []),
        ...button_(runButton, w.run, at.legs === last || at.straight),
        ...(mirrorButton === undefined
          ? []
          : button_(
              mirrorButton,
              w.unfold,
              at.legs === 0 || (at.legs === last && (at.straight || last === 1)),
            )),
        ...button_(backButton, w.back, at.legs === 0),
      ];
    },

    parts(state, lang) {
      const w = aloneWords(lang).bounce;
      const now = shownAt(state);
      const { frame, straight, squares } = moving(now, now, 1);
      const way = [0, ...course.stops.slice(0, now.legs)].map((stop) =>
        ballAt(frame, stop, straight),
      );
      const ball = ballAt(frame, squares, straight);
      const over = (p: Point): Box => boxAround([p], z.round);
      const ends = now.legs === last ? course.corner : undefined;
      return [
        {
          id: "ball",
          label: w.ball,
          look: options.count === true ? w.counts(...counted(now)) : "",
          box: over(ball),
        },
        { id: "way", label: w.way, look: now.straight ? w.straight : "", box: boxAround(way, 4) },
        ...corners.map(
          (corner): StagePart => ({
            id: corner,
            label: w.corners[corner],
            look: [
              ...(corner === from ? [w.start] : []),
              ...(corner === ends && !now.straight ? [w.ends] : []),
              ...(corner === now.suppose ? [w.supposed] : []),
            ].join(", "),
            // The corner of a straight way's end is the one on its last sheet.
            box: over(now.straight && corner === ends ? ball : cornerAt(frame, corner)),
          }),
        ),
        { id: "run", label: w.run, look: "", box: runButton },
        ...(mirrorButton === undefined
          ? []
          : [{ id: "unfold", label: w.unfold, look: "", box: mirrorButton }]),
        { id: "back", label: w.back, look: "", box: backButton },
      ];
    },

    targets: () => {
      const mirror: readonly PictureTarget[] =
        mirrorButton === undefined
          ? []
          : [{ id: "unfold", box: mirrorButton, plays: { [BOUNCE]: { unfold: "on" } } }];
      return [
        { id: "run", box: runButton, plays: { [BOUNCE]: { run: "on" } } },
        ...mirror,
        { id: "back", box: backButton, plays: { [BOUNCE]: { run: "back" } } },
      ];
    },
  };
}

/** How long the picture moves from one state to another: no time where an option lays it at once. */
export function bounceMotion(options: BounceOptions, before: State, after: State): number {
  const [was, now] = [bounceOf(options, before), bounceOf(options, after)];
  if (was === undefined || now === undefined) return 0;
  // A corner supposed is laid and let go at once: the ball starts from its corner, not the way back.
  if (was.suppose !== undefined || now.suppose !== undefined) return 0;
  if (was.straight !== now.straight) return MIRROR_MS;
  return Math.abs(was.legs - now.legs) === 1 ? RUN_MS : 0;
}

/** The part a move acts on: the ball, or the corner an option names. */
export function bounceMoveParts(move: Readonly<Record<string, unknown>>): readonly string[] {
  if (typeof move.suppose === "string") return [move.suppose];
  return move.run === undefined && move.unfold === undefined ? [] : ["ball"];
}
