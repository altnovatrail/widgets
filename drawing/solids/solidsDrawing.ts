// The panel of solids as SVG in the widget's document: the building in depth or the dice, the views
// and the plan beside them, and Pip's box; what the state paints — the eye, the squares painted, the
// cubes put on, the numbers written, a supposition's dots and rings —; the thing chosen and the
// marks of a lesson's step, the tutor's highlights and the keys' cursor over the panel; the
// solver's showings the tutor asks for, until another version is laid; the learner's taps and
// keys as moves. Where each figure lies, what the state paints and what a touch means is worked
// out in layout.ts, showing.ts, answer.ts and gesture.ts; this module lays it and listens.
// Nothing moves: a tap lays the panel anew at once.
import type { Move, Scene, State } from "../../kinds/solids/kind.js";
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
import { joined, markBox, type Showing, type Showings, showingMarks } from "./answer.js";
import { cursorStep, hit, type Tap, type Target, tap, tapOn, targets } from "./gesture.js";
import { type Layout, layout } from "./layout.js";
import { cursorSaid, inPanel, panelMarks, type Shown, type ShownPart, shown } from "./showing.js";
import { type Language, language, said, tapSaid } from "./text.js";

const SVG = "http://www.w3.org/2000/svg";

/** The panel's width before the widget has one: the test host's. */
const NOMINAL = 640;

