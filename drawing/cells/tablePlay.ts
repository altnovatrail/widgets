// The sheet on the canvas as it plays, worked out apart from the document: the flap a fold or a drag
// turns and the paint that comes on, the piece chosen, dragged or going to its cell, the figures
// laid, carried or being drawn, the path drawn on from its end, the rectangle being drawn from its
// first corner, what a pointer touches through the
// inverse ray — a side to cut among them —, and the parts' boxes. The eye and the framing are
// `tableEye.ts`'s; what an operation lays and plays is its own module's. Time is the caller's, in
// milliseconds: the canvas's module gives each frame the time it is drawn at and replays the list
// it gets back.
import type { Move } from "../../kinds/cells/kind.js";
import type { DrawnPart } from "../../shell/widget.js";
import { type GridLine, gridLine } from "./geometry.js";
import { cornerTap, figureTap, type Side, type Toward, tabSide, tap } from "./gesture.js";
import { inked, type Picture, paperExtent, placeLook } from "./picture.js";
import type { Mark, TurnTo } from "./showing.js";
import { advance, dragFlap, type Flap, folding, inkProgress, release, SPRING } from "./spring.js";
import {
  type Area,
  cellArea,
  cellAt,
  chooseLine,
  dragStarted,
  inset,
  project,
  rayPaper,
  sideCells,
  TAB,
  TAP_SLOP,
  tabAt,
  tabPoint,
  tabSpots,
  type Vec2,
  type Vec3,
} from "./table.js";
import { type CanvasSize, type Position, TableEye } from "./tableEye.js";
import { figuresOf, passing } from "./tableFigures.js";
import type { Item } from "./tableItems.js";
import {
  LIGHTING,
  type Lighting,
  markList,
  type TableFlap,
  type TableSheet,
  tableList,
} from "./tableList.js";
import { aside, COUNTER, type Written, written } from "./tableNumbers.js";
import { follows, PATH, pathAsked, pathLine } from "./tablePath.js";
import { pieceSpots, piecesAt, type Slide, slideTime } from "./tablePieces.js";
import { rectanglesOf, spanned } from "./tableRectangle.js";
import { nearSide } from "./tableSides.js";
import { type Language, lineLabel, pieceLabel, placeLabel } from "./text.js";

/**
 * What a touch or a key asks of the sheet: a fold along a line with a side laid over; a tap on a
 * cell, on the piece it touched where it touched one, near the side it names where the scene cuts;
 * a piece dragged onto a cell; a drag from a cell onto another, or off the sheet, that lifts no
 * flap, where the scene cuts; a drag across cells, where the scene lays figures; a figure carried
 * from a cell of it to another cell, or off the sheet; the path drawn on by a drag from its end,
 * step by step until the rules refuse one, or its last step, which this drag drew, taken back by
 * the shell's undo; a rectangle drawn by a drag from a cell to the cell it is let go on, where
 * the scene draws rectangles and lays no figures; the eye turned by a drag begun off the sheet,
 * which moves every part.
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
  | { readonly kind: "rectangle"; readonly from: number; readonly to: number }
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
// press on a figure laid, the figure's cells, which a drag carries; whether it has been over a cell
// other than its own, without which a drag that draws a rectangle is a tap wavering.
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
  left: boolean;
}

/** The sheet on the canvas: the state the shell gave, what the canvas shows of it, the eye and the flap. */
export class TablePlay {
  #picture: Picture;
  // Whose paint the sheet shows: during a fold, the state before it until the flap is pressed.
  #shown: Picture;
  #after?: { readonly picture: Picture; readonly fresh: ReadonlySet<number> };
  // When each cell's paint came on; a cell missing has had it all along.
  #ink = new Map<number, number>();
  readonly #eye: TableEye;
  #turning?: Turning;
  #pressed?: Pressed;
  #aim?: { readonly line: string; readonly side: Side };
  #hover?: string;
  #lit?: string;
  // The lines the marks of the last frame drawn name.
  #marked: ReadonlySet<string> = new Set();
  // The piece the learner chose, which the next cell tapped sends there.
  #selected?: string;
  // A piece going to its cell.
  #slide?: Slide;
  #dropped?: { readonly name: string; readonly at: Vec3 };
  // The cells of the figure being drawn by taps or keys, in the order they were added.
  #hand: readonly number[] = [];
  // The rectangle's first corner, taken by a tap or a key, whose opposite corner comes next.
  #corner?: number;
  /**
   * The keyboard's cell while the canvas has the focus: the rectangle being drawn from a first
   * corner reaches it, so that the arrows draw it on live.
   */
  cursor?: number;
  /** Every change is laid at once: the eye jumps, the flap is pressed, the paint is on. */
  reduced = false;
  /** How the light falls on the flap, as the theme's look has it. */
  lighting: Lighting = LIGHTING;

  /** The eye first stands at the place given, or where the sheet and the canvas's width put it. */
  constructor(picture: Picture, position?: Position) {
    this.#picture = picture;
    this.#shown = picture;
    this.#eye = new TableEye(() => this.#picture, position);
  }

