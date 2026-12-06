// The panel of balance as SVG in the widget's document: the balances with their things, the options
// as pills, the row of the chain with the things its places hold, or rows of shapes and numbers with
// their beams and Pip's box, each shape's number written in it and what is taken off struck; the
// option chosen, the thing supposed with the balances that break it, the place chosen, the number
// and the shape chosen, and the "=" of a tipped row, marked over the panel; the
// learner's taps and keys as moves; and the marks of a lesson's step, the tutor's highlights and
// the keys' cursor; and the solver's showings the tutor asks for — the lower pans and the option
// that answers ringed, the chain laid faded on the row, on rows the shapes' numbers and the number
// asked written in the solver's colour. What lies where and what a touch means is
// worked out in layout.ts, rows.ts, picture.ts, gesture.ts, rowGesture.ts, showing.ts,
// rowShowing.ts and answer.ts; this module lays it
// and listens. Nothing moves: a tap lays the panel anew at once.
import type { Move, Scene, State } from "../../kinds/balance/kind.js";
import type { Size } from "../../shell/messages.js";
import type { Change, Drawing, DrawnPart, Settings, Surface, View } from "../../shell/widget.js";
import {
  type Box,
  type Fit,
  fitOf,
  framing,
  onScreen,
  onStage,
  type Point,
  whole,
} from "../frame.js";
import { keyLetter } from "../keys.js";
import { attributes, type Drawn } from "../line/shapes.js";
import { placed as placedAt } from "../line/thing.js";
import {
  joined,
  type Showing,
  type Showings,
  showingMarks,
  shownItems,
  shownRow,
} from "./answer.js";
import { cursorStep, hit, type Tap, type Target, tap, tapOn, targets } from "./gesture.js";
import { type Layout, layout, placed } from "./layout.js";
import { rowFigures, type Shown, shownFigures } from "./picture.js";
import { drawnItems, type RowsHeld, rowMarks, rowStrokes, rowsHeldOf } from "./rowShowing.js";
import {
  cursorSaid,
  heldOf,
  markBox,
  panelMarks,
  partBoxes,
  rowThings,
  shownParts,
} from "./showing.js";
import { type Language, language, said, tapSaid } from "./text.js";

const SVG = "http://www.w3.org/2000/svg";

/** The panel's width before the widget has one: the test host's. */
const NOMINAL = 640;

export class BalanceDrawing implements Drawing<Scene, State, Move>, Showings {
  readonly #doc: Document;
  readonly #surface: Surface<Move>;
  #view?: View<Scene, State, Move>;
  #layout?: Layout;
  #lang: Language = "en";
  #root?: HTMLElement;
  #svg?: SVGSVGElement;
  #status?: HTMLElement;
  #highlights: readonly string[] = [];
  /** The solver's showings, made at the state of a version, until another is laid or clear. */
  #showing?: { readonly shown: Showing; readonly version: number };
  #framed?: Box;
  /** The parts the camera frames, so a new width frames them again on its layout. */
  #cameraParts: readonly string[] = [];
  #focus = 0;
  /** The place of the row chosen, from 1, until a new state or a tap lets it go. */
  #place: number | null = null;
  /** On rows of shapes, the shape chosen, every copy of it, until a new state or a tap lets it go. */
  #shape: string | null = null;
  /**
   * A touch's start on the layout it began on: a new scene or width lays the parts anew under the
   * finger, so a touch that ends on another layout taps nothing.
   */
  #press?: { readonly id: number; readonly at: Point; readonly on: Layout };
  /** The height the widget last asked the host for; -1 while it has none. */
  #asked = -1;
  /** The shell is owed word once the parts stand. */
  #owed = false;

  constructor(doc: Document, surface: Surface<Move>) {
    this.#doc = doc;
    this.#surface = surface;
  }

