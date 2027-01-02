// A row of cells and its frame on the panel of sums: what every frame comes to over it, the cells
// with their places under them, the frame a band round those it holds, the cell that has just left
// it and the one that has come in one colour; under them the numbers the frame holds added up, the
// two buttons that slide it, and the tray. A long row takes two lines on a phone, and the frame then
// goes on from one to the next. A ring is laid as one, the frame bent along it and its sum inside.
import type { Move } from "../../kinds/sums/kind.js";
import {
  cellHolds,
  cellPart,
  framed,
  frameMakes,
  slidOf,
  supposedRow,
  WINDOW,
  type WindowGoal,
  type WindowOptions,
} from "../../kinds/sums/window.js";
import { button, buttonRow, type Fitted, said } from "../cells/alonePicture.js";
import type { Box } from "../frame.js";
import { path, rect } from "../line/shapes.js";
import type { StagePart } from "../panel.js";
import {
  type AlonePicture,
  type NumberLook,
  type PictureRoom,
  type PictureTap,
  type PictureTarget,
  type PictureView,
  placeShown,
  trayAt,
  trayParts,
  trayShown,
  trayTargets,
} from "./alonePicture.js";
import { aloneWords } from "./aloneText.js";

const SIZES = {
  phone: {
    cell: 42,
    tall: 36,
    gap: 3,
    index: 14,
    line: 22,
    text: 14,
    type: 18,
    one: 10,
    ring: 176,
    band: 4,
  },
  ipad: {
    cell: 60,
    tall: 50,
    gap: 6,
    index: 20,
    line: 32,
    text: 20,
    type: 25,
    one: 12,
    ring: 240,
    band: 6,
  },
} as const;

/** A cell of the ring, a box a little lower than the row's. */
const RING_CELL = { phone: 32, ipad: 46 } as const;

interface Cells {
  readonly boxes: readonly Box[];
  /** Where a cell's place is written under it; none round a ring. */
  readonly indexes: readonly Box[];
  /** Where what the frame holds is written. */
  readonly reads: Box;
  readonly bottom: number;
  /** The band of the frame where it stands at a cell. */
  band(at: number): readonly Fitted[];
  /** Whether what the frame holds and what it makes take a line each. */
  readonly apart: boolean;
}

/** The cells in one line or two, each line's as wide as the widest line leaves them. */
function rowOf(options: WindowOptions, { width, on, margins }: PictureRoom, y: number): Cells {
  const z = SIZES[on];
  const count = options.cells.length;
  const lines = count > z.one ? 2 : 1;
  const inLine = Math.ceil(count / lines);
  const room = width - 2 * margins.edge;
  const wide = Math.min(z.cell, (room - (inLine - 1) * z.gap) / inLine);
  // Beside the frame lies the next cell, whose edge its band does not touch.
  const side = z.gap / 2;
  const pitch = z.tall + z.index + 2 * z.band;
  const left = (width - inLine * wide - (inLine - 1) * z.gap) / 2;
  const top = y + z.band;
  const boxes = options.cells.map(
    (_, i): Box => ({
      x: left + (i % inLine) * (wide + z.gap),
      y: top + Math.floor(i / inLine) * pitch,
      width: wide,
      height: z.tall,
    }),
  );
  const under = top + lines * pitch - z.band;
  return {
    boxes,
    indexes: boxes.map((box) => ({ ...box, y: box.y + z.tall + z.band, height: z.index })),
    reads: { x: margins.edge, y: under, width: room, height: z.line },
    bottom: under + z.line,
    apart: false,
    band: (at) => {
      const held = framed(options, at);
      return Array.from({ length: lines }, (_, line) =>
        held.filter((cell) => Math.floor((cell - 1) / inLine) === line),
      ).flatMap((cells): readonly Fitted[] => {
        const first = boxes[(cells[0] ?? 0) - 1];
        const last = boxes[(cells.at(-1) ?? 0) - 1];
        if (first === undefined || last === undefined) return [];
        return [
          rect(
            "pic-frame",
            first.x - side,
            first.y - z.band,
            last.x + last.width - first.x + 2 * side,
            first.height + 2 * z.band,
            9,
          ),
        ];
      });
    },
  };
}

