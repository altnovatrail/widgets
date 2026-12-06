// The panel of cards as SVG in the widget's document: the groups and their cards, each creature
// drawn from its picture, each thing by the line's picture on its holder's backdrop with the number
// a state writes on it or faded, each domino tile with its dots, a gap with the tile laid or tried
// in it and the joints a tried tile breaks, the options as pills, the table of signs and the
// hairlines between the sections; the card chosen ringed in blue with its tag; the gap chosen for a
// tile; the learner's taps and keys as moves; and
// the marks of a lesson's step, the tutor's highlights with the tag «Pip shows» on a card, the
// answer the tutor shows with the table's ticks and crosses, and the keys' cursor. What lies where
// and what a touch means is worked out in layout.ts, picture.ts, gesture.ts and showing.ts; this
// module lays it and listens. Nothing moves: a tap lays the panel anew at once.
import type { Move, Scene, State } from "../../kinds/cards/kind.js";
import { type Card, type Half, isGap } from "../../kinds/cards/scene.js";
import { halfId } from "../../kinds/cards/tiles.js";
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
import { placed } from "../line/thing.js";
import { layerKeeper, type Mark } from "../solver.js";
import { type Acted, act, cursorStep, keyAct, tapOn, targets } from "./gesture.js";
import { type LaidCard, type Layout, layout, partBoxes, type Text } from "./layout.js";
import { creature, type Shape } from "./picture.js";
import {
  type AnswerShown,
  answerBadge,
  cellMark,
  chosenOf,
  chosenTag,
  cursorSaid,
  markBox,
  numberBadge,
  numbersOf,
  panelLines,
  panelMarks,
  panelParts,
  pipTag,
  pipTagged,
  type Showings,
  type TilesAnswerLaid,
  type TilesShown,
  tilesAnswerLaid,
  tilesShown,
} from "./showing.js";
import { type Language, language, refusal, text } from "./text.js";
import { holderFigures, THING_SIZES, thingDrawn } from "./things.js";
import { halfFigures, split, type TileLaid, tileCorner } from "./tiles.js";

const SVG = "http://www.w3.org/2000/svg";

/** The panel's width before the widget has one: the test host's. */
const NOMINAL = 640;

export class CardsDrawing implements Drawing<Scene, State, Move>, Showings {
  readonly #doc: Document;
  readonly #surface: Surface<Move>;
  #view?: View<Scene, State, Move>;
  #layout?: Layout;
  #lang: Language = "en";
  #root?: HTMLElement;
  #svg?: SVGSVGElement;
  #status?: HTMLElement;
  #solver?: HTMLElement;
  #highlights: readonly string[] = [];
  /** The answer the tutor shows, until clear or another scene. */
  #answer?: AnswerShown;
  readonly #layer = layerKeeper<State>();
  #framed?: Box;
  /** The parts the camera frames, so a new width frames them again on its layout. */
  #cameraParts: readonly string[] = [];
  #focus = 0;
  /**
   * A touch's start on the layout it began on: a new scene or width lays the parts anew under the
   * finger, so a touch that ends on another layout chooses nothing.
   */
  #press?: { readonly id: number; readonly at: Point; readonly on: Layout };
  /** The height the widget last asked the host for; -1 while it has none. */
  #asked = -1;
  /** The gap chosen for a tile of the box, by its ID; none while none is. */
  #gap?: string;
  /**
   * The gap to stay chosen once the tile's move just played is shown: every other new state, an
   * undo or a reset among them, lets it go.
   */
  #keep?: string;
  /** The shell is owed word once the parts stand. */
  #owed = false;

  constructor(doc: Document, surface: Surface<Move>) {
    this.#doc = doc;
    this.#surface = surface;
  }

