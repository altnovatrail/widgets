// The drawing of the kind cells in the widget's document: the sheet as SVG — its places with the
// paper, the holes, the marks and the punches, the walls, the pieces, the tabs of the lines a fold
// follows, the goal as the sheet shows it —, a bar with the learner's undo and reset, and the
// learner's touches, keys and drags as moves. The logical state is the shell's: the drawing lays
// each version it is given, and a fold, a piece or paint still moving is the new version already.
// The tutor's handles of cells lay their showings here: the cells' names and the solver's answers.
import type { Move, Scene } from "../../kinds/cells/kind.js";
import type { State } from "../../kinds/cells/sheet.js";
import type { Size } from "../../protocol/messages.js";
import type {
  Answers,
  Change,
  Drawing,
  DrawnPart,
  Settings,
  Surface,
  View,
} from "../../shell/widget.js";
import {
  badge,
  between,
  cellRect,
  framing,
  type GridLine,
  gridLine,
  leastText,
  linePosition,
  type Point,
  type Rect,
  TAB,
  tabCentre,
  tabRect,
  toClient,
  toDrawing,
  turnSign,
  UNIT,
  unitsPerPixel,
  WALL,
  wallSegment,
  whole,
} from "./geometry.js";
import {
  type Dragged,
  dragged,
  drop,
  foldMove,
  hit,
  pieceAt,
  pieceRect,
  type Side,
  smaller,
  tabSide,
  tap,
} from "./gesture.js";
import { DURATION, ease, flap, foldAngle, foldLength, showsBack } from "./motion.js";
import {
  goalKinds,
  layersText,
  numberLook,
  type Picture,
  type Place,
  picture,
  placeLook,
} from "./picture.js";
import { barLines, layerOf, moveParts, type Showings, type Shown, solverMarks } from "./showing.js";
import {
  type Language,
  language,
  lineLabel,
  pieceLabel,
  placeLabel,
  refusal,
  rowLetter,
  text,
} from "./text.js";

const SVG = "http://www.w3.org/2000/svg";

/** A drag past this, in the drawing's units, is a drag and not a tap. */
const DRAG = 0.25 * UNIT;

// The pictograms of the pieces, drawn in a square of side 1 about their centre.
const glyphs: Record<string, string> = {
  knight:
    "M-0.17 0.3 L0.2 0.3 L0.2 0.18 C0.2 0.02 0.1 -0.06 0.12 -0.2 L0.02 -0.3 L-0.06 -0.22 L-0.22 -0.06 L-0.18 0.02 L-0.04 -0.04 C-0.12 0.08 -0.17 0.18 -0.17 0.3 Z",
  bishop:
    "M-0.18 0.3 L0.18 0.3 L0.12 0.18 C0.2 0.06 0.14 -0.12 0 -0.22 C-0.14 -0.12 -0.2 0.06 -0.12 0.18 Z M0 -0.32 A0.06 0.06 0 1 1 0 -0.2 A0.06 0.06 0 1 1 0 -0.32 Z",
  step: "M0 -0.2 A0.2 0.2 0 1 1 0 0.2 A0.2 0.2 0 1 1 0 -0.2 Z",
};

/** A fold, a piece or paint the drawing is moving: it ends by itself, or at once when asked. */
interface Motion {
  /** Lays its last frame and what follows it; quiet, it leaves the shell untold that it settled. */
  end(quiet?: boolean): void;
}

/** A drag the learner is making: of a piece, or of a part of the sheet across a line. */
interface Drag {
  readonly pointer: number;
  readonly from: Point;
  readonly start: ReturnType<typeof hit>;
  moved: boolean;
  piece?: string;
  fold?: Dragged;
}