/** The cells round a circle from its top, clockwise, the frame a band bent along it. */
function ringOf(options: WindowOptions, { width, on, margins }: PictureRoom, y: number): Cells {
  const z = SIZES[on];
  const size = RING_CELL[on];
  const count = options.cells.length;
  const radius = (z.ring - size) / 2 - z.band;
  const centre = { x: width / 2, y: y + z.ring / 2 };
  const turn = (2 * Math.PI) / count;
  const around = (angle: number, r: number): string =>
    `${(centre.x + r * Math.sin(angle)).toFixed(1)} ${(centre.y - r * Math.cos(angle)).toFixed(1)}`;
  const boxes = options.cells.map(
    (_, i): Box => ({
      x: centre.x + radius * Math.sin(i * turn) - size / 2,
      y: centre.y - radius * Math.cos(i * turn) - size / 2,
      width: size,
      height: size,
    }),
  );
  const inside = 2 * (radius - size / 2 - 2 * z.band);
  return {
    boxes,
    indexes: [],
    reads: {
      x: centre.x - inside / 2,
      y: centre.y - z.line,
      width: inside,
      height: 2 * z.line,
    },
    bottom: y + z.ring + margins.gap / 2,
    apart: true,
    band: (at) => {
      const half = size / 2 + z.band;
      const spread = Math.asin(Math.min(1, half / radius));
      const from = (at - 1) * turn - spread;
      const to = (at + options.frame - 2) * turn + spread;
      const large = to - from > Math.PI ? 1 : 0;
      const [out, within] = [radius + half, radius - half];
      return [
        path(
          "pic-frame",
          `M${around(from, out)} A${out} ${out} 0 ${large} 1 ${around(to, out)} L${around(to, within)} A${within} ${within} 0 ${large} 0 ${around(from, within)} Z`,
        ),
      ];
    },
  };
}

/** What the frame holds: in one line, or inside a ring in two, what it makes under the numbers. */
function readsLaid(
  { reads, apart }: Cells,
  type: number,
  text: string,
  look: string,
): readonly Fitted[] {
  const at = text.indexOf(" = ");
  if (!apart || at < 0) return [said(`pic-line${look}`, reads, type, text)];
  const half = { ...reads, height: reads.height / 2 };
  return [
    said(`pic-line${look}`, half, type, text.slice(0, at)),
    said(`pic-line${look}`, { ...half, y: half.y + half.height }, type, text.slice(at + 1)),
  ];
}

