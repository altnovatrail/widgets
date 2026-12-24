// A square to fill on the flat panel of cells, worked out with no DOM: the row of options of things under the
// sheet, laid as the box of arrows is; each frame of a sum dashed round its run of cells, its sum on
// a pill in its top left corner over the things; and what a state lays — the things put on cells, the "?" in its
// cell, large while nothing lies there and small in its top right corner once a thing or the
// candidates do, and the candidates of one cell, ringed: the one thing left faded at a thing's side,
// or the things left small, up to three in a line, more in a square of rows. A thing put on a cell
// hides the candidates laid there, which its ring still marks; and what the tutor's showings lay in
// the cells the state leaves bare — the things a cell's lines leave it, small, and the filling the
// goal's derivation fixes, faded —, which hide the state's candidates in a cell as a thing put does.
// Nothing here moves a box.
import {
  candidatesOf,
  FILL,
  type FillOptions,
  filledOf,
  leftAt,
  linesOf,
  toFill,
} from "../../kinds/cells/fill.js";
import type { Scene } from "../../kinds/cells/kind.js";
import { boxPart as boxThingPart } from "../../kinds/cells/parts.js";
import type { Sheet, State } from "../../kinds/cells/sheet.js";
import { framePart } from "../../kinds/cells/square.js";
import type { CellThing } from "../../kinds/cells/things.js";
import type { Device } from "../cards/picture.js";
import type { Box } from "../frame.js";
import { type BoxLaid, boxHairs, boxLayout } from "../line/box.js";
import { type Drawn, rect, words } from "../line/shapes.js";
import type { StagePart } from "../panel.js";
import { cornerPill, pillFigures } from "./flatCount.js";
import { BOX_PART } from "./flatStrip.js";
import { cellThingFigures, inMiddle, type Stamp } from "./flatThings.js";
import { colorName, flatThingName, flatWords, type Language, text } from "./text.js";

/** The row of options of things, where the scene fills its cells; none where it does not. */
export const fillOf = (scene: Scene): FillOptions | undefined =>
  scene.operations.find(({ op }) => op.name === FILL)?.options as FillOptions | undefined;

export { boxThingPart };

/**
 * The side of a candidate laid small, in CSS px, on each device: of up to three in a line, and of
 * more, in a square of rows.
 */
export const CANDIDATE_SIZES: Readonly<
  Record<Device, { readonly few: number; readonly many: number }>
> = {
  phone: { few: 18, many: 14 },
  ipad: { few: 24, many: 18 },
};

/**
 * The room between two candidates laid small, and how far they keep from the cell's sides, inside
 * its ring, in CSS px.
 */
export const CANDIDATE_GAP = 2;
export const CANDIDATE_INSET = 7;
/** How far rows of them under a mark in the cell's corner keep from its foot, in CSS px. */
const CANDIDATE_FOOT = 4;

/** How far the ring of a cell's candidates stands in from its sides, and its corners' radius. */
export const CANDIDATES_RING = { inset: 5, r: 6 } as const;

/** How far a frame's dashed line stands in from the cells it goes round, and its corners' radius. */
export const FRAME_INSET = 3;
const FRAME_R = 6;

/** The "?" small in a cell's top right corner, as a share of the cell's side. */
const ASKED_SMALL = 1 / 3;

/** The side of the small "?" in a cell's corner; a frame's sum in the other reaches no lower. */
const cornerSide = (cell: Box): number => Math.round(cell.width * ASKED_SMALL);

/** The cells with a mark in a corner while things lie in them: the "?" and each frame's first cell. */
const corneredIn = (sheet: Sheet): ReadonlySet<number> =>
  new Set([
    ...(sheet.asked === undefined ? [] : [sheet.asked]),
    ...(sheet.frames ?? []).flatMap((frame) => frame.cells.slice(0, 1)),
  ]);

/**
 * How much nearer the sheet, in CSS px, a row of options asked near lies: its hairline, its cells
 * and its room's end, so that on a phone's sheet the square and the row stand whole in sight.
 */
const NEAR = { rule: 3, cells: 6, bottom: 8 } as const;

/**
 * The row of options of things laid from a height down, a cell for each thing, nearer the sheet where
 * asked; none where the scene fills none.
 */