/** The drawing of cells, made by the widget with the document it lays itself in. */
export class CellsDrawing implements Drawing<Scene, State, Move>, Showings {
  readonly #doc: Document;
  readonly #surface: Surface<Move>;
  #view?: View<Scene, State, Move>;
  #picture?: Picture;
  #lang: Language = "en";
  #reduced = false;
  #svg?: SVGSVGElement;
  #layers: Record<string, SVGGElement> = {};
  #bar?: {
    undo: HTMLButtonElement;
    reset: HTMLButtonElement;
    status: HTMLElement;
    solver: HTMLElement;
  };
  #all: Rect = { x: 0, y: 0, width: 1, height: 1 };
  #camera: Rect = this.#all;
  #motion?: Motion;
  #moving = false;
  #highlights: readonly string[] = [];
  #selected?: string;
  #focus = 0;
  #drag?: Drag;
  /** A fold the learner dragged and let go, which the next show goes on with. */
  #pending?: { readonly line: string; readonly side: Side; readonly angle: number };
  /** The height the widget last asked the host for, by its width; -1 while it has none. */
  #asked = -1;
  /** The layer of a graph the state shown lies in, found once for each view and graph. */
  #layer?: {
    readonly view: View<Scene, State, Move>;
    readonly layers: Answers<State, Move>["layers"];
    readonly index: number;
  };
  /** The tutor's showings of the solver, at the version they were computed for. */
  #tutor?: {
    readonly version: number;
    readonly answers: Answers<State, Move>;
    readonly shows: Set<Shown>;
  };
  /** Whether the tutor asked for the cells' names. */
  #names = false;
  /** The words' least size last set on the sheet. */
  #least = "";

  constructor(doc: Document, surface: Surface<Move>) {
    this.#doc = doc;
    this.#surface = surface;
  }

  start(view: View<Scene, State, Move>, settings: Settings): void {
    const doc = this.#doc;
    this.#view = view;
    this.#picture = picture(view.scene, view.state);
    this.#all = whole(this.#picture.rows, this.#picture.cols);
    this.#camera = this.#all;
    const root = doc.createElement("main");
    root.className = "cells";
    const bar = doc.createElement("div");
    bar.className = "bar";
    const undo = doc.createElement("button");
    undo.type = "button";
    undo.className = "undo";
    undo.addEventListener("click", () => this.#act(() => this.#surface.undo()));
    const reset = doc.createElement("button");
    reset.type = "button";
    reset.className = "reset";
    reset.addEventListener("click", () => this.#act(() => this.#surface.reset()));
    const status = doc.createElement("p");
    status.className = "status";
    status.setAttribute("aria-live", "polite");
    const solver = doc.createElement("p");
    solver.className = "solver";
    bar.append(undo, reset, status, solver);
    const svg = doc.createElementNS(SVG, "svg");
    svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
    svg.setAttribute("role", "application");
    svg.setAttribute("tabindex", "0");
    for (const name of ["labels", "sheet", "walls", "axis", "flap", "tabs", "pieces", "marks"]) {
      const layer = doc.createElementNS(SVG, "g");
      layer.setAttribute("class", name);
      svg.append(layer);
      this.#layers[name] = layer;
    }
    root.append(bar, svg);
    doc.body.replaceChildren(root);
    this.#svg = svg;
    this.#bar = { undo, reset, status, solver };
    svg.addEventListener("pointerdown", (event) => this.#down(event));
    svg.addEventListener("pointermove", (event) => this.#move(event));
    svg.addEventListener("pointerup", (event) => this.#up(event));
    svg.addEventListener("pointercancel", (event) => this.#cancel(event));
    svg.addEventListener("keydown", (event) => this.#key(event));
    // The keyboard's cursor shows while the sheet has the focus.
    svg.addEventListener("focus", () => this.#layMarks());
    svg.addEventListener("blur", () => this.#layMarks());
    doc.addEventListener("keydown", (event) => {
      const chord = (event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey;
      if (chord && event.key.toLowerCase() === "z") {
        event.preventDefault();
        this.#act(() => this.#surface.undo());
      }
    });
    this.settings(settings);
    this.#asked = this.#height();
    // A new width, or a bar that wraps onto another line, asks the host for another height; any
    // new box of the sheet moves its parts.
    const resized = new ResizeObserver(() => {
      this.#textSize(svg);
      const height = this.#height();
      if (height !== this.#asked) {
        this.#asked = height;
        this.#surface.resized();
      }
      if (!this.#moving) this.#surface.settled();
    });
    resized.observe(svg);
    resized.observe(bar);
  }

  show(view: View<Scene, State, Move>, change: Change<Move>): void {
    // A new state cuts the motion short; its parts are the new state's, which the shell asks next.
    this.#motion?.end(true);
    // What the solver showed answered a state the sheet no longer shows.
    if (this.#tutor?.version !== view.version) this.#tutor = undefined;
    const before = this.#picture as Picture;
    const after = picture(view.scene, view.state);
    this.#view = view;
    this.#picture = after;
    const pending = this.#pending;
    this.#pending = undefined;
    const move = change.move as Record<string, Record<string, unknown>> | undefined;
    if (!change.animate || move === undefined) {
      this.#lay();
      return;
    }
    const [name] = Object.keys(move);
    const inner = move[name as string] ?? {};
    const fresh = inked(before, after);
    if (name === "fold" && typeof inner.line === "string") {
      const line = gridLine(inner.line) as GridLine;
      const side = pending?.line === line.name ? pending.side : smaller(before, line);
      this.#fold(before, after, line, side, pending?.angle ?? 0, true, fresh);
    } else if (name === "paper" && typeof (inner.fold as { line?: unknown })?.line === "string") {
      const fold = inner.fold as { line: string; lay: string };
      const line = gridLine(fold.line) as GridLine;
      const side: Side = fold.lay === "left" || fold.lay === "top" ? "a" : "b";
      this.#fold(before, after, line, side, pending?.angle ?? 0, false, new Set());
    } else if (after.pieces.some((piece) => piece.name === name)) {
      this.#slide(before, after, name as string);
    } else {
      this.#lay(fresh);
    }
  }

  settings(settings: Settings): void {
    this.#lang = language(settings.language);
    this.#reduced = settings.reducedMotion;
    const html = this.#doc.documentElement;
    html.dataset.theme = settings.theme;
    html.lang = settings.language;
    if (this.#reduced) html.dataset.motion = "reduced";
    else delete html.dataset.motion;
    const said = text(this.#lang);
    const bar = this.#bar;
    if (bar !== undefined) {
      bar.undo.textContent = said.undo;
      bar.reset.textContent = said.reset;
    }
    if (this.#picture !== undefined) {
      this.#svg?.setAttribute("aria-label", said.sheet(this.#picture.rows, this.#picture.cols));
      if (!this.#moving) this.#lay();
    }
  }

  parts(): readonly DrawnPart[] | undefined {
    const shown = this.#picture;
    const svg = this.#svg;
    if (shown === undefined || svg === undefined || this.#moving) return undefined;
    const client = this.#client(svg);
    const box = (rect: Rect) => toClient(rect, this.#camera, client);
    const parts: DrawnPart[] = shown.places.map((place) => ({
      id: place.name,
      label: placeLabel(place, shown, this.#lang),
      box: box(cellRect(place.row, place.col)),
      look: placeLook(place, shown.pieces),
    }));
    for (const line of shown.lines) {
      parts.push({
        id: line.name,
        label: lineLabel(line.vertical, line.k, this.#lang),
        box: box(tabRect(line, shown.edge)),
        look: "",
      });
    }
    for (const piece of shown.pieces) {
      if (piece.cell === undefined) continue;
      const place = shown.places[piece.cell] as Place;
      parts.push({
        id: piece.name,
        label: pieceLabel(piece.name, place.name, this.#lang),
        box: box(pieceRect(shown, piece.name, place)),
        look: place.name,
      });
    }
    return parts;
  }

  #height(): number {
    const size = this.size();
    return size.height ?? -1;
  }

  size(): Size {
    const width = this.#doc.documentElement.clientWidth;
    const ratio = this.#all.width / this.#all.height;
    if (width <= 0) return { ratio };
    const bar = this.#bar?.undo.parentElement?.getBoundingClientRect().height ?? 0;
    return { width, height: Math.ceil(bar + width / ratio) };
  }

  highlight(parts: readonly string[]): void {
    this.#highlights = parts;
    this.#layMarks();
  }

  clear(): void {
    this.#tutor = undefined;
    this.#names = false;
    this.#layMarks();
    this.#laySolver();
    if (this.#camera !== this.#all) this.#turn(this.#all);
  }

  names(): void {
    this.#names = true;
    this.#layMarks();
  }

  solver(shown: Shown, answers: Answers<State, Move>, version: number): void {
    if (this.#tutor?.version !== version) this.#tutor = { version, answers, shows: new Set() };
    this.#tutor.shows.add(shown);
    this.#layMarks();
    this.#laySolver();
  }

  camera(parts: readonly string[]): void {
    const shown = this.#picture as Picture;
    const rects: Rect[] = [];
    for (const id of parts) {
      const place = shown.places.find((p) => p.name === id);
      const line = shown.lines.find((l) => l.name === id);
      const piece = shown.pieces.find((p) => p.name === id);
      if (place !== undefined) rects.push(cellRect(place.row, place.col));
      else if (line !== undefined) rects.push(tabRect(line, shown.edge));
      else if (piece?.cell !== undefined) {
        const at = shown.places[piece.cell] as Place;
        rects.push(cellRect(at.row, at.col));
      }
    }
    this.#turn(framing(rects, this.#all));
  }

  // The client box of the SVG element, in CSS pixels from the top left corner of the document.
  #client(svg: SVGSVGElement): Rect {
    const r = svg.getBoundingClientRect();
    const scroller = this.#doc.scrollingElement;
    return {
      x: r.left + (scroller?.scrollLeft ?? 0),
      y: r.top + (scroller?.scrollTop ?? 0),
      width: r.width,
      height: r.height,
    };
  }

  // Runs a motion: frame by frame with the time since it began, ending at its length, or at once
  // when another change comes. A frame the browser does not give, in a hidden frame among them,
  // the timer at its length makes up for.
  #animate(length: number, frame: (elapsed: number) => void, last: () => void): void {
    this.#moving = true;
    const began = performance.now();
    let done = false;
    let request = 0;
    const end = (quiet = false) => {
      if (done) return;
      done = true;
      cancelAnimationFrame(request);
      clearTimeout(timer);
      this.#motion = undefined;
      this.#moving = false;
      last();
      if (!quiet) this.#surface.settled();
    };
    const tick = (now: number) => {
      if (done) return;
      const elapsed = now - began;
      if (elapsed >= length) return end();
      frame(elapsed);
      request = requestAnimationFrame(tick);
    };
    const timer = setTimeout(() => end(), length + 100);
    this.#motion = { end };
    frame(0);
    request = requestAnimationFrame(tick);
  }

  // A fold: the part on a side of the line turns over it from the angle it was dragged to; the
  // paint it lays shows once it is pressed down; the sheet opens again where the fold opens it.
  #fold(
    before: Picture,
    after: Picture,
    line: GridLine,
    side: Side,
    from: number,
    opens: boolean,
    fresh: ReadonlySet<number>,
  ): void {
    const lifted = onSide(before, line, side);
    let pressed = false;
    this.#laySheet(before, { lifted });
    this.#layFlap(before, lifted, line, from);
    this.#animate(
      foldLength(from, opens),
      (elapsed) => {
        const angle = foldAngle(elapsed, from, opens) ?? 0;
        if (opens && !pressed && elapsed >= foldLength(from, false)) {
          pressed = true;
          this.#laySheet(after, { lifted, fresh });
          this.#layFlap(after, lifted, line, angle);
        }
        this.#turnFlap(line, angle);
      },
      () => this.#lay(opens ? new Set() : fresh),
    );
  }

  // A piece going to its new cell.
  #slide(before: Picture, after: Picture, name: string): void {
    const from = before.pieces.find((piece) => piece.name === name)?.cell;
    const to = after.pieces.find((piece) => piece.name === name)?.cell;
    this.#lay();
    const shape = this.#layers.pieces?.querySelector(`[data-piece="${name}"]`);
    if (from === undefined || to === undefined || shape === null || shape === undefined) return;
    const dx = ((from % after.cols) - (to % after.cols)) * UNIT;
    const dy = (Math.floor(from / after.cols) - Math.floor(to / after.cols)) * UNIT;
    const base = shape.getAttribute("transform") ?? "";
    this.#animate(
      DURATION.step,
      (elapsed) => {
        const k = 1 - ease(elapsed / DURATION.step);
        shape.setAttribute("transform", `translate(${dx * k} ${dy * k}) ${base}`);
      },
      () => shape.setAttribute("transform", base),
    );
  }

  // Turns the camera to frame a rectangle of the drawing.
  #turn(to: Rect): void {
    const from = this.#camera;
    this.#motion?.end();
    if (this.#reduced) {
      this.#camera = to;
      this.#viewBox();
      this.#surface.settled();
      return;
    }
    this.#animate(
      DURATION.camera,
      (elapsed) => {
        this.#camera = between(from, to, ease(elapsed / DURATION.camera));
        // The words' least size waits for the camera to stop: restyling every word at each frame
        // costs a large sheet its frames.
        this.#viewBox(false);
      },
      () => {
        this.#camera = to;
        this.#viewBox();
      },
    );
  }

  #viewBox(sized = true): void {
    const svg = this.#svg;
    if (svg === undefined) return;
    const { x, y, width, height } = this.#camera;
    svg.setAttribute("viewBox", `${x} ${y} ${width} ${height}`);
    if (sized) this.#textSize(svg);
  }

  // The least size of the drawing's words in its own units, which the look reads to keep them
  // readable however small the sheet is laid. Set through the style's object, which the bundle's
  // CSP allows where a style attribute would not be, and only when it changes.
  #textSize(svg: SVGSVGElement): void {
    const units = unitsPerPixel(this.#camera, this.#client(svg));
    if (units === undefined) return;
    const least = `${leastText(units)}px`;
    if (least !== this.#least) {
      this.#least = least;
      svg.style.setProperty("--least", least);
    }
  }

  // Lays the whole picture as it is, the cells given paint just now inked.
  #lay(fresh: ReadonlySet<number> = new Set()): void {
    const shown = this.#picture as Picture;
    const said = text(this.#lang);
    this.#all = whole(shown.rows, shown.cols);
    if (this.#camera.width >= this.#all.width) this.#camera = this.#all;
    this.#viewBox();
    this.#svg?.setAttribute("aria-label", said.sheet(shown.rows, shown.cols));
    this.#layLabels(shown);
    this.#laySheet(shown, { fresh });
    this.#layers.flap?.replaceChildren();
    this.#layWalls(shown);
    this.#layAxis(shown);
    this.#layTabs(shown);
    this.#layPieces(shown);
    this.#layMarks();
    this.#laySolver();
  }

  #layLabels(shown: Picture): void {
    const layer = this.#layers.labels as SVGGElement;
    layer.replaceChildren();
    for (let row = 0; row < shown.rows; row++) {
      layer.append(this.#text(-0.45 * UNIT, (row + 0.5) * UNIT, rowLetter(row), "name"));
    }
    for (let col = 0; col < shown.cols; col++) {
      layer.append(
        this.#text((col + 0.5) * UNIT, (shown.rows + 0.42) * UNIT, String(col + 1), "name"),
      );
    }
  }

  // The places of the sheet; those lifted by a fold are left to its flap, the table showing there.
  #laySheet(
    shown: Picture,
    how: { readonly lifted?: ReadonlySet<number>; readonly fresh?: ReadonlySet<number> },
  ): void {
    const layer = this.#layers.sheet as SVGGElement;
    layer.replaceChildren();
    for (const place of shown.places) {
      const lifted = how.lifted?.has(place.index) === true;
      layer.append(
        this.#place(place, lifted ? "none" : place.paper, how.fresh?.has(place.index) === true),
      );
    }
  }

  // One place: the paper or the table, its mark, its number, its layers, a punch, the goal there.
  #place(place: Place, paper: Place["paper"], fresh: boolean): SVGGElement {
    const g = this.#el("g", { class: "place", "data-cell": place.name });
    const { x, y } = cellRect(place.row, place.col);
    const square = (inset: number, kind: string) =>
      this.#el("rect", {
        x: x + inset * UNIT,
        y: y + inset * UNIT,
        width: UNIT * (1 - 2 * inset),
        height: UNIT * (1 - 2 * inset),
        class: kind,
      });
    if (place.hole) {
      g.append(square(0.08, "hole"));
      return g;
    }
    if (paper === "none") {
      g.append(square(0, "table"));
      return g;
    }
    g.append(square(0, paper === "back" ? "paper back" : "paper"));
    const color = paper === "flat" ? place.mark?.color : undefined;
    if (color !== undefined) g.append(square(0.06, `ink c-${color}${fresh ? " fresh" : ""}`));
    const number = paper === "flat" ? numberLook(place) : undefined;
    if (number !== undefined) {
      g.append(this.#text(x + UNIT / 2, y + UNIT / 2, number.text, number.kind));
    }
    if (place.punched) {
      g.append(
        this.#el("circle", {
          cx: x + UNIT / 2,
          cy: y + UNIT / 2,
          r: 0.22 * UNIT,
          class: `punch${fresh ? " fresh" : ""}`,
        }),
      );
    }
    if (place.goal) {
      const [under, outline] = goalKinds((this.#picture as Picture).color);
      g.append(square(0.16, under), square(0.16, outline));
    }
    // The count of layers over the goal's outline, which would cut across it.
    if (place.layers > 1) {
      const { rect, centre } = badge(place.row, place.col);
      g.append(
        this.#el("rect", { ...rect, rx: rect.height / 2, class: "badge" }),
        this.#text(centre.x, centre.y, layersText(place.layers), "layers"),
      );
    }
    for (const target of place.targets) {
      const cx = x + UNIT / 2;
      const cy = y + UNIT / 2;
      // The piece's own glyph, pale, says whose goal the circle is.
      g.append(
        this.#el("path", {
          d: glyphs[target] ?? (glyphs.step as string),
          transform: `translate(${cx} ${cy}) scale(${0.62 * UNIT})`,
          class: "target-glyph",
        }),
        this.#el("circle", { cx, cy, r: 0.4 * UNIT, class: "target", "data-piece": target }),
      );
    }
    return g;
  }

  // The part on a side of a line, laid as a flap the fold turns.
  #layFlap(shown: Picture, lifted: ReadonlySet<number>, line: GridLine, angle: number): void {
    const layer = this.#layers.flap as SVGGElement;
    layer.replaceChildren();
    for (const place of shown.places) {
      if (lifted.has(place.index) && !place.hole && place.paper !== "none") {
        layer.append(this.#place(place, place.paper, false));
      }
    }
    this.#turnFlap(line, angle);
  }

  #turnFlap(line: GridLine, angle: number): void {
    const layer = this.#layers.flap as SVGGElement;
    layer.setAttribute("transform", `matrix(${flap(line, angle).join(" ")})`);
    layer.classList.toggle("back", showsBack(angle));
  }

  #layWalls(shown: Picture): void {
    const layer = this.#layers.walls as SVGGElement;
    layer.replaceChildren();
    for (const wall of shown.walls) {
      layer.append(
        this.#el("line", {
          ...wallSegment(wall, shown.rows, shown.cols),
          "stroke-width": WALL,
          class: "wall",
        }),
      );
    }
  }

  // A mirror line or the centre of a quarter turn, which the goal of symmetry reads.
  #layAxis(shown: Picture): void {
    const layer = this.#layers.axis as SVGGElement;
    layer.replaceChildren();
    const line = shown.mirror === undefined ? undefined : gridLine(shown.mirror);
    if (line !== undefined) {
      const at = linePosition(line);
      layer.append(
        this.#el(
          "line",
          line.vertical
            ? { x1: at, y1: -0.15 * UNIT, x2: at, y2: (shown.rows + 0.15) * UNIT, class: "mirror" }
            : { x1: -0.15 * UNIT, y1: at, x2: (shown.cols + 0.15) * UNIT, y2: at, class: "mirror" },
        ),
      );
    }
    if (shown.turn) {
      const cx = (shown.cols * UNIT) / 2;
      const cy = (shown.rows * UNIT) / 2;
      const sign = turnSign({ x: cx, y: cy }, 0.35 * UNIT);
      layer.append(
        this.#el("path", { d: sign.arc, class: "turn" }),
        this.#el("path", { d: sign.head, class: "centre" }),
        this.#el("circle", { cx, cy, r: 0.06 * UNIT, class: "centre" }),
      );
    }
  }

  #layTabs(shown: Picture): void {
    const layer = this.#layers.tabs as SVGGElement;
    layer.replaceChildren();
    for (const line of shown.lines) {
      const { x, y } = tabCentre(line, shown.edge);
      const tab = this.#el("g", {
        class: "tab",
        "data-line": line.name,
        role: "button",
        tabindex: "0",
        "aria-label": lineLabel(line.vertical, line.k, this.#lang),
      });
      tab.append(
        this.#el("circle", { cx: x, cy: y, r: TAB, class: "disc" }),
        this.#el(
          "line",
          line.vertical
            ? { x1: x, y1: y - TAB * 0.55, x2: x, y2: y + TAB * 0.55, class: "dash" }
            : { x1: x - TAB * 0.55, y1: y, x2: x + TAB * 0.55, y2: y, class: "dash" },
        ),
      );
      tab.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        event.stopPropagation();
        const side = tabSide(shown, line);
        this.#play(foldMove(shown, line, event.shiftKey ? (side === "a" ? "b" : "a") : side));
      });
      layer.append(tab);
    }
  }

  #layPieces(shown: Picture): void {
    const layer = this.#layers.pieces as SVGGElement;
    layer.replaceChildren();
    for (const piece of shown.pieces) {
      if (piece.cell === undefined) continue;
      const place = shown.places[piece.cell] as Place;
      const r = pieceRect(shown, piece.name, place);
      const g = this.#el("g", {
        class: `piece${this.#selected === piece.name ? " selected" : ""}`,
        "data-piece": piece.name,
        transform: `translate(${r.x + r.width / 2} ${r.y + r.height / 2}) scale(${r.width})`,
      });
      g.append(
        this.#el("circle", { r: 0.5, class: "token" }),
        this.#el("path", { d: glyphs[piece.name] ?? (glyphs.step as string), class: "glyph" }),
      );
      layer.append(g);
    }
  }

  // The cells' names, the lesson's parts and its next move, the solver's showings, the tutor's
  // highlights, the keyboard's cell.
  #layMarks(): void {
    const shown = this.#picture;
    const layer = this.#layers.marks;
    if (shown === undefined || layer === undefined) return;
    layer.replaceChildren();
    const lesson = this.#view?.lesson;
    if (this.#names) {
      for (const place of shown.places) {
        const { x, y } = cellRect(place.row, place.col);
        layer.append(this.#text(x + 0.06 * UNIT, y + 0.2 * UNIT, place.name, "cellname"));
      }
    }
    const mark = (id: string, kind: string, label?: string) => {
      const place = shown.places.find((p) => p.name === id);
      const line = shown.lines.find((l) => l.name === id);
      const piece = shown.pieces.find((p) => p.name === id);
      if (place !== undefined) {
        const { x, y } = cellRect(place.row, place.col);
        layer.append(
          this.#el("rect", { x: x + 2, y: y + 2, width: UNIT - 4, height: UNIT - 4, class: kind }),
        );
        if (label !== undefined) {
          // Inside the cell, from its corner leftwards, however many moves it numbers.
          layer.append(this.#text(x + UNIT - 4, y + UNIT - 8, label, "step-number in-cell"));
        }
      } else if (line !== undefined) {
        const at = linePosition(line);
        layer.append(
          this.#el(
            "line",
            line.vertical
              ? { x1: at, y1: 0, x2: at, y2: shown.rows * UNIT, class: `${kind} along` }
              : { x1: 0, y1: at, x2: shown.cols * UNIT, y2: at, class: `${kind} along` },
          ),
        );
        const { x, y } = tabCentre(line, shown.edge);
        layer.append(this.#el("circle", { cx: x, cy: y, r: TAB + 3, class: kind }));
        // On the tab itself, which lies within the drawing on every side.
        if (label !== undefined) layer.append(this.#text(x, y, label, "step-number"));
      } else if (piece?.cell !== undefined) {
        const r = pieceRect(shown, piece.name, shown.places[piece.cell] as Place);
        layer.append(
          this.#el("circle", {
            cx: r.x + r.width / 2,
            cy: r.y + r.height / 2,
            r: r.width / 2 + 3,
            class: kind,
          }),
        );
      }
    };
    for (const id of lesson?.parts ?? []) mark(id, "lesson");
    const next = lesson?.solver?.shows.includes("best_path")
      ? lesson.solver.best[0]?.move
      : undefined;
    if (next !== undefined) {
      for (const id of moveParts(shown, next)) mark(id, "hint");
    }
    const tutor = this.#tutor;
    if (tutor !== undefined) {
      for (const { id, kind, label } of solverMarks(shown, tutor.answers, tutor.shows)) {
        mark(id, kind, label);
      }
    }
    for (const id of this.#highlights) mark(id, "highlight");
    if (this.#doc.activeElement === this.#svg) {
      const place = shown.places[this.#focus];
      if (place !== undefined) mark(place.name, "cursor");
    }
  }

  // What a lesson's step or the tutor shows of the solver in the bar. The layer of the graph the
  // state lies in is found once for each view and graph, and only where the graph is shown: a graph
  // may hold the kind's limit of states, too many to key again at each lay.
  #laySolver(): void {
    const out = this.#bar?.solver;
    const view = this.#view;
    if (out === undefined || view === undefined) return;
    const lines = barLines(text(this.#lang), view.lesson?.solver, this.#tutor, (layers) => {
      if (this.#layer?.view !== view || this.#layer.layers !== layers) {
        this.#layer = { view, layers, index: layerOf(layers, view.state) };
      }
      return this.#layer.index;
    });
    out.textContent = lines.join(" — ");
    out.hidden = lines.length === 0;
  }

  #say(words: string): void {
    if (this.#bar !== undefined) this.#bar.status.textContent = words;
  }

  // An act of the learner on the whole widget, its undo or reset: what it shows is the shell's.
  #act(act: () => boolean): void {
    this.#selected = undefined;
    this.#say("");
    act();
  }

  // A move of the learner's: the shell plays it, and the drawing says why where the rules refuse.
  #play(move: Move): void {
    this.#selected = undefined;
    this.#say("");
    const taken = this.#surface.play(move);
    if (!taken.ok) {
      this.#say(refusal(taken.reason, this.#lang));
      this.#lay();
    }
  }

  #point(event: PointerEvent): Point {
    const svg = this.#svg as SVGSVGElement;
    const r = svg.getBoundingClientRect();
    return toDrawing({ x: event.clientX, y: event.clientY }, this.#camera, {
      x: r.left,
      y: r.top,
      width: r.width,
      height: r.height,
    });
  }

  #down(event: PointerEvent): void {
    const shown = this.#picture;
    if (shown === undefined || this.#drag !== undefined) return;
    if (this.#moving) this.#motion?.end();
    event.preventDefault();
    this.#svg?.setPointerCapture?.(event.pointerId);
    const from = this.#point(event);
    const start = hit(shown, from);
    this.#drag = { pointer: event.pointerId, from, start, moved: false };
    if (start.kind === "cell") this.#drag.piece = pieceAt(shown, start.index, from);
  }

  #move(event: PointerEvent): void {
    const drag = this.#drag;
    const shown = this.#picture;
    if (drag === undefined || shown === undefined || drag.pointer !== event.pointerId) return;
    const at = this.#point(event);
    if (!drag.moved && Math.hypot(at.x - drag.from.x, at.y - drag.from.y) < DRAG) return;
    drag.moved = true;
    if (drag.piece !== undefined) {
      const shape = this.#layers.pieces?.querySelector(`[data-piece="${drag.piece}"]`);
      const place = shown.places[shown.pieces.find((p) => p.name === drag.piece)?.cell ?? -1];
      if (shape !== null && shape !== undefined && place !== undefined) {
        const r = pieceRect(shown, drag.piece, place);
        shape.setAttribute("transform", `translate(${at.x} ${at.y}) scale(${r.width})`);
      }
      return;
    }
    if (drag.start.kind !== "cell" || shown.lines.length === 0) return;
    const fold = dragged(shown, drag.from, at);
    if (fold === undefined) {
      if (drag.fold !== undefined) this.#lay();
      drag.fold = undefined;
      return;
    }
    if (drag.fold?.line.name !== fold.line.name || drag.fold.side !== fold.side) {
      const lifted = onSide(shown, fold.line, fold.side);
      this.#laySheet(shown, { lifted });
      this.#layFlap(shown, lifted, fold.line, 0);
    }
    drag.fold = fold;
    this.#turnFlap(fold.line, Math.PI * fold.progress);
  }

  #up(event: PointerEvent): void {
    const drag = this.#drag;
    const shown = this.#picture;
    if (drag === undefined || shown === undefined || drag.pointer !== event.pointerId) return;
    this.#drag = undefined;
    const at = this.#point(event);
    if (!drag.moved) {
      if (drag.start.kind === "line") {
        const line = drag.start.line;
        this.#play(foldMove(shown, line, tabSide(shown, line)));
      } else if (drag.start.kind === "cell") {
        this.#focus = drag.start.index;
        this.#tap(drag.start.index, drag.piece);
      }
      return;
    }
    if (drag.piece !== undefined) {
      const end = hit(shown, at);
      if (
        end.kind === "cell" &&
        shown.pieces.find((p) => p.name === drag.piece)?.cell !== end.index
      ) {
        this.#play(drop(shown, drag.piece, end.index));
      } else this.#lay();
      return;
    }
    const fold = drag.fold;
    if (fold === undefined) return;
    if (fold.progress > 0.5) {
      this.#pending = { line: fold.line.name, side: fold.side, angle: Math.PI * fold.progress };
      this.#play(foldMove(shown, fold.line, fold.side));
      this.#pending = undefined;
    } else this.#lay();
  }

  #cancel(event: PointerEvent): void {
    if (this.#drag?.pointer !== event.pointerId) return;
    this.#drag = undefined;
    this.#lay();
  }

  #tap(index: number, touched?: string): void {
    const shown = this.#picture as Picture;
    const tapped = tap(shown, this.#selected, index, touched);
    if (tapped.move !== undefined) {
      this.#play(tapped.move);
      return;
    }
    this.#selected = tapped.selected;
    this.#layPieces(shown);
    this.#layMarks();
  }

  #key(event: KeyboardEvent): void {
    const shown = this.#picture;
    if (shown === undefined || event.target !== this.#svg) return;
    const steps: Record<string, readonly [number, number]> = {
      ArrowUp: [-1, 0],
      ArrowDown: [1, 0],
      ArrowLeft: [0, -1],
      ArrowRight: [0, 1],
    };
    const step = steps[event.key];
    if (step !== undefined) {
      event.preventDefault();
      const row = Math.min(
        shown.rows - 1,
        Math.max(0, Math.floor(this.#focus / shown.cols) + step[0]),
      );
      const col = Math.min(shown.cols - 1, Math.max(0, (this.#focus % shown.cols) + step[1]));
      this.#focus = row * shown.cols + col;
      this.#say(placeLabel(shown.places[this.#focus] as Place, shown, this.#lang));
      this.#layMarks();
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      this.#tap(this.#focus);
    }
  }

  #text(x: number, y: number, words: string, kind: string): SVGTextElement {
    const t = this.#el("text", { x, y, class: kind });
    t.textContent = words;
    return t as SVGTextElement;
  }

  #el<K extends keyof SVGElementTagNameMap>(
    name: K,
    attributes: Record<string, string | number>,
  ): SVGElementTagNameMap[K] {
    const element = this.#doc.createElementNS(SVG, name);
    for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, String(value));
    return element;
  }
}

/** The cells on a side of a line, by index. */
function onSide(shown: Picture, line: GridLine, side: Side): ReadonlySet<number> {
  return new Set(
    shown.places
      .filter((place) => {
        const at = line.vertical ? place.col : place.row;
        return at < line.k === (side === "a");
      })
      .map((place) => place.index),
  );
}

/** The cells whose colour a change laid. */
function inked(before: Picture, after: Picture): ReadonlySet<number> {
  return new Set(
    after.places
      .filter(
        (place) =>
          place.mark?.color !== undefined &&
          place.mark.color !== before.places[place.index]?.mark?.color,
      )
      .map((place) => place.index),
  );
}
