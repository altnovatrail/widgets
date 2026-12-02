// The sheet on the canvas as it plays, worked out apart from the document: which scenes the canvas
// draws, the place the eye stands at and its move to the other, the framing, the flap a fold or a
// drag turns and the paint that comes on, what a pointer touches through the inverse ray, and the
// parts' boxes. Time is the caller's, in milliseconds: the canvas's module gives each frame the
// time it is drawn at and replays the list it gets back.
import type { Move, Scene } from "../../kinds/cells/kind.js";
import type { DrawnPart } from "../../shell/widget.js";
import { type GridLine, gridLine } from "./geometry.js";
import { type Side, smaller } from "./gesture.js";
import { inked, type Picture, placeLook } from "./picture.js";
import type { Mark } from "./showing.js";
import { advance, dragFlap, type Flap, folding, inkProgress, release, SPRING } from "./spring.js";
import {
  type Area,
  type Camera,
  cameraOf,
  cellArea,
  cellAt,
  chooseLine,
  dragStarted,
  easeFit,
  eyeOf,
  type Fit,
  framing,
  inset,
  MOVE,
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
  type Vec2,
  type Vec3,
} from "./table.js";
import {
  type Item,
  LIGHTING,
  type Lighting,
  markList,
  type TableFlap,
  type TableSheet,
  tableList,
} from "./tableList.js";
import { type Language, lineLabel, placeLabel } from "./text.js";

/** Where the eye stands: on the table, as the prototype has it, or straight above the sheet. */
export type Position = keyof typeof PRESETS;

/**
 * The longer side, in cells, from which a sheet is first seen from above: on a large sheet the
 * table's view shortens the far rows past reading. A first guess, which a measurement of the
 * frame's time on the stand-in for a phone is to settle.
 */
export const ABOVE_FROM = 9;

/** Where the eye first stands over a sheet. */
export function firstPosition(rows: number, cols: number): Position {
  return Math.max(rows, cols) >= ABOVE_FROM ? "above" : "table";
}

const CANVAS_OPERATIONS: ReadonlySet<string> = new Set(["fold", "paint"]);
const CANVAS_GOALS: ReadonlySet<string> = new Set(["all_painted", "cells_painted"]);

/**
 * Whether the canvas draws the scene: a sheet that folds and is painted, with no wall and no
 * number, its goal none or one of paint. The rest — walls, pieces, paper in layers, numbers, the
 * goals of symmetry — the canvas does not draw yet, and the flat drawing lays them.
 */
export function onCanvas(scene: Scene): boolean {
  return (
    scene.operations.every(({ op }) => CANVAS_OPERATIONS.has(op.name)) &&
    (scene.goal === null || CANVAS_GOALS.has(scene.goal.goal.name)) &&
    scene.sheet.walls.size === 0 &&
    [...scene.sheet.marks.values()].every((mark) => mark.number === undefined)
  );
}

/** The canvas's box in CSS pixels, and its pixels to a CSS pixel. */
export interface CanvasSize {
  readonly width: number;
  readonly height: number;
  readonly dpr: number;
}

/** What a touch or a key asks of the sheet: a fold along a line with a side laid over, or a tap on a cell. */
export type Touch =
  | { readonly kind: "fold"; readonly line: GridLine; readonly side: Side }
  | { readonly kind: "cell"; readonly index: number };

/** One frame: what the canvas draws, whether the parts move, and whether more frames are wanted. */
export interface Frame {
  readonly items: readonly Item[];
  readonly moving: boolean;
  readonly animating: boolean;
}

// A flap turning: the spring's flap, its cells and the paint they carried as it began, and the
// time of its last frame.
interface Turning {
  readonly flap: Flap;
  readonly cells: readonly number[];
  readonly paint: ReadonlyMap<number, string>;
  readonly last: number;
  /** The learner let the drag go past half: the fold that follows along its line is this flap's. */
  readonly letGo?: boolean;
}

// A pointer pressed on the sheet: where on the canvas and on the table it went down, the cell
// there, when the flap last followed it, and whether it has gone far enough to be a drag.
interface Pressed {
  readonly at: Vec2;
  readonly from: Vec3;
  readonly index: number;
  t: number;
  lifted: boolean;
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
  #move?: { readonly from: Preset; readonly began: number };
  #fit?: Fit;
  // Whether the framing drawn last is still on its way to the one wanted.
  #gliding = true;
  #areas: readonly Area[] = [];
  #turning?: Turning;
  #pressed?: Pressed;
  #aim?: { readonly line: string; readonly side: Side };
  #hover?: string;
  #lit?: string;
  #screen: CanvasSize = { width: 0, height: 0, dpr: 1 };
  /** Every change is laid at once: the eye jumps, the flap is pressed, the paint is on. */
  reduced = false;
  /** How the light falls on the flap, as the theme's look has it. */
  lighting: Lighting = LIGHTING;

