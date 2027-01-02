// The drawing every kind that lays its panel as one SVG shares, in the widget's document: the
// panel's element and the line a screen reader hears, a press of the main button as a tap on the
// part it began and ended on, which moves the keys' cursor there unseen, the keys' cursor, shown
// once the keys lead, with Enter, Escape and the undo's chord, the part the learner chose for the
// next tap and what lets it go, the camera framing the parts named, the parts on the screen, the
// size asked of the host and the word owed to the shell once the parts stand, the line under the
// panel that says why the rules refused a tap, the learner's undo and reset over a scene the kind
// lays them over, and a motion's frames. A kind extends it with what is its own — its layout, its
// parts, what a tap on a part means, what it lays — and copies none of this. A change is laid at
// once, but where a kind times a motion for it: the panel then lays a frame at a time, the parts
// reported where they stand once it ends, and tells the shell at its end. A kind whose handles lay
// showings it reads off its scene extends the panel that keeps them by the version they were made
// at.
import type { Json } from "../cores/kind.js";
import type { Size as Wanted } from "../shell/messages.js";
import type { Change, Drawing, DrawnPart, Settings, Surface, View } from "../shell/widget.js";
import type { Stamp } from "./cells/flatThings.js";
import {
  type Box,
  type Fit,
  fitOf,
  framing,
  onStage,
  type Point,
  type Size,
  whole,
} from "./frame.js";
import type { SceneShowings } from "./handles.js";
import { HintTag } from "./hintTagDrawing.js";
import { keyLetter } from "./keys.js";
import { attributes, type Drawn } from "./line/shapes.js";
import { type Language, language, text } from "./line/text.js";
import { placed } from "./line/thing.js";
import {
  type Aimed,
  cursorSaid,
  cursorStep,
  hiddenOf,
  inAimed,
  type Kept,
  keptAt,
  keptWith,
  leftOut,
  lessonStep,
  partsOnScreen,
  type StagePart,
  tappedOn,
} from "./panel.js";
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

// An engine with no `:focus-visible` throws at the selector: its focus counts as a press's.
function focusVisible(element: Element): boolean {
  try {
    return element.matches(":focus-visible");
  } catch {
    return false;
  }
}

/**
 * Whether a panel's keys' cursor shows: while the panel holds the keys' focus, once the keys
 * brought the focus there, moved the cursor or acted at it, never after a press. A tap already
 * shows what it did, and the cursor's frame left on the part tapped would be taken for a mark a
 * lesson lays there; the cursor still goes where a tap landed, so the next key starts from it.
 * Made before the element's own listeners of its focus, so that they lay what it says; a press
 * lays anew by `lay` where the cursor showed, as a touch that is no tap may lay nothing. A press
 * that taps nothing by any rule — another button's, another finger's — leaves it.
 */
export class KeysCursor {
  readonly #element: Element;
  #keyed = false;

  constructor(element: Element, lay: () => void) {
    this.#element = element;
    element.addEventListener("pointerdown", (event) => {
      if (!(event instanceof PointerEvent) || !event.isPrimary || event.button !== 0) return;
      const shown = this.shown;
      this.#keyed = false;
      if (shown) lay();
    });
    // A press focuses after it went down, a finger's only after it lifted: the engine tells the
    // focus the keys brought from one a press or a script after a press brought.
    element.addEventListener("focus", () => {
      this.#keyed = focusVisible(element);
    });
  }

  /** Whether the cursor shows now. */
  get shown(): boolean {
    return this.#keyed && this.#element.ownerDocument.activeElement === this.#element;
  }

  /** A key moved the cursor or acted at it: says whether the cursor was hidden until now. */
  keyed(): boolean {
    const was = this.#keyed;
    this.#keyed = true;
    return !was;
  }
}