export function windowPicture(
  options: WindowOptions,
  goal: WindowGoal | null,
  at: PictureRoom,
): AlonePicture {
  const { width, on, margins: s } = at;
  const z = SIZES[on];
  const { cells, frame, each, total, ring, numbers } = options;
  const head: Box = { x: s.edge, y: s.top, width: width - 2 * s.edge, height: z.line };
  const second: Box = { ...head, y: head.y + z.line, height: total === null ? 0 : z.line };
  const from = second.y + second.height + 2;
  const laid = ring ? ringOf(options, at, from) : rowOf(options, at, from);
  const both = [aloneWords("en").window, aloneWords("ru").window];
  const row = buttonRow(
    [both.map((w) => w.back), both.map((w) => w.on)],
    width,
    laid.bottom + 4,
    on,
    s.edge,
  );
  const [back, forth] = row.boxes as readonly [Box, Box];
  const tray = trayAt(numbers, row.bottom + s.gap, at);
  const asked = goal?.asks === "cell" ? (goal.of as number) : null;

  /** Each cell's number, and how it came there. */
  const row_ = ({
    state,
    shows,
  }: PictureView): readonly {
    readonly number: number | undefined;
    readonly look: NumberLook | " given";
  }[] => {
    const now = slidOf(options, state.window ?? null);
    const supposed = now.supposed === null ? undefined : supposedRow(options, now.supposed);
    return cells.map((given, i) => {
      const shown = shows?.get(cellPart(i + 1));
      if (given !== null) return { number: given, look: " given" };
      if (shown !== undefined) return { number: shown, look: " shown" };
      if (supposed !== undefined) return { number: supposed[i], look: " supposed" };
      return { number: now.written[i], look: " laid" };
    });
  };
  const words = (view: PictureView) => aloneWords(view.lang).window;
  const says = (view: PictureView): string => {
    const w = words(view);
    if (each === null) return w.same(frame);
    return each.by === "sum" ? w.each(frame, each.makes) : w.product(frame, each.makes);
  };
  /** The numbers the frame holds, and what they come to once each is known. */
  const reads = (view: PictureView): { readonly text: string; readonly look: string } => {
    const now = slidOf(options, view.state.window ?? null);
    const all = row_(view);
    const held = framed(options, now.at).map((cell) => all[cell - 1]?.number);
    const made = frameMakes(options, held);
    const sign = each?.by === "product" ? " × " : " + ";
    const makes = made ?? each?.makes;
    const text = `${held.map((number) => number ?? "?").join(sign)}${makes === undefined ? "" : ` = ${makes}`}`;
    if (now.supposed === null || made === undefined || each === null) return { text, look: "" };
    return { text, look: made === each.makes ? " holds" : " breaks" };
  };
  const lastOf = (at: number): number => framed(options, at).at(-1) as number;
  /**
   * The cell the frame has just let go and the one it has just taken, by the way it came; on a
   * state no slide seen led to, as if it came along the row.
   */
  const swapped = (view: PictureView): readonly [number, number] | null => {
    const { at, supposed } = slidOf(options, view.state.window ?? null);
    if (supposed !== null) return null;
    const from = view.from === undefined ? at : slidOf(options, view.from.window ?? null).at;
    if (framed(options, from)[1] === at) return [from, lastOf(at)];
    if (framed(options, at)[1] === from) return [lastOf(from), at];
    return at === 1 ? null : [at - 1, lastOf(at)];
  };

  return {
    bottom: tray.box === null ? row.bottom : tray.bottom,

    shown(view) {
      const w = words(view);
      const now = slidOf(options, view.state.window ?? null);
      const { text, look } = reads(view);
      const pair = swapped(view);
      const last = cells.length - frame + 1;
      return [
        said("pic-line", head, z.text, says(view)),
        ...(total === null ? [] : [said("pic-line", second, z.text, w.total(total))]),
        ...laid.band(now.at),
        ...row_(view).flatMap(({ number, look: own }, i): readonly Fitted[] => {
          const box = laid.boxes[i] as Box;
          const open = number === undefined && asked === i + 1;
          const chosen = view.chosen === cellPart(i + 1);
          const swaps = pair?.includes(i + 1) === true;
          return [
            ...placeShown(box, z.type, open ? "?" : number, open ? " asked" : own, chosen),
            // A cell swapped is told by a bar along its foot, which covers no number.
            ...(swaps
              ? [rect("pic-swapped", box.x + 4, box.y + box.height - 6, box.width - 8, 4, 2)]
              : []),
          ];
        }),
        ...laid.indexes.map((box, i) => said("pic-index", box, z.text - 2, String(i + 1))),
        ...readsLaid(laid, z.text + 1, text, look),
        ...button(back, row.type, w.back, !ring && now.at === 1 ? "off" : ""),
        ...button(forth, row.type, w.on, !ring && now.at === last ? "off" : ""),
        ...trayShown(tray),
      ];
    },

    parts(view) {
      const all = aloneWords(view.lang);
      const w = all.window;
      const now = slidOf(options, view.state.window ?? null);
      const held = framed(options, now.at);
      const pair = swapped(view);
      const boxes = held.map((cell) => laid.boxes[cell - 1] as Box);
      const edge = (of: (b: Box) => number, best: (...all: number[]) => number): number =>
        best(...boxes.map(of));
      const [left, top] = [edge((b) => b.x, Math.min), edge((b) => b.y, Math.min)];
      return [
        ...row_(view).map(({ number, look }, i): StagePart => {
          const id = cellPart(i + 1);
          const shows =
            number === undefined
              ? all.empty
              : look === " supposed"
                ? all.supposed(number)
                : look === " given"
                  ? `${number}, ${all.given}`
                  : String(number);
          return {
            id,
            label: w.cell(i + 1),
            look: [
              shows,
              ...(pair?.[0] === i + 1 ? [w.left] : []),
              ...(pair?.[1] === i + 1 ? [w.came] : []),
              ...(view.chosen === id ? [all.chosen] : []),
            ].join(", "),
            box: laid.boxes[i] as Box,
          };
        }),
        {
          id: "frame",
          label: w.frame,
          look: `${w.holds(held.join(", "))}: ${reads(view).text}`,
          box: {
            x: left,
            y: top,
            width: edge((b) => b.x + b.width, Math.max) - left,
            height: edge((b) => b.y + b.height, Math.max) - top,
          },
        },
        ...(each === null ? [] : [{ id: "sum", label: says(view), look: "", box: head }]),
        ...(total === null ? [] : [{ id: "total", label: w.total(total), look: "", box: second }]),
        { id: "back", label: w.back, look: "", box: back },
        { id: "on", label: w.on, look: "", box: forth },
        ...trayParts(tray, all),
      ];
    },

    targets(view) {
      const now = slidOf(options, view.state.window ?? null);
      const cellOf = (id: string): number => Number(id.slice("cell-".length));
      const chosen = view.chosen === undefined ? undefined : cellOf(view.chosen);
      const numberAt = (cell: number): number | undefined => cellHolds(options, now, cell);
      const take = (cell: number): PictureTap => ({ plays: { [WINDOW]: { take: cell } } });
      const tapped = (cell: number): PictureTap => {
        const written = now.written[cell - 1] !== undefined;
        if (chosen === cell && written) return take(cell);
        // A number chosen goes to an empty cell; a cell that holds one is chosen in its place.
        if (chosen !== undefined && chosen !== cell && numberAt(chosen) !== undefined) {
          if (numberAt(cell) === undefined) {
            return { plays: { [WINDOW]: { carry: { from: chosen, to: cell } } } };
          }
        }
        return numberAt(cell) === undefined && tray.box === null
          ? { refused: "number-first" }
          : { chooses: cellPart(cell) };
      };
      const put = (place: string, number: number): PictureTap => {
        const cell = cellOf(place);
        return now.written[cell - 1] === number
          ? take(cell)
          : { plays: { [WINDOW]: { write: { cell, number } } } };
      };
      return [
        ...cells.map(
          (_, i): PictureTarget => ({
            id: cellPart(i + 1),
            box: laid.boxes[i] as Box,
            tap: tapped(i + 1),
          }),
        ),
        { id: "back", box: back, tap: { plays: { [WINDOW]: { slide: "back" } } } },
        { id: "on", box: forth, tap: { plays: { [WINDOW]: { slide: "on" } } } },
        ...trayTargets(tray, view.chosen, put),
      ];
    },
  };
}

/** The parts a tap makes a move of a window on, in turn. */
export function windowMoveParts(move: Move): readonly string[] {
  const held = (move as { window?: Readonly<Record<string, unknown>> }).window ?? {};
  if (typeof held.slide === "string") return [held.slide];
  if (typeof held.take === "number") return [cellPart(held.take), cellPart(held.take)];
  const put = (held.carry ?? held.write) as Readonly<Record<string, number>> | undefined;
  if (put === undefined) return [];
  return put.from === undefined
    ? [cellPart(put.cell as number), `box-${put.number}`]
    : [cellPart(put.from), cellPart(put.to as number)];
}
