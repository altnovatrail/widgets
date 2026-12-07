// The drawing every kind that lays its panel as one SVG shares, in the widget's document: the
// panel's element and the line a screen reader hears, a touch as a tap from where it began to where
// it ended, the keys' cursor with Enter, Escape and the undo's chord, the camera framing the parts
// named, the parts on the screen, the size asked of the host and the word owed to the shell once
// the parts stand. A kind extends it with what is its own — its layout, its parts, what a tap and a
// key mean, what it lays — and copies none of this. Nothing moves: every change lays the panel
// anew at once. A kind whose handles lay showings it reads off its scene extends the panel that
// keeps them by the version they were made at.
import type { Json } from "../cores/kind.js";
import type { Size as Wanted } from "../shell/messages.js";
import type { Change, Drawing, DrawnPart, Settings, Surface, View } from "../shell/widget.js";
import type { Stamp } from "./cells/flatThings.js";
import {
  type Box,
  type Fit,
  fitOf,
  framing,
  onScreen,
  onStage,
  type Point,
  type Size,
  whole,
} from "./frame.js";
import type { SceneShowings } from "./handles.js";
import { keyLetter } from "./keys.js";
import { LABEL } from "./line/layout.js";
import { attributes, type Drawn } from "./line/shapes.js";
import { type Language, language } from "./line/text.js";
import { placed } from "./line/thing.js";
import { cursorSaid, cursorStep, type Kept, keptAt, keptWith, type StagePart } from "./panel.js";
import type { Mark } from "./solver.js";

const SVG = "http://www.w3.org/2000/svg";

/** The panel's width before the widget has one: the test host's. */
const NOMINAL = 640;

/** What a kind lays on its panel for the state now. */
export interface Laid {
  /** The panel's name for a screen reader. */
  readonly label: string;
  /** What the keys do, said after the name while a tap acts on some part. */
  readonly keys: string;
  /** The panel's elements, back to front. */
  readonly figures: readonly SVGElement[];
}

/** A box with the radius of its corners. */
export type Rounded = Box & { readonly r: number };

/**
 * Squeezes each text of a stage that names its room, by `data-room`, into it where its face lays
 * it wider: a layout reckons a text's width with no face, so a wider face would otherwise pass its
 * slot or cell. The stage is in its document, or nothing is measured.
 */
export function squeeze(svg: SVGSVGElement): void {
  for (const element of svg.querySelectorAll<SVGTextElement>("text[data-room]")) {
    const room = Number(element.dataset.room);
    const width = element.getComputedTextLength?.() ?? 0;
    if (width > room) {
      element.setAttribute("textLength", String(room));
      element.setAttribute("lengthAdjust", "spacingAndGlyphs");
    }
  }
}

export abstract class PanelDrawing<
  Scene,
  State extends Json,
  Move extends Json,
  Layout extends Size,
