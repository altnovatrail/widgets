// A board that hides a ship, or on which pots stand apart, on the flat panel of cells. A tap on a
// square marks it, a shot or a pot, or lays a box from it. The panel counts what lies there; pots
// that touch are joined in red, never refused, so that an option that sets too many is seen; and a
// ship that the shots still miss is drawn dashed, where the scene shows it, only once as many shots
// stand as are enough or an option supposes them: earlier it would play the search for the learner.

import { boardOfField, boxedOf, type Cells, survivor, touching } from "../../kinds/cells/boxes.js";
import { cellName, type State } from "../../kinds/cells/sheet.js";
import { SHOTS, type Shots, type ShotsOptions, shotsOf } from "../../kinds/cells/shots.js";
import type { Device } from "../cards/picture.js";
import { type Box, boxAround } from "../frame.js";
import { bar, circle, path, rect } from "../line/shapes.js";
import { type AlonePicture, type Fitted, type Margins, said } from "./alonePicture.js";
import { aloneWords } from "./aloneText.js";

/** The sizes in CSS px: the most a square's side is, and a line under the board with its type. */
const SIZES = {
  phone: { most: 46, line: 22, type: 14 },
  ipad: { most: 70, line: 30, type: 18 },
} as const;

/**
 * The outline of a ship, a little within the edges of its squares: a line of them, or three round a
 * corner, a block of four with a notch where the fourth is not its own.
 */
function outline(ship: Cells, cols: number, at: (cell: number) => Box, within: number): string {
  const all = boxAround(
    ship.flatMap((cell) => {
      const { x, y, width, height } = at(cell);
      return [
        { x: x + within, y: y + within },
        { x: x + width - within, y: y + height - within },
      ];
    }),
    0,
  );
  const [x0, x1, y0, y1] = [all.x, all.x + all.width, all.y, all.y + all.height];
  const places = ship.map((cell) => [Math.floor(cell / cols), cell % cols] as const);
  const bends = [0, 1].every((i) => new Set(places.map((place) => place[i])).size === 2);
  const [low, near] = [Math.min(...places.map(([r]) => r)), Math.min(...places.map(([, c]) => c))];
  const [dx, dy] = [(x0 + x1) / 2, (y0 + y1) / 2];
  // Round the block the way of the clock; the corner of the square left out steps in to the notch.
  const corners = [
    { row: 0, col: 0, x: x0, y: y0 },
    { row: 0, col: 1, x: x1, y: y0 },
    { row: 1, col: 1, x: x1, y: y1 },
    { row: 1, col: 0, x: x0, y: y1 },
  ].flatMap(({ row, col, x, y }, i) => {
    const own = places.some(([r, c]) => r === low + row && c === near + col);
    if (own || !bends) return [`${x} ${y}`];
    const [nx, ny] = [dx + (col === 0 ? within : -within), dy + (row === 0 ? within : -within)];
    const steps = [`${x} ${ny}`, `${nx} ${ny}`, `${nx} ${y}`];
    return i % 2 === 0 ? steps : steps.reverse();
  });
  return `M${corners.join("L")}Z`;
}