export function fillBoxLayout(
  scene: Scene,
  width: number,
  top: number,
  near = false,
): BoxLaid | null {
  const options = fillOf(scene);
  if (options === undefined) return null;
  const laid = boxLayout(options.box.length, width, top);
  if (!near) return laid;
  const raised = (box: Box): Box => ({ ...box, y: box.y - NEAR.cells });
  return {
    ...laid,
    rule: { ...laid.rule, y: laid.rule.y - NEAR.rule },
    cells: laid.cells.map(raised),
    box: raised(laid.box),
    bottom: laid.bottom - NEAR.bottom,
  };
}

/** The box round a run of cells in one row or one column: a frame's, a row's or a column's. */
function runBox(run: readonly number[], cells: readonly Box[]): Box | undefined {
  const boxes = run.flatMap((cell) => (cells[cell] === undefined ? [] : [cells[cell]]));
  const [first, last] = [boxes[0], boxes[boxes.length - 1]];
  if (first === undefined || last === undefined) return undefined;
  return {
    x: first.x,
    y: first.y,
    width: last.x + last.width - first.x,
    height: last.y + last.height - first.y,
  };
}

/**
 * What a square draws that no state changes, back to front: each frame dashed round its cells; the
 * hairlines of the row of options, none beside a thing a lesson's step hides, by `shown` of its place.
 */
export function squareFigures(
  sheet: Sheet,
  cells: readonly Box[],
  box: BoxLaid | null,
  shown: (index: number) => boolean = () => true,
): readonly Drawn[] {
  const frames = (sheet.frames ?? []).flatMap((frame) => {
    const round = runBox(frame.cells, cells);
    if (round === undefined) return [];
    return [
      rect(
        "flat-frame",
        round.x + FRAME_INSET,
        round.y + FRAME_INSET,
        round.width - 2 * FRAME_INSET,
        round.height - 2 * FRAME_INSET,
        FRAME_R,
      ),
    ];
  });
  return [...frames, ...(box === null ? [] : boxHairs(box, "flat-hair", shown))];
}

/**
 * The sum of each frame on a pill in its first cell's top left corner, of a type's size: laid over
 * the things, since a card in a small cell reaches the corner and would cover the clue.
 */
export function sumFigures(sheet: Sheet, cells: readonly Box[], size: number): readonly Drawn[] {
  return (sheet.frames ?? []).flatMap((frame) => {
    const first = cells[frame.cells[0] ?? -1];
    if (first === undefined) return [];
    const sum = String(frame.sum);
    return pillFigures("sum", cornerPill(first, sum, size, "left"), sum, size);
  });
}

const thingStamp = (thing: CellThing, box: Box, look = "thing"): Stamp => ({
  look,
  box,
  figures: cellThingFigures(thing),
});

/**
 * The things of the row of options, each in the middle of its cell at the box's side, but those a lesson's
 * step hides, by `shown` of their places.
 */
export function boxStamps(
  sheet: Sheet,
  scene: Scene,
  box: BoxLaid | null,
  shown: (index: number) => boolean = () => true,
): readonly Stamp[] {
  const ids = fillOf(scene)?.box ?? [];
  return ids.flatMap((id, i) => {
    const thing = sheet.things?.get(id);
    const cell = box?.cells[i];
    return thing === undefined || cell === undefined || box === null || !shown(i)
      ? []
      : [thingStamp(thing, inMiddle(cell, box.size))];
  });
}

/**
 * Where a cell's candidates lie in it: a box for each thing left, in the box's order. The one thing
 * left lies at a thing's side, unless it is asked small, as the tutor's showing lays every cell's.
 * Three lie in rows, as four do, in a cell too narrow for a line of them at the side of many. Rows
 * that would reach a mark in the cell's corner, the small "?" or a frame's sum, where `cornered`,
 * lie under it.
 */