> implements Drawing<Scene, State, Move>
{
  protected readonly doc: Document;
  protected readonly surface: Surface<Move>;
  protected view?: View<Scene, State, Move>;
  /** The panel as laid for the view's scene, the width and the language now. */
  protected layout?: Layout;
  protected lang: Language = "en";
  protected highlights: readonly string[] = [];
  /** The shell is owed word once the parts stand. */
  protected owed = false;
  readonly #name: string;
  #root?: HTMLElement;
  #svg?: SVGSVGElement;
  #status?: HTMLElement;
  #framed?: Box;
  /** The parts the camera frames, so a new width frames them again on its layout. */
  #cameraParts: readonly string[] = [];
  #focus = 0;
  /**
   * A touch's start on the layout it began on: a new scene or width lays the parts anew under the
   * finger, so a touch that ends on another layout taps nothing.
   */
  #press?: { readonly id: number; readonly at: Point; readonly on: Layout };
  /** The height the widget last asked the host for; -1 while it has none. */
  #asked = -1;
  /** Ends what the drawing listens to on its document, once it is taken away. */
  readonly #left = new AbortController();
  #resized?: ResizeObserver;

  /** A drawing in a document, its panel's element of the class the kind's look names. */
  constructor(doc: Document, surface: Surface<Move>, name: string) {
    this.doc = doc;
    this.surface = surface;
    this.#name = name;
  }

  /** The panel laid for a scene at a width, in the language now. */
  protected abstract laidOut(scene: Scene, width: number): Layout;

  /** Every part the panel reports, on the stage, with what it shows of the state. */
  protected abstract shown(view: View<Scene, State, Move>, l: Layout): readonly StagePart[];

  /** The parts a tap or Enter acts on, in the order the keys' cursor walks them. */
  protected abstract reach(view: View<Scene, State, Move>, l: Layout): readonly string[];

  /**
   * A view came with another scene, or with another state: what the kind lets go of its own. The
   * view and, for a new scene, its layout stand already; the panel is laid after.
   */
  protected abstract turned(scene: boolean, state: boolean): void;

  /** A touch that began at one point of the stage ended at another, on the layout it began on. */
  protected abstract tapped(
    view: View<Scene, State, Move>,
    l: Layout,
    from: Point,
    to: Point,
  ): void;

  /** Enter or Space, the cursor at a place among the parts a tap acts on. */
  protected abstract entered(view: View<Scene, State, Move>, l: Layout, focus: number): void;

  /** Escape: lets go what the learner has chosen, and says whether anything was. */
  protected abstract escaped(): boolean;

  /** What the panel lays for the state now, the part the keys' cursor stands on named. */
  protected abstract draw(
    view: View<Scene, State, Move>,
    l: Layout,
    cursor: string | undefined,
  ): Laid;

  /** The box of every part the camera frames, on the stage: the parts reported, or a kind's own. */
  protected boxes(view: View<Scene, State, Move>, l: Layout): ReadonlyMap<string, Box> {
    return new Map(this.shown(view, l).map((p) => [p.id, p.box] as const));
  }

  /**
   * The interface language changed: a kind whose layout holds its words lays the panel anew, and
   * one whose parts' labels do owes the shell word.
   */
  protected spoken(): void {
    // Nothing for a kind whose panel is laid anew with the words at every change.
  }

  /** What a kind lays under the panel, after the line a screen reader hears. */
  protected below(): readonly HTMLElement[] {
    return [];
  }

  start(view: View<Scene, State, Move>, settings: Settings): void {
    const doc = this.doc;
    const root = doc.createElement("main");
    root.className = this.#name;
    const svg = doc.createElementNS(SVG, "svg");
    svg.setAttribute("tabindex", "0");
    svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
    const status = doc.createElement("p");
    status.className = "status";
    status.setAttribute("aria-live", "polite");
    root.append(svg, status, ...this.below());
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
    svg.addEventListener("focus", () => this.lay());
    svg.addEventListener("blur", () => this.lay());
    // The document outlives the panel where a kind lays another drawing in its place.
    doc.addEventListener(
      "keydown",
      (event) => {
        const chord = (event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey;
        if (chord && keyLetter(event.key, event.code) === "z") {
          event.preventDefault();
          this.say("");
          this.surface.undo();
        }
      },
      { signal: this.#left.signal },
    );
    this.view = view;
    this.lang = language(settings.language);
    this.layout = this.laidOut(view.scene, this.#width());
    this.settings(settings);
    this.#asked = this.size().height ?? -1;
    this.#resized = new ResizeObserver(() => {
      if (this.#width() !== this.layout?.width) this.relay();
      const height = this.size().height ?? -1;
      if (height !== this.#asked) {
        this.#asked = height;
        this.surface.resized();
      }
      this.owed = true;
      this.lay();
    });
    this.#resized.observe(root);
  }

  /**
   * Takes the drawing away for good, where a kind lays another in its place: it listens to its
   * document no more, watches no size and lays nothing more — an engine may tell an element that held
   * the focus of its blur as it is removed. Its elements go with whatever is laid next.
   */
  leave(): void {
    this.#left.abort();
    this.#resized?.disconnect();
  }

  /** Gives the panel the keys' focus, as a kind does for the drawing it lays in another's place. */
  focus(): void {
    this.#svg?.focus();
  }

  show(view: View<Scene, State, Move>, _change: Change<Move>): void {
    const before = this.view;
    const scene = view.scene !== before?.scene;
    this.view = view;
    if (scene) {
      this.#focus = 0;
      this.#framed = undefined;
      this.#cameraParts = [];
      this.relay();
    }
    this.turned(scene, scene || view.version !== before?.version);
    this.lay();
  }

  settings(settings: Settings): void {
    const html = this.doc.documentElement;
    html.dataset.theme = settings.theme;
    html.lang = settings.language;
    const lang = language(settings.language);
    if (lang !== this.lang) {
      this.lang = lang;
      this.spoken();
    }
    this.lay();
  }

  parts(): readonly DrawnPart[] | undefined {
    const svg = this.#svg;
    const view = this.view;
    const l = this.layout;
    if (svg === undefined || view === undefined || l === undefined) return undefined;
    const scroller = this.doc.scrollingElement;
    const dx = scroller?.scrollLeft ?? 0;
    const dy = scroller?.scrollTop ?? 0;
    const r = svg.getBoundingClientRect();
    const fit = this.#fit(l);
    const point = (p: Point): Point => ({
      x: p.x * fit.scale + fit.x + r.left + dx,
      y: p.y * fit.scale + fit.y + r.top + dy,
    });
    return this.shown(view, l).map((p) => {
      const b = onScreen(fit, p.box);
      const box = { x: b.x + r.left + dx, y: b.y + r.top + dy, width: b.width, height: b.height };
      const part = { id: p.id, label: p.label, look: p.look, box };
      return p.outline === undefined
        ? part
        : { ...part, outline: p.outline.map((polygon) => polygon.map(point)) };
    });
  }

  size(): Wanted {
    const width = this.doc.documentElement.clientWidth;
    const root = this.#root;
    if (width <= 0 || root === undefined) return { ratio: 2 };
    return { width, height: Math.ceil(root.getBoundingClientRect().height) };
  }

  highlight(parts: readonly string[]): void {
    this.highlights = parts;
    this.lay();
  }

  /** Brings back the whole panel; a kind takes away its own showings first. */
  clear(): void {
    if (this.#framed !== undefined) this.owed = true;
    this.#framed = undefined;
    this.#cameraParts = [];
    this.lay();
  }

  camera(parts: readonly string[]): void {
    if (this.layout === undefined) return;
    this.#cameraParts = parts;
    this.#framed = this.#frameOf(parts);
    this.owed = true;
    this.lay();
  }

  /**
   * Lays the panel out anew for the scene, the width and the language, the camera framing its
   * parts again on it.
   */
  protected relay(): void {
    const view = this.view;
    if (view === undefined) return;
    this.layout = this.laidOut(view.scene, this.#width());
    this.#framed = this.#frameOf(this.#cameraParts);
  }

  /** Says a line to a screen reader, or takes the last one away. */
  protected say(words: string): void {
    if (this.#status !== undefined) this.#status.textContent = words;
  }

  /** Stands the keys' cursor on a part, where a tap acts on it. */
  protected focusOn(id: string | undefined): void {
    const view = this.view;
    const l = this.layout;
    if (id === undefined || view === undefined || l === undefined) return;
    const at = this.reach(view, l).indexOf(id);
    if (at >= 0) this.#focus = at;
  }

  /**
   * Lays the whole panel anew from the layout and the state, then tells the shell once the parts
   * stand where it is owed word.
   */
  protected lay(): void {
    const view = this.view;
    const l = this.layout;
    const svg = this.#svg;
    if (view === undefined || l === undefined || svg === undefined) return;
    if (this.#left.signal.aborted) return;
    const reach = this.reach(view, l);
    const taps = reach.length > 0;
    // A move may take a target away, as a copy let go does: the cursor stays on the last one left.
    this.#focus = Math.max(0, Math.min(this.#focus, reach.length - 1));
    const cursor = this.doc.activeElement === svg && taps ? reach[this.#focus] : undefined;
    const laid = this.draw(view, l, cursor);
    svg.setAttribute("role", taps ? "application" : "img");
    svg.setAttribute("aria-label", taps ? `${laid.label} ${laid.keys}` : laid.label);
    svg.setAttribute("width", String(l.width));
    svg.setAttribute("height", String(l.height));
    const framed = this.#framed ?? whole(l);
    svg.setAttribute("viewBox", `${framed.x} ${framed.y} ${framed.width} ${framed.height}`);
    svg.replaceChildren(...laid.figures);
    squeeze(svg);
    if (this.owed) {
      this.owed = false;
      this.surface.settled();
    }
  }

  /** An SVG element of a class, none where the class is empty, with its attributes. */
  protected el(name: string, className: string, attrs: Record<string, string>): SVGElement {
    const element = this.doc.createElementNS(SVG, name);
    if (className !== "") element.setAttribute("class", className);
    for (const [key, value] of Object.entries(attrs)) element.setAttribute(key, value);
    return element;
  }

  /** A rectangle on a box, its corners round where a radius is given. */
  protected rect(className: string, box: Box, r?: number): SVGElement {
    return this.el("rect", className, {
      x: String(box.x),
      y: String(box.y),
      width: String(box.width),
      height: String(box.height),
      ...(r === undefined ? {} : { rx: String(r) }),
    });
  }

  /**
   * The caption of Pip's box as a line's box lays it: its words ending or starting at its point, in
   * the type of a line's labels.
   */
  protected caption(
    className: string,
    at: Point & { readonly anchor: "end" | "start" },
    words: string,
  ): SVGElement {
    const text = this.el("text", className, {
      x: String(at.x),
      y: String(at.y),
      "font-size": String(LABEL),
      "text-anchor": at.anchor,
      "dominant-baseline": "central",
    });
    text.textContent = words;
    return text;
  }

  /** A figure as its SVG element, a text's words its content. */
  protected figure(drawn: Drawn): SVGElement {
    const { class: className = "", ...rest } = attributes(drawn);
    const element = this.el(drawn.el, className, rest);
    if (drawn.el === "text") element.textContent = drawn.text;
    return element;
  }

  /**
   * Words of the scene's own, a text kept to a room: the panel squeezes it into the room once it
   * is laid, where its face lays it wider than the layout reckoned.
   */
  protected roomed(drawn: Drawn, room: number): SVGElement {
    const element = this.figure(drawn);
    element.dataset.room = String(room);
    return element;
  }

  /** Figures of a square of 100 by 100, scaled to their box under the class of their look. */
  protected stamp(stamp: Stamp): SVGElement {
    const { box } = stamp;
    const group = this.el("g", stamp.look, {
      transform: placed({ x: box.x + box.width / 2, y: box.y + box.height / 2 }, box.width),
    });
    group.append(...stamp.figures.map((drawn) => this.figure(drawn)));
    return group;
  }

  /** The marks on the parts that have a box, each a rectangle the kind places round its part. */
  protected marked(
    marks: readonly Mark[],
    boxes: ReadonlyMap<string, Box>,
    round: (mark: Mark, box: Box) => Rounded,
  ): SVGElement[] {
    return marks.flatMap((mark) => {
      const box = boxes.get(mark.id);
      if (box === undefined) return [];
      const m = round(mark, box);
      return [this.rect(`mark ${mark.kind}`, m, m.r)];
    });
  }

  // The view that frames the parts named on the layout now, or the whole panel where none is.
  #frameOf(parts: readonly string[]): Box | undefined {
    const l = this.layout;
    const view = this.view;
    if (l === undefined || view === undefined || parts.length === 0) return undefined;
    const boxes = this.boxes(view, l);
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

  #fit(l: Layout): Fit {
    return fitOf(this.#framed ?? whole(l), l);
  }

  #point(event: PointerEvent, l: Layout): Point {
    const r = (this.#svg as SVGSVGElement).getBoundingClientRect();
    return onStage(this.#fit(l), { x: event.clientX - r.left, y: event.clientY - r.top });
  }

  #down(event: PointerEvent): void {
    const l = this.layout;
    if (!event.isPrimary || l === undefined) return;
    this.#press = { id: event.pointerId, at: this.#point(event, l), on: l };
  }

  #up(event: PointerEvent): void {
    const press = this.#press;
    const l = this.layout;
    const view = this.view;
    // Another finger lifted keeps the press of the one that taps.
    if (press === undefined || press.id !== event.pointerId) return;
    this.#press = undefined;
    if (l === undefined || press.on !== l || view === undefined) return;
    this.tapped(view, l, press.at, this.#point(event, l));
  }

  #key(event: KeyboardEvent): void {
    const view = this.view;
    const l = this.layout;
    if (view === undefined || l === undefined || event.target !== this.#svg) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const reach = this.reach(view, l);
    const to = cursorStep(reach.length, this.#focus, event.key);
    if (to !== undefined) {
      event.preventDefault();
      this.#focus = to;
      const id = reach[to];
      this.say(cursorSaid(this.shown(view, l).find((p) => p.id === id)));
      this.lay();
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (!event.repeat) this.entered(view, l, this.#focus);
    } else if (event.key === "Escape" && this.escaped()) {
      event.preventDefault();
    }
  }
}

/**
 * The panel of a kind whose handles lay showings it reads off its scene: those made at one version
 * lie together, joined by the kind's own joining, and go once the panel lays another version, and
 * at clear.
 */
export abstract class ShowingPanelDrawing<
    Scene,
    State extends Json,
    Move extends Json,
    Layout extends Size,
    Showing,
  >
  extends PanelDrawing<Scene, State, Move, Layout>
  implements SceneShowings<Showing>
{
  readonly #joined: (before: Showing, showing: Showing) => Showing;
  #kept?: Kept<Showing>;

  constructor(
    doc: Document,
    surface: Surface<Move>,
    name: string,
    joined: (before: Showing, showing: Showing) => Showing,
  ) {
    super(doc, surface, name);
    this.#joined = joined;
  }

  shows(showing: Showing, version: number): void {
    this.#kept = keptWith(this.#kept, showing, version, this.#joined);
    this.lay();
  }

  override clear(): void {
    this.#kept = undefined;
    super.clear();
  }

  /** The showings to lay for a view: none where those kept were made at another version. */
  protected showing(view: View<Scene, State, Move>): Showing | undefined {
    return keptAt(this.#kept, view.version);
  }

  /** Takes the showings away, where a kind lets them go before the panel lays another version. */
  protected unshown(): void {
    this.#kept = undefined;
  }
}