  start(view: View<Scene, State, Move>, settings: Settings): void {
    const doc = this.#doc;
    const root = doc.createElement("main");
    root.className = "cards";
    const svg = doc.createElementNS(SVG, "svg");
    svg.setAttribute("tabindex", "0");
    svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
    const status = doc.createElement("p");
    status.className = "status";
    status.setAttribute("aria-live", "polite");
    const solver = doc.createElement("p");
    solver.className = "solver";
    solver.hidden = true;
    root.append(svg, status, solver);
    doc.body.replaceChildren(root);
    this.#root = root;
    this.#svg = svg;
    this.#status = status;
    this.#solver = solver;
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
    this.#layout = layout(view.scene, this.#width());
    this.settings(settings);
    this.#asked = this.size().height ?? -1;
    new ResizeObserver(() => {
      const width = this.#width();
      if (width !== this.#layout?.width) {
        this.#layout = layout((this.#view as View<Scene, State, Move>).scene, width);
        this.#framed = this.#frameOf(this.#cameraParts);
      }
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
    // A gap let go by the new state takes its word with it.
    if (this.#gap !== undefined && this.#keep === undefined) this.#say("");
    this.#gap = this.#keep;
    this.#keep = undefined;
    if (view.scene !== this.#view?.scene) {
      this.#gap = undefined;
      this.#focus = 0;
      this.#framed = undefined;
      this.#cameraParts = [];
      this.#answer = undefined;
      this.#layout = layout(view.scene, this.#width());
    }
    this.#view = view;
    this.#lay();
  }

  settings(settings: Settings): void {
    this.#lang = language(settings.language);
    const html = this.#doc.documentElement;
    html.dataset.theme = settings.theme;
    html.lang = settings.language;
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
    return panelParts(view.scene, view.state, l, this.#lang, this.#gap).map((p) => {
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
    if (this.#framed !== undefined) this.#owed = true;
    this.#framed = undefined;
    this.#cameraParts = [];
    this.#answer = undefined;
    this.#lay();
  }

  answer(shown: AnswerShown): void {
    this.#answer = shown;
    this.#lay();
  }

  camera(parts: readonly string[]): void {
    if (this.#layout === undefined) return;
    this.#cameraParts = parts;
    this.#framed = this.#frameOf(parts);
    this.#owed = true;
    this.#lay();
  }

  // The view that frames the parts named on the layout now, or the whole panel where none is.
  #frameOf(parts: readonly string[]): Box | undefined {
    const l = this.#layout;
    if (l === undefined || parts.length === 0) return undefined;
    const boxes = partBoxes(l);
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

  #play(move: Move): void {
    this.#say("");
    const taken = this.#surface.play(move);
    if (!taken.ok) this.#say(refusal(taken.reason, this.#lang));
  }

  // Does what a tap or Enter meant: plays its move, keeping the gap chosen where it says so, or
  // chooses the gap or lets it go, or says to tap the gap first.
  #act(acted: Acted): void {
    const said = text(this.#lang);
    if (acted.gapFirst === true) {
      this.#say(said.gapFirst);
      this.#lay();
      return;
    }
    if (acted.move === undefined) {
      this.#gap = acted.gap ?? undefined;
      this.#say(this.#gap === undefined ? "" : said.gapChosen);
      this.#owed = true;
      this.#lay();
      return;
    }
    this.#keep = acted.gap ?? undefined;
    this.#play(acted.move);
    this.#keep = undefined;
  }

  // Lets the gap chosen go, where one is.
  #letGo(): void {
    if (this.#gap === undefined) return;
    this.#gap = undefined;
    this.#say("");
    this.#owed = true;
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
    this.#press = undefined;
    if (press === undefined || press.id !== event.pointerId || press.on !== l) return;
    if (view === undefined) return;
    const id = tapOn(l, press.at, this.#point(event));
    // A tap off every target lets the gap go.
    if (id === undefined) {
      this.#letGo();
      return;
    }
    const at = targets(view.scene).indexOf(id);
    if (at >= 0) this.#focus = at;
    this.#act(act(view.scene, view.state, this.#gap, id));
  }

  #key(event: KeyboardEvent): void {
    const view = this.#view;
    if (view === undefined || event.target !== this.#svg) return;
    const bare = !event.ctrlKey && !event.metaKey && !event.altKey;
    const acted = targets(view.scene);
    const to = bare ? cursorStep(acted.length, this.#focus, event.key) : undefined;
    if (to !== undefined) {
      event.preventDefault();
      this.#focus = to;
      const id = acted[to];
      const part = panelParts(
        view.scene,
        view.state,
        this.#layout as Layout,
        this.#lang,
        this.#gap,
      ).find((p) => p.id === id);
      this.#say(cursorSaid(part));
      this.#lay();
    } else if (bare && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      if (event.repeat) return;
      const acted = keyAct(view.scene, view.state, this.#gap, this.#focus);
      if (acted !== undefined) this.#act(acted);
    } else if (bare && event.key === "Escape" && this.#gap !== undefined) {
      event.preventDefault();
      this.#letGo();
    }
  }

  // Lays the whole panel anew from the layout and the state, then tells the shell once the parts
  // stand where it is owed word.
  #lay(): void {
    const view = this.#view;
    const l = this.#layout;
    const svg = this.#svg;
    if (view === undefined || l === undefined || svg === undefined) return;
    const said = text(this.#lang);
    const scene = view.scene;
    const acted = targets(scene);
    const taps = acted.length > 0;
    const cursor = this.#doc.activeElement === svg && taps ? acted[this.#focus] : undefined;
    const marks = panelMarks(
      scene,
      view.lesson,
      this.#answer?.parts ?? [],
      this.#highlights,
      cursor,
    );
    const lines = panelLines(
      scene,
      view.lesson,
      (layers) => this.#layer(view, view.state, layers),
      this.#lang,
    );
    if (this.#solver !== undefined) {
      this.#solver.textContent = lines.join(" — ");
      this.#solver.hidden = lines.length === 0;
    }
    svg.setAttribute("role", taps ? "application" : "img");
    const keys = scene.box.length > 0 ? `${said.keys} ${said.keysTiles}` : said.keys;
    svg.setAttribute("aria-label", taps ? `${said.panel} ${keys}` : said.panel);
    svg.setAttribute("width", String(l.width));
    svg.setAttribute("height", String(l.height));
    const framed = this.#framed ?? whole(l);
    svg.setAttribute("viewBox", `${framed.x} ${framed.y} ${framed.width} ${framed.height}`);
    const chosen = chosenOf(scene, view.state);
    const shown = new Set(pipTagged(scene, l, this.#highlights, chosen));
    svg.replaceChildren(...this.#panel(scene, view.state, chosen, shown, l, marks));
    if (this.#owed) {
      this.#owed = false;
      this.#surface.settled();
    }
  }

  // What the panel draws, back to front: the hairlines, the holders' backdrops, the headings, the
  // cards, each thing with its number, the options, the table with the answer's ticks and crosses,
  // the marks, and the tags of the cards chosen and shown over all.
  #panel(
    scene: Scene,
    state: State,
    chosen: ReadonlySet<string>,
    shown: ReadonlySet<string>,
    l: Layout,
    marks: readonly Mark[],
  ): SVGElement[] {
    const out: SVGElement[] = [];
    const tags: SVGElement[] = [];
    const said = text(this.#lang);
    for (const rule of l.rules) {
      out.push(
        this.#el("line", "rule", {
          x1: String(rule.from.x),
          y1: String(rule.from.y),
          x2: String(rule.to.x),
          y2: String(rule.to.y),
        }),
      );
    }
    for (const group of l.groups) {
      if (group.backdrop !== null && group.holder !== null) {
        const back = this.#el("g", `holder ${group.holder}`, {});
        back.append(
          ...holderFigures(group.holder, group.backdrop, l.device).map((d) => this.#figure(d)),
        );
        out.push(back);
      }
      out.push(...group.heading.map((t) => this.#text(t)));
    }
    const cards = new Map(scene.groups.flatMap((g) => g.cards.map((c) => [c.id, c] as const)));
    const { numbers, faded } = numbersOf(scene, state);
    const corner = THING_SIZES[l.device].corner;
    const tiles = tilesShown(scene, state);
    for (const laid of l.cards) {
      const card = cards.get(laid.id);
      if (card === undefined) continue;
      const on = chosen.has(laid.id);
      if (laid.tile !== null) {
        out.push(this.#tile(laid, laid.tile, card, tiles, on, l.half));
        continue;
      }
      const g = this.#el(
        "g",
        [
          "card",
          laid.picture === null ? "task" : "",
          laid.thing ? "thing-card" : "",
          laid.learn ? "learn" : "",
          laid.choosable ? "choosable" : "",
          on ? "chosen" : "",
          faded.has(laid.id) ? "faded" : "",
        ]
          .filter((c) => c !== "")
          .join(" "),
        {},
      );
      if (laid.thing) {
        // A thing: its face, its picture, its number in its corner, and a ring where chosen; no
        // tag, which would cover its neighbours.
        g.append(this.#rect("face", laid.box, corner));
        if (laid.picture !== null) g.append(this.#thing(card, laid.picture));
        if (on) {
          const ring = markBox(laid.box, "ring", corner);
          g.append(this.#rect("ring", ring, ring.r));
        }
        g.append(...this.#number(laid.box, numbers.get(laid.id), l));
        out.push(g);
        continue;
      }
      g.append(this.#rect("face", laid.box, 14));
      if (laid.picture !== null && card.picture !== null) {
        // A thing among creatures or tasks keeps its picture, laid in a creature's square.
        g.append(this.#thing(card, laid.picture));
      } else if (laid.picture !== null) {
        const drawn = creature(scene, card);
        const art = this.#el("svg", `creature ${drawn.colour}`, {
          x: String(laid.picture.x),
          y: String(laid.picture.y),
          width: String(laid.picture.side),
          height: String(laid.picture.side),
          viewBox: "0 0 100 100",
        });
        art.append(...drawn.shapes.map((shape) => this.#shape(shape)));
        g.append(art);
      }
      g.append(...laid.lines.map((t) => this.#text(t)));
      g.append(...this.#number(laid.box, numbers.get(laid.id), l));
      if (on) {
        const b = laid.box;
        const ring = markBox(b, "ring");
        g.append(this.#rect("ring", ring, ring.r));
        tags.push(this.#tag("tag", chosenTag(b, said.chosenTag, l.device, l.width)));
      } else if (shown.has(laid.id)) {
        tags.push(this.#tag("tag pip", pipTag(laid.box, said.pipShows, l.device, l.width)));
      }
      out.push(g);
    }
    // The numbers of the answer the tutor shows, over the cards so that a card faded keeps its
    // number bright, each on a green pill over the number the state writes there, which it hides
    // until the next reply, as the tutor's showing does.
    const counted = new Map((this.#answer?.numbers ?? []).map(({ id, n }) => [id, n] as const));
    for (const laid of l.cards) {
      const n = counted.get(laid.id);
      if (n === undefined) continue;
      const badge = answerBadge(laid.box, n, numbers.get(laid.id), l.device);
      const g = this.#el("g", "answer-number", {});
      g.append(
        this.#rect("answer-pill", badge.box, badge.box.height / 2),
        this.#text({ ...badge.text, look: "answer-digits" }),
      );
      out.push(g);
    }
    const answered = tilesAnswerLaid(scene, l, this.#answer);
    out.push(...this.#tilesAnswer(answered, l));
    for (const option of l.options) {
      const g = this.#el(
        "g",
        `option${option.choosable ? " choosable" : ""}${chosen.has(option.id) ? " chosen" : ""}`,
        {},
      );
      g.append(this.#rect("pill", option.box, 14), ...option.lines.map((t) => this.#text(t)));
      out.push(g);
    }
    const boxes = partBoxes(l);
    const table = l.table;
    if (table !== null) {
      const g = this.#el("g", "table", {});
      g.append(this.#rect("sheet", table.box, 10));
      g.append(
        this.#rect("head", { ...table.box, height: table.head }, 0),
        this.#rect("ids", { ...table.box, width: (table.columns[0]?.box.x ?? 0) - table.box.x }, 0),
      );
      for (const row of table.rows) {
        g.append(
          this.#el("line", "grid", {
            x1: String(table.box.x),
            y1: String(row.box.y),
            x2: String(table.box.x + table.box.width),
            y2: String(row.box.y),
          }),
          ...row.lines.map((t) => this.#text(t)),
        );
      }
      for (const column of table.columns) {
        g.append(
          this.#el("line", "grid", {
            x1: String(column.box.x),
            y1: String(table.box.y),
            x2: String(column.box.x),
            y2: String(table.box.y + table.box.height),
          }),
          ...column.heading.map((t) => this.#text(t)),
        );
      }
      for (const { id, fits: fit } of this.#answer?.cells ?? []) {
        const box = boxes.get(id);
        if (box === undefined) continue;
        const m = cellMark(box, fit);
        g.append(this.#el("path", m.look, { d: m.d }));
      }
      g.append(this.#rect("frame", table.box, 10));
      g.setAttribute("aria-label", said.table);
      out.push(g);
    }
    // A joint a tried tile breaks, its two halves unequal, ringed in red: a supposition's break,
    // never a verdict; none while the answer's tile hides the tried one.
    for (const joint of l.joints) {
      if (answered.tile !== null || tiles.tried?.rings.includes(joint.id) !== true) continue;
      const ring = markBox(joint.box, "ring", 4);
      out.push(this.#rect("break", ring, ring.r));
    }
    // A thing's mark has its card's corners, a tile's, its halves' and its joints' a tile's.
    const tileParts = [
      ...l.cards
        .filter((c) => c.tile !== null)
        .flatMap((c) => [c.id, halfId(c.id, 1), halfId(c.id, 2)]),
      ...l.joints.map((j) => j.id),
    ];
    const small = new Map([
      ...l.cards.filter((c) => c.thing).map((c) => [c.id, corner] as const),
      ...tileParts.map((id) => [id, tileCorner(l.half)] as const),
    ]);
    const tileSet = new Set(tileParts);
    for (const mark of marks) {
      const box = boxes.get(mark.id);
      if (box === undefined) continue;
      const tiled = tileSet.has(mark.id);
      const m = markBox(box, mark.kind, small.get(mark.id) ?? 14, tiled);
      out.push(this.#rect(`mark ${mark.kind}`, m, m.r));
    }
    out.push(...tags);
    return out;
  }

  // A domino tile where it lies: its face, the hairline across it between its halves and each
  // half's dots, a "?" or a cloud, as the state shows them. A gap is two dashed halves with a "?"
  // in each, the tile laid in it drawn whole in its place, a tile tried there faded over it; the
  // gap chosen for a tile of the box on the marks' violet; a tile of the box laid in a gap faded
  // in its own place; the tile chosen ringed in blue, with no tag.
  #tile(
    laid: LaidCard,
    tile: TileLaid,
    card: Card,
    tiles: TilesShown,
    chosen: boolean,
    half: number,
  ): SVGElement {
    const corner = tileCorner(half);
    const gap = isGap(card);
    const picked = this.#gap === laid.id;
    const g = this.#el(
      "g",
      [
        "card",
        "tile",
        gap ? "gap" : "",
        laid.choosable ? "choosable" : "",
        chosen ? "chosen" : "",
        picked ? "picked" : "",
        tiles.faded.has(laid.id) ? "faded" : "",
      ]
        .filter((c) => c !== "")
        .join(" "),
      { "data-part": laid.id },
    );
    if (picked) g.append(this.#rect("pick", tile.box, corner));
    const shown = tiles.halves.get(laid.id) ?? ["?", "?"];
    const whole = (className: string, halves: readonly [Half, Half]): SVGElement => {
      const t = this.#el("g", className, {});
      const cut = split(tile.halves);
      t.append(
        this.#rect("face", tile.box, corner),
        this.#el("line", "split", {
          x1: String(cut.from.x),
          y1: String(cut.from.y),
          x2: String(cut.to.x),
          y2: String(cut.to.y),
        }),
        ...tile.halves.flatMap((box, i) =>
          halfFigures(halves[i] as Half, box).map((d) => this.#figure(d)),
        ),
      );
      return t;
    };
    if (gap && tiles.laid.has(laid.id)) {
      g.append(whole("body", shown));
    } else if (gap) {
      g.append(...tile.halves.flatMap((box) => halfFigures("?", box).map((d) => this.#figure(d))));
      if (tiles.tried?.gap === laid.id) g.append(whole("body tried", shown));
    } else {
      g.append(whole("body", shown));
    }
    g.append(...laid.lines.map((t) => this.#text(t)));
    if (chosen) {
      const ring = markBox(tile.box, "ring", corner);
      g.append(this.#rect("ring", ring, ring.r));
    }
    if (picked) {
      const ring = markBox(tile.box, "ring", corner);
      g.append(this.#rect("pick-ring", ring, ring.r));
    }
    return g;
  }

  // The answer of a goal of tiles the tutor shows, in the solver's green over what the state lays
  // there, until the next reply: the tile that fills the gap whole in the gap's box, and the dots
  // of a hidden half on a ground that hides its "?" or its cloud.
  #tilesAnswer(shown: TilesAnswerLaid, l: Layout): SVGElement[] {
    const green = (half: Half, box: Box) =>
      halfFigures(half, box).map((d) => this.#figure({ ...d, look: "answer-pip" }));
    const out: SVGElement[] = [];
    const tile = shown.tile;
    if (tile !== null) {
      const g = this.#el("g", "answer-tile", {});
      const cut = split(tile.halves);
      g.append(
        this.#rect("answer-face", tile.box, tileCorner(l.half)),
        this.#el("line", "answer-split", {
          x1: String(cut.from.x),
          y1: String(cut.from.y),
          x2: String(cut.to.x),
          y2: String(cut.to.y),
        }),
        ...tile.halves.flatMap((box, i) => green(tile.shows[i] as Half, box)),
      );
      out.push(g);
    }
    for (const { box, dots } of shown.halves) {
      const g = this.#el("g", "answer-half", {});
      const inset = 1.5;
      g.append(
        this.#rect(
          "answer-ground",
          {
            x: box.x + inset,
            y: box.y + inset,
            width: box.width - 2 * inset,
            height: box.height - 2 * inset,
          },
          tileCorner(l.half) / 2,
        ),
        ...green(dots, box),
      );
      out.push(g);
    }
    return out;
  }

  #tag(className: string, tag: { readonly box: Box; readonly text: Text }): SVGElement {
    const t = this.#el("g", className, {});
    t.append(this.#rect("pill", tag.box, tag.box.height / 2), this.#text(tag.text));
    return t;
  }

  // A thing's picture of the line's set in its square, as the line draws it.
  #thing(
    card: Card,
    square: { readonly x: number; readonly y: number; readonly side: number },
  ): SVGElement {
    const art = this.#el("g", "thing", {
      transform: placed(
        { x: square.x + square.side / 2, y: square.y + square.side / 2 },
        square.side,
      ),
    });
    art.append(...thingDrawn(card).map((d) => this.#figure(d)));
    return art;
  }

  // The number a state writes on a card, on its pill in the card's top right corner; none where
  // it writes none.
  #number(box: Box, n: number | undefined, l: Layout): SVGElement[] {
    if (n === undefined) return [];
    const badge = numberBadge(box, n, l.device);
    return [this.#rect("number-pill", badge.box, badge.box.height / 2), this.#text(badge.text)];
  }

  // A figure of a thing or a holder as its SVG element.
  #figure(drawn: Drawn): SVGElement {
    const { class: className = "", ...rest } = attributes(drawn);
    const element = this.#el(drawn.el, className, rest);
    if (drawn.el === "text") element.textContent = drawn.text;
    return element;
  }

  #shape(shape: Shape): SVGElement {
    if (shape.shape === "ellipse") {
      return this.#el("ellipse", shape.look, {
        cx: String(shape.cx),
        cy: String(shape.cy),
        rx: String(shape.rx),
        ry: String(shape.ry),
      });
    }
    if (shape.shape === "rect") {
      return this.#rect(shape.look, shape, shape.r);
    }
    return this.#el("path", shape.look, { d: shape.d });
  }

  #text(t: Text): SVGElement {
    const element = this.#el("text", t.look, {
      x: String(t.x),
      y: String(t.y),
      "font-size": String(t.size),
      "text-anchor": t.anchor,
      "dominant-baseline": "central",
    });
    element.textContent = t.text;
    return element;
  }

  #rect(className: string, box: Box, r: number): SVGElement {
    return this.#el("rect", className, {
      x: String(box.x),
      y: String(box.y),
      width: String(box.width),
      height: String(box.height),
      rx: String(r),
    });
  }

  #el(name: string, className: string, attributes: Record<string, string>): SVGElement {
    const element = this.#doc.createElementNS(SVG, name);
    if (className !== "") element.setAttribute("class", className);
    for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
    return element;
  }
}
