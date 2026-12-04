// The sheet on the canvas as it plays, worked out apart from the document: the place the eye stands
// at, its move to the other and its turn by a drag off the sheet or by the tutor, the framing, the
// flap a fold or a drag turns and the paint that comes on, the pieces with the one chosen, dragged
// or going to its cell, the figures laid, carried or being drawn, what a pointer touches through
// the inverse ray — a side to cut among them —, and the parts' boxes. Time is the caller's, in
// milliseconds: the canvas's module gives each frame the time it is drawn at and replays the list
// it gets back.
import type { Move } from "../../kinds/cells/kind.js";
import type { DrawnPart } from "../../shell/widget.js";
import { type GridLine, gridLine } from "./geometry.js";
import { figureTap, type Side, type Toward, tabSide, tap } from "./gesture.js";
import { inked, type Picture, paperExtent, placeLook } from "./picture.js";
import type { Mark, TurnTo } from "./showing.js";
import { advance, dragFlap, type Flap, folding, inkProgress, release, SPRING } from "./spring.js";
import {
  type Area,
  type Camera,
  cameraOf,
  cellArea,
  cellAt,
  centre,
  chooseLine,
  dragStarted,
  easeFit,
  eyeOf,
  type Fit,
  framing,
  inset,
  leastSide,
  MOVE,
  orbit,
  PRESETS,
  type Preset,
  presetAt,
  project,
  rayPaper,
  sideCells,
  TAB,
  TAP_SLOP,
  tabAt,
  tabPoint,
  tabSpots,
  turned,
  type Vec2,
  type Vec3,
} from "./table.js";
import {
  type Item,
  LIGHTING,
  type Lighting,
  markList,
  PATH_END,
  ringed,
  type TableFigure,
  type TableFlap,
  type TablePath,
  type TablePiece,
  type TableSheet,
  tableList,
  type Written,
} from "./tableList.js";
import { type Language, lineLabel, pieceLabel, placeLabel } from "./text.js";

/** Where the eye stands: on the table, as the prototype has it, or straight above the sheet. */
export type Position = keyof typeof PRESETS;

/** How far from a cell's middle, in cells, a tap names none of its sides: a square of 0.3 about it. */
export const MIDDLE = 0.15;

/**
 * The side of a cell a tap at a point of the plane lies nearest, where the scene cuts, of those
 * between two cells: the cell's whole square is their targets, split by nearness — by its
 * diagonals where all four lie between cells —, so that a side takes a share of both its cells
 * however small they are laid, and a cell on the border gives its outer share to its inner sides;
 * none in the middle, where the nearest is unsure, nor on a sheet of one cell.
 */
export function nearSide(rows: number, cols: number, index: number, w: Vec3): Toward | undefined {
  const [x, y] = centre(rows, cols, index);
  const [dx, dy] = [w[0] - x, w[1] - y];
  if (Math.max(Math.abs(dx), Math.abs(dy)) < MIDDLE) return undefined;
  const [row, col] = [Math.floor(index / cols), index % cols];
  const sides: readonly [Toward, boolean, number][] = [
    ["right", col + 1 < cols, 0.5 - dx],
    ["left", col > 0, 0.5 + dx],
    ["top", row > 0, 0.5 - dy],
    ["bottom", row + 1 < rows, 0.5 + dy],
  ];
  let nearest: Toward | undefined;
  let distance = Number.POSITIVE_INFINITY;
  for (const [toward, between, d] of sides) {
    if (between && d < distance) {
      nearest = toward;
      distance = d;
    }
  }
  return nearest;
}

/**
 * The longer side, in cells, from which a sheet is first seen from above at any width: on the
 * table, at a phone's width, the far row of a larger sheet is laid smaller than a word at the
 * drawing's least size. A frame takes as long from either place, so its time sets no bound of its
 * own.
 */
export const ABOVE_FROM = 10;

/** The canvas's width to its height, the prototype's, which the widget asks the host for. */
export const RATIO = 16 / 10;

/** The least side of a pointer's target that WCAG 2.2 asks, in CSS pixels. */
export const TARGET = 24;

/**
 * Where the eye first stands over a sheet: above a large one; above a smaller one too where, on a
 * canvas of the width in CSS pixels and the proportion the widget asks, the table lays a cell
 * under a pointer's target and above lays none, so that a narrow widget gives a finger cells it
 * can take; on the table otherwise, and wherever the width is not known yet. The proportion, not
 * the canvas's height as it is: until the host gives the widget the height it asks, the canvas
 * fills whatever room the host first gave.
 */
export function firstPosition(rows: number, cols: number, width = 0): Position {
  if (Math.max(rows, cols) >= ABOVE_FROM) return "above";
  if (width <= 0) return "table";
  const least = (p: Position) => leastSide(rows, cols, PRESETS[p], width, width / RATIO);
  return least("table") < TARGET && least("above") >= TARGET ? "above" : "table";
}

/** How long a piece takes to go to its cell, in milliseconds. */
export const SLIDE = 280;

// Slow at both ends.
function ease(t: number): number {
  const x = Math.min(1, Math.max(0, t));
  return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
}

/**
 * How long the counter takes to count its way along a table, by the cells it counts: a piece's
 * time for one, longer by a step's time for each one more, and never longer than the longest.
 */
export const COUNT_STEP = 60;
export const COUNT_LONGEST = 1000;

/** The piece that counts its way along a table, in the reading order, as it goes to its cell. */
const COUNTER = "counter";

/** The path's end, which a tap chooses as a piece and a drag from it draws the path on. */
const PATH = "path";

/**
 * How far past a side of the path's end, in cells, a drag from it goes before it steps across:
 * a finger wavering on the side steps no way and back.
 */
export const STEP_PAST = 0.2;

/**
 * The cells a drag from the path's end steps onto as it reaches a point of the plane, in order: along
 * the row or the column the point lies in — the end's own, the point no farther across than half a
 * cell —, to the cell the point lies in, each one once the point is STEP_PAST into it, so that a
 * quick drag along a row steps through every cell it passed; none where the point lies off both,
 * as it does past a corner, until it comes into a row or a column of the end.
 */
export function pathSteps(rows: number, cols: number, end: number, at: Vec3): readonly number[] {
  const [x, y] = centre(rows, cols, end);
  const dx = at[0] - x;
  const dy = at[1] - y;
  const across = Math.abs(dx) >= Math.abs(dy);
  if (Math.abs(across ? dy : dx) >= 0.5) return [];
  const along = across ? dx : dy;
  const n = Math.floor(Math.abs(along) + 0.5 - STEP_PAST);
  const [row, col] = [Math.floor(end / cols), end % cols];
  const cells: number[] = [];
  for (let k = 1; k <= n; k++) {
    // The plane's y runs toward the far edge, the rows' the other way.
    const r = across ? row : row - Math.sign(along) * k;
    const c = across ? col + Math.sign(along) * k : col;
    if (r < 0 || r >= rows || c < 0 || c >= cols) break;
    cells.push(r * cols + c);
  }
  return cells;
}