  start(view: View<Scene, State, Move>, settings: Settings): void {
    const doc = this.#doc;
    const root = doc.createElement("main");
    root.className = "balance";
    const svg = doc.createElementNS(SVG, "svg");
    svg.setAttribute("tabindex", "0");
    svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
    const status = doc.createElement("p");
    status.className = "status";
    status.setAttribute("aria-live", "polite");
    root.append(svg, status);
    doc.body.replaceChildren(root);
    this.#root = root;
    this.#svg = svg;
    this.#status = status;
    svg.addEventListener("pointerdown", (event) => this.#down(event));
    svg.addEventListener("pointerup", (event) => this.#up(event));
    svg.addEventListener("pointercancel", () => {
      this.#press = undefined;
    });
    svg.addEventListener("keydown", (event) => this.#key(event));
    svg.addEventListener("focus", () => this.#lay());
    svg.addEventListener("blur", () => this.#lay());
    doc.addEventListener("keydown", (event) => {
      const chord = (event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey;
      if (chord && keyLetter(event.key, event.code) === "z") {
        event.preventDefault();
        this.#say("");
        this.#surface.undo();
      }
    });
    this.#view = view;
    this.#lang = language(settings.language);
    this.#layout = layout(view.scene, this.#width(), this.#lang);
    this.settings(settings);
    this.#asked = this.size().height ?? -1;
    new ResizeObserver(() => {
      const width = this.#width();
      if (width !== this.#layout?.width) this.#relay();
      const height = this.size().height ?? -1;
      if (height !== this.#asked) {
        this.#asked = height;
        this.#surface.resized();
      }
      this.#owed = true;
      this.#lay();
    }).observe(root);
  }

  show(view: View<Scene, State, Move>, _change: Change<Move>): void {
    // A new scene, and every new state — the tap that filled the place, an undo, the tutor's move —,
    // lets the place chosen go, and the shape chosen.
    const scene = view.scene !== this.#view?.scene;
    if (scene || view.version !== this.#view?.version) {
      this.#place = null;
      this.#shape = null;
      this.#showing = undefined;
    }
    this.#view = view;
    if (scene) {
      this.#focus = 0;
      this.#framed = undefined;
      this.#cameraParts = [];
      this.#relay();
    }
    this.#lay();
  }

  settings(settings: Settings): void {
    const lang = language(settings.language);
    const html = this.#doc.documentElement;
    html.dataset.theme = settings.theme;
    html.lang = settings.language;
    if (lang !== this.#lang) {
      // The options' words where the scene gives none are the interface's, so the panel is laid
      // anew in the new language.
      this.#lang = lang;
      this.#relay();
      this.#owed = true;
    }
    this.#lay();
  }

  parts(): readonly DrawnPart[] | undefined {
    const svg = this.#svg;
    const view = this.#view;
    const l = this.#layout;
    if (svg === undefined || view === undefined || l === undefined) return undefined;
    const scroller = this.#doc.scrollingElement;
    const dx = scroller?.scrollLeft ?? 0;
    const dy = scroller?.scrollTop ?? 0;
    const r = svg.getBoundingClientRect();
    const fit = this.#fit();
    return shownParts(view.scene, view.state, l, this.#lang).map((p) => {
      const b = onScreen(fit, p.box);
      return {
        id: p.id,
        label: p.label,
        look: p.look,
        box: { x: b.x + r.left + dx, y: b.y + r.top + dy, width: b.width, height: b.height },
      };
    });
  }

  size(): Size {
    const width = this.#doc.documentElement.clientWidth;
    const root = this.#root;
    if (width <= 0 || root === undefined) return { ratio: 2 };
    return { width, height: Math.ceil(root.getBoundingClientRect().height) };
  }

  highlight(parts: readonly string[]): void {
    this.#highlights = parts;
    this.#lay();
  }

  clear(): void {
    this.#showing = undefined;
    if (this.#framed !== undefined) this.#owed = true;
    this.#framed = undefined;
    this.#cameraParts = [];
    this.#lay();
  }

  shows(showing: Showing, version: number): void {
    const before = this.#showing;
    this.#showing = {
      shown: before?.version === version ? joined(before.shown, showing) : showing,
      version,
    };
    this.#lay();
  }

  camera(parts: readonly string[]): void {
    if (this.#layout === undefined) return;
    this.#cameraParts = parts;
    this.#framed = this.#frameOf(parts);
    this.#owed = true;
    this.#lay();
  }

  // Lays the panel anew for the scene, the width and the language, the camera framing its parts
  // again on it.
  #relay(): void {
    const view = this.#view;
    if (view === undefined) return;
    this.#layout = layout(view.scene, this.#width(), this.#lang);
    this.#framed = this.#frameOf(this.#cameraParts);
  }

  // The view that frames the parts named on the layout now, or the whole panel where none is.
  #frameOf(parts: readonly string[]): Box | undefined {
    const l = this.#layout;
    const view = this.#view;
    if (l === undefined || view === undefined || parts.length === 0) return undefined;
    const boxes = partBoxes(view.scene, l, this.#lang);
    const named = parts.flatMap((id) => {
      const box = boxes.get(id);
      return box === undefined ? [] : [box];
    });
    return named.length === 0 ? undefined : framing(l, named);
  }

  #width(): number {
    const width = this.#root?.clientWidth ?? 0;
    return width > 0 ? width : NOMINAL;
  }

  #fit(): Fit {
    const l = this.#layout as Layout;
    return fitOf(this.#framed ?? whole(l), l);
  }

  #say(words: string): void {
    if (this.#status !== undefined) this.#status.textContent = words;
  }

  #targets(): readonly Target[] {
    const view = this.#view;
    const l = this.#layout;
    return view === undefined || l === undefined ? [] : targets(view.scene, l);
  }

  // A tap on a target: its move played, or the place it chooses and what the panel says of it.
  #tap(next: Tap | undefined): void {
    if (next === undefined) return;
    this.#place = next.place;
    this.#shape = next.shape ?? null;
    const taken = next.move === undefined ? undefined : this.#surface.play(next.move);
    this.#say(tapSaid(next, taken?.ok ?? true, this.#lang));
    this.#lay();
  }

  #point(event: PointerEvent): Point {
    const r = (this.#svg as SVGSVGElement).getBoundingClientRect();
    return onStage(this.#fit(), { x: event.clientX - r.left, y: event.clientY - r.top });
  }

  #down(event: PointerEvent): void {
    if (!event.isPrimary || this.#layout === undefined) return;
    this.#press = { id: event.pointerId, at: this.#point(event), on: this.#layout };
  }

  #up(event: PointerEvent): void {
    const press = this.#press;
    const l = this.#layout;
    const view = this.#view;
    // Another finger lifted keeps the press of the one that taps.
    if (press === undefined || press.id !== event.pointerId) return;
    this.#press = undefined;
    if (press.on !== l) return;
    if (view === undefined) return;
    const to = this.#point(event);
    const id = hit(view.scene, l, to)?.id;
    const at = this.#targets().findIndex((t) => t.id === id);
    if (at >= 0) this.#focus = at;
    this.#tap(tap(view.scene, l, press.at, to, this.#place, this.#shape));
  }

  #key(event: KeyboardEvent): void {
    const view = this.#view;
    if (view === undefined || event.target !== this.#svg) return;
    const bare = !event.ctrlKey && !event.metaKey && !event.altKey;
    const all = this.#targets();
    const to = bare ? cursorStep(all.length, this.#focus, event.key) : undefined;
    if (to !== undefined) {
      event.preventDefault();
      this.#focus = to;
      const id = all[to]?.id;
      const part = shownParts(view.scene, view.state, this.#layout as Layout, this.#lang).find(
        (p) => p.id === id,
      );
      this.#say(cursorSaid(part));
      this.#lay();
    } else if (bare && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      if (event.repeat) return;
      const target = all[this.#focus];
      if (target !== undefined) this.#tap(tapOn(view.scene, target, this.#place, this.#shape));
    } else if (bare && event.key === "Escape" && (this.#place !== null || this.#shape !== null)) {
      event.preventDefault();
      this.#tap({ place: null, shape: null });
    }
  }

  // Lays the whole panel anew from the layout and the state, then tells the shell once the parts
  // stand where it is owed word.
  #lay(): void {
    const view = this.#view;
    const l = this.#layout;
    const svg = this.#svg;
    if (view === undefined || l === undefined || svg === undefined) return;
    const w = said(this.#lang);
    const scene = view.scene;
    const all = this.#targets();
    const taps = all.length > 0;
    const cursor = this.#doc.activeElement === svg && taps ? all[this.#focus]?.id : undefined;
    const held = heldOf(scene, view.state);
    // A showing made for another version than the one laid shows nothing of the state on screen.
    const showing = this.#showing?.version === view.version ? this.#showing.shown : undefined;
    const rowsHeld = l.rows === null ? undefined : rowsHeldOf(scene, view.state);
    const marks = [
      ...(showing === undefined ? [] : showingMarks(showing)),
      ...(l.rows === null ? [] : rowMarks(l.rows, rowsHeld as RowsHeld, this.#shape)),
      ...panelMarks(scene, held, this.#place, view.lesson, this.#highlights, cursor),
    ];
    const [panel, keys] = l.rows === null ? [w.panel, w.keys] : [w.rows, w.rowKeys];
    svg.setAttribute("role", taps ? "application" : "img");
    svg.setAttribute("aria-label", taps ? `${panel} ${keys}` : panel);
    svg.setAttribute("width", String(l.width));
    svg.setAttribute("height", String(l.height));
    const framed = this.#framed ?? whole(l);
    svg.setAttribute("viewBox", `${framed.x} ${framed.y} ${framed.width} ${framed.height}`);
    const boxes = partBoxes(scene, l, this.#lang);
    const out: SVGElement[] = l.figures.map((drawn) => this.#figure(drawn));
    for (const thing of [...placed(l), ...rowThings(scene, held, l)]) {
      out.push(this.#thing(thing.shown, thing.box));
    }
    for (const told of showing === undefined ? [] : shownRow(scene, held, showing, l)) {
      const p = told.place;
      out.push(
        this.#el("rect", "told-ground", {
          x: String(p.x + 1),
          y: String(p.y + 1),
          width: String(p.width - 2),
          height: String(p.height - 2),
          rx: String(p.width / 6 - 1),
        }),
        this.#thing(told.shown, told.box, "thing told"),
      );
    }
    if (l.rows !== null) {
      for (const item of drawnItems(scene, l.rows, rowsHeld as RowsHeld)) {
        out.push(this.#group(rowFigures(item.shown), item.box, `thing ${item.look}`.trim()));
      }
      const told =
        showing === undefined ? [] : shownItems(scene, l.rows, rowsHeld as RowsHeld, showing);
      for (const item of told) {
        const b = item.box;
        out.push(
          this.#el("rect", "told-ground", {
            x: String(b.x),
            y: String(b.y),
            width: String(b.width),
            height: String(b.height),
          }),
          this.#group(rowFigures(item.shown), b, `thing value ${item.look}`.trim()),
        );
      }
      out.push(...rowStrokes(scene, l.rows, rowsHeld as RowsHeld).map((d) => this.#figure(d)));
    }
    for (const option of l.options) out.push(...option.lines.map((drawn) => this.#figure(drawn)));
    for (const mark of marks) {
      const box = boxes.get(mark.id);
      if (box === undefined) continue;
      const m = markBox(mark.id, box, mark.kind);
      out.push(
        this.#el("rect", `mark ${mark.kind}`, {
          x: String(m.x),
          y: String(m.y),
          width: String(m.width),
          height: String(m.height),
          rx: String(m.r),
        }),
      );
    }
    svg.replaceChildren(...out);
    if (this.#owed) {
      this.#owed = false;
      this.#surface.settled();
    }
  }

  // A thing drawn in its square of 100 scaled to its box.
  #thing(shown: Shown, box: Box, className = "thing"): SVGElement {
    return this.#group(shownFigures(shown), box, className);
  }

  // Figures of a square of 100 scaled to a box.
  #group(figures: readonly Drawn[], box: Box, className: string): SVGElement {
    const g = this.#el("g", className, {
      transform: placedAt({ x: box.x + box.width / 2, y: box.y + box.height / 2 }, box.width),
    });
    g.append(...figures.map((drawn) => this.#figure(drawn)));
    return g;
  }

  #el(name: string, className: string, attrs: Record<string, string>): SVGElement {
    const element = this.#doc.createElementNS(SVG, name);
    if (className !== "") element.setAttribute("class", className);
    for (const [key, value] of Object.entries(attrs)) element.setAttribute(key, value);
    return element;
  }

  // A figure as its SVG element, a text's words its content.
  #figure(drawn: Drawn): SVGElement {
    const { class: className = "", ...rest } = attributes(drawn);
    const element = this.#el(drawn.el, className, rest);
    if (drawn.el === "text") element.textContent = drawn.text;
    return element;
  }
}