export class SolidsDrawing implements Drawing<Scene, State, Move>, Showings {
  readonly #doc: Document;
  readonly #surface: Surface<Move>;
  #view?: View<Scene, State, Move>;
  #layout?: Layout;
  #lang: Language = "en";
  #root?: HTMLElement;
  #svg?: SVGSVGElement;
  #status?: HTMLElement;
  #highlights: readonly string[] = [];
  /** The solver's showing the tutor asked for, with the version it was made at. */
  #showing?: { readonly shown: Showing; readonly version: number };
  #framed?: Box;
  /** The parts the camera frames, so a new width frames them again on its layout. */
  #cameraParts: readonly string[] = [];
  #focus = 0;
  /** The square of the plan chosen, by its tower's part, until a new state or a tap lets it go. */
  #square: string | null = null;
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
    root.className = "solids";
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
    // A new scene, and every new state — the tap that wrote on the square, an undo, the tutor's
    // move —, lets the square chosen go, and the solver's showing, which lies over the state.
    const scene = view.scene !== this.#view?.scene;
    if (scene || view.version !== this.#view?.version) {
      this.#square = null;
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
      // The labels and the words of the box are the interface's: the panel is laid anew in it.
      this.#lang = lang;
      this.#relay();
      this.#owed = true;
    }
    this.#lay();
  }

  parts(): readonly DrawnPart[] | undefined {
    const svg = this.#svg;
    const now = this.#shown();
    if (svg === undefined || now === undefined) return undefined;
    const scroller = this.#doc.scrollingElement;
    const dx = (scroller?.scrollLeft ?? 0) + svg.getBoundingClientRect().left;
    const dy = (scroller?.scrollTop ?? 0) + svg.getBoundingClientRect().top;
    const fit = this.#fit();
    const point = (p: Point): Point => ({
      x: p.x * fit.scale + fit.x + dx,
      y: p.y * fit.scale + fit.y + dy,
    });
    return now.parts.map((p) => {
      const b = onScreen(fit, p.box);
      const box = { x: b.x + dx, y: b.y + dy, width: b.width, height: b.height };
      const part = { id: p.id, label: p.label, look: p.look, box };
      return p.outline === undefined
        ? part
        : { ...part, outline: p.outline.map((polygon) => polygon.map(point)) };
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

  // What the panel lays for the state now, the square chosen and the solver's showing with it.
  #shown(): Shown | undefined {
    const view = this.#view;
    const l = this.#layout;
    if (view === undefined || l === undefined) return undefined;
    return shown(view.scene, view.state, l, this.#lang, this.#square, this.#showingNow());
  }

  // A showing made for another version than the one laid shows nothing of the state on screen.
  #showingNow(): Showing | undefined {
    const showing = this.#showing;
    return showing?.version === this.#view?.version ? showing?.shown : undefined;
  }

  // Lays the panel anew for the scene and the width, the camera framing its parts again on it.
  #relay(): void {
    const view = this.#view;
    if (view === undefined) return;
    this.#layout = layout(view.scene, this.#width(), this.#lang);
    this.#framed = this.#frameOf(this.#cameraParts);
  }

  // The view that frames the parts named on the layout now, or the whole panel where none is.
  #frameOf(parts: readonly string[]): Box | undefined {
    const l = this.#layout;
    const now = this.#shown();
    if (l === undefined || now === undefined || parts.length === 0) return undefined;
    const named = now.parts.filter((p) => parts.includes(p.id)).map((p) => p.box);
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

  // A tap on a target: its move played, or the square it chooses and what the panel says of it.
  #tap(next: Tap | undefined): void {
    const view = this.#view;
    if (next === undefined || view === undefined) return;
    // The square chosen is in its part's look, so the host is told the parts again.
    if (next.square !== this.#square) this.#owed = true;
    this.#square = next.square;
    const taken = next.move === undefined ? undefined : this.#surface.play(next.move);
    const label =
      this.#shown()?.parts.find((p) => p.id === `plan-${next.square ?? ""}`)?.label ?? "";
    const refused = taken === undefined || taken.ok ? null : taken.reason;
    this.#say(tapSaid(next, label, refused, this.#lang));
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
    if (press.on !== l || view === undefined) return;
    const to = this.#point(event);
    const id = hit(view.scene, l, to)?.id;
    const at = this.#targets().findIndex((t) => t.id === id);
    if (at >= 0) this.#focus = at;
    this.#tap(tap(view.scene, l, press.at, to, this.#square));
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
      this.#say(cursorSaid(this.#shown()?.parts.find((p) => p.id === id)));
      this.#lay();
    } else if (bare && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      if (event.repeat) return;
      const target = all[this.#focus];
      if (target !== undefined) this.#tap(tapOn(view.scene, target, this.#square));
    } else if (bare && event.key === "Escape" && this.#square !== null) {
      event.preventDefault();
      this.#tap({ square: null });
    }
  }

  // Lays the whole panel anew from the layout and the state, then tells the shell once the parts
  // stand where it is owed word.
  #lay(): void {
    const view = this.#view;
    const l = this.#layout;
    const svg = this.#svg;
    const now = this.#shown();
    if (view === undefined || l === undefined || svg === undefined || now === undefined) return;
    const w = said(this.#lang);
    const all = this.#targets();
    const taps = all.length > 0;
    const cursor = this.#doc.activeElement === svg && taps ? all[this.#focus]?.id : undefined;
    const showing = this.#showingNow();
    const marks = [
      ...(showing === undefined ? [] : showingMarks(showing)),
      ...panelMarks(view.state, view.lesson, this.#highlights, cursor),
    ];
    svg.setAttribute("role", taps ? "application" : "img");
    svg.setAttribute("aria-label", taps ? `${w.panel} ${w.keys}` : w.panel);
    svg.setAttribute("width", String(l.width));
    svg.setAttribute("height", String(l.height));
    const framed = this.#framed ?? whole(l);
    svg.setAttribute("viewBox", `${framed.x} ${framed.y} ${framed.width} ${framed.height}`);
    const boxes = new Map(now.parts.map((p: ShownPart) => [p.id, p.box] as const));
    const out: SVGElement[] = now.figures.map((drawn) => this.#figure(drawn));
    for (const mark of marks) {
      const box = boxes.get(mark.id);
      if (box === undefined) continue;
      const m = inPanel(markBox(mark.id, box, mark.kind), l);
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
