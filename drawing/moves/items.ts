// What the panel of moves is laid of, the same for every mode, with no DOM: the figures, the
// pictures and the texts kept to a room, what a view adds over the state, and the figures every log
// shares — its title, its table and the arrow between what a move goes from and to.
import type { Stamp } from "../cells/flatThings.js";
import type { Box } from "../frame.js";
import { type Drawn, path, rect, words } from "../line/shapes.js";
import { chosenRing, type LaidPill, type StagePart } from "../panel.js";
import type { Numbered } from "./layout.js";
import type { LaidLog, LogSizes } from "./logLayout.js";
import type { Moment } from "./motion.js";
import type { Showing } from "./showings.js";
import type { Picks } from "./sides.js";
import type { Language } from "./text.js";

/** A text kept to a room, squeezed into it where its face lays it wider. */
export interface Roomed {
  readonly roomed: Drawn;
  readonly room: number;
}

/** What the panel lays, back to front: a figure, a picture in its box, or a text kept to a room. */
export type Item = Drawn | Stamp | Roomed;

/** What a part of a view shows, but for its ID. */
export type Told = Omit<StagePart, "id">;

/** What the panel shows besides the state: the parts hidden, a moment of a motion, a showing. */
export interface Over {
  readonly lang: Language;
  readonly hidden: ReadonlySet<string>;
  readonly moment?: Moment | undefined;
  readonly showing?: Showing | undefined;
  /** Those the learner's own moves took over a river or turned over. */
  readonly picks?: Picks | undefined;
  /** The parts chosen for the move to come. */
  readonly chosen?: readonly string[] | undefined;
}

export const roomed = (look: string, box: Box, size: number, text: string): Roomed => ({
  roomed: words(look, box.x + box.width / 2, box.y + box.height / 2, size, text),
  room: box.width,
});

/** The numbers of a riddle's row, the one chosen ringed. */
export const optionItems = (
  options: readonly LaidPill<Numbered>[],
  chosen: number | null,
): Item[] =>
  options.flatMap(({ option, box, size }) => [
    rect("option", box.x, box.y, box.width, box.height, box.height / 2),
    roomed("option-face", box, size, option.label),
    ...(option.number === chosen ? [chosenRing(box, box.height / 2)] : []),
  ]);

/** The button that makes a move, with its words. */
export const buttonItems = (box: Box, size: number, face: string): Item[] => [
  rect("button", box.x, box.y, box.width, box.height, box.height / 2),
  roomed("button-face", box, size, face),
];

/** The sign of a number not known yet, or hidden by a lesson's step. */
export const ASKED = "?";

/** A thin line across a box at a height. */
export const hair = (box: Box, y: number): Drawn => rect("rule", box.x, y - 0.5, box.width, 1, 0);

/** An arrow about a middle, to the right or, `back`, to the left. */
export function arrow(x: number, y: number, width: number, back = false): Drawn {
  const [half, head] = [width / 2 - 2, 4];
  const way = back ? -1 : 1;
  const tip = x + way * half;
  const barb = tip - way * head;
  return path(
    "sign-arrow",
    `M${x - way * half} ${y} L${tip} ${y} M${barb} ${y - head} L${tip} ${y} L${barb} ${y + head}`,
  );
}

/** The arrow of the gap, a head at each end; a bare point where the two are at one place. */
export function gapArrow(from: number, to: number, y: number, head: number): Drawn {
  if (to - from < 2 * head) return path("gap-line", `M${from} ${y - head} L${from} ${y + head}`);
  return path(
    "gap-line",
    `M${from} ${y} L${to} ${y} M${from + head} ${y - head} L${from} ${y} L${from + head} ${y + head} M${to - head} ${y - head} L${to} ${y} L${to - head} ${y + head}`,
  );
}

/** The title of a way's log, over its table. */
export const titleItems = (log: LaidLog, s: LogSizes): Item[] =>
  log.title.map(({ text, y }) =>
    roomed(
      "way-title",
      { x: log.box.x + 2, y: y - s.title / 2, width: log.box.width - 4, height: s.title },
      s.titleSize,
      text,
    ),
  );

/** The table of a log, the lines tinted by their looks under its hairlines. */
export function tableItems(log: LaidLog, tints: readonly (string | null)[]): Item[] {
  const { table } = log;
  return [
    rect("log", table.x, table.y, table.width, table.height, 8),
    ...log.rows.flatMap((box, slot) => {
      const look = tints[slot] ?? null;
      return look === null
        ? []
        : [rect(look, box.x + 1, box.y + 1, box.width - 2, box.height - 1, 4)];
    }),
    ...log.rows.map((box) => hair(table, box.y)),
  ];
}

/** The box of a line's own number. */
export const indexBox = (log: LaidLog, box: Box): Box => ({
  ...box,
  x: log.index.x - log.index.width / 2 + 1,
  width: log.index.width - 2,
});