export function shotsPicture(
  options: ShotsOptions,
  width: number,
  on: Device,
  s: Margins,
): AlonePicture {
  const z = SIZES[on];
  const { rows, cols, tap } = options;
  const one = Math.min(z.most, Math.floor((width - 2 * s.edge) / cols));
  const left = Math.round((width - cols * one) / 2);
  const board = boardOfField(options);
  const cells = Array.from({ length: rows * cols }, (_, cell) => cell);
  const at = (cell: number): Box => ({
    x: left + (cell % cols) * one,
    y: s.top + Math.floor(cell / cols) * one,
    width: one,
    height: one,
  });
  const foot = s.top + rows * one;
  const line = (i: number): Box => ({
    x: s.edge,
    y: foot + s.gap / 2 + i * z.line,
    width: width - 2 * s.edge,
    height: z.line,
  });
  const middle = (cell: number) => {
    const b = at(cell);
    return { x: b.x + one / 2, y: b.y + one / 2 };
  };
  const shownAt = (state: State): Shots => shotsOf(options, state) ?? { marks: [], boxes: [] };
  const enough = options.fits === true ? (boxedOf(options)?.key ?? 0) : 0;

  /** The ship the shots miss, or none, once the panel may tell of it; undefined before. */
  const missed = ({ marks, supposed }: Shots): { readonly ship: Cells | undefined } | undefined =>
    options.fits === true && (supposed === true || marks.length >= enough)
      ? { ship: survivor(options, new Set(marks)) }
      : undefined;

  const box = (look: string, [first, ...more]: Cells): Fitted => {
    const [a, b] = [at(first as number), at(more.at(-1) ?? (first as number))];
    const [x, y] = [a.x + 3, a.y + 3];
    return rect(look, x, y, b.x + one - 3 - x, b.y + one - 3 - y, one / 5);
  };
  const shot = (cell: number): readonly Fitted[] => {
    const { x, y } = middle(cell);
    const r = one * 0.2;
    return [
      bar("pic-shot", x - r, y - r, x + r, y + r, one * 0.1),
      bar("pic-shot", x - r, y + r, x + r, y - r, one * 0.1),
    ];
  };

  return {
    bottom: line(options.fits === true ? 1 : 0).y + z.line,

    shown(state, lang) {
      const w = aloneWords(lang).shots;
      const now = shownAt(state);
      const close = options.apart === undefined ? [] : touching(options, now.marks);
      const tight = new Set(close.flat());
      const still = missed(now);
      return [
        ...cells.map((cell) => {
          const b = at(cell);
          return rect("pic-board", b.x, b.y, one, one);
        }),
        ...options.laid.map((cells) => box("pic-box given", cells)),
        ...now.boxes.map((cells) => box("pic-box", cells)),
        ...close.map(([a, b]) => {
          const [p, q] = [middle(a), middle(b)];
          return bar("pic-touch", p.x, p.y, q.x, q.y, one * 0.14);
        }),
        ...now.marks.flatMap((cell): readonly Fitted[] => {
          if (options.apart === undefined) return shot(cell);
          const { x, y } = middle(cell);
          return [circle(`pic-pot${tight.has(cell) ? " tight" : ""}`, x, y, one * 0.28)];
        }),
        ...(still?.ship === undefined
          ? []
          : [path("pic-ship", outline(still.ship, cols, at, one * 0.12))]),
        said(
          "pic-line",
          line(0),
          z.type,
          tap === "box"
            ? w.boxes(now.boxes.length)
            : w.marks(now.marks.length, options.apart !== undefined),
        ),
        ...(still === undefined
          ? []
          : [
              said(
                `pic-line${still.ship === undefined ? "" : " missed"}`,
                line(1),
                z.type,
                w.fits(still.ship !== undefined),
              ),
            ]),
      ];
    },

    parts(state, lang) {
      const w = aloneWords(lang).shots;
      const now = shownAt(state);
      const tight = new Set(options.apart === undefined ? [] : touching(options, now.marks).flat());
      const ship = missed(now)?.ship ?? [];
      const boxes = [...options.laid, ...now.boxes];
      return cells.map((cell) => {
        const [over] = boxes.filter((laid) => laid.includes(cell));
        return {
          id: cellName(board, cell),
          label: cellName(board, cell),
          look: [
            ...(now.marks.includes(cell) ? [w.marked(options.apart !== undefined)] : []),
            ...(tight.has(cell) ? [w.touches] : []),
            ...(over === undefined ? [] : [w.inBox(cellName(board, over[0] as number))]),
            ...(ship.includes(cell) ? [w.onShip] : []),
          ].join(", "),
          box: at(cell),
        };
      });
    },

    targets: () =>
      cells.map((cell) => {
        const id = cellName(board, cell);
        return { id, box: at(cell), plays: { [SHOTS]: { [tap]: id } } };
      }),
  };
}

/** The squares a move acts on. */
export const shotsMoveParts = (move: Readonly<Record<string, unknown>>): readonly string[] =>
  [move.mark, move.box, ...[move.suppose].flat()].filter(
    (id): id is string => typeof id === "string",
  );