  /** The state the shell gave last. */
  get picture(): Picture {
    return this.#picture;
  }

  /** The place the eye stands at, goes to while it moves, or was turned off. */
  get position(): Position {
    return this.#eye.position;
  }

  /** Whether the eye stands, or goes, off its place, turned by a drag or the tutor. */
  get turned(): boolean {
    return this.#eye.turned;
  }

  /** The piece the learner has chosen, if any. */
  get selected(): string | undefined {
    return this.#selected;
  }

  /**
   * The canvas's size in CSS pixels; each with a width stands the eye where the sheet and that
   * width put it, at once, until its place is held.
   */
  resize(screen: CanvasSize): void {
    this.#eye.resize(screen);
  }

  /**
   * Holds the eye's place at every later width until the next scene: the learner has pressed or
   * keyed in the widget.
   */
  hold(): void {
    this.#eye.hold();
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
    this.#aim = undefined;
    this.#hover = undefined;
    this.#lit = undefined;
    this.#selected = undefined;
    this.#slide = undefined;
    this.#dropped = undefined;
    this.#hand = [];
    this.#corner = undefined;
    this.#eye.restart();
  }

  /** The cells of the figure being drawn by taps or keys. */
  get hand(): readonly number[] {
    return this.#hand;
  }

  /** The rectangle's first corner, taken by a tap or a key, if any. */
  get corner(): number | undefined {
    return this.#corner;
  }

  /**
   * Lets the figure being drawn by taps or keys go, and the rectangle's first corner: whether there
   * was either.
   */
  dropHand(): boolean {
    const had = this.#hand.length > 0 || this.#corner !== undefined;
    this.#hand = [];
    this.#corner = undefined;
    return had;
  }

  /**
   * A new state, by the move that led to it, if any: a fold animated turns its flap — the one the
   * learner let go past half, where it is this fold's — and shows the state before it until the
   * flap is pressed, or, for paper, laid; a piece animated goes to its cell from where it stood or
   * was let go; paint animated comes on; anything else is laid at once. The piece chosen is let go.
   * A move, the learner's or the tutor's, holds the eye's place.
   */
  show(picture: Picture, move: Move | undefined, animate: boolean, now: number): void {
    if (move !== undefined) this.#eye.hold();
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
    // A figure being drawn by taps, or a rectangle's first corner, is let go by any change of the
    // state, and by a refusal.
    this.#hand = [];
    this.#corner = undefined;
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
    this.#eye.toggle(now, this.reduced);
  }