/**
 * Whether a change of the path is a drag's own — a step it asked, the step back it asked, or none,
 * as a refusal lays the state again —, counting the steps it may take back; a step back lets its
 * step be asked again.
 */
function follows(
  pressed: Pressed,
  before: readonly number[] | undefined,
  after: readonly number[] | undefined,
): boolean {
  if (before === undefined || after === undefined) return false;
  const [short, long] = before.length <= after.length ? [before, after] : [after, before];
  if (long.length - short.length > 1 || short.some((cell, i) => long[i] !== cell)) return false;
  const last = (cells: readonly number[]) => cells[cells.length - 1];
  if (after.length > before.length) {
    if (!pressed.asked.has(`${last(before)}>${last(after)}`)) return false;
    pressed.drew += 1;
  } else if (after.length < before.length) {
    if (!pressed.backing) return false;
    pressed.backing = false;
    pressed.drew -= 1;
    pressed.asked.delete(`${last(after)}>${last(before)}`);
  }
  return true;
}

/** How long a piece takes to go from a cell to another, in milliseconds. */
export function slideTime(counts: boolean, from: number, to: number): number {
  if (!counts) return SLIDE;
  return Math.min(COUNT_LONGEST, SLIDE + COUNT_STEP * Math.max(0, Math.abs(to - from) - 1));
}

/**
 * Where the counter stands on its way from a cell to another, at t from 0 to 1, on the plane: it
 * counts along the reading order through each cell between, and where it passes a row's end it
 * goes on until its middle is half a cell past the sheet's right edge, and comes in from half a
 * cell before the left edge to the next row's first cell — back the other way where it counts
 * back —, so that the learner sees the count carried into the next row.
 */
export function countedAt(rows: number, cols: number, from: number, to: number, t: number): Vec3 {
  const s = from + (to - from) * Math.min(1, Math.max(0, t));
  const row = Math.floor(s / cols);
  const along = s - row * cols;
  const [x0, y0] = centre(rows, cols, row * cols);
  if (along <= cols - 1) return [x0 + along, y0, 0];
  // Past the row's last cell, a cell's way in each half: out of this row, then into the next.
  const past = along - (cols - 1);
  return past < 0.5 ? [x0 + cols - 1 + 2 * past, y0, 0] : [x0 - 2 + 2 * past, y0 - 1, 0];
}

/**
 * Where each piece on a cell stands, on the plane: alone in the cell's middle, its disc 0.72 of
 * a cell across, the counter's ring 0.9 round the cell's number, the path's end smaller, so that
 * the line reads into it, or two to a cell side by side, half a cell across at most, the first to
 * the far left.
 */
export function pieceSpots(picture: Picture): ReadonlyMap<string, TablePiece> {
  const spots = new Map<string, TablePiece>();
  for (const piece of picture.pieces) {
    if (piece.cell === undefined) continue;
    const here = picture.pieces.filter((p) => p.cell === piece.cell);
    const shift = here.length > 1 ? (here.indexOf(piece) % 2 === 0 ? -0.22 : 0.22) : 0;
    const [x, y] = centre(picture.rows, picture.cols, piece.cell);
    const alone = ringed(piece.name) ? 0.9 : piece.name === PATH ? PATH_END : 0.72;
    spots.set(piece.name, {
      name: piece.name,
      at: [x + shift, y - shift, 0],
      size: here.length > 1 ? Math.min(0.5, alone) : alone,
      selected: false,
    });
  }
  return spots;
}

/**
 * The number a place shows in its middle, in the ink that reads on its paint: a table's own number,
 * the ink muted and a stroke across where the sieve crossed it out, else its mark's; none where it
 * has neither.
 */
export function written(picture: Picture, index: number): Written | undefined {
  const place = picture.places[index];
  const color = place?.mark?.color;
  const ink = color === undefined ? "paper-ink" : `on-${color}`;
  if (place?.number !== undefined) {
    return place.crossed
      ? {
          text: String(place.number),
          token: color === undefined ? "paper-muted" : ink,
          crossed: true,
        }
      : { text: String(place.number), token: ink };
  }
  const number = place?.mark?.number;
  return number === undefined ? undefined : { text: String(number), token: ink };
}

/** A mark's number on a cell of a table, which the table's own number leaves to its corner. */
export function aside(picture: Picture, index: number): Written | undefined {
  const place = picture.places[index];
  const number = place?.mark?.number;
  if (place?.number === undefined || number === undefined) return undefined;
  const color = place.mark?.color;
  return { text: String(number), token: color === undefined ? "paper-ink" : `on-${color}` };
}

/** The canvas's box in CSS pixels, and its pixels to a CSS pixel. */
export interface CanvasSize {
  readonly width: number;
  readonly height: number;
  readonly dpr: number;
}

/**
 * What a touch or a key asks of the sheet: a fold along a line with a side laid over; a tap on a
 * cell, on the piece it touched where it touched one, near the side it names where the scene cuts;
 * a piece dragged onto a cell; a drag from a cell onto another, or off the sheet, that lifts no
 * flap, where the scene cuts; a drag across cells, where the scene lays figures; a figure carried
 * from a cell of it to another cell, or off the sheet; the path drawn on by a drag from its end,
 * step by step until the rules refuse one, or its last step, which this drag drew, taken back by
 * the shell's undo; the eye turned by a drag begun off the sheet, which moves every part.
 */
export type Touch =
  | { readonly kind: "fold"; readonly line: GridLine; readonly side: Side }
  | {
      readonly kind: "cell";
      readonly index: number;
      readonly piece?: string;
      readonly near?: Toward;
    }
  | { readonly kind: "drop"; readonly piece: string; readonly index: number }
  | { readonly kind: "cut"; readonly from: number; readonly to?: number }
  | { readonly kind: "path"; readonly to: readonly number[] }
  | { readonly kind: "back" }
  | { readonly kind: "lay"; readonly cells: readonly number[] }
  | { readonly kind: "carry"; readonly from: number; readonly to?: number }
  | { readonly kind: "turn" };

/** One frame: what the canvas draws, whether the parts move, and whether more frames are wanted. */
export interface Frame {
  readonly items: readonly Item[];
  readonly moving: boolean;
  readonly animating: boolean;
}

