// The panel of expr as SVG in the widget's document: the chain with its tiles, boxes and arrows, the
// turned row, and Pip's box with its caption and cards; what the state writes on the places — a card
// put there, a supposition's numbers faded, the "?" asked —; the part a supposition breaks at, the
// card chosen and the place chosen, marked over the panel; the learner's taps and keys as moves; the
// marks of a lesson's step, the tutor's highlights and the keys' cursor; and the solver's showings
// — the run, the machine turned round and the answer. What lies where and what a touch means is
// worked out in layout.ts, gesture.ts, showing.ts and answer.ts; this module lays it and listens.
// Nothing moves: a tap lays the panel anew at once.
import type { Move, Scene, State } from "../../kinds/expr/kind.js";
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
import { LABEL } from "../line/layout.js";
import { attributes, type Drawn } from "../line/shapes.js";
import {
  joined,
  laidTurned,
  type Showing,
  type Showings,
  showingMarks,
  shownOn,
} from "./answer.js";
import { cursorStep, hit, type Tap, type Target, tap, tapOn, targets } from "./gesture.js";
import { captionOf, type Layout, layout } from "./layout.js";
import {
  cursorSaid,
  heldOf,
  inPanel,
  markBox,
  panelMarks,
  partBoxes,
  shownParts,
  written,
} from "./showing.js";
import { type Language, language, said, tapSaid } from "./text.js";

const SVG = "http://www.w3.org/2000/svg";

/** The panel's width before the widget has one: the test host's. */
const NOMINAL = 640;

export class ExprDrawing implements Drawing<Scene, State, Move>, Showings {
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
  /** The place to fill chosen, by its part, until a new state or a tap lets it go. */
  #place: string | null = null;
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
    root.className = "expr";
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
    this.#layout = layout(view.scene, this.#width());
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
    // lets the place chosen go.
    const scene = view.scene !== this.#view?.scene;
    if (scene || view.version !== this.#view?.version) this.#place = null;
    this.#view = view;
    if (scene) {
      this.#showing = undefined;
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
      // The labels and the caption are the interface's; the boxes stay where they were.
      this.#lang = lang;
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

  // Lays the panel anew for the scene and the width, the camera framing its parts again on it.
  #relay(): void {
    const view = this.#view;
    if (view === undefined) return;
    this.#layout = layout(view.scene, this.#width());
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
    const view = this.#view;
    if (next === undefined || view === undefined) return;
    this.#place = next.place;
    const taken = next.move === undefined ? undefined : this.#surface.play(next.move);
    const label =
      shownParts(view.scene, view.state, this.#layout as Layout, this.#lang).find(
        (p) => p.id === next.place,
      )?.label ?? "";
    this.#say(tapSaid(next, label, taken?.ok ?? true, this.#lang));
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
    this.#tap(tap(view.scene, l, press.at, to, this.#place));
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
      if (target !== undefined) this.#tap(tapOn(view.scene, target, this.#place));
    } else if (bare && event.key === "Escape" && this.#place !== null) {
      event.preventDefault();
      this.#tap({ place: null });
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
    const marks = [
      ...showingMarks(scene, showing, held.filled, this.#place),
      ...panelMarks(held, this.#place, view.lesson, this.#highlights, cursor),
    ];
    svg.setAttribute("role", taps ? "application" : "img");
    svg.setAttribute("aria-label", taps ? `${w.panel} ${w.keys}` : w.panel);
    svg.setAttribute("width", String(l.width));
    svg.setAttribute("height", String(l.height));
    const framed = this.#framed ?? whole(l);
    svg.setAttribute("viewBox", `${framed.x} ${framed.y} ${framed.width} ${framed.height}`);
    const boxes = partBoxes(scene, l, this.#lang);
    const out: SVGElement[] = l.figures.map((drawn) => this.#figure(drawn));
    const caption = captionOf(l);
    if (caption !== null) {
      const text = this.#el("text", "caption", {
        x: String(caption.x),
        y: String(caption.y),
        "font-size": String(LABEL),
        "text-anchor": caption.anchor,
        "dominant-baseline": "central",
      });
      text.textContent = w.pip;
      out.push(text);
    }
    out.push(
      ...[
        ...laidTurned(scene, l, showing),
        ...written(scene, held, l, shownOn(scene, showing)),
      ].map((drawn) => this.#figure(drawn)),
    );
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