export function candidateBoxes(
  cell: Box,
  count: number,
  thing: number,
  on: Device,
  small = false,
  cornered = false,
): readonly Box[] {
  if (count === 0) return [];
  if (count === 1 && !small) return [inMiddle(cell, thing)];
  const { few, many } = CANDIDATE_SIZES[on];
  const fits = (room: number, n: number) => Math.floor((room - (n - 1) * CANDIDATE_GAP) / n);
  const inLine =
    count < 3 || (count === 3 && fits(cell.width - 2 * CANDIDATE_INSET, count) >= many);
  const columns = inLine ? count : Math.ceil(Math.sqrt(count));
  const rows = Math.ceil(count / columns);
  const asked = inLine ? few : many;
  const wideMost = Math.min(asked, fits(cell.width - 2 * CANDIDATE_INSET, columns));
  const sideIn = (room: number) => Math.max(1, Math.min(wideMost, fits(room, rows)));
  const spans = (n: number, each: number) => n * (each + CANDIDATE_GAP) - CANDIDATE_GAP;
  const middle = sideIn(cell.height - 2 * CANDIDATE_INSET);
  const corner = cornered && rows > 1 ? cornerSide(cell) : 0;
  const reaches = (cell.height - spans(rows, middle)) / 2 < corner;
  // The room the rows are centred in: the whole cell, or what lies under the mark in its corner.
  const top = reaches ? corner + 1 : 0;
  const room = cell.height - top - (reaches ? CANDIDATE_FOOT : 0);
  const side = reaches ? sideIn(room) : middle;
  const step = side + CANDIDATE_GAP;
  const x0 = cell.x + (cell.width - spans(columns, side)) / 2;
  const y0 = cell.y + top + (room - spans(rows, side)) / 2;
  return Array.from({ length: count }, (_, i) => ({
    x: x0 + (i % columns) * step,
    y: y0 + Math.floor(i / columns) * step,
    width: side,
    height: side,
  }));
}

/**
 * What the tutor's showings of a square lay, by the cells' indices: the cells of the row and the
 * column of the "?", shaded; each cell the state leaves bare with the things its lines leave it,
 * laid small; each cell the state leaves bare that the goal's derivation fixes, with its thing laid
 * faded; and the thing among the options that goes on the "?", ringed.
 */
export interface SquareTold {
  readonly lines?: readonly number[];
  readonly left?: readonly (readonly [number, readonly string[]])[];
  readonly filling?: readonly (readonly [number, string])[];
  readonly boxed?: string;
}

/** What a state of a square shows: the cell whose candidates it lays, and those things. */
export interface SquareAt {
  readonly filled: ReadonlyMap<number, string>;
  /** The cell whose candidates are laid, with the things its lines leave it; none where none is. */
  readonly candidates?: { readonly cell: number; readonly left: readonly string[] };
}

/** What a state shows of the square of a scene; none where the scene fills no cell. */
export function squareAt(scene: Scene, state: State): SquareAt | undefined {
  const options = fillOf(scene);
  if (options === undefined) return undefined;
  const { sheet } = scene;
  const filled = filledOf(sheet, options.box, state);
  const cell = candidatesOf(sheet, state);
  return cell === undefined
    ? { filled }
    : { filled, candidates: { cell, left: leftAt(sheet, options.box, state, cell) } };
}

/**
 * What a state lays of a square, back to front: its stamps — the things put, each at a thing's side
 * in the middle of its cell, the candidates of a cell that holds none, and the "?" — and its
 * figures, the ring of the cell whose candidates are laid. The "?" is large in its cell while the
 * cell is bare, and small in its top right corner where a thing or the candidates lie.
 */