export abstract class PanelDrawing<
  Scene,
  State extends Json,
  Move extends Json,
  Layout extends Size,
  Target extends Aimed,
  Chosen = never,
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
  #cursor?: KeysCursor;
  /**
   * What the learner chose for the next tap to act on, the kind's own; none while undefined. A tap,
   * Escape, a new scene or state and a lesson's step let it go.
   */
  #chosen?: Chosen;
  /** The lesson's step the view last shown laid, as `lessonStep` tells steps apart. */
  #step = "";
  /** The parts the lesson's step the panel is laid for hides, by their IDs, joined. */
  #hidden = "";
  /**
   * A press of the main button on the layout it began on: a new scene or width lays the parts anew
   * under the finger, so a touch that ends on another layout taps nothing.
   */
  #press?: { readonly id: number; readonly at: Point; readonly on: Layout };
  /** The height the widget last asked the host for; -1 while it has none. */
  #asked = -1;
  /** The line under the panel that says why the rules refused a tap, where the scene may refuse one. */
  #bar?: HTMLElement;
  /** The words the line keeps room for, joined, as last laid beside it. */
  #room = "";
  /** The learner's undo and reset over the panel, once a scene the kind lays them over came. */
  #undo?: {
    readonly element: HTMLElement;
    readonly undo: HTMLButtonElement;
    readonly reset: HTMLButtonElement;
  };
  /** The motion the panel plays: when it began on the page's clock, and how long it lasts. */
  #motion?: { readonly began: number; readonly ms: number };
  /** The frame asked for next, by the engine's frames and by a timer, whichever comes first. */
  #frame?: { readonly request: number; readonly timer: ReturnType<typeof setTimeout> };
  /** Ends what the drawing listens to on its document, once it is taken away. */
  readonly #left = new AbortController();
  /** Whether the learner makes moves on the widget: the undo's chord is the page's while not. */
  #learnerMoves = true;
  #resized?: ResizeObserver;
  /** The tag by the parts a hint shows. */
  readonly #tag: HintTag;

  /** A drawing in a document, its panel's element of the class the kind's look names. */
  constructor(doc: Document, surface: Surface<Move>, name: string) {
    this.doc = doc;
    this.surface = surface;
    this.#name = name;
    this.#tag = new HintTag(doc);
  }

  /**
   * The panel laid for a scene at a width, in the language now, without the parts a lesson's step
   * hides, by their IDs, where the kind hides them: each part shown lies where it would with
   * nothing hidden. `hosted`, on a child's task whose touches the host takes, a button that makes a
   * move is not laid, nor its room.
   */
  protected abstract laidOut(
    scene: Scene,
    width: number,
    hidden: readonly string[],
    hosted: boolean,
  ): Layout;

  /** Every part the panel reports, on the stage, with what it shows of the state. */
  protected abstract shown(view: View<Scene, State, Move>, l: Layout): readonly StagePart[];

  /** The parts a tap or Enter acts on, with their boxes, in the order the keys' cursor walks them. */
  protected abstract reach(view: View<Scene, State, Move>, l: Layout): readonly Target[];

  /**
   * A view came with another scene, or with another state: what the kind lets go of its own. The
   * view and, for a new scene, its layout stand already; the panel is laid after.
   */
  protected abstract turned(scene: boolean, state: boolean): void;

  /** A tap on a part a tap acts on, or Enter or Space with the keys' cursor on it. */
  protected abstract entered(view: View<Scene, State, Move>, l: Layout, target: Target): void;

  /** What the panel lays for the state now, the part the keys' cursor stands on named. */
  protected abstract draw(
    view: View<Scene, State, Move>,
    l: Layout,
    cursor: string | undefined,
  ): Laid;

  /**
   * The buttons of a scene that make a move, by their parts: while the host takes every touch the
   * keys reach none of them, and they are unseen, by the kind's look under `data-host-moves`, or, on
   * a child's task, not laid at all. None, for a kind that lays no such button.
   */
  protected buttons(_scene: Scene): readonly string[] {
    return [];
  }

  /** The box of every part the camera frames, on the stage: the parts reported, or a kind's own. */
  protected boxes(view: View<Scene, State, Move>, l: Layout): ReadonlyMap<string, Box> {
    return new Map(this.shown(view, l).map((p) => [p.id, p.box] as const));
  }

  /**
   * The text language changed: a kind whose layout holds its words lays the panel anew, and
   * one whose parts' labels do owes the shell word.
   */
  protected spoken(): void {
    // Nothing for a kind whose panel is laid anew with the words at every change.
  }

  /** Whether a point of the stage lies on a part a tap acts on: within its box, or a kind's shape. */
  protected holds(target: Target, p: Point): boolean {
    return inAimed(target, p);
  }

  /** A touch that tapped no part, off every one or across two: the part chosen stays chosen. */
  protected missed(): void {
    // Nothing, for a kind whose part chosen outlives a touch that is no tap.
  }

  /**
   * Whether the panel lays the learner's undo and reset over a scene, by the scene alone, so that
   * the bar neither comes nor goes with the width; none, for a kind that lays none.
   */
  protected undoes(_scene: Scene): boolean {
    return false;
  }

  /**
   * Where the undo and reset stand on the panel, their right end at their middle height, for a kind
   * that lays them beside a button of its own and has the room there; null, for a bar over the panel.
   */
  protected undoAt(_l: Layout): Point | null {
    return null;
  }

  /** What a kind lays under the panel, after the line a screen reader hears. */
  protected below(): readonly HTMLElement[] {
    return [];
  }

  /**
   * Whether the rules may refuse a tap on a scene: the panel keeps a line under it, whose room
   * stays while nothing is said, so that words said there move nothing.
   */
  protected refuses(_scene: Scene): boolean {
    return false;
  }

  /**
   * The words a tap on a scene may bring to the line under the panel, in the language now, where
   * some of them wrap on a phone's panel: the line keeps the room of the tallest from the start, by
   * the shared look `drawing/bar.css`, so that the widget grows under no finger. None, for a kind
   * whose line of one row holds them all.
   */
  protected barWords(_scene: Scene): readonly string[] {
    return [];
  }

  /**
   * How long the motion from the view before to a new view of the same scene lasts, in
   * milliseconds; none at 0. It is asked only where the change may be animated, never with reduced
   * motion, and the kind reads its share by `moving` as it lays each frame.
   */
  protected motion(
    _before: View<Scene, State, Move>,
    _view: View<Scene, State, Move>,
    _change: Change<Move>,
  ): number {
    return 0;
  }

  start(view: View<Scene, State, Move>, settings: Settings): void {
    const doc = this.doc;
    const root = doc.createElement("main");
    root.className = this.#name;
    const svg = doc.createElementNS(SVG, "svg");
    svg.setAttribute("tabindex", "0");
    svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
    this.#cursor = new KeysCursor(svg, () => this.lay());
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
    // A press ends at its own pointer's cancel alone, and once its pointer leaves the panel, so a
    // release that falls off it never comes back as a tap. A finger that slides off taps nothing
    // either way: its press ends as it leaves, or at a release off every part.
    svg.addEventListener("pointercancel", (event) => this.#end(event));
    svg.addEventListener("pointerleave", (event) => this.#end(event));
    svg.addEventListener("keydown", (event) => this.#key(event));
    svg.addEventListener("focus", () => this.lay());
    svg.addEventListener("blur", () => this.lay());
    // The document outlives the panel where a kind lays another drawing in its place.
    doc.addEventListener(
      "keydown",
      (event) => {
        const chord = (event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey;
        if (chord && this.#learnerMoves && keyLetter(event.key, event.code) === "z") {
          event.preventDefault();
          this.say("");
          this.surface.undo();
        }
      },
      { signal: this.#left.signal },
    );
    this.view = view;
    this.#step = lessonStep(view.lesson);
    this.lang = language(settings.language);
    this.relay();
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
    this.#cancelFrame();
    this.#tag.remove();
  }

  /** Gives the panel the keys' focus, as a kind does for the drawing it lays in another's place. */
  focus(): void {
    this.#svg?.focus();
  }

  show(view: View<Scene, State, Move>, change: Change<Move>): void {
    const before = this.view;
    const scene = view.scene !== before?.scene;
    const state = scene || view.version !== before?.version;
    const step = lessonStep(view.lesson);
    const stepped = step !== this.#step;
    this.#step = step;
    this.view = view;
    if (scene) {
      this.#focus = 0;
      this.#framed = undefined;
      this.#cameraParts = [];
      this.relay();
    } else if (leftOut(view) !== this.#hidden) {
      // A step that hides or shows a part, and a task whose touches the host takes or gives back,
      // lays the panel anew; the size it asks then follows.
      this.relay();
    }
    // Every new state — the tap's own move, an undo, the tutor's move — and a lesson's step, which
    // may lay the state that stood with no new version, let the part chosen go, and the words that
    // named it: the next tap is the new view's. A part's look may say it is chosen, so the shell
    // is owed word.
    if ((state || stepped) && this.#chosen !== undefined) {
      this.#chosen = undefined;
      this.owed = true;
      this.refuse("");
    }
    // A new state and a lesson's step take a refusal's words away: they answered a tap of the
    // view before. The motion of the state before ends where it would have, and the new one starts
    // from there; a step that lays the state that stood lets it run on.
    if ((state || stepped) && this.#bar !== undefined) this.#bar.textContent = "";
    if (state) this.#still();
    const ms =
      !scene && state && change.animate && before !== undefined
        ? this.motion(before, view, change)
        : 0;
    if (ms > 0) {
      this.#motion = { began: performance.now(), ms };
      this.#nextFrame();
    }
    this.turned(scene, state);
    this.lay();
  }

  settings(settings: Settings): void {
    this.#learnerMoves = settings.learnerMoves;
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
    const origin = { x: r.left + dx, y: r.top + dy };
    // A kind whose layout keeps such a button's place reports it no more than it shows it.
    const gone = view.hosted === true ? this.buttons(view.scene) : [];
    const shown = this.shown(view, l).filter(({ id }) => !gone.includes(id));
    return partsOnScreen(shown, this.#fit(l), origin);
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
    this.#hidden = leftOut(view);
    this.layout = this.laidOut(view.scene, this.#width(), hiddenOf(view), view.hosted === true);
    this.#framed = this.#frameOf(this.#cameraParts);
  }

  /** Says a line to a screen reader, or takes the last one away. */
  protected say(words: string): void {
    if (this.#status !== undefined) this.#status.textContent = words;
  }

  /**
   * Says why the rules refused a tap, on the line under the panel and to a screen reader, until
   * the next state or a lesson's step.
   */
  protected refuse(words: string): void {
    if (this.#bar !== undefined) this.#bar.textContent = words;
    this.say(words);
  }

  /**
   * Takes the words under the panel away and leaves what a screen reader heard last, as a touch
   * that tapped no part does on a kind whose words there last until the next tap.
   */
  protected unsay(): void {
    if (this.#bar !== undefined) this.#bar.textContent = "";
  }

  /**
   * Says what a tap did: why it was refused on the line under the panel, until the next state,
   * step or tap; any other words to a screen reader alone, taking the refusal before them away.
   */
  protected tell(words: string, refused: boolean): void {
    if (refused) this.refuse(words);
    else {
      this.refuse("");
      this.say(words);
    }
  }

  /** The share of its time the motion has run, 0 to 1, as the frame now is laid; none while still. */
  protected get moving(): number | undefined {
    const motion = this.#motion;
    return motion === undefined
      ? undefined
      : Math.min(1, (performance.now() - motion.began) / motion.ms);
  }

  /** What the learner chose for the next tap to act on; none while undefined. */
  protected get chosen(): Chosen | undefined {
    return this.#chosen;
  }

  protected set chosen(chosen: Chosen | undefined) {
    this.#chosen = chosen;
  }

  /** The targets now: while the host takes every touch, no button that makes a move among them. */
  #reached(view: View<Scene, State, Move>, l: Layout): readonly Target[] {
    const reach = this.reach(view, l);
    if (this.#learnerMoves) return reach;
    const buttons = this.buttons(view.scene);
    return reach.filter(({ id }) => !buttons.includes(id));
  }

  /** The target the keys' cursor stands on, whether or not it is shown. */
  protected get aimed(): Target | undefined {
    const [view, l] = [this.view, this.layout];
    return view === undefined || l === undefined ? undefined : this.#reached(view, l)[this.#focus];
  }

  /**
   * Stands the keys' cursor on a target by its ID, where the targets now hold it: a kind whose
   * targets change with the part chosen keeps the cursor on the part the learner acted on.
   */
  protected refocus(id: string): void {
    const view = this.view;
    const l = this.layout;
    if (view === undefined || l === undefined) return;
    const at = this.#reached(view, l).findIndex((target) => target.id === id);
    if (at >= 0) this.#focus = at;
  }

  /**
   * Lets the part chosen go, and the words that named it or said why a tap on it was refused, the
   * shell owed the parts' looks; says whether one was chosen.
   */
  protected letGo(): boolean {
    if (this.#chosen === undefined) return false;
    this.#chosen = undefined;
    this.owed = true;
    this.refuse("");
    this.lay();
    return true;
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
    const reach = this.#reached(view, l);
    const taps = reach.length > 0;
    // A move may take a target away, as a copy let go does: the cursor stays on the last one left.
    this.#focus = Math.max(0, Math.min(this.#focus, reach.length - 1));
    const cursor = this.#cursor?.shown === true && taps ? reach[this.#focus]?.id : undefined;
    const laid = this.draw(view, l, cursor);
    // Where the host takes every touch of a task no tap is refused, so the line keeps no room.
    const refuses = view.hosted !== true && this.refuses(view.scene);
    if (refuses && this.#bar === undefined) {
      const line = this.doc.createElement("div");
      line.className = "bar-line";
      this.#bar = this.doc.createElement("p");
      this.#bar.className = "bar-said";
      line.append(this.#bar);
      this.#root?.append(line);
    }
    if (this.#bar !== undefined) this.#bar.hidden = !refuses;
    this.#keepRoom(refuses ? this.barWords(view.scene) : []);
    this.#layUndo(view.hosted !== true && this.undoes(view.scene), svg, l);
    this.#root?.toggleAttribute("data-host-moves", !this.#learnerMoves);
    svg.setAttribute("role", taps ? "application" : "img");
    svg.setAttribute("aria-label", taps ? `${laid.label} ${laid.keys}` : laid.label);
    svg.setAttribute("width", String(l.width));
    svg.setAttribute("height", String(l.height));
    const framed = this.#framed ?? whole(l);
    svg.setAttribute("viewBox", `${framed.x} ${framed.y} ${framed.width} ${framed.height}`);
    svg.replaceChildren(...laid.figures);
    squeeze(svg);
    // By parts in motion the tag would run after them.
    const shown = this.#motion === undefined ? this.highlights : [];
    this.#tag.lay(shown, this.#root, shown.length > 0 ? this.parts() : undefined, this.lang);
    if (this.owed) {
      this.owed = false;
      this.surface.settled();
    }
  }

  /** Lays the words the line under the panel keeps room for beside it, hidden, where they change. */
  #keepRoom(words: readonly string[]): void {
    const joined = words.join("\n");
    const bar = this.#bar;
    if (bar === undefined || joined === this.#room) return;
    this.#room = joined;
    const kept = words.map((said) => {
      const p = this.doc.createElement("p");
      p.className = "bar-room";
      p.setAttribute("aria-hidden", "true");
      p.textContent = said;
      return p;
    });
    bar.parentElement?.replaceChildren(bar, ...kept);
  }

  /**
   * The learner's undo and reset over a scene the kind lays them over, line's buttons and words,
   * made the first time one comes and hidden over any other. Where the host takes every touch they
   * are hidden, their room kept, so that the panel stands where it stood when the moves become the
   * learner's; on a child's task they take no room. On the panel they are unseen while the camera
   * frames a part of it, for they stand by the whole of it.
   */
  #layUndo(undoes: boolean, svg: SVGSVGElement, l: Layout): void {
    if (undoes && this.#undo === undefined) {
      const element = this.doc.createElement("div");
      element.className = "bar";
      const button = (name: string, act: () => void) => {
        const b = this.doc.createElement("button");
        b.type = "button";
        b.className = name;
        b.addEventListener("click", () => {
          this.refuse("");
          act();
        });
        return b;
      };
      const undo = button("undo", () => this.surface.undo());
      const reset = button("reset", () => this.surface.reset());
      element.append(undo, reset);
      svg.before(element);
      this.#undo = { element, undo, reset };
    }
    const bar = this.#undo;
    if (bar === undefined) return;
    bar.element.hidden = !undoes;
    const at = this.undoAt(l);
    const near = (this.#framed?.width ?? l.width) < l.width;
    const unseen = !this.#learnerMoves || (at !== null && near);
    bar.element.toggleAttribute("data-host-moves", unseen);
    bar.element.classList.toggle("on-panel", at !== null);
    if (at !== null) {
      bar.element.style.setProperty("right", `${l.width - at.x}px`);
      bar.element.style.setProperty("top", `${at.y}px`);
    }
    const words = text(this.lang);
    if (bar.undo.textContent !== words.undo) bar.undo.textContent = words.undo;
    if (bar.reset.textContent !== words.reset) bar.reset.textContent = words.reset;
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

  // Lays the next frame of the motion; at its end, laid as it stands, tells the shell the parts
  // stand still. A timer stands beside the engine's frame, which a hidden frame never gets.
  #nextFrame(): void {
    this.#cancelFrame();
    const next = () => {
      this.#cancelFrame();
      const share = this.moving;
      if (share !== undefined && share >= 1) {
        this.#motion = undefined;
        this.owed = true;
      }
      this.lay();
      if (this.#motion !== undefined) this.#nextFrame();
    };
    this.#frame = { request: requestAnimationFrame(next), timer: setTimeout(next, 50) };
  }

  #cancelFrame(): void {
    if (this.#frame === undefined) return;
    cancelAnimationFrame(this.#frame.request);
    clearTimeout(this.#frame.timer);
    this.#frame = undefined;
  }

  // Ends a motion where it stands: the next state lays from where this one would have ended.
  #still(): void {
    this.#motion = undefined;
    this.#cancelFrame();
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

  // A press of the main button alone: the right one opens the browser's menu, the middle one
  // scrolls.
  #down(event: PointerEvent): void {
    const l = this.layout;
    if (!event.isPrimary || event.button !== 0 || l === undefined) return;
    this.#press = { id: event.pointerId, at: this.#point(event, l), on: l };
  }

  // The keys' cursor goes where a tap landed, unseen until a key, and stays where a touch was none.
  #up(event: PointerEvent): void {
    const press = this.#press;
    const l = this.layout;
    const view = this.view;
    // Another finger lifted keeps the press of the one that taps.
    if (press === undefined || press.id !== event.pointerId) return;
    this.#press = undefined;
    if (l === undefined || view === undefined) return;
    const reach = this.#reached(view, l);
    const to = this.#point(event, l);
    const target =
      press.on === l ? tappedOn(reach, press.at, to, (t, p) => this.holds(t, p)) : undefined;
    if (target === undefined) {
      this.missed();
      return;
    }
    this.#focus = reach.indexOf(target);
    this.entered(view, l, target);
  }

  #end(event: PointerEvent): void {
    if (this.#press?.id === event.pointerId) this.#press = undefined;
  }

  #key(event: KeyboardEvent): void {
    const view = this.view;
    const l = this.layout;
    if (view === undefined || l === undefined || event.target !== this.#svg) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const reach = this.#reached(view, l);
    const to = cursorStep(reach.length, this.#focus, event.key);
    if (to !== undefined) {
      event.preventDefault();
      this.#cursor?.keyed();
      this.#focus = to;
      const id = reach[to]?.id;
      this.say(cursorSaid(this.shown(view, l).find((p) => p.id === id)));
      this.lay();
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      // Enter after a tap shows the cursor where it acts, whether or not the kind lays anew.
      if (this.#cursor?.keyed() === true) this.lay();
      const target = reach[this.#focus];
      if (!event.repeat && target !== undefined) this.entered(view, l, target);
    } else if (event.key === "Escape" && this.letGo()) {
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
    Target extends Aimed,
    Chosen,
    Showing,
  >
  extends PanelDrawing<Scene, State, Move, Layout, Target, Chosen>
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
    this.reshown();
    this.lay();
  }

  override clear(): void {
    this.#kept = undefined;
    this.reshown();
    super.clear();
  }

  /**
   * What a kind does once the showings it keeps change, before the panel is laid: a kind whose
   * showings take room lays its layout out anew here, so that the panel is laid, and its parts
   * told, once.
   */
  protected reshown(): void {}

  /** The showings to lay for a view: none where those kept were made at another version. */
  protected showing(view: View<Scene, State, Move>): Showing | undefined {
    return keptAt(this.#kept, view.version);
  }

  /** Takes the showings away, where a kind lets them go before the panel lays another version. */
  protected unshown(): void {
    this.#kept = undefined;
  }
}