// A flap turning: the spring's flap, its cells and what they carried as it began, and the time of
// its last frame.
interface Turning {
  readonly flap: Flap;
  readonly cells: readonly number[];
  readonly paint: ReadonlyMap<number, string>;
  readonly back: ReadonlySet<number>;
  readonly numbers: ReadonlyMap<number, Written>;
  readonly last: number;
  /** The learner let the drag go past half: the fold that follows along its line is this flap's. */
  readonly letGo?: boolean;
}

// A pointer pressed on the sheet: where on the canvas and on the table it went down, the cell
// there and the piece it took, when the flap last followed it, whether it has gone far enough to
// be a drag, where on the table it is now, and the cells it has passed, each once, in order; for a
// drag from the path's end, how many steps it drew and may take back, each step it asked, by its
// cells, so that a refusal is said once, and whether it asked a step back not yet taken; for a
// press on a figure laid, the figure's cells, which a drag carries.
interface Pressed {
  readonly at: Vec2;
  readonly from: Vec3;
  readonly index: number;
  readonly piece?: string;
  readonly carry?: readonly number[];
  t: number;
  lifted: boolean;
  to: Vec3;
  drew: number;
  readonly asked: Set<string>;
  backing: boolean;
  readonly passed: number[];
}

/** How near a cell's centre a drag comes, in cells either way, for the cell to count as passed. */
const PASSED = 0.3;

/**
 * Adds to passed, in order and each once, the cells whose middles a drag comes near on its way from
 * one point of the table to the next: a quick drag that skips a cell between two of the pointer's
 * moves passes it still, and one that only crosses a cell's corner or overshoots into the next
 * cell's edge does not.
 */
export function passing(rows: number, cols: number, from: Vec3, to: Vec3, passed: number[]): void {
  const steps = Math.max(1, Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / 0.1));
  for (let i = 1; i <= steps; i++) {
    const at: Vec3 = [
      from[0] + ((to[0] - from[0]) * i) / steps,
      from[1] + ((to[1] - from[1]) * i) / steps,
      0,
    ];
    const index = cellAt(rows, cols, at);
    if (index === undefined || passed.includes(index)) continue;
    const [x, y] = centre(rows, cols, index);
    if (Math.abs(at[0] - x) <= PASSED && Math.abs(at[1] - y) <= PASSED) passed.push(index);
  }
}

/** A fit this near the one wanted is taken for it: a hundredth of a percent of its scale, a twentieth of a pixel. */
function near(a: Fit, b: Fit): boolean {
  return (
    Math.abs(a.f - b.f) <= 1e-4 * b.f &&
    Math.abs(a.cx - b.cx) * b.f <= 0.05 &&
    Math.abs(a.cy - b.cy) * b.f <= 0.05
  );
}