export function squareShown(
  scene: Scene,
  at: SquareAt | undefined,
  cells: readonly Box[],
  thing: number,
  on: Device,
  told: SquareTold = {},
): { readonly stamps: readonly Stamp[]; readonly figures: readonly Drawn[] } {
  const { sheet } = scene;
  if (at === undefined) return { stamps: [], figures: [] };
  const laidIn = toldIn(at.filled, told);
  const shown = toldStamps(sheet, cells, thing, on, laidIn);
  const covered = new Set([...laidIn.left.keys(), ...laidIn.filling.keys()]);
  const put = [...at.filled].flatMap(([cell, id]) => {
    const look = sheet.things?.get(id);
    const box = cells[cell];
    return look === undefined || box === undefined ? [] : [thingStamp(look, inMiddle(box, thing))];
  });
  const laid = at.candidates;
  const ringed = laid === undefined ? undefined : cells[laid.cell];
  const shownAt =
    laid === undefined || at.filled.has(laid.cell) || covered.has(laid.cell) ? undefined : ringed;
  const candidates =
    laid === undefined || shownAt === undefined
      ? []
      : candidateBoxes(
          shownAt,
          laid.left.length,
          thing,
          on,
          false,
          corneredIn(sheet).has(laid.cell),
        ).flatMap((box, i) => {
          const look = sheet.things?.get(laid.left[i] ?? "");
          const faded = laid.left.length === 1 ? " one" : "";
          return look === undefined ? [] : [thingStamp(look, box, `thing flat-candidate${faded}`)];
        });
  const asked = sheet.asked === undefined ? undefined : cells[sheet.asked];
  const bare =
    sheet.asked !== undefined &&
    !at.filled.has(sheet.asked) &&
    laid?.cell !== sheet.asked &&
    !covered.has(sheet.asked);
  const small = asked === undefined ? 0 : cornerSide(asked);
  const mark =
    asked === undefined
      ? []
      : [
          {
            look: "flat-asked",
            box: bare
              ? inMiddle(asked, thing)
              : { x: asked.x + asked.width - small, y: asked.y, width: small, height: small },
            figures: [words("letter", 50, 53, 64, "?")],
          },
        ];
  const ring =
    ringed === undefined
      ? []
      : [
          rect(
            "flat-candidates",
            ringed.x + CANDIDATES_RING.inset,
            ringed.y + CANDIDATES_RING.inset,
            ringed.width - 2 * CANDIDATES_RING.inset,
            ringed.height - 2 * CANDIDATES_RING.inset,
            CANDIDATES_RING.r,
          ),
        ];
  return { stamps: [...put, ...candidates, ...shown, ...mark], figures: ring };
}

/**
 * What the tutor's showings lay in the cells the state leaves bare: each cell's candidates small,
 * the one left too, so that they never read as the answer, and each thing of the filling faded at a
 * thing's side, in place of the candidates where both are shown. A cell the state fills keeps its
 * own thing.
 */
function toldStamps(
  sheet: Sheet,
  cells: readonly Box[],
  thing: number,
  on: Device,
  laidIn: ToldIn,
): readonly Stamp[] {
  const cornered = corneredIn(sheet);
  const left = [...laidIn.left].flatMap(([cell, ids]) => {
    const box = cells[cell];
    if (box === undefined) return [];
    return candidateBoxes(box, ids.length, thing, on, true, cornered.has(cell)).flatMap(
      (small, i) => {
        const look = sheet.things?.get(ids[i] ?? "");
        return look === undefined ? [] : [thingStamp(look, small, "thing flat-candidate")];
      },
    );
  });
  const filling = [...laidIn.filling].flatMap(([cell, id]) => {
    const [box, look] = [cells[cell], sheet.things?.get(id)];
    return box === undefined || look === undefined
      ? []
      : [thingStamp(look, inMiddle(box, thing), "thing flat-filling")];
  });
  return [...left, ...filling];
}

/** What the tutor's showings lay in each cell, by its index: the things left, or the filling's thing. */
export interface ToldIn {
  readonly left: ReadonlyMap<number, readonly string[]>;
  readonly filling: ReadonlyMap<number, string>;
}

/**
 * Where the tutor's showings lay their things: in the cells the state leaves bare alone, the filling
 * in place of the candidates where both are shown. A cell that nothing can take is laid in too, with
 * no thing, so that the state's candidates there go as its words say.
 */
export function toldIn(filled: ReadonlyMap<number, string>, told: SquareTold): ToldIn {
  const filling = new Map((told.filling ?? []).filter(([cell]) => !filled.has(cell)));
  const left = new Map(
    (told.left ?? []).filter(([cell]) => !filled.has(cell) && !filling.has(cell)),
  );
  return { left, filling };
}

/**
 * The label of a cell of a square, where the square says more of it than the sheet: the "?", and a
 * thing put there, after it on the "?"; none for any other cell.
 */