  constructor(picture: Picture, position: Position = firstPosition(picture.rows, picture.cols)) {
    this.#picture = picture;
    this.#shown = picture;
    this.#position = position;
  }

  /** The state the shell gave last. */
  get picture(): Picture {
    return this.#picture;
  }

  /** Where the eye stands, or goes to while it moves. */
  get position(): Position {
    return this.#position;
  }

  resize(screen: CanvasSize): void {
    this.#screen = screen;
    this.#gliding = true;
  }

  /**
   * A new scene, laid at once: the flap, the paint's coming on, the framing and the marked lines go,
   * and the eye stands where the new sheet's size puts it.
   */
  restart(picture: Picture): void {
    this.#picture = picture;
    this.#shown = picture;
    this.#after = undefined;
    this.#turning = undefined;
    this.#pressed = undefined;
    this.#ink.clear();
    this.#areas = [];
    this.#gliding = true;
    this.#move = undefined;
    this.#aim = undefined;
    this.#hover = undefined;
    this.#lit = undefined;
    this.#position = firstPosition(picture.rows, picture.cols);
  }

  /**
   * A new state, by the move that led to it, if any: a fold animated turns its flap — the one the
   * learner let go past half, where it is this fold's — and shows the state before it until the
   * flap is pressed; paint animated comes on; anything else is laid at once.
   */
  show(picture: Picture, move: Move | undefined, animate: boolean, now: number): void {
    // A fold still in the air passes its paint first, coming on from now, so that the next state
    // never takes it unseen.
    if (this.#after !== undefined) this.#press(this.#after, now);
    const before = this.#picture;
    const fresh = inked(before, picture);
    const aim = this.#aim;
    this.#aim = undefined;
    this.#picture = picture;
    this.#pressed = undefined;
    const fold = move?.fold as { line?: unknown } | undefined;
    const line = typeof fold?.line === "string" ? gridLine(fold.line) : undefined;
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
      this.#turning = kept;
      return;
    }
    const side = aim?.line === line.name ? aim.side : smaller(before, line);
    this.#turning = this.#flap(before, { line, side, turn: folding() }, now);
  }