/** The sheet on the canvas: the state the shell gave, what the canvas shows of it, the eye and the flap. */
export class TablePlay {
  #picture: Picture;
  // Whose paint the sheet shows: during a fold, the state before it until the flap is pressed.
  #shown: Picture;
  #after?: { readonly picture: Picture; readonly fresh: ReadonlySet<number> };
  // When each cell's paint came on; a cell missing has had it all along.
  #ink = new Map<number, number>();
  #position: Position;
  // Whether the eye's first place is set: by the canvas's width once it has one, or by the learner
  // or the tutor moving the eye before that.
  #placed: boolean;
  // The eye turned off its place, by a drag or the tutor; none while it stands at its place.
  #turn?: Preset;
  #move?: { readonly from: Preset; readonly began: number };
  // A pointer pressed off the sheet and off the tabs: where it was last, and whether it has gone
  // far enough to turn the eye.
  #spin?: { last: Vec2; readonly at: Vec2; turning: boolean };
  #fit?: Fit;
  // Whether the framing drawn last is still on its way to the one wanted.
  #gliding = true;
  #areas: readonly Area[] = [];
  #turning?: Turning;
  #pressed?: Pressed;
  #aim?: { readonly line: string; readonly side: Side };
  #hover?: string;
  #lit?: string;
  // The lines the marks of the last frame drawn name.
  #marked: ReadonlySet<string> = new Set();
  // The piece the learner chose, which the next cell tapped sends there.
  #selected?: string;
  // A piece going to its cell, from where it was, and where the learner let a dragged one go; the
  // counter counting its way, the cells it goes from and to, unless it was dragged there.
  #slide?: {
    readonly name: string;
    readonly from: Vec3;
    readonly began: number;
    readonly time: number;
    readonly counts?: { readonly from: number; readonly to: number };
  };
  #dropped?: { readonly name: string; readonly at: Vec3 };
  // The cells of the figure being drawn by taps or keys, in the order they were added.
  #hand: readonly number[] = [];
  #screen: CanvasSize = { width: 0, height: 0, dpr: 1 };
  /** Every change is laid at once: the eye jumps, the flap is pressed, the paint is on. */
  reduced = false;
  /** How the light falls on the flap, as the theme's look has it. */
  lighting: Lighting = LIGHTING;

  /** The eye first stands at the place given, or where the sheet and the canvas's width put it. */
  constructor(picture: Picture, position?: Position) {
    this.#picture = picture;
    this.#shown = picture;
    this.#position = position ?? firstPosition(picture.rows, picture.cols);
    this.#placed = position !== undefined;
  }

  /** The state the shell gave last. */
  get picture(): Picture {
    return this.#picture;
  }

  /** The place the eye stands at, goes to while it moves, or was turned off. */
  get position(): Position {
    return this.#position;
  }

  /** Whether the eye stands, or goes, off its place, turned by a drag or the tutor. */
  get turned(): boolean {
    return this.#turn !== undefined;
  }

  /** The piece the learner has chosen, if any. */
  get selected(): string | undefined {
    return this.#selected;
  }

  /**
   * The canvas's size in CSS pixels; the first with a width sets where the eye first stands,
   * unless the eye has moved since the scene was laid.
   */
  resize(screen: CanvasSize): void {
    this.#screen = screen;
    this.#gliding = true;
    this.#place();
  }

  /**
   * A new scene, laid at once: the flap, the paint's coming on, the piece chosen or going, the
   * framing and the marked lines go, and the eye stands where the new sheet's size and the
   * canvas's width put it.
   */
  restart(picture: Picture): void {
    this.#picture = picture;
    this.#shown = picture;
    this.#after = undefined;
    this.#turning = undefined;
    this.#pressed = undefined;
    this.#ink.clear();
    this.#areas = [];
    this.#fit = undefined;
    this.#gliding = true;
    this.#move = undefined;
    this.#turn = undefined;
    this.#spin = undefined;
    this.#aim = undefined;
    this.#hover = undefined;
    this.#lit = undefined;
    this.#selected = undefined;
    this.#slide = undefined;
    this.#dropped = undefined;
    this.#hand = [];
    this.#placed = false;
    this.#place();
  }

  // Stands the eye at its first place by the sheet, and by the canvas's width once it has one.
  #place(): void {
    if (this.#placed) return;
    const { rows, cols } = this.#picture;
    const { width } = this.#screen;
    this.#position = firstPosition(rows, cols, width);
    this.#placed = width > 0;
  }

  /** The cells of the figure being drawn by taps or keys. */
  get hand(): readonly number[] {
    return this.#hand;
  }

  /** Lets the figure being drawn by taps or keys go: whether there was one. */
  dropHand(): boolean {
    const had = this.#hand.length > 0;
    this.#hand = [];
    return had;
  }

  /**
   * A new state, by the move that led to it, if any: a fold animated turns its flap — the one the
   * learner let go past half, where it is this fold's — and shows the state before it until the
   * flap is pressed, or, for paper, laid; a piece animated goes to its cell from where it stood or
   * was let go; paint animated comes on; anything else is laid at once. The piece chosen is let go.
   */
  show(picture: Picture, move: Move | undefined, animate: boolean, now: number): void {
    // A fold still in the air passes its paint first, coming on from now, so that the next state
    // never takes it unseen.
    if (this.#after !== undefined) this.#press(this.#after, now);
    const before = this.#picture;
    const fresh = inked(before, picture);
    const aim = this.#aim;
    const dropped = this.#dropped;
    // A drag drawing the path goes on through the steps it draws and takes back, and through a
    // refusal, which lays the state as it was; any other change ends it.
    const drawing =
      this.#pressed?.piece === PATH && this.#pressed.lifted ? this.#pressed : undefined;
    this.#aim = undefined;
    this.#dropped = undefined;
    this.#selected = undefined;
    this.#slide = undefined;
    // A figure being drawn by taps is let go by any change of the state, and by a refusal.
    this.#hand = [];
    this.#picture = picture;
    this.#pressed = undefined;
    if (drawing !== undefined && follows(drawing, before.path?.cells, picture.path?.cells)) {
      this.#pressed = drawing;
    }
    const [name] = Object.keys(move ?? {});
    const inner = (move as Record<string, Record<string, unknown>> | undefined)?.[name ?? ""];
    const paper = inner?.fold as { line?: unknown; lay?: unknown } | undefined;
    const named = name === "paper" ? paper?.line : name === "fold" ? inner?.line : undefined;
    const line = typeof named === "string" ? gridLine(named) : undefined;
    // A step the drag draws is laid at once: the end keeps up with the finger.
    if (animate && name !== undefined && line === undefined && this.#pressed === undefined) {
      const from = pieceSpots(before).get(name);
      const a = before.pieces.find((p) => p.name === name)?.cell;
      const b = picture.pieces.find((p) => p.name === name)?.cell;
      if (from !== undefined && a !== undefined && b !== undefined) {
        const counts = name === COUNTER && dropped?.name !== name ? { from: a, to: b } : undefined;
        this.#slide = {
          name,
          from: dropped?.name === name ? dropped.at : from.at,
          began: now,
          time: slideTime(counts !== undefined, a, b),
          ...(counts === undefined ? {} : { counts }),
        };
      }
    }
    if (!animate || line === undefined) {
      this.#turning = undefined;
      this.#after = undefined;
      this.#shown = picture;
      for (const i of fresh) {
        if (animate) this.#ink.set(i, now);
        else this.#ink.delete(i);
      }
      return;
    }
    const stays = name === "paper";
    const released = this.#turning;
    const kept =
      released?.letGo === true &&
      released.flap.line.name === line.name &&
      released.flap.turn.phase === "fold"
        ? released
        : undefined;
    this.#shown = before;
    this.#after = { picture, fresh };
    if (kept !== undefined) {
      this.#turning = { ...kept, flap: { ...kept.flap, turn: { ...kept.flap.turn, stays } } };
      return;
    }
    const laid: Side | undefined =
      paper?.lay === "left" || paper?.lay === "top"
        ? "a"
        : paper?.lay === "right" || paper?.lay === "bottom"
          ? "b"
          : undefined;
    const side = laid ?? (aim?.line === line.name ? aim.side : tabSide(before, line));
    this.#turning = this.#flap(before, { line, side, turn: folding(stays) }, now);
  }

  /** Ends a fold and a piece's going at once, the state laid as it is. */
  finish(): void {
    this.#turning = undefined;
    this.#slide = undefined;
    if (this.#after !== undefined) this.#press(this.#after, Number.NEGATIVE_INFINITY);
    this.#shown = this.#picture;
  }

  /**
   * Sends the eye to the other place, or, turned, back to the place it was turned off: in half a
   * second, eased, or at once with reduced motion.
   */
  toggle(now: number): void {
    const from = this.#preset(now);
    this.#placed = true;
    if (this.#turn === undefined) this.#position = this.#position === "table" ? "above" : "table";
    this.#turn = undefined;
    this.#move = this.reduced ? undefined : { from, began: now };
  }

  /**
   * Turns the eye as the tutor asks: to the place named, then to the azimuth and the elevation
   * given, each kept from where the eye stands, or from the place named, where not given; in half
   * a second, eased, or at once with reduced motion. Angles that a place has are that place.
   */
  turnTo(to: TurnTo, now: number): void {
    const from = this.#preset(now);
    this.#placed = true;
    if (to.place !== undefined) {
      this.#position = to.place;
      this.#turn = undefined;
    }
    const base = this.#turn ?? PRESETS[this.#position];
    const azimuth = to.azimuth ?? base.azimuth;
    const elevation = to.elevation ?? base.elevation;
    // The same angle, a whole turn apart or not, as degrees in radians come out.
    const same = (a: number, b: number) => Math.abs(Math.sin((a - b) / 2)) < 1e-9;
    const place = (Object.keys(PRESETS) as Position[]).find(
      (p) => same(PRESETS[p].azimuth, azimuth) && same(PRESETS[p].elevation, elevation),
    );
    if (place !== undefined) {
      this.#position = place;
      this.#turn = undefined;
    } else this.#turn = turned(azimuth, elevation);
    this.#move = this.reduced ? undefined : { from, began: now };
  }

  /** Frames the parts named, the whole sheet where none of them is the sheet's. */
  frameParts(parts: readonly string[]): void {
    const shown = this.#picture;
    const { rows, cols } = shown;
    const spots = pieceSpots(shown);
    const areas: Area[] = [];
    for (const id of parts) {
      const place = shown.places.find((p) => p.name === id);
      const line = shown.lines.find((l) => l.name === id);
      const piece = spots.get(id);
      if (place !== undefined) areas.push(cellArea(rows, cols, place.index));
      else if (line !== undefined) {
        // From the tab's place at the prototype's distance to where the frame now lays it, which on
        // small cells stands farther out; framed closer, it comes back toward the edge.
        const camera = this.#camera(Number.POSITIVE_INFINITY);
        const [spot] = tabSpots(camera, rows, cols, [line], 1, shown.edge);
        const [x0, y0] = tabPoint(rows, cols, line, shown.edge);
        const [x1, y1] = spot?.at ?? [x0, y0];
        areas.push({
          x: [Math.min(x0, x1) - 0.5, Math.max(x0, x1) + 0.5],
          y: [Math.min(y0, y1) - 0.5, Math.max(y0, y1) + 0.5],
        });
      } else if (piece !== undefined) {
        const [x, y] = piece.at;
        areas.push({ x: [x - 0.5, x + 0.5], y: [y - 0.5, y + 0.5] });
      }
    }
    this.#areas = areas;
    this.#gliding = true;
  }

  /** The line a key has chosen, marked along its length, or none. */
  light(line: string | undefined): void {
    this.#lit = line;
  }

  /** What a fold along a line would lay over, for a tab or a key: so the flap turns that side. */
  aim(line: GridLine, side: Side): void {
    this.#aim = { line: line.name, side };
  }

  /**
   * A line's tab taken by a key: the fold along it, the side a tap lays over — the sheet's smaller
   * part, or the paper's narrower one —, or the other.
   */
  tab(line: GridLine, other: boolean): Touch {
    const near = tabSide(this.#picture, line);
    const side: Side = other === (near === "a") ? "b" : "a";
    this.aim(line, side);
    return { kind: "fold", line, side };
  }

  /**
   * A tap on a cell, on the piece it touched where it touched one, near the side it names: the move
   * it makes, or none, the piece chosen then kept for the next tap, and the cell added to the figure
   * being drawn by taps; on a scene that cuts, whether the tap named no side, so that the drawing
   * says how to cut; whether the tap began a figure, so that it says how to lay one.
   */
  tapCell(
    index: number,
    piece?: string,
    near?: Toward,
  ): { readonly move?: Move; readonly how?: true; readonly began?: true } {
    const tapped = tap(this.#picture, this.#selected, index, piece, near, this.#hand);
    this.#selected = tapped.move === undefined ? tapped.selected : undefined;
    if (tapped.hand !== undefined) this.#hand = tapped.hand;
    return {
      ...(tapped.move === undefined ? {} : { move: tapped.move }),
      ...(tapped.how === undefined ? {} : { how: tapped.how }),
      ...(tapped.hand?.length === 1 ? { began: true } : {}),
    };
  }

  /**
   * Shift and Enter on a cell, the tap that only figures take: the move it makes, or none, the cell
   * added to the figure being drawn, and whether it began one; undefined where the scene lays no
   * figures, so that the key is Enter's tap. The piece chosen is let go, as a tap that moves it is.
   */
  figureCell(index: number): { readonly move?: Move; readonly began?: true } | undefined {
    const tapped = figureTap(this.#picture, index, this.#hand);
    if (tapped === undefined) return undefined;
    this.#selected = undefined;
    if (tapped.hand !== undefined) this.#hand = tapped.hand;
    return {
      ...(tapped.move === undefined ? {} : { move: tapped.move }),
      ...(tapped.hand?.length === 1 ? { began: true } : {}),
    };
  }

  // The flap of a fold on a picture: its cells where paper lies, and what they carry.
  #flap(on: Picture, flap: Flap, now: number): Turning {
    const bare = new Set(on.places.filter((p) => p.hole || p.paper === "none").map((p) => p.index));
    const cells = sideCells(on.rows, on.cols, bare, flap.line, flap.side);
    const paint = new Map<number, string>();
    const back = new Set<number>();
    const numbers = new Map<number, Written>();
    for (const i of cells) {
      const color = on.places[i]?.mark?.color;
      if (color !== undefined) paint.set(i, color);
      if (on.places[i]?.paper === "back") back.add(i);
      const number = written(on, i);
      if (number !== undefined) numbers.set(i, number);
    }
    return { flap, cells, paint, back, numbers, last: now };
  }

  // The paint of a fold passes: the sheet shows the state after it, its new paint coming on.
  #press(after: { readonly picture: Picture; readonly fresh: ReadonlySet<number> }, now: number) {
    this.#shown = after.picture;
    this.#after = undefined;
    for (const i of after.fresh) {
      if (now === Number.NEGATIVE_INFINITY || this.reduced) this.#ink.delete(i);
      else this.#ink.set(i, now);
    }
  }

  // Where the eye stands at a time; once its move is over, the place it went to.
  #preset(now: number): Preset {
    const move = this.#move;
    const to = this.#turn ?? PRESETS[this.#position];
    if (move === undefined) return to;
    if (now - move.began >= MOVE) {
      this.#move = undefined;
      return to;
    }
    return presetAt(move.from, to, now - move.began);
  }

  // The eye, and the framing wanted, at a time, in CSS pixels.
  #wanted(now: number): { readonly eye: ReturnType<typeof eyeOf>; readonly fit: Fit } {
    const { rows, cols } = this.#picture;
    const { width, height } = this.#screen;
    const eye = eyeOf(rows, cols, this.#preset(now));
    return { eye, fit: framing(eye, rows, cols, this.#areas, width, height) };
  }

  // The camera in CSS pixels as the canvas last drew it, the wanted one where it drew none.
  #camera(now: number): Camera {
    const { eye, fit } = this.#wanted(now);
    return cameraOf(eye, this.#fit ?? fit, this.#screen.width, this.#screen.height);
  }

  /**
   * Draws a frame at a time: the eye goes on along its move, the framing a step toward the one
   * wanted — at once with reduced motion, on the first frame or while the eye moves —, the flap by
   * the spring, a piece on its way, and the list is the sheet, its flap and the marks, in the
   * canvas's own pixels.
   */
  draw(now: number, marks: readonly Mark[], names: boolean): Frame {
    const { eye, fit } = this.#wanted(now);
    const { width, height, dpr } = this.#screen;
    // A canvas with no room, in a frame hidden or collapsed, takes no framing and asks for no
    // frames: the next resize draws it, and the first framing it takes is then laid at once.
    const sized = width > 0 && height > 0;
    // The eye's move is eased already: the framing keeps to it, and glides only after a resize or
    // a new framing.
    const eased = this.reduced || this.#move !== undefined ? fit : easeFit(this.#fit, fit);
    const drawn = near(eased, fit) ? fit : eased;
    if (sized) {
      this.#fit = drawn;
      this.#gliding = drawn !== fit;
    }
    const turning = this.#turning;
    if (turning !== undefined && turning.flap.turn.phase !== "drag") {
      const stepped = advance(turning.flap.turn, (now - turning.last) / 1000);
      if (stepped.pressed && this.#after !== undefined) this.#press(this.#after, now);
      if (stepped.turn === undefined) {
        this.#turning = undefined;
        this.#shown = this.#picture;
      } else {
        this.#turning = { ...turning, flap: { ...turning.flap, turn: stepped.turn }, last: now };
      }
    }
    if (
      this.#slide !== undefined &&
      (this.reduced || now - this.#slide.began >= this.#slide.time)
    ) {
      this.#slide = undefined;
    }
    const moving = this.moving;
    const inking = [...this.#ink.values()].some((t) => now - t < SPRING.ink);
    if (!sized) return { items: [], moving, animating: false };
    const camera = cameraOf(
      eye,
      { ...drawn, f: drawn.f * dpr },
      Math.round(width * dpr),
      Math.round(height * dpr),
    );
    this.#marked = new Set(
      marks.map((m) => m.id).filter((id) => this.#shown.lines.some((l) => l.name === id)),
    );
    const sheet = this.#sheet(now);
    const items = [
      ...tableList(sheet, this.#flapShown(), camera, dpr, this.lighting),
      ...markList(
        sheet,
        this.#picture.places.map((p) => p.name),
        marks,
        names,
        camera,
        dpr,
      ),
    ];
    return { items, moving, animating: this.#going || inking };
  }

  /**
   * Whether the parts are moving: the eye going to its place or turned by a drag, the framing
   * gliding, a flap turning by itself, a piece on its way to its cell.
   */
  get moving(): boolean {
    return this.#going || this.#spin?.turning === true;
  }

  // Whether something moves by itself, and wants frames: an eye turned by a drag moves only as the
  // pointer does, and each of its moves draws a frame.
  get #going(): boolean {
    const phase = this.#turning?.flap.turn.phase;
    return (
      this.#move !== undefined ||
      (phase !== undefined && phase !== "drag") ||
      this.#slide !== undefined ||
      this.#gliding ||
      this.#screen.width <= 0
    );
  }

  // The lines whose tabs show however they crowd, as the frame draws them: the one a key chose,
  // those the marks name, and the one whose flap turns.
  #kept(): ReadonlySet<string> {
    const kept = new Set(this.#marked);
    if (this.#lit !== undefined) kept.add(this.#lit);
    if (this.#turning !== undefined) kept.add(this.#turning.flap.line.name);
    return kept;
  }

  #sheet(now: number): TableSheet {
    const shown = this.#shown;
    const on = new Set<string>();
    if (this.#hover !== undefined) on.add(this.#hover);
    if (this.#lit !== undefined) on.add(this.#lit);
    const color = shown.color;
    const mirror = shown.mirror === undefined ? undefined : gridLine(shown.mirror);
    const papered = shown.operations.has("paper");
    const pieces = this.#pieces(now);
    const path = this.#line(pieces);
    const figures = this.#figures();
    return {
      rows: shown.rows,
      cols: shown.cols,
      cells: shown.places.map((place) => {
        const paint = place.mark?.color;
        const since = this.#ink.get(place.index);
        const number = written(shown, place.index);
        const beside = aside(shown, place.index);
        return {
          hole: place.hole,
          ...(paint === undefined ? {} : { paint }),
          ink: since === undefined || this.reduced ? 1 : inkProgress(now - since),
          ...(place.goal
            ? color === undefined
              ? { goal: "violet" }
              : { goal: color, goalUnder: `on-${color}` }
            : {}),
          paper: place.paper,
          ...(number === undefined ? {} : { number }),
          ...(beside === undefined ? {} : { aside: beside }),
          ...(place.width === undefined ? {} : { width: place.width }),
          layers: place.layers,
          punched: place.punched,
          targets: place.targets,
          ...(place.through ? { through: true } : {}),
        };
      }),
      lines: shown.lines,
      on,
      marked: this.#marked,
      edge: shown.edge,
      // Folded paper keeps its shadow and border to the rows and columns it covers; the sheet
      // that only folds and opens keeps its own, holes along its edge too.
      ...(papered ? { extent: paperExtent(shown) } : {}),
      walls: shown.walls,
      cuts: shown.cuts,
      nodeMarks: shown.nodeMarks,
      sideMarks: shown.sideMarks,
      ...(mirror === undefined ? {} : { mirror }),
      turn: shown.turn,
      pieces,
      ...(path === undefined ? {} : { path }),
      ...(figures.length === 0 ? {} : { figures }),
    };
  }

  // The figures as they lie, the one carried where the finger has it, and the one being drawn: by
  // a drag through the cells it passed, or by taps.
  #figures(): TableFigure[] {
    const pressed = this.#pressed?.lifted === true ? this.#pressed : undefined;
    const carried = pressed?.carry;
    const figures: TableFigure[] = (this.#shown.figures ?? [])
      .filter((cells) => cells[0] !== carried?.[0])
      .map((cells) => ({ cells, look: "laid" }));
    const drawn =
      pressed !== undefined &&
      pressed.piece === undefined &&
      carried === undefined &&
      this.#picture.operations.has("polyomino")
        ? pressed.passed
        : this.#hand;
    if (drawn.length > 0) figures.push({ cells: drawn, look: "hand" });
    if (pressed !== undefined && carried !== undefined) {
      const by: Vec3 = [pressed.to[0] - pressed.from[0], pressed.to[1] - pressed.from[1], 0];
      figures.push({ cells: carried, look: "carried", by });
    }
    return figures;
  }

  // The path's line through its cells' middles, its last point where its end is drawn: on its way
  // to its cell, or beside a piece that shares the cell.
  #line(pieces: readonly TablePiece[]): TablePath | undefined {
    const route = this.#picture.path;
    if (route === undefined) return undefined;
    const { rows, cols } = this.#picture;
    const points = route.cells.map((i) => centre(rows, cols, i));
    const at = pieces.find((p) => p.name === PATH)?.at;
    if (at !== undefined) points[points.length - 1] = at;
    return { points, closed: route.closed };
  }

  // The pieces as they stand, the one chosen ringed, one dragged where the pointer is, one going
  // to its cell on its way.
  #pieces(now: number): TablePiece[] {
    const pressed = this.#pressed;
    const slide = this.#slide;
    return [...pieceSpots(this.#picture).values()].map((spot) => {
      let at = spot.at;
      if (pressed?.lifted === true && pressed.piece === spot.name && spot.name !== PATH) {
        at = pressed.to;
      } else if (slide?.counts !== undefined && slide.name === spot.name) {
        const { rows, cols } = this.#picture;
        const { from, to } = slide.counts;
        const t = ease((now - slide.began) / slide.time);
        // Its spot's place off the cell's middle, where it shares the cell, kept on the way.
        const [cx, cy] = centre(rows, cols, to);
        const [x, y] = countedAt(rows, cols, from, to, t);
        at = [x + at[0] - cx, y + at[1] - cy, 0];
      } else if (slide?.name === spot.name) {
        const k = 1 - ease((now - slide.began) / slide.time);
        at = [at[0] + (slide.from[0] - at[0]) * k, at[1] + (slide.from[1] - at[1]) * k, 0];
      }
      return { ...spot, at, selected: spot.name === this.#selected };
    });
  }

  #flapShown(): TableFlap | undefined {
    const turning = this.#turning;
    if (turning === undefined) return undefined;
    return {
      line: turning.flap.line,
      side: turning.flap.side,
      phi: turning.flap.turn.phi,
      cells: turning.cells,
      paint: turning.paint,
      back: turning.back,
      numbers: turning.numbers,
    };
  }

  /**
   * Each part's box in CSS pixels, from the canvas's top left corner moved by origin: a cell's
   * square as it lies, a line's tab, a piece's disc; undefined while they move.
   */
  parts(
    lang: Language,
    origin: { readonly x: number; readonly y: number },
  ): DrawnPart[] | undefined {
    if (this.moving) return undefined;
    const shown = this.#picture;
    const camera = this.#camera(Number.POSITIVE_INFINITY);
    const box = (points: readonly Vec2[]) => {
      const xs = points.map((p) => p[0]);
      const ys = points.map((p) => p[1]);
      const x = Math.min(...xs);
      const y = Math.min(...ys);
      return {
        x: origin.x + x,
        y: origin.y + y,
        width: Math.max(...xs) - x,
        height: Math.max(...ys) - y,
      };
    };
    const parts: DrawnPart[] = shown.places.map((place) => ({
      id: place.name,
      label: placeLabel(place, shown, lang),
      box: box(inset(shown.rows, shown.cols, place.index, 0).map((p) => project(camera, p))),
      look: placeLook(place, shown.pieces),
    }));
    // Every line is a part where its tab stands, drawn or left out: its button for the keys and a
    // screen reader lies there, and a mark rings it there.
    for (const { line, at } of tabSpots(
      camera,
      shown.rows,
      shown.cols,
      shown.lines,
      1,
      shown.edge,
    )) {
      const [x, y] = project(camera, at);
      parts.push({
        id: line.name,
        label: lineLabel(line.vertical, line.k, lang),
        box: box([
          [x - TAB.radius, y - TAB.radius],
          [x + TAB.radius, y + TAB.radius],
        ]),
        look: "",
      });
    }
    for (const [name, spot] of pieceSpots(shown)) {
      const cell = shown.places[shown.pieces.find((p) => p.name === name)?.cell ?? -1];
      const r = spot.size / 2;
      const [x, y] = spot.at;
      parts.push({
        id: name,
        label: pieceLabel(name, cell?.name, lang),
        box: box(
          (
            [
              [x - r, y - r, 0],
              [x + r, y - r, 0],
              [x + r, y + r, 0],
              [x - r, y + r, 0],
            ] as const
          ).map((p) => project(camera, p)),
        ),
        look: cell?.name ?? "",
      });
    }
    return parts;
  }

  // The piece a point of the plane touches on a cell: the one whose disc's centre is nearest it,
  // so that of two pieces on one cell the learner takes the one they touched.
  #pieceAt(index: number, w: Vec3): string | undefined {
    let nearest: string | undefined;
    let distance = Number.POSITIVE_INFINITY;
    for (const [name, spot] of pieceSpots(this.#picture)) {
      if (this.#picture.pieces.find((p) => p.name === name)?.cell !== index) continue;
      const d = Math.hypot(w[0] - spot.at[0], w[1] - spot.at[1]);
      if (d < distance) {
        distance = d;
        nearest = name;
      }
    }
    return nearest;
  }

  /**
   * A pointer goes down at a point of the canvas, in CSS pixels: a fold turning and a piece going
   * end at once; on a line's tab the fold along it, the side a tap lays over; on a cell the start
   * of a tap or a drag, of the piece it touched where there is one; anywhere else the start of a
   * drag that turns the eye.
   */
  down(point: Vec2, now: number): Touch | undefined {
    if (this.#turning !== undefined || this.#slide !== undefined) this.finish();
    this.#spin = undefined;
    const shown = this.#picture;
    const camera = this.#camera(now);
    const tab = tabAt(
      camera,
      shown.rows,
      shown.cols,
      shown.lines,
      point,
      1,
      shown.edge,
      this.#kept(),
    );
    if (tab !== undefined) return this.tab(tab, false);
    const from = rayPaper(camera, point);
    const index = cellAt(shown.rows, shown.cols, from);
    if (from !== undefined && index !== undefined) {
      const piece = this.#pieceAt(index, from);
      const carry =
        piece === undefined ? shown.figures?.find((cells) => cells.includes(index)) : undefined;
      this.#pressed = {
        at: point,
        from,
        index,
        ...(piece === undefined ? {} : { piece }),
        ...(carry === undefined ? {} : { carry }),
        t: now,
        lifted: false,
        to: from,
        drew: 0,
        asked: new Set(),
        backing: false,
        passed: [index],
      };
    } else this.#spin = { last: point, at: point, turning: false };
    return undefined;
  }

  /**
   * The pointer moves: unpressed, it marks the tab it is over; pressed, past a short way on the
   * table it carries the piece or the figure it took, draws the path on from its end, draws a
   * figure through the cells it passes where the scene lays figures, or lifts the flap of the
   * line it crosses and turns it to follow; pressed off the sheet, past a tap's drift it turns the
   * eye. Whether the canvas has to be drawn anew, the steps of the path the drag asks, or the
   * eye's turn.
   */
  move(point: Vec2, now: number): boolean | Touch {
    const spin = this.#spin;
    if (spin !== undefined) {
      if (!spin.turning && Math.hypot(point[0] - spin.at[0], point[1] - spin.at[1]) < TAP_SLOP) {
        return false;
      }
      spin.turning = true;
      this.#placed = true;
      this.#turn = orbit(this.#preset(now), point[0] - spin.last[0], point[1] - spin.last[1]);
      this.#move = undefined;
      // The sheet follows the finger: the next frame takes its framing at once, with no glide.
      this.#fit = undefined;
      spin.last = point;
      return { kind: "turn" };
    }
    const shown = this.#picture;
    const camera = this.#camera(now);
    const pressed = this.#pressed;
    if (pressed === undefined) {
      // The tabs as the frame draws them: during a fold of paper, the paper's before it lands.
      const drawn = this.#shown;
      const over = tabAt(
        camera,
        drawn.rows,
        drawn.cols,
        drawn.lines,
        point,
        1,
        drawn.edge,
        this.#kept(),
      )?.name;
      const changed = over !== this.#hover;
      this.#hover = over;
      return changed;
    }
    const to = rayPaper(camera, point);
    if (to === undefined) return false;
    // A finger drifts a few pixels in a tap, more than a small cell's share: the drag starts
    // past both.
    const drifted = Math.hypot(point[0] - pressed.at[0], point[1] - pressed.at[1]) >= TAP_SLOP;
    if (pressed.piece === PATH) {
      if (!pressed.lifted && !drifted) return false;
      pressed.lifted = true;
      pressed.to = to;
      return this.#drawPath(pressed, to);
    }
    if (!pressed.lifted && !(drifted && dragStarted(pressed.from, to))) return false;
    pressed.lifted = true;
    passing(shown.rows, shown.cols, pressed.to, to, pressed.passed);
    pressed.to = to;
    // A piece or a figure follows the finger; where the scene lays figures, a drag draws one, and
    // lifts no flap: a fold goes by its tab or its key.
    if (pressed.piece !== undefined || shown.operations.has("polyomino")) return true;
    const chosen = chooseLine(shown.rows, shown.cols, shown.lines, pressed.from, to);
    const turning = this.#turning?.flap.turn.phase === "drag" ? this.#turning : undefined;
    const dragged = dragFlap(turning?.flap, chosen, (now - pressed.t) / 1000);
    if (dragged.moved) pressed.t = now;
    const flap = dragged.flap;
    if (flap === undefined) return false;
    this.#turning =
      turning !== undefined && turning.flap.line.name === flap.line.name
        ? { ...turning, flap, last: now }
        : this.#flap(shown, flap, now);
    return true;
  }

  // The steps a drag from the path's end asks at a point of the plane: back onto the cell before
  // the end, where this drag drew the end, or on toward the point; none it asked already.
  #drawPath(pressed: Pressed, to: Vec3): Touch | false {
    const cells = this.#picture.path?.cells;
    const end = cells?.[cells.length - 1];
    if (cells === undefined || end === undefined) return false;
    const steps = pathSteps(this.#picture.rows, this.#picture.cols, end, to);
    const [first] = steps;
    if (first === undefined) return false;
    if (pressed.drew > 0 && first === cells[cells.length - 2]) {
      if (pressed.backing) return false;
      pressed.backing = true;
      return { kind: "back" };
    }
    // The steps up to the first it asked already: that one was refused, or is still to come.
    const fresh: number[] = [];
    let from = end;
    for (const to of steps) {
      if (pressed.asked.has(`${from}>${to}`)) break;
      fresh.push(to);
      from = to;
    }
    from = end;
    for (const to of fresh) {
      pressed.asked.add(`${from}>${to}`);
      from = to;
    }
    return fresh.length === 0 ? false : { kind: "path", to: fresh };
  }

  /**
   * The pointer goes up: a press that never became a drag is a tap on its cell; a piece carried
   * onto another cell goes there; a figure carried is let go on the cell under the finger, or off
   * the sheet; a flap turned past half is the fold along its line, the flap laid
   * on by the spring as the fold is shown; one short of half springs back, or goes at once with
   * reduced motion; a drag that lifted no flap, where the scene lays figures, is a figure laid on
   * the cells it passed, and where it cuts, a cut from the cell it started on to the cell it ends
   * on, or off the sheet. A tap where the scene cuts names the side it went down nearest. A press
   * off the sheet asks nothing: its drag turned the eye as it went, and its tap is none.
   */
  up(now: number): Touch | undefined {
    this.#spin = undefined;
    const pressed = this.#pressed;
    this.#pressed = undefined;
    if (pressed === undefined) return undefined;
    if (!pressed.lifted) {
      const { rows, cols, operations } = this.#picture;
      const near = operations.has("cut")
        ? nearSide(rows, cols, pressed.index, pressed.from)
        : undefined;
      return {
        kind: "cell",
        index: pressed.index,
        ...(pressed.piece === undefined ? {} : { piece: pressed.piece }),
        ...(near === undefined ? {} : { near }),
      };
    }
    // The path was drawn step by step as the drag went; a drag that asked none was a tap.
    if (pressed.piece === PATH) {
      return pressed.asked.size > 0
        ? undefined
        : { kind: "cell", index: pressed.index, piece: PATH };
    }
    if (pressed.piece !== undefined) {
      const shown = this.#picture;
      const index = cellAt(shown.rows, shown.cols, pressed.to);
      const from = shown.pieces.find((p) => p.name === pressed.piece)?.cell;
      if (index === undefined || index === from) return undefined;
      this.#dropped = { name: pressed.piece, at: pressed.to };
      return { kind: "drop", piece: pressed.piece, index };
    }
    if (pressed.carry !== undefined) {
      const index = cellAt(this.#picture.rows, this.#picture.cols, pressed.to);
      if (index === pressed.index) return undefined;
      return index === undefined
        ? { kind: "carry", from: pressed.index }
        : { kind: "carry", from: pressed.index, to: index };
    }
    const turning = this.#turning;
    if (turning === undefined || turning.flap.turn.phase !== "drag") {
      const shown = this.#picture;
      if (shown.operations.has("polyomino")) {
        return pressed.passed.length > 1 ? { kind: "lay", cells: pressed.passed } : undefined;
      }
      const index = cellAt(shown.rows, shown.cols, pressed.to);
      if (!shown.operations.has("cut")) return undefined;
      return index === undefined
        ? { kind: "cut", from: pressed.index }
        : { kind: "cut", from: pressed.index, to: index };
    }
    const turn = release(turning.flap.turn);
    const flap = { ...turning.flap, turn };
    if (turn.phase === "fold") {
      this.#turning = { ...turning, flap, last: now, letGo: true };
      this.aim(flap.line, flap.side);
      return { kind: "fold", line: flap.line, side: flap.side };
    }
    this.#turning = this.reduced ? undefined : { ...turning, flap, last: now };
    return undefined;
  }

  /**
   * The pointer is lost: a drag's flap goes at once, a piece carried goes back, the eye stays
   * where its drag turned it.
   */
  cancel(): void {
    this.#pressed = undefined;
    this.#spin = undefined;
    if (this.#turning?.flap.turn.phase === "drag") this.#turning = undefined;
  }

  /** The pointer left the canvas: no tab is marked for it. */
  leave(): void {
    this.#hover = undefined;
  }
}