export function squareLabel(
  sheet: Sheet,
  at: SquareAt | undefined,
  cell: number,
  lang: Language,
): string | undefined {
  if (at === undefined || !toFill(sheet, cell)) return undefined;
  const w = flatWords(lang);
  const id = at.filled.get(cell);
  const look = id === undefined ? undefined : sheet.things?.get(id);
  const put = look === undefined ? undefined : w.filled(flatThingName(look, lang));
  if (cell !== sheet.asked) return put;
  return put === undefined ? w.asked : `${w.asked}, ${put}`;
}

/**
 * What a cell's look says of the candidates laid in it: the things left, or that none is; nothing
 * once a thing is put there, which hides them.
 */
export function candidatesLook(
  sheet: Sheet,
  at: SquareAt | undefined,
  cell: number,
  lang: Language,
): string | undefined {
  const laid = at?.candidates;
  if (laid === undefined || laid.cell !== cell || at?.filled.has(cell) === true) return undefined;
  const names = laid.left.flatMap((id) => {
    const look = sheet.things?.get(id);
    return look === undefined ? [] : [flatThingName(look, lang)];
  });
  return flatWords(lang).candidates(names);
}

/**
 * What a row or a column of a square holds, cell by cell, as its label says it: a thing given or
 * put by its name, the "?" bare as "?" and filled as the thing on it, any other cell as its own
 * label says it — a hole, a tile of its colour, "empty".
 */
function lineSaid(
  sheet: Sheet,
  at: SquareAt | undefined,
  line: readonly number[],
  lang: Language,
): string {
  const w = flatWords(lang);
  const named = (id: string | undefined): string | undefined => {
    const look = id === undefined ? undefined : sheet.things?.get(id);
    return look === undefined ? undefined : flatThingName(look, lang);
  };
  return line
    .map((cell) => {
      const thing = named(sheet.holds?.get(cell)) ?? named(at?.filled.get(cell));
      if (cell === sheet.asked) return thing === undefined ? w.asked : w.onAsked(thing);
      if (thing !== undefined) return thing;
      if (sheet.holes.has(cell)) return text(lang).hole;
      const color = sheet.marks.get(cell)?.color;
      return color === undefined ? w.empty : w.tile(colorName(color, lang));
    })
    .join(", ");
}

/**
 * The parts of a square in their order: each frame; each row from the top and each column from
 * the left, round its run of cells, its label what it holds in order, "row B: empty, ?, owl", as
 * the state fills it; the row of options and each of its things, the one the tutor rings as the answer
 * saying so. The rows and the columns are a square to fill's alone, as the row of options is: they stand
 * where a lesson's step hides the box, `box` then null.
 */
export function squareParts(
  scene: Scene,
  cells: readonly Box[],
  box: BoxLaid | null,
  lang: Language,
  boxed?: string,
  at?: SquareAt,
): readonly StagePart[] {
  const { sheet } = scene;
  const w = flatWords(lang);
  const frames = (sheet.frames ?? []).flatMap((frame): StagePart[] => {
    const round = runBox(frame.cells, cells);
    return round === undefined
      ? []
      : [{ id: framePart(frame.id), label: w.frame(frame.sum), look: "", box: round }];
  });
  if ((fillOf(scene)?.box.length ?? 0) === 0) return frames;
  const lines = linesOf(sheet).flatMap(({ id, of, name, cells: run }): StagePart[] => {
    const round = runBox(run, cells);
    const said = lineSaid(sheet, at, run, lang);
    return round === undefined
      ? []
      : [
          {
            id,
            label: of === "row" ? w.row(name, said) : w.column(name, said),
            look: "",
            box: round,
          },
        ];
  });
  if (box === null) return [...frames, ...lines];
  const things = (fillOf(scene)?.box ?? []).flatMap((id, i): StagePart[] => {
    const look = sheet.things?.get(id);
    const cell = box.cells[i];
    return look === undefined || cell === undefined
      ? []
      : [
          {
            id: boxThingPart(id),
            label: flatThingName(look, lang),
            look: id === boxed ? w.answer : "",
            box: cell,
          },
        ];
  });
  return [...frames, ...lines, { id: BOX_PART, label: w.box, look: "", box: box.box }, ...things];
}