  /**
   * Turns the eye as the tutor asks: to the place named, then to the azimuth and the elevation
   * given, each kept from where the eye stands, or from the place named, where not given; in half
   * a second, eased, or at once with reduced motion. Angles that a place has are that place.
   */
  turnTo(to: TurnTo, now: number): void {
    this.#eye.turnTo(to, now, this.reduced);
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
        const camera = this.#eye.camera(Number.POSITIVE_INFINITY);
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
    this.#eye.frame(areas);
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
   * says how to cut; whether the tap began a figure, so that it says how to lay one; whether it
   * took the rectangle's first corner, so that it says how to draw one.
   */
  tapCell(
    index: number,
    piece?: string,
    near?: Toward,
  ): {
    readonly move?: Move;
    readonly how?: true;
    readonly began?: true;
    readonly cornered?: true;
  } {
    const tapped = tap(this.#picture, this.#selected, index, piece, near, this.#hand, this.#corner);
    this.#selected = tapped.move === undefined ? tapped.selected : undefined;
    if (tapped.hand !== undefined) this.#hand = tapped.hand;
    this.#corner = tapped.corner;
    return {
      ...(tapped.move === undefined ? {} : { move: tapped.move }),
      ...(tapped.how === undefined ? {} : { how: tapped.how }),
      ...(tapped.hand?.length === 1 ? { began: true } : {}),
      ...(tapped.corner === undefined ? {} : { cornered: true }),
    };
  }

  /**
   * Shift and Enter on a cell where the scene draws rectangles and lays no figures: the rectangle
   * from the first corner taken to the cell, or the cell taken as its first corner, and whether it
   * was; undefined where the scene draws no rectangles. The piece chosen is let go.
   */
  rectangleCell(index: number): { readonly move?: Move; readonly cornered?: true } | undefined {
    const tapped = cornerTap(this.#picture, index, this.#corner);
    if (tapped === undefined) return undefined;
    this.#selected = undefined;
    this.#corner = tapped.corner;
    return {
      ...(tapped.move === undefined ? {} : { move: tapped.move }),
      ...(tapped.corner === undefined ? {} : { cornered: true }),
    };
  }

  // Whether a drag from a cell draws a rectangle: on a scene that draws rectangles and lays no
  // figures, a press on no piece and no figure.
  #framing(pressed: Pressed): boolean {
    const { operations } = this.#picture;
    return (
      operations.has("rectangle") &&
      !operations.has("polyomino") &&
      pressed.piece === undefined &&
      pressed.carry === undefined
    );
  }

  // The rectangle being drawn: by a drag, from the cell it went down on to the cell under the
  // finger, none while the finger is off the sheet; else from the first corner taken to the
  // keyboard's cell, or the corner alone.
  #rectangleHand() {
    const { rows, cols } = this.#picture;
    const pressed = this.#pressed;
    if (pressed?.lifted === true && this.#framing(pressed)) {
      const to = cellAt(rows, cols, pressed.to);
      return to === undefined ? undefined : spanned(cols, pressed.index, to);
    }
    const corner = this.#corner;
    return corner === undefined ? undefined : spanned(cols, corner, this.cursor ?? corner);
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

  /**
   * Draws a frame at a time: the eye goes on along its move, the framing a step toward the one
   * wanted, the flap by the spring, a piece on its way, and the list is the sheet, its flap and the
   * marks, in the canvas's own pixels. A canvas with no room asks for no frames.
   */
  draw(now: number, marks: readonly Mark[], names: boolean): Frame {
    const camera = this.#eye.draw(now, this.reduced);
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
    if (camera === undefined) return { items: [], moving, animating: false };
    const { dpr } = this.#eye.screen;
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
    return this.#going || this.#eye.spinning;
  }

  // Whether something moves by itself, and wants frames: an eye turned by a drag moves only as the
  // pointer does, and each of its moves draws a frame.
  get #going(): boolean {
    const phase = this.#turning?.flap.turn.phase;
    return (
      this.#eye.going || (phase !== undefined && phase !== "drag") || this.#slide !== undefined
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
    const pieces = piecesAt(this.#picture, this.#pressed, this.#slide, this.#selected, now);
    const path = pathLine(this.#picture, pieces.find((p) => p.name === PATH)?.at);
    const figures = figuresOf(
      this.#shown.figures,
      this.#picture.operations.has("polyomino"),
      this.#pressed?.lifted === true ? this.#pressed : undefined,
      this.#hand,
    );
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
      rectangles: rectanglesOf(this.#picture.rectangle, this.#rectangleHand()),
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
    const camera = this.#eye.camera(Number.POSITIVE_INFINITY);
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
    this.#eye.release();
    const shown = this.#picture;
    const camera = this.#eye.camera(now);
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
        left: false,
      };
    } else this.#eye.press(point);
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
    const spun = this.#eye.spin(point, now);
    if (spun !== undefined) return spun ? { kind: "turn" } : false;
    const shown = this.#picture;
    const camera = this.#eye.camera(now);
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
      return pathAsked(this.#picture, pressed, to);
    }
    if (!pressed.lifted && !(drifted && dragStarted(pressed.from, to))) return false;
    pressed.lifted = true;
    passing(shown.rows, shown.cols, pressed.to, to, pressed.passed);
    pressed.to = to;
    if (cellAt(shown.rows, shown.cols, to) !== pressed.index) pressed.left = true;
    // A piece or a figure follows the finger; where the scene lays figures, a drag draws one, and
    // where it draws rectangles, one, and lifts no flap: a fold goes by its tab or its key.
    if (
      pressed.piece !== undefined ||
      shown.operations.has("polyomino") ||
      shown.operations.has("rectangle")
    )
      return true;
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
   * The pointer goes up: a press that never became a drag is a tap on its cell; a piece carried
   * onto another cell goes there; a figure carried is let go on the cell under the finger, or off
   * the sheet; a flap turned past half is the fold along its line, the flap laid
   * on by the spring as the fold is shown; one short of half springs back, or goes at once with
   * reduced motion; a drag where the scene draws rectangles and lays no figures is the rectangle
   * from the cell it went down on to the cell it is let go on, and none let go off the sheet; a drag
   * that lifted no flap, where the scene lays figures, is a figure laid on
   * the cells it passed, and where it cuts, a cut from the cell it started on to the cell it ends
   * on, or off the sheet. A tap where the scene cuts names the side it went down nearest. A press
   * off the sheet asks nothing: its drag turned the eye as it went, and its tap is none.
   */
  up(now: number): Touch | undefined {
    this.#eye.release();
    const pressed = this.#pressed;
    this.#pressed = undefined;
    if (pressed === undefined) return undefined;
    // A drag that draws a rectangle and never left its cell is a tap: a finger wavering on a cell
    // takes a corner, and draws no rectangle of one cell over the one drawn.
    if (!pressed.lifted || (this.#framing(pressed) && !pressed.left)) {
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
    if (this.#framing(pressed)) {
      const { rows, cols } = this.#picture;
      const index = cellAt(rows, cols, pressed.to);
      return index === undefined
        ? undefined
        : { kind: "rectangle", from: pressed.index, to: index };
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
    this.#eye.release();
    if (this.#turning?.flap.turn.phase === "drag") this.#turning = undefined;
  }

  /** The pointer left the canvas: no tab is marked for it. */
  leave(): void {
    this.#hover = undefined;
  }
}