  /** Ends a fold at once, the state laid as it is. */
  finish(): void {
    this.#turning = undefined;
    if (this.#after !== undefined) this.#press(this.#after, Number.NEGATIVE_INFINITY);
    this.#shown = this.#picture;
  }

  /** Sends the eye to the other place: in half a second, eased, or at once with reduced motion. */
  toggle(now: number): void {
    const from = this.#preset(now);
    this.#position = this.#position === "table" ? "above" : "table";
    this.#move = this.reduced ? undefined : { from, began: now };
  }

  /** Frames the parts named, the whole sheet where none of them is the sheet's. */
  frameParts(parts: readonly string[]): void {
    const { rows, cols } = this.#picture;
    const areas: Area[] = [];
    for (const id of parts) {
      const place = this.#picture.places.find((p) => p.name === id);
      const line = this.#picture.lines.find((l) => l.name === id);
      if (place !== undefined) areas.push(cellArea(rows, cols, place.index));
      else if (line !== undefined) {
        const [x, y] = tabPoint(rows, cols, line);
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

  /** A line's tab taken by a key: the fold along it, its smaller part laid over, or the other. */
  tab(line: GridLine, other: boolean): Touch {
    const near = smaller(this.#picture, line);
    const side: Side = other === (near === "a") ? "b" : "a";
    this.aim(line, side);
    return { kind: "fold", line, side };
  }

  // The flap of a fold on a picture, its cells and their paint.
  #flap(on: Picture, flap: Flap, now: number): Turning {
    const holes = new Set(on.places.filter((p) => p.hole).map((p) => p.index));
    const cells = sideCells(on.rows, on.cols, holes, flap.line, flap.side);
    const paint = new Map<number, string>();
    for (const i of cells) {
      const color = on.places[i]?.mark?.color;
      if (color !== undefined) paint.set(i, color);
    }
    return { flap, cells, paint, last: now };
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
    const to = PRESETS[this.#position];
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
   * the spring, and the
   * list is the sheet, its flap and the marks, in the canvas's own pixels.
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
    const moving = this.moving;
    const inking = [...this.#ink.values()].some((t) => now - t < SPRING.ink);
    if (!sized) return { items: [], moving, animating: false };
    const camera = cameraOf(
      eye,
      { ...drawn, f: drawn.f * dpr },
      Math.round(width * dpr),
      Math.round(height * dpr),
    );
    const items = [
      ...tableList(this.#sheet(now), this.#flapShown(), camera, dpr, this.lighting),
      ...markList(
        this.#picture,
        this.#picture.places.map((p) => p.name),
        marks,
        names,
        camera,
        dpr,
      ),
    ];
    return { items, moving, animating: moving || inking };
  }

  /** Whether the parts are moving: the eye going to its place, the framing gliding, a flap turning by itself. */
  get moving(): boolean {
    const phase = this.#turning?.flap.turn.phase;
    return (
      this.#move !== undefined ||
      (phase !== undefined && phase !== "drag") ||
      this.#gliding ||
      this.#screen.width <= 0
    );
  }

  #sheet(now: number): TableSheet {
    const shown = this.#shown;
    const on = new Set<string>();
    if (this.#hover !== undefined) on.add(this.#hover);
    if (this.#lit !== undefined) on.add(this.#lit);
    return {
      rows: shown.rows,
      cols: shown.cols,
      cells: shown.places.map((place) => {
        const color = place.mark?.color;
        const since = this.#ink.get(place.index);
        return {
          hole: place.hole,
          ...(color === undefined ? {} : { paint: color }),
          ink: since === undefined || this.reduced ? 1 : inkProgress(now - since),
          // The prototype outlines the goal's cells in violet, whatever colour it asks.
          ...(place.goal ? { goal: "violet" } : {}),
        };
      }),
      lines: this.#picture.lines,
      on,
    };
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
    };
  }

  /**
   * Each part's box in CSS pixels, from the canvas's top left corner moved by origin: a cell's
   * square as it lies, a line's tab; undefined while they move.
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
    for (const line of shown.lines) {
      const [x, y] = project(camera, tabPoint(shown.rows, shown.cols, line));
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
    return parts;
  }

  /**
   * A pointer goes down at a point of the canvas, in CSS pixels: a fold turning ends at once; on a
   * line's tab the fold along it, its smaller part laid over; on a cell the start of a tap or a drag.
   */
  down(point: Vec2, now: number): Touch | undefined {
    if (this.#turning !== undefined) this.finish();
    const shown = this.#picture;
    const camera = this.#camera(now);
    const tab = tabAt(camera, shown.rows, shown.cols, shown.lines, point, 1);
    if (tab !== undefined) return this.tab(tab, false);
    const from = rayPaper(camera, point);
    const index = cellAt(shown.rows, shown.cols, from);
    if (from !== undefined && index !== undefined) {
      this.#pressed = { at: point, from, index, t: now, lifted: false };
    }
    return undefined;
  }

  /**
   * The pointer moves: unpressed, it marks the tab it is over; pressed, past a short way on the
   * table it lifts the flap of the line it crosses and turns it to follow. Whether the canvas
   * has to be drawn anew.
   */
  move(point: Vec2, now: number): boolean {
    const shown = this.#picture;
    const camera = this.#camera(now);
    const pressed = this.#pressed;
    if (pressed === undefined) {
      const over = tabAt(camera, shown.rows, shown.cols, shown.lines, point, 1)?.name;
      const changed = over !== this.#hover;
      this.#hover = over;
      return changed;
    }
    const to = rayPaper(camera, point);
    if (to === undefined) return false;
    // A finger drifts a few pixels in a tap, more than a small cell's share: the drag starts
    // past both.
    const drifted = Math.hypot(point[0] - pressed.at[0], point[1] - pressed.at[1]) >= TAP_SLOP;
    if (!pressed.lifted && !(drifted && dragStarted(pressed.from, to))) return false;
    pressed.lifted = true;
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

  /**
   * The pointer goes up: a press that never became a drag is a tap on its cell; a flap turned past
   * half is the fold along its line, the flap laid on by the spring as the fold is shown; one short
   * of half springs back, or goes at once with reduced motion.
   */
  up(now: number): Touch | undefined {
    const pressed = this.#pressed;
    this.#pressed = undefined;
    if (pressed === undefined) return undefined;
    if (!pressed.lifted) return { kind: "cell", index: pressed.index };
    const turning = this.#turning;
    if (turning === undefined || turning.flap.turn.phase !== "drag") return undefined;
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

  /** The pointer is lost: a drag's flap goes at once. */
  cancel(): void {
    this.#pressed = undefined;
    if (this.#turning?.flap.turn.phase === "drag") this.#turning = undefined;
  }

  /** The pointer left the canvas: no tab is marked for it. */
  leave(): void {
    this.#hover = undefined;
  }
}
