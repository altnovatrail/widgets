// The drawing of line as SVG in the widget's document: the bar, the counters, the stage with the
// line, its places and numbers, the things on them, the posts and the gaps between them, the cuts,
// the jumper and the stretch a goal asks, a notebook's letters under a row of things, a queue's
// names under their pictures and the option "It cannot be told" in the row of options, the part
// supposed and where it breaks, the queue tried and the clue it breaks, a line of gears with its
// panel of ways and the ways supposed, the jumps' buttons and the button of leaving a queue; the
// learner's taps, strokes and keys as moves; and the marks of the tutor, a lesson's step and the
// solver, with the posts or the gaps counted, the copies and the answer of a row's rule, the answer
// and a step of a queue, and the answer of gears; a post's picture, the rails supposed and the
// spacing's unit; a line drawn as a log or a pole. What lies where and what a touch means is worked
// out in layout.ts, picture.ts, thing.ts, gesture.ts, change.ts, turn.ts, gears.ts, showing.ts,
// rule.ts, letters.ts, suppose.ts, told.ts, chain.ts, posts.ts, round.ts, trail.ts and log.ts;
// this module lays it and listens. The only motion is the jumper's hop, frame by frame while it runs.

import type { Way } from "../../kinds/line/gears.js";
import type { Move, Scene } from "../../kinds/line/kind.js";
import type { State } from "../../kinds/line/line.js";
import type { PatternOptions } from "../../kinds/line/pattern.js";
import type { RoundOptions } from "../../kinds/line/round.js";
import { UNTOLD } from "../../kinds/line/things.js";
import type { GearsOptions } from "../../kinds/line/turn.js";
import type { Size } from "../../shell/messages.js";
import type {
  Answers,
  Change,
  Drawing,
  DrawnPart,
  Settings,
  Surface,
  View,
} from "../../shell/widget.js";
import { HintTag } from "../hintTagDrawing.js";
import { hiddenOf, partsOnScreen } from "../panel.js";
import { KeysCursor, squeeze } from "../panelDrawing.js";
import { barLines, layerKeeper, type Mark, type Shown, type Tutor } from "../solver.js";
import { type Bar, bar } from "./bar.js";
import { barRoom, refusedSaid, tapSaid } from "./barWords.js";
import { cellCentre, nameCentre, nameRoom, thingCentre, untoldLines } from "./box.js";
import { chainAnswer, chainLaid } from "./chain.js";
import { canChange, changeMove, chosenName, LEAVES, plays } from "./change.js";
import { aboveName, placeRingAt } from "./clear.js";
import { endWordsLaid } from "./ends.js";
import { gearFigures, panelSign, shownGears } from "./gears.js";
import { enterDoes, itemStep, jumpMove, keyTap, landing, release, type Tapped } from "./gesture.js";
import {
  adjoining,
  type Box,
  band,
  beside,
  type Fit,
  type View as Framed,
  firstItem,
  firstPlaces,
  fitOf,
  framing,
  hopAt,
  hopCurve,
  isOmitted,
  JUMPER,
  LABEL,
  type Layout,
  layout,
  nameOf,
  OMITTED,
  ONWARD,
  onScreen,
  onStage,
  onwardApart,
  type Point,
  pastOmitted,
  perch,
  roundedBox,
  shownNumber,
  track,
  whole,
} from "./layout.js";
import { lettersLaid } from "./letters.js";
import { beyondDots, cellOf } from "./lists.js";
import { logLaid } from "./log.js";
import { pairsLaid } from "./pairs.js";
import {
  barUnder,
  braceLabel,
  bracesOf,
  counterText,
  eachText,
  goesOn,
  indexOf,
  itemId,
  itemLabel,
  jumps,
  type Picture,
  pastPlaces,
  picture,
  raised,
  stageParts,
  stillPosts,
} from "./picture.js";
import { postsLaid } from "./posts.js";
import { ORDER, roundAnswer, roundGoal, roundLaid, roundSaid } from "./round.js";
import { answerOf, type Copy, copiesOf, ruleGoal, ruleLaid } from "./rule.js";
import { attributes, type Drawn } from "./shapes.js";
import {
  type Counting,
  counts,
  type Laid,
  lineMarks,
  partClasses,
  type Showings,
  stageMarks,
  type Told,
} from "./showing.js";
import { signsLaid } from "./signs.js";
import { tilesLaid } from "./steps.js";
import {
  BREAK_OUT,
  type Faded,
  placedLaid,
  runLaid,
  supposedLaid,
  triedLaid,
  waysBreak,
} from "./suppose.js";
import { type Language, language, stepLine, text } from "./text.js";
import { heldFigures, placed, thingFigures } from "./thing.js";
import { boxFrames, boxOf, toldLaid } from "./told.js";
import { arc, hopNow, hopsOf, startMark, trailLaid } from "./trail.js";
import { nameSize } from "./words.js";

/** A box drawn a distance in from each side. */
const inset = (b: Box, by: number): Box => ({
  x: b.x + by,
  y: b.y + by,
  width: b.width - 2 * by,
  height: b.height - 2 * by,
});

const SVG = "http://www.w3.org/2000/svg";

/** The stage's width before the widget has one: the test host's. */
const NOMINAL = 640;

export class LineDrawing implements Drawing<Scene, State, Move>, Showings {
  readonly #doc: Document;
  readonly #surface: Surface<Move>;
  #view?: View<Scene, State, Move>;
  #shown?: Picture;
  #layout?: Layout;
  #lang: Language = "en";
  #bar?: Bar;
  #root?: HTMLElement;
  #counters?: HTMLElement;
  #svg?: SVGSVGElement;
  #jumps?: HTMLElement;
  /** The button of leaving a queue that changes, under the jumps' row. */
  #leave?: HTMLButtonElement;
  #highlights: readonly string[] = [];
  /** The tag by the parts a hint shows. */
  readonly #tag: HintTag;
  /** The parts the lesson's step of the view laid hides, by their IDs. */
  #hidden: readonly string[] = [];
  /** What the tutor showed of the solver, at the version it showed it for. */
  #tutor?: Tutor<State, Move> & { readonly version: number; readonly shows: Set<Shown> };
  /** What the tutor counted along the line. */
  readonly #counting = new Set<Counting>();
  /** The copies of the row's part the tutor outlined, on the scene shown. */
  #copies: readonly Copy[] = [];
  /** The answer of the goal of patterns the tutor showed, at the version it showed it for. */
  #answer?: { readonly goal: PatternOptions; readonly version: number };
  /** The answer or the step of a queue the tutor showed, at the version it showed it for. */
  #told?: { readonly told: Told; readonly version: number };
  /** The answer of the goal of gears the tutor showed, at the version it showed it for. */
  #chain?: { readonly goal: GearsOptions; readonly version: number };
  /** The answer of the goal of a ring the tutor showed, at the version it showed it for. */
  #round?: { readonly goal: RoundOptions; readonly version: number };
  readonly #layer = layerKeeper<State>();
  #framed?: Framed;
  /** The parts the camera frames, so a new width frames them again on its layout. */
  #cameraParts: readonly string[] = [];
  /** The keys' item: a place by its index, or past the places a thing among the options. */
  #focus = 0;
  #cursor?: KeysCursor;
  /**
   * The place chosen for a fill, by its number, until a thing of the box goes on it; on a queue
   * that changes, the place of the name chosen, or the place a name joins on.
   */
  #picked?: number;
  /** The place the keys' cursor last stood on, where it goes back to from the box. */
  #back = 0;
  #press?: { readonly id: number; readonly at: Point };
  #hop?: {
    readonly path: readonly number[];
    readonly began: number;
    /** The hop in the air, from 0, and its share, as `#fly` last read the clock. */
    hop: number;
    share: number;
  };
  #frame?: { readonly request: number; readonly timer: ReturnType<typeof setTimeout> };
  #jumper?: SVGGElement;
  /** The height the widget last asked the host for; -1 while it has none. */
  #asked = -1;
  /** The shell is owed word once the parts stand. */
  #owed = false;
  #resized?: ResizeObserver;
  /** Ends what the drawing listens to on its document, once it is taken away. */
  readonly #left = new AbortController();

  constructor(doc: Document, surface: Surface<Move>) {
    this.#doc = doc;
    this.#surface = surface;
    this.#tag = new HintTag(doc);
  }

  start(view: View<Scene, State, Move>, settings: Settings): void {
    const doc = this.#doc;
    const root = doc.createElement("main");
    root.className = "line";
    const laid = bar(
      doc,
      {
        undo: () => this.#act(() => this.#surface.undo()),
        reset: () => this.#act(() => this.#surface.reset()),
      },
      this.#left.signal,
    );
    const counters = doc.createElement("div");
    counters.className = "counters";
    const stage = doc.createElement("div");
    stage.className = "stage";
    const svg = doc.createElementNS(SVG, "svg");
    svg.setAttribute("role", "application");
    svg.setAttribute("tabindex", "0");
    svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
    this.#cursor = new KeysCursor(svg, () => this.#lay());
    stage.append(svg);
    const jumpsRow = doc.createElement("div");
    jumpsRow.className = "jumps";
    const changes = doc.createElement("div");
    changes.className = "changes";
    const leave = doc.createElement("button");
    leave.type = "button";
    leave.addEventListener("click", () => {
      const shown = this.#shown;
      const name = shown === undefined ? undefined : chosenName(shown, this.#picked);
      if (name === undefined) return;
      // The button hides once the name has left, so the keys go back to the stage.
      if (doc.activeElement === leave) svg.focus();
      this.#play(changeMove("leaves", name));
    });
    changes.append(leave);
    root.append(laid.element, counters, stage, jumpsRow, changes);
    doc.body.replaceChildren(root);
    this.#bar = laid;
    this.#root = root;
    this.#counters = counters;
    this.#svg = svg;
    this.#jumps = jumpsRow;
    this.#leave = leave;
    svg.addEventListener("pointerdown", (event) => this.#down(event));
    svg.addEventListener("pointerup", (event) => this.#up(event));
    // A press ends at its own pointer's cancel alone: a palm the browser takes back leaves the
    // finger's tap.
    svg.addEventListener("pointercancel", (event) => {
      if (this.#press?.id === event.pointerId) this.#press = undefined;
    });
    svg.addEventListener("keydown", (event) => this.#key(event));
    svg.addEventListener("focus", () => this.#lay());
    svg.addEventListener("blur", () => this.#lay());
    this.#view = view;
    this.#hidden = hiddenOf(view);
    this.#shown = picture(view.scene, view.state, this.#hidden);
    this.#layout = this.#layoutAt(this.#width());
    this.#focus = firstItem(this.#layout);
    this.#back = this.#focus;
    this.settings(settings);
    this.#asked = this.size().height ?? -1;
    this.#resized = new ResizeObserver(() => {
      const width = this.#width();
      if (width !== this.#layout?.width) {
        this.#layout = this.#layoutAt(width);
        this.#framed = this.#frameOf(this.#cameraParts);
      }
      const height = this.size().height ?? -1;
      if (height !== this.#asked) {
        this.#asked = height;
        this.#surface.resized();
      }
      this.#owed = true;
      this.#lay();
    });
    this.#resized.observe(root);
  }

  /**
   * Takes the drawing away for good, where another is laid in its place: it listens to its document
   * no more, watches no size and lays nothing more. Its elements go with whatever is laid next.
   */
  leave(): void {
    this.#left.abort();
    this.#resized?.disconnect();
    this.#cancelFrame();
    this.#tag.remove();
  }

  /** Gives the stage the keys' focus, as the kind's drawing does for the one it lays in another's place. */
  focus(): void {
    this.#svg?.focus();
  }

  show(view: View<Scene, State, Move>, change: Change<Move>): void {
    const before = this.#shown;
    const scene = view.scene !== this.#view?.scene;
    // An option's jumps are hopped as it is picked: an undo or a reset under it brings no move too.
    const told = this.#view?.lesson;
    const picked =
      view.lesson?.option !== undefined &&
      (view.lesson.option !== told?.option || view.lesson.step !== told.step);
    const hidden = hiddenOf(view);
    // A step that hides or shows a part on the same scene lays the stage anew, every part shown
    // where it was; the keys go back to the first place, which every step shows.
    const hides = hidden.join(" ") !== this.#hidden.join(" ");
    this.#hidden = hidden;
    if (this.#tutor?.version !== view.version) this.#tutor = undefined;
    if (this.#answer?.version !== view.version) this.#answer = undefined;
    if (this.#told?.version !== view.version) this.#told = undefined;
    if (this.#chain?.version !== view.version) this.#chain = undefined;
    if (this.#round?.version !== view.version) this.#round = undefined;
    if (scene) this.#copies = [];
    this.#view = view;
    this.#shown = picture(view.scene, view.state, hidden);
    this.#cancelFrame();
    this.#hop = undefined;
    // A place chosen for a fill is let go by every new state: the fill made, undone or reset.
    this.#picked = undefined;
    if (scene) {
      this.#framed = undefined;
      this.#cameraParts = [];
      this.#layout = this.#layoutAt(this.#width());
      this.#focus = firstItem(this.#layout);
      this.#back = this.#focus;
    } else if (hides) {
      this.#layout = this.#layoutAt(this.#width());
      this.#focus = firstItem(this.#layout);
      this.#back = this.#focus;
      this.#framed = this.#frameOf(this.#cameraParts);
      this.#owed = true;
    }
    const path = hopsOf(this.#shown, before?.jumper?.at, change.move, picked);
    if (!scene && change.animate && path.length > 1) {
      this.#hop = { path, began: performance.now(), hop: 0, share: 0 };
      this.#owed = true;
    }
    this.#lay();
  }

  settings(settings: Settings): void {
    this.#lang = language(settings.language);
    const html = this.#doc.documentElement;
    html.dataset.theme = settings.theme;
    html.lang = settings.language;
    this.#bar?.words(this.#lang);
    this.#bar?.moves(settings.learnerMoves);
    this.#root?.toggleAttribute("data-host-moves", !settings.learnerMoves);
    this.#lay();
  }

  parts(): readonly DrawnPart[] | undefined {
    const svg = this.#svg;
    const shown = this.#shown;
    const l = this.#layout;
    if (svg === undefined || shown === undefined || l === undefined || this.#hop !== undefined) {
      return undefined;
    }
    const scroller = this.#doc.scrollingElement;
    const dx = scroller?.scrollLeft ?? 0;
    const dy = scroller?.scrollTop ?? 0;
    const r = svg.getBoundingClientRect();
    const fit = this.#fit();
    const origin = { x: r.left + dx, y: r.top + dy };
    // A box alone keeps its own size on the page, so that a target of 24 loses nothing to the
    // rounding; one with an outline goes by its corners, as the outline's do, to hold them.
    const parts: DrawnPart[] = stageParts(shown, l, this.#lang).flatMap(({ outline, ...part }) => {
      if (outline !== undefined) return partsOnScreen([{ ...part, outline }], fit, origin);
      const { x, y, width, height } = onScreen(fit, part.box);
      return [{ ...part, box: { x: x + origin.x, y: y + origin.y, width, height } }];
    });
    const element = (e: Element) => {
      const b = e.getBoundingClientRect();
      return { x: b.left + dx, y: b.top + dy, width: b.width, height: b.height };
    };
    for (const chip of this.#counters?.children ?? []) {
      const name = (chip as HTMLElement).dataset.counter as string;
      const counted = shown.counters.find((c) => c.name === name);
      if (counted === undefined) continue;
      const said = counterText(counted, this.#lang);
      parts.push({
        id: name,
        label: `${said.name}: ${said.value}`,
        look: said.value,
        box: element(chip),
      });
    }
    // Under a ring's stage and on a child's task the buttons go where the host takes every touch, so
    // they are no parts.
    const gone = this.#root?.matches("[data-bar-under][data-host-moves]") === true;
    for (const button of gone ? [] : (this.#jumps?.children ?? [])) {
      const way = (button as HTMLElement).dataset.jump as string;
      parts.push({
        id: way,
        label: text(this.#lang).jump(way === "back", l.shape === "upright"),
        look: "",
        box: element(button),
      });
    }
    const leaving = chosenName(shown, this.#picked);
    if (!gone && leaving !== undefined && this.#leave !== undefined && plays(shown, "leaves")) {
      parts.push({
        id: LEAVES,
        label: text(this.#lang).leaves(nameOf(shown.line.things.get(leaving)) ?? leaving),
        look: "",
        box: element(this.#leave),
      });
    }
    return parts;
  }

  size(): Size {
    const width = this.#doc.documentElement.clientWidth;
    const root = this.#root;
    if (width <= 0 || root === undefined) return { ratio: 4 };
    return { width, height: Math.ceil(root.getBoundingClientRect().height) };
  }

  highlight(parts: readonly string[]): void {
    this.#highlights = parts;
    this.#lay();
  }

  clear(): void {
    this.#tutor = undefined;
    this.#counting.clear();
    this.#copies = [];
    this.#answer = undefined;
    this.#told = undefined;
    this.#chain = undefined;
    this.#round = undefined;
    if (this.#framed !== undefined) this.#owed = true;
    this.#framed = undefined;
    this.#cameraParts = [];
    this.#lay();
  }

  count(what: Counting): void {
    this.#counting.add(what);
    this.#lay();
  }

  period(copies: readonly Copy[]): void {
    this.#copies = copies;
    this.#lay();
  }

  answer(goal: PatternOptions, version: number): void {
    this.#answer = { goal, version };
    this.#lay();
  }

  told(told: Told, version: number): void {
    this.#told = { told, version };
    this.#lay();
  }

  chain(goal: GearsOptions, version: number): void {
    this.#chain = { goal, version };
    this.#lay();
  }

  round(goal: RoundOptions, version: number): void {
    this.#round = { goal, version };
    this.#lay();
  }

  solver(shown: Shown, answers: Answers<State, Move>, version: number): void {
    if (this.#tutor?.version !== version) this.#tutor = { version, answers, shows: new Set() };
    this.#tutor.shows.add(shown);
    this.#lay();
  }

  camera(parts: readonly string[]): void {
    if (this.#shown === undefined || this.#layout === undefined) return;
    this.#cameraParts = parts;
    this.#framed = this.#frameOf(parts);
    this.#owed = true;
    this.#lay();
  }

  // The view that frames the parts named on the layout now, or the whole stage where none is.
  #frameOf(parts: readonly string[]): Framed | undefined {
    const shown = this.#shown;
    const l = this.#layout;
    if (shown === undefined || l === undefined || parts.length === 0) return undefined;
    const boxes = stageParts(shown, l, this.#lang)
      .filter((p) => parts.includes(p.id))
      .map((p) => p.box);
    return boxes.length === 0 ? undefined : framing(l, boxes);
  }

  // The whole line laid, so that a row whose end the step hides keeps each place shown where the
  // whole row has it.
  #layoutAt(width: number): Layout {
    const shown = this.#shown as Picture;
    const { scene } = this.#view as View<Scene, State, Move>;
    return firstPlaces(
      layout(
        scene.line,
        width,
        raised(shown),
        shown.posted,
        stillPosts(shown),
        this.#hidden,
        goesOn(scene),
      ),
      shown.line.places,
    );
  }

  #width(): number {
    const width = this.#svg?.parentElement?.clientWidth ?? 0;
    return width > 0 ? width : NOMINAL;
  }

  #fit(): Fit {
    const l = this.#layout as Layout;
    return fitOf(this.#framed ?? whole(l), { width: l.width, height: l.height });
  }

  #act(act: () => boolean): void {
    this.#bar?.say("");
    act();
  }

  #play(move: Move): void {
    this.#bar?.say("");
    const taken = this.#surface.play(move);
    if (!taken.ok) {
      this.#bar?.say(refusedSaid(this.#shown, taken.reason, this.#lang));
    }
  }

  #point(event: PointerEvent): Point {
    const r = (this.#svg as SVGSVGElement).getBoundingClientRect();
    return onStage(this.#fit(), { x: event.clientX - r.left, y: event.clientY - r.top });
  }

  #down(event: PointerEvent): void {
    if (!event.isPrimary || event.button !== 0 || this.#layout === undefined) return;
    event.preventDefault();
    this.#svg?.setPointerCapture?.(event.pointerId);
    this.#press = { id: event.pointerId, at: this.#point(event) };
  }

  #up(event: PointerEvent): void {
    const press = this.#press;
    const l = this.#layout;
    const shown = this.#shown;
    if (press === undefined || press.id !== event.pointerId) return;
    this.#press = undefined;
    if (l === undefined) return;
    if (shown === undefined) return;
    const meant = release(shown, l, press.at, this.#point(event), this.#fit().scale, this.#picked);
    if (meant.focus !== undefined) this.#focus = meant.focus;
    if (this.#focus < l.spots.length) this.#back = this.#focus;
    if (meant.cutHow) this.#bar?.say(text(this.#lang).cutHow);
    else this.#tapped(meant);
  }

  // Plays what a tap or Enter meant, and lays or says the place it chooses for a fill or a join,
  // or the name it chooses to change.
  #tapped(meant: Tapped): void {
    const shown = this.#shown as Picture;
    const said = tapSaid(shown, meant, this.#lang);
    if (meant.picked !== undefined) this.#picked = meant.picked ?? undefined;
    if (said !== undefined) this.#bar?.say(said);
    if (meant.picked !== undefined) this.#lay();
    if (meant.move !== undefined) this.#play(meant.move);
  }

  #key(event: KeyboardEvent): void {
    const l = this.#layout;
    const shown = this.#shown;
    if (l === undefined || shown === undefined || event.target !== this.#svg) return;
    const bare = !event.ctrlKey && !event.metaKey && !event.altKey;
    const places = l.spots.length;
    if (this.#focus < places) this.#back = this.#focus;
    const step = bare
      ? itemStep(
          l.shape,
          places,
          pastPlaces(shown),
          this.#focus,
          event.key,
          this.#back,
          l.lines?.rows,
          l.lines?.lead,
        )
      : undefined;
    const to = step === undefined ? undefined : pastOmitted(l, this.#focus, step, event.key);
    if (to !== undefined) {
      event.preventDefault();
      this.#cursor?.keyed();
      this.#focus = to;
      this.#bar?.say(itemLabel(shown, to, this.#lang));
      this.#lay();
    } else if (bare && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      // Enter after a tap shows the cursor where it acts, whether or not the tap lays anew.
      if (this.#cursor?.keyed() === true) this.#lay();
      if (event.repeat) return;
      this.#tapped(keyTap(shown, this.#focus, event.shiftKey, this.#picked));
    }
  }

  // Lays the whole widget anew from the picture and the layout: the counters, the jumps' buttons
  // and the stage, the jumper where its hop has it while it runs. Tells the shell once the parts
  // stand where it is owed word.
  #lay(): void {
    const shown = this.#shown;
    const l = this.#layout;
    const svg = this.#svg;
    if (shown === undefined || l === undefined || svg === undefined) return;
    // An engine may tell a stage that held the focus of its blur as it is removed.
    if (this.#left.signal.aborted) return;
    this.#fly();
    const said = text(this.#lang);
    const line = shown.line;
    const view = this.#view as View<Scene, State, Move>;
    // On a child's task whose touches the host takes, no button of the learner's moves is laid.
    const hosted = view.hosted === true;
    const under = hosted || barUnder(shown);
    this.#root?.toggleAttribute("data-bar-under", under);
    const undoes = shown.jumper !== undefined || shown.next || shown.step;
    this.#root?.toggleAttribute("data-no-moves", under && (hosted || !undoes));
    const cursor = this.#cursor?.shown === true ? itemId(shown, this.#focus) : undefined;
    const marks = lineMarks(shown, view.lesson, this.#tutor, this.#highlights, cursor);
    const classes = (base: string, id: string) => {
      const more = partClasses(id, marks);
      return more === "" ? base : `${base} ${more}`;
    };
    this.#bar?.keep(under ? [] : barRoom(view.scene, this.#lang));
    const step = this.#told?.told.step;
    this.#bar?.solver([
      ...barLines(said, view.lesson?.solver, this.#tutor, (layers) =>
        this.#layer(view, view.state, layers),
      ),
      ...(step === undefined ? [] : [stepLine(step, this.#lang)]),
    ]);

    const chips = shown.counters.map((counted) => {
      const words = counterText(counted, this.#lang);
      const chip = this.#doc.createElement("span");
      chip.className = classes(
        `counter${counted.asks !== undefined || counted.target !== undefined ? " asked" : ""}`,
        counted.name,
      );
      chip.dataset.counter = counted.name;
      const name = this.#doc.createElement("span");
      name.className = "name";
      name.textContent = words.name;
      const value = this.#doc.createElement("b");
      value.textContent = words.value;
      chip.append(name, value);
      if (words.asked !== "") {
        const asked = this.#doc.createElement("span");
        asked.className = "goal";
        asked.textContent = words.asked;
        chip.append(asked);
      }
      return chip;
    });
    // A spacing written with its unit over the first gap is not said again on the bar.
    if (line.spacing !== 1 && line.unit === null) {
      const chip = this.#doc.createElement("span");
      chip.className = "spacing";
      chip.textContent = `${said.spacing}: ${line.spacing}`;
      chips.push(chip);
    }
    // What each cut or gap takes stands beside the spacing, so the total's growth reads off it.
    if (line.each !== null) {
      const chip = this.#doc.createElement("span");
      chip.className = "spacing each";
      chip.textContent = eachText(line.each, this.#lang);
      chips.push(chip);
    }
    this.#counters?.replaceChildren(...chips);

    // The buttons are made again only where the jumps change, so that one keeps the keys' focus.
    const ways = jumps(shown);
    const row = this.#jumps as HTMLElement;
    const buttons = [...row.children] as HTMLButtonElement[];
    if (buttons.map((b) => b.dataset.jump).join() !== ways.join()) {
      row.replaceChildren(
        ...ways.map((way) => {
          const button = this.#doc.createElement("button");
          button.type = "button";
          button.dataset.jump = way;
          button.addEventListener("click", () => this.#play(jumpMove(way)));
          return button;
        }),
      );
    }
    for (const button of row.children as HTMLCollectionOf<HTMLButtonElement>) {
      const way = button.dataset.jump as string;
      button.className = classes("jump", way);
      button.textContent = said.jump(way === "back", l.shape === "upright");
    }
    this.#layLeave(shown, classes);

    const does = enterDoes(shown);
    svg.setAttribute(
      "aria-label",
      [
        ...(shown.gears === null
          ? [
              ...(line.body !== null ? [said.body[line.body].is] : []),
              ...(shown.lists !== null
                ? [said.lists(shown.lists.lists.map(({ label }) => label))]
                : []),
              ...(line.unseen === null && line.body === null && shown.lists === null
                ? [said.line(line.places, line.first, line.first + line.places - 1, l.shape)]
                : []),
              ...(shown.goesOn ? [said.goesOn] : []),
              ...bracesOf(shown, l).map((brace) => `${braceLabel(shown, brace, this.#lang)}.`),
              ...roundSaid(shown, l, roundGoal(this.#view?.scene as Scene), this.#lang),
              said.keys,
            ]
          : [said.gears(line.places, l.shape === "upright", shown.gears.gears.apart.length > 0)]),
        ...(does === undefined ? [] : [said.enter(does)]),
        ...(shown.post && shown.cut ? [said.shiftCut] : []),
        ...(shown.queue !== null
          ? [said.changeKeys(canChange(shown), plays(shown, "joins"))]
          : shown.box.length > 0
            ? [said.boxKeys]
            : []),
        ...(shown.gears !== null && shown.turn ? [said.gearKeys] : []),
      ].join(" "),
    );
    svg.setAttribute("width", String(l.width));
    svg.setAttribute("height", String(l.height));
    const framed = this.#framed ?? whole(l);
    svg.setAttribute("viewBox", `${framed.x} ${framed.y} ${framed.width} ${framed.height}`);
    svg.dataset.shape = l.shape;
    this.#bar?.saysAfter(
      line.body !== null && shown.cut ? (svg.parentElement ?? undefined) : undefined,
    );
    svg.replaceChildren(...this.#stage(shown, l, marks));
    squeeze(svg);
    this.#placeJumper();
    // By a jumper on its way the tag would run after it.
    const named = this.#hop === undefined ? this.#highlights : [];
    this.#tag.lay(named, this.#root, named.length > 0 ? this.parts() : undefined, this.#lang);
    if (this.#hop !== undefined) this.#nextFrame();
    else if (this.#owed) {
      this.#owed = false;
      this.#surface.settled();
    }
  }

  // The button of leaving: its row keeps its height on a queue that changes, so the widget does not
  // grow under the finger when a name is chosen; the button shows, and is a part, only while one is.
  // Its part's coming and going is word the shell is owed.
  #layLeave(shown: Picture, classes: (base: string, id: string) => string): void {
    const button = this.#leave as HTMLButtonElement;
    const row = button.parentElement as HTMLElement;
    row.hidden = shown.queue === null || !plays(shown, "leaves");
    const name = chosenName(shown, this.#picked);
    const showing = name !== undefined && plays(shown, "leaves");
    if (button.classList.contains("shown") !== showing) this.#owed = true;
    button.className = classes(showing ? "leave shown" : "leave", LEAVES);
    button.disabled = !showing;
    const said = text(this.#lang);
    button.textContent = `↑ ${said.leave}`;
    button.setAttribute(
      "aria-label",
      showing ? said.leaves(nameOf(shown.line.things.get(name)) ?? name) : said.leave,
    );
  }

  // What the stage draws, back to front.
  #stage(shown: Picture, l: Layout, marks: readonly Mark[]): SVGElement[] {
    const line = shown.line;
    const at = (place: number) => indexOf(line, place);
    const out: SVGElement[] = [];
    const laid = stageMarks(shown, l, marks);
    // A line of gears has no things, posts, cuts or jumper, and no goal of a row or a queue to show.
    if (shown.gears !== null && l.gear !== undefined) {
      const picked = l.spots.find((spot) => spot.number === this.#picked);
      if (picked !== undefined) out.push(this.#circle("picked", picked.at, l.thing / 2 + 4));
      const state = (this.#view as View<Scene, State, Move>).state;
      const answer =
        this.#chain === undefined ? undefined : chainAnswer(line, this.#chain.goal, state);
      out.push(...this.#gears(shown, l, answer?.ways));
      const breaks = waysBreak(shown, l);
      if (breaks !== undefined) out.push(this.#circle("break", breaks.at, breaks.r));
      if (answer !== undefined) {
        const kept = laid.flatMap((mark) =>
          "label" in mark && mark.label !== undefined ? [mark.label] : [],
        );
        const chain = chainLaid(line, l, answer, kept);
        for (const frame of chain.frames) {
          out.push(this.#circle(frame.right ? "answer right" : "answer", frame.at, frame.r));
        }
        if (chain.panel !== undefined) {
          out.push(this.#el("path", "answer right", { d: chain.panel }));
        }
        for (const number of chain.numbers) {
          out.push(this.#text("counted", number.at, number.text));
        }
      }
      out.push(...this.#rings(laid));
      this.#jumper = undefined;
      return out;
    }
    if (shown.lists !== null) {
      out.push(...this.#lists(shown, l), ...this.#box(shown, l), ...this.#toldOn(shown, l));
      out.push(...this.#rings(laid));
      this.#jumper = undefined;
      return out;
    }
    const view = this.#view as View<Scene, State, Move>;
    // A copy that reaches past a row's end the step hides is none the learner sees.
    const last = line.first + line.places - 1;
    const rule = ruleLaid(
      shown,
      l,
      line.closed ? this.#copies : this.#copies.filter(([, to]) => to <= last),
      this.#answer === undefined ? undefined : answerOf(line, this.#answer.goal, view.state),
      laid.flatMap((mark) => ("label" in mark && mark.label !== undefined ? [mark.label] : [])),
    );
    const jumperMarked = marks.some(
      (mark) => mark.id === "jumper" && (mark.kind === "highlight" || mark.kind === "lesson"),
    );
    if (shown.stretch !== undefined) {
      out.push(
        this.#el("path", "stretch", {
          d: band(l, at(shown.stretch.from), at(shown.stretch.to)),
        }),
      );
    }
    const way = l.under > 0 ? "track hair" : l.unseen === undefined ? "track" : "track unseen";
    // The signs hold a row that has them together, and a line under it would read as a sum's.
    if (l.log !== undefined) out.push(...this.#log(shown, l));
    else if (!line.signs) out.push(this.#el("path", way, { d: track(l) }));
    const goal = roundGoal(view.scene);
    const round = roundLaid(shown, l, typeof goal === "string" ? undefined : goal);
    for (const [from, to] of round.chords) out.push(this.#line("chord", from, to));
    if (round.way !== undefined) {
      out.push(this.#el("path", "round-way", { d: round.way.path }));
      out.push(this.#el("path", "round-way-head", { d: round.way.head }));
    }
    if (round.start !== undefined) {
      out.push(this.#circle("round-start", round.start.at, round.start.r));
    }
    if (round.after !== undefined) {
      const { centre, arrow, things } = round.after;
      out.push(this.#circle("track", centre, l.radius));
      out.push(this.#el("path", "round-turn", { d: arrow.path }));
      out.push(this.#el("path", "round-turn-head", { d: arrow.head }));
      for (const { at, held, name, number } of things) {
        const g = this.#el("g", "thing", { transform: placed(at, l.thing) });
        g.append(...heldFigures(held, line.things).map((drawn) => this.#figure(drawn)));
        out.push(g);
        if (name !== undefined) out.push(this.#name("thing-name", name.at, name.text, name.room));
        if (number !== undefined) out.push(this.#text("label", number.at, number.text));
      }
    }
    const posts = postsLaid(shown, l);
    for (const d of posts.rails) out.push(this.#el("path", "gap", { d }));
    for (const d of posts.supposed) out.push(this.#el("path", "gap supposed", { d }));
    for (const mark of laid) {
      if ("band" in mark) out.push(this.#el("path", `mark-band ${mark.kind}`, { d: mark.band }));
    }
    for (const d of rule.copies) out.push(this.#el("path", "copy", { d }));
    // The lines a long row leaves out stand as three dots between those shown.
    const left = l.lines?.omitted;
    if (left != null) {
      for (const k of [-1, 0, 1]) {
        const at = { x: left.at.x, y: left.at.y + k * OMITTED.apart };
        out.push(this.#circle("omitted", at, OMITTED.dot));
      }
    }
    // A row that goes on past its last place says so by three dots along it.
    if (shown.goesOn && l.onward !== undefined) {
      for (const k of [-1, 0, 1]) {
        const at = { x: l.onward.x + k * onwardApart(l), y: l.onward.y };
        out.push(this.#circle("onward", at, ONWARD.dot));
      }
    }
    const asked = placedLaid(shown, l);
    l.spots.forEach((spot, i) => {
      if (isOmitted(l, i)) return;
      // A thing marks its place itself, a tick only a bare place.
      if (shown.held === null && l.log === undefined)
        out.push(this.#line("tick", beside(spot, -4), beside(spot, 4)));
      if (spot.number === this.#picked) {
        const ring = placeRingAt(l, spot.at, l.thing / 2 + 4);
        out.push(this.#circle("picked", ring.at, ring.r));
      }
      const held = shown.held?.[i];
      if (held !== undefined) {
        const g = this.#el("g", "thing", { transform: placed(spot.at, l.thing) });
        g.append(...heldFigures(held, line.things).map((drawn) => this.#figure(drawn)));
        out.push(g);
        const name = held === null ? undefined : nameOf(line.things.get(held));
        if (name !== undefined && l.names !== undefined) {
          const at = { x: spot.at.x, y: spot.at.y + l.names.off };
          out.push(this.#name("thing-name", at, name, l.names.room));
        }
      }
      const p = beside(spot, -l.numberOff);
      // The number of the place supposed stands in place of those it would touch.
      const over = asked?.number;
      const clear = over === undefined || Math.hypot(p.x - over.at.x, p.y - over.at.y) >= over.room;
      if (l.labelled[i] && clear) {
        const label = this.#el("text", "label", {
          x: String(p.x),
          y: String(p.y),
          "font-size": String(LABEL),
          "text-anchor": "middle",
          "dominant-baseline": "central",
        });
        label.textContent = String(shownNumber(line, spot.number));
        out.push(label);
      }
    });
    for (const word of endWordsLaid(shown.line, l, this.#lang)) {
      const element = this.#name("end-word", word.at, word.text, word.room);
      element.setAttribute("font-size", String(word.size));
      out.push(element);
    }
    for (const [from, to] of round.crosses) out.push(this.#line("cross-out", from, to));
    out.push(...this.#letters(shown, l));
    out.push(...this.#supposed(shown, l));
    // A log's cuts are the slits between its pieces.
    for (const place of l.log === undefined ? shown.cuts : []) {
      const spot = l.spots[at(place)];
      if (spot === undefined) continue;
      const along = { x: -spot.normal.y, y: spot.normal.x };
      const a = { x: spot.at.x - along.x * 4, y: spot.at.y - along.y * 4 };
      const b = { x: spot.at.x + along.x * 4, y: spot.at.y + along.y * 4 };
      out.push(this.#line("notch", a, b));
      out.push(this.#line("cut", beside(spot, 13), beside(spot, -13)));
    }
    const jumper = shown.jumper;
    if (jumper !== undefined) {
      const start = startMark(shown, l);
      out.push(this.#circle("start", start.at, start.r));
      // The jumps made are drawn as the jumper lands them, one after another.
      const hop = this.#hop;
      const made = trailLaid(shown, l, hop === undefined ? 0 : hop.path.length - 1 - hop.hop);
      for (const { path } of made) out.push(this.#el("path", "trail", { d: path }));
      for (const { at, text } of made) {
        out.push(this.#circle("trail-disc", at, ORDER), this.#text("trail-number", at, text));
      }
      // The next jumps are shown from where the jumper stands, so not while it is in the air, nor
      // where the jumps made are, which a jump to come beside them would count one more.
      for (const way of hop === undefined && !jumper.trail ? jumps(shown) : []) {
        const lands = landing(shown, way);
        if (lands === undefined) continue;
        out.push(this.#el("path", "preview", { d: arc(l, at(jumper.at), at(lands)) }));
      }
    }
    const look = line.post;
    for (const laid of posts.posts) {
      if ("from" in laid) {
        out.push(this.#line("post", laid.from, laid.to));
      } else if (look !== null) {
        const g = this.#el("g", "thing post-picture", { transform: placed(laid.at, laid.side) });
        g.append(...thingFigures({ picture: look }).map((drawn) => this.#figure(drawn)));
        out.push(g);
      }
    }
    for (const ring of posts.rings) out.push(this.#circle("break", ring.at, ring.r));
    if (posts.unit !== undefined) out.push(this.#text("unit", posts.unit.at, posts.unit.text));
    for (const brace of bracesOf(shown, l)) {
      for (const [from, to] of brace.leaders) out.push(this.#line("brace-leader", from, to));
      out.push(this.#el("path", "brace", { d: brace.path }));
      out.push(this.#text(brace.asked ? "worth asked" : "worth", brace.text.at, brace.text.text));
    }
    out.push(...this.#pairs(shown, l), ...this.#steps(shown, l));
    out.push(...this.#box(shown, l));
    for (const shows of rule.things) {
      out.push(this.#el("path", "answer-ground", { d: shows.ground }));
      const g = this.#el("g", "thing shown", { transform: placed(shows.at, shows.side) });
      g.append(...thingFigures(shows.thing).map((drawn) => this.#figure(drawn)));
      out.push(g);
    }
    for (const frame of rule.frames) {
      out.push(this.#el("path", frame.right ? "answer right" : "answer", { d: frame.outline }));
    }
    for (const number of rule.numbers) out.push(this.#text("counted", number.at, number.text));
    out.push(...this.#toldOn(shown, l));
    out.push(...this.#rounded(shown, l));
    out.push(...this.#rings(laid));
    for (const counted of counts(shown, l, this.#counting)) {
      out.push(this.#text(`count ${counted.what}`, counted.at, counted.text));
    }
    if (jumper !== undefined) {
      const g = this.#el("g", `jumper${jumperMarked ? " marked" : ""}`, {});
      g.append(
        this.#circle("body", { x: 0, y: 0 }, JUMPER.radius),
        this.#circle("eye", { x: -3.5, y: -3 }, 2),
        this.#circle("eye", { x: 3.5, y: -3 }, 2),
      );
      if (jumperMarked) g.append(this.#circle("mark", { x: 0, y: 0 }, JUMPER.radius + 5));
      this.#jumper = g as SVGGElement;
      out.push(g);
    } else this.#jumper = undefined;
    return out;
  }

  // A line of gears: each gear with what it shows, its number where the gears have no letters, and
  // the panel of ways under them, a hairline above it and between its cells.
  #gears(shown: Picture, l: Layout, answered?: ReadonlyMap<number, Way>): SVGElement[] {
    const out: SVGElement[] = [];
    const laid = shownGears(shown.gears, l, answered);
    for (const gear of laid) {
      const g = this.#el("g", "gear", {});
      g.append(...gearFigures(gear).map((drawn) => this.#figure(drawn)));
      out.push(g);
    }
    l.spots.forEach((spot, i) => {
      if (l.labelled[i])
        out.push(
          this.#text(
            "label",
            beside(spot, -l.numberOff),
            String(shownNumber(shown.line, spot.number)),
          ),
        );
    });
    const ways = l.ways;
    if (ways === undefined) return out;
    out.push(
      this.#line(
        "rule",
        { x: ways.rule.from, y: ways.rule.y },
        { x: ways.rule.to, y: ways.rule.y },
      ),
    );
    ways.cells.forEach((cell, i) => {
      if (adjoining(ways.cells[i - 1], cell)) {
        out.push(
          this.#line(
            "rule",
            { x: cell.x, y: cell.y + 4 },
            { x: cell.x, y: cell.y + cell.height - 4 },
          ),
        );
      }
      const g = this.#el("g", "way", {});
      g.append(
        ...panelSign(ways.ways[i] as Way, cellCentre(cell)).map((drawn) => this.#figure(drawn)),
      );
      out.push(g);
    });
    return out;
  }

  // The arcs over a row joined in pairs, each with its sum, and the rings of those a fork supposes,
  // with the signs of its cards where it has them.
  #pairs(shown: Picture, l: Layout): SVGElement[] {
    const { arcs, supposed, rings } = pairsLaid(shown, l);
    const look = supposed ? "arc supposed" : "arc";
    return [
      ...signsLaid(shown.line, l).map(({ at, text: sign, size }) => {
        const element = this.#text("sign", at, sign);
        element.setAttribute("font-size", String(size));
        return element;
      }),
      ...arcs.map(({ path }) => this.#el("path", look, { d: path })),
      ...arcs.map(({ text: sum }) =>
        this.#text(sum.text.startsWith("−") ? "arc-sum less" : "arc-sum", sum.at, sum.text),
      ),
      ...rings.map(({ at, r }) => this.#circle("break", at, r)),
    ];
  }

  // The tiles of a row's steps with their legs to the cards, and what a number a fork holds against
  // the row lays on it: the rule's numbers on faded cards, and the ring round the one it stands on.
  #steps(shown: Picture, l: Layout): SVGElement[] {
    const out: SVGElement[] = [];
    for (const { tile, box, legs, text: words, dots } of tilesLaid(shown, l)) {
      const look = tile.of === "step" && tile.supposed ? "step supposed" : `step ${tile.of}`;
      for (const [from, to] of legs) out.push(this.#line(`${look} leg`, from, to));
      out.push(this.#el("path", `${look} tile`, { d: roundedBox(box, 7) }));
      if (words !== null) {
        const element = this.#text(`${look} words`, words.at, words.text);
        element.setAttribute("font-size", String(words.size));
        element.dataset.room = String(box.width - 2);
        out.push(element);
      }
      for (const dot of dots) out.push(this.#circle("step next dot", dot, ONWARD.dot));
    }
    const tried = shown.steps?.tried ?? null;
    if (tried === null) return out;
    for (const { place, number } of tried.laid) {
      const spot = l.spots[indexOf(shown.line, place)];
      if (spot === undefined) continue;
      const ground = { x: spot.at.x - l.thing / 2, y: spot.at.y - l.thing / 2 };
      out.push(
        this.#el("path", "answer-ground", {
          d: roundedBox({ ...ground, width: l.thing, height: l.thing }, 4),
        }),
      );
      const g = this.#el("g", "thing tried", { transform: placed(spot.at, l.thing) });
      g.append(...thingFigures({ card: number, dots: false }).map((drawn) => this.#figure(drawn)));
      out.push(g);
    }
    const spot = tried.at === null ? undefined : l.spots[indexOf(shown.line, tried.at)];
    if (spot !== undefined) {
      const ring = placeRingAt(l, spot.at, l.thing / 2 + BREAK_OUT);
      out.push(this.#circle("supposed-ring", ring.at, ring.r));
    }
    return out;
  }

  // Lists of numbers: each list's words over its cards, the dots of a list that goes on, in a tile
  // where a tap lays the next number, and the number a fork holds against them.
  #lists(shown: Picture, l: Layout): SVGElement[] {
    const out: SVGElement[] = [];
    for (const { at, text: words, size, room } of l.lists?.words ?? []) {
      const element = this.#text("list-words", at, words);
      element.setAttribute("font-size", String(size));
      element.setAttribute("text-anchor", "start");
      element.dataset.room = String(room);
      out.push(element);
    }
    const lists = shown.lists;
    l.spots.forEach(({ at }, i) => {
      if (lists === null) return;
      const { cell } = cellOf(lists, i);
      if (cell.of === "room") return;
      if (cell.of === "card" || cell.of === "out") {
        const g = this.#el("g", cell.of === "out" ? "thing tried" : "thing", {
          transform: placed(at, l.thing),
        });
        const card = { card: cell.number, dots: false };
        g.append(...thingFigures(card).map((drawn) => this.#figure(drawn)));
        out.push(g);
        const ring = placeRingAt(l, at, l.thing / 2 + BREAK_OUT);
        if (cell.of === "out") out.push(this.#circle("break", ring.at, ring.r));
        else if (cell.tried) out.push(this.#circle("supposed-ring", ring.at, ring.r));
        return;
      }
      if (cell.of === "next") {
        const side = { x: at.x - l.thing / 2, y: at.y - l.thing / 2 };
        const tile = roundedBox({ ...side, width: l.thing, height: l.thing }, 5);
        out.push(this.#el("path", "next-tile", { d: tile }));
      }
      for (const k of [-1, 0, 1]) {
        const dot = { x: at.x + k * onwardApart(l), y: at.y };
        out.push(this.#circle("onward", dot, ONWARD.dot));
      }
    });
    if (lists === null) return out;
    for (const dot of beyondDots(lists, l))
      out.push(this.#circle("onward", dot, ONWARD.dot - 0.25));
    return out;
  }

  // A log or a pole: its pieces, the lines still to saw at, and the cuts a fork supposes.
  #log(shown: Picture, l: Layout): SVGElement[] {
    const laid = logLaid(shown, l);
    if (laid === undefined) return [];
    const out: SVGElement[] = [];
    for (const { bark, grain, face, heart } of laid.pieces) {
      out.push(this.#el("path", "bark", { d: bark }));
      if (grain !== null) out.push(this.#el("path", "grain", { d: grain }));
      out.push(this.#el("path", "sawn", { d: face }), this.#el("path", "heart", { d: heart }));
    }
    for (const [from, to] of laid.lines) out.push(this.#line("saw-line", from, to));
    for (const [from, to] of laid.supposed) {
      out.push(this.#line("casing", from, to), this.#line("saw-line supposed", from, to));
    }
    if (laid.ring !== null) {
      const d = roundedBox(laid.ring, laid.ring.width / 2);
      out.push(this.#el("path", "casing", { d }), this.#el("path", "break", { d }));
    }
    return out;
  }

  // The notebook's letters under the row and the bars between the copies of its part, by the rule
  // the scene's goal reads where it has one.
  #letters(shown: Picture, l: Layout): SVGElement[] {
    if (shown.lettersHidden) return [];
    const view = this.#view as View<Scene, State, Move>;
    const goal = ruleGoal(view.scene);
    const laid = lettersLaid(
      shown,
      l,
      copiesOf(shown.line, typeof goal === "string" ? undefined : goal.pattern),
    );
    const size = String(l.letters?.size ?? LABEL);
    const out: SVGElement[] = laid.letters.map((letter) => {
      const element = this.#text("letter", letter.at, letter.text);
      element.setAttribute("font-size", size);
      return element;
    });
    for (const bar of laid.bars) out.push(this.#line("letter-bar", bar.from, bar.to));
    return out;
  }

  // The part supposed: its things small at the corners of the things it is held against, each on
  // a disc, and the ring round the place where it breaks.
  #supposed(shown: Picture, l: Layout): SVGElement[] {
    const laid = supposedLaid(shown, l);
    const out: SVGElement[] = [];
    for (const supposed of laid.things) {
      out.push(this.#circle("supposed-disc", supposed.at, supposed.disc));
      const g = this.#el("g", "thing supposed", { transform: placed(supposed.at, supposed.side) });
      g.append(...thingFigures(supposed.thing).map((drawn) => this.#figure(drawn)));
      out.push(g);
    }
    if (laid.breaks !== undefined) out.push(this.#circle("break", laid.breaks.at, laid.breaks.r));
    const at = placedLaid(shown, l);
    if (at !== undefined) {
      for (const thing of at.things) out.push(...this.#faded(thing));
      out.push(this.#circle("supposed-ring", at.ring.at, at.ring.r));
      if (at.number !== undefined) {
        out.push(this.#text("supposed-number", at.number.at, at.number.text));
      }
    }
    const run = runLaid(shown, l);
    if (run !== undefined) {
      out.push(this.#el("path", "supposed-run", { d: run.outline }));
      for (const ring of run.rings) out.push(this.#circle("break", ring.at, ring.r));
    }
    const tried = triedLaid(shown, l);
    for (const name of tried.names) out.push(...this.#faded(name));
    for (const ring of tried.rings) out.push(this.#circle("break", ring.at, ring.r));
    return out;
  }

  // A thing laid faded on a place over a ground of the stage, with its name where it is written.
  #faded(name: Faded): SVGElement[] {
    const g = this.#el("g", "thing tried", { transform: placed(name.at, name.side) });
    g.append(...thingFigures(name.thing).map((drawn) => this.#figure(drawn)));
    const out: SVGElement[] = [
      this.#el("path", "tried-ground", { d: roundedBox(name.ground, 4) }),
      g,
    ];
    if (name.name !== undefined) {
      out.push(this.#name("thing-name tried", name.name.at, name.name.text, name.name.room));
    }
    return out;
  }

  // A showing of a queue: its names faded on their places, crossed where a step takes the place,
  // the places it leaves bare, the frames in the row of options and the rings round places.
  #toldOn(shown: Picture, l: Layout): SVGElement[] {
    if (this.#told === undefined) return [];
    const laid = toldLaid(shown, l, this.#told.told);
    const out: SVGElement[] = [];
    for (const ground of laid.bare) {
      out.push(this.#el("path", "tried-ground", { d: roundedBox(ground, 4) }));
    }
    for (const name of laid.names) {
      out.push(this.#el("path", "tried-ground", { d: roundedBox(name.ground, 4) }));
      const g = this.#el("g", "thing told", { transform: placed(name.at, name.side) });
      g.append(...thingFigures(name.thing).map((drawn) => this.#figure(drawn)));
      out.push(g);
      if (name.name !== undefined) {
        out.push(this.#name("thing-name told", name.name.at, name.name.text, name.name.room));
      }
      for (const [from, to] of name.cross) out.push(this.#line("crossed", from, to));
    }
    for (const d of laid.frames) out.push(this.#el("path", "answer right", { d }));
    for (const ring of laid.rings) out.push(this.#circle("told-ring", ring.at, ring.r));
    return out;
  }

  // The answer of a ring's goal: the line to the opposite place, the place that answers ringed, the
  // order of those landed on or taken on discs at their corners, the thing a turn puts on the "?",
  // and the thing among the options that answers framed.
  #rounded(shown: Picture, l: Layout): SVGElement[] {
    if (this.#round === undefined) return [];
    const { goal } = this.#round;
    const { answer } = goal;
    const laid = roundAnswer(shown, l, goal);
    const out: SVGElement[] = [];
    if (laid.chord !== undefined) out.push(this.#line("answer", ...laid.chord));
    if (laid.thing !== undefined) out.push(...this.#faded(laid.thing));
    for (const ring of laid.rings) out.push(this.#circle("answer", ring.at, ring.r));
    for (const number of laid.numbers) {
      out.push(this.#circle("order-disc", number.at, ORDER));
      out.push(this.#text("counted", number.at, number.text));
    }
    const told = "thing" in answer ? answer.thing : "count" in answer ? answer.count : answer.place;
    for (const d of boxFrames(shown, l, boxOf(shown.line, told))) {
      out.push(this.#el("path", "answer right", { d }));
    }
    return out;
  }

  // A name, at the size its room allows, kept to the room by the drawing where its face runs wider.
  #name(className: string, at: Point, name: string, room: number): SVGElement {
    const element = this.#text(className, at, name);
    element.setAttribute("font-size", String(nameSize(name, room)));
    element.dataset.room = String(room);
    return element;
  }

  // The row of options: the hairline above it, and its things in their cells, the one chosen
  // on a disc of its own, hairlines between the cells.
  #box(shown: Picture, l: Layout): SVGElement[] {
    const laid = l.box;
    if (laid === undefined) return [];
    const out: SVGElement[] = [
      this.#line(
        "rule",
        { x: laid.rule.from, y: laid.rule.y },
        { x: laid.rule.to, y: laid.rule.y },
      ),
    ];
    shown.box.forEach((id, i) => {
      const cell = laid.cells[i];
      if (cell === undefined) return;
      // A hairline between two cells of one line, none before a line's first, nor beside a cell
      // a lesson's step leaves empty.
      if (adjoining(laid.cells[i - 1], cell)) {
        out.push(
          this.#line(
            "rule",
            { x: cell.x, y: cell.y + 4 },
            { x: cell.x, y: cell.y + cell.height - 4 },
          ),
        );
      }
      if (id === UNTOLD) {
        out.push(...this.#untold(shown, cell));
        return;
      }
      const thing = shown.line.things.get(id);
      if (thing === undefined) return;
      const at = thingCentre(laid, i);
      const name = nameOf(thing);
      if (shown.chosen === id) {
        const r = laid.size / 2 + 4;
        const ring = name === undefined ? { at, r } : aboveName(at, laid.size, r);
        out.push(this.#circle("chosen", ring.at, ring.r));
      }
      const g = this.#el("g", "thing", { transform: placed(at, laid.size) });
      g.append(...thingFigures(thing).map((drawn) => this.#figure(drawn)));
      out.push(g);
      if (name !== undefined)
        out.push(this.#name("thing-name", nameCentre(laid, i), name, nameRoom(laid, i)));
    });
    return out;
  }

  // The option "It cannot be told": its words on one line or two, centred in their cell, on a
  // rounded ground of the marks' violet where it is chosen.
  #untold(shown: Picture, cell: Box): SVGElement[] {
    const out: SVGElement[] = [];
    if (shown.chosen === UNTOLD) {
      out.push(this.#el("path", "chosen", { d: roundedBox(inset(cell, 3), 8) }));
    }
    for (const line of untoldLines(cell, shown.line.untold ?? "")) {
      const element = this.#text("untold", line.at, line.text);
      element.dataset.room = String(line.room);
      out.push(element);
    }
    return out;
  }

  // The rings of the marks on places, the keys' cursor among them, and the best path's numbers;
  // the outlines of a group of places, a gap between places and the row of options.
  #rings(laid: readonly Laid[]): SVGElement[] {
    const out: SVGElement[] = [];
    for (const mark of laid) {
      if ("outline" in mark)
        out.push(this.#el("path", `mark-outline ${mark.kind}`, { d: mark.outline }));
      const kind = mark.kind === "cursor" ? "cursor" : `mark ${mark.kind}`;
      if ("frame" in mark) {
        if (this.#layout?.log !== undefined)
          out.push(this.#el("path", "casing", { d: mark.frame }));
        out.push(this.#el("path", kind, { d: mark.frame }));
      } else if ("ring" in mark) out.push(this.#circle(kind, mark.ring.at, mark.ring.r));
      else continue;
      if (mark.label !== undefined) out.push(this.#text("step", mark.label.at, mark.label.text));
    }
    return out;
  }

  #text(className: string, at: Point, words: string): SVGElement {
    const element = this.#el("text", className, {
      x: String(at.x),
      y: String(at.y),
      "font-size": String(LABEL),
      "text-anchor": "middle",
      "dominant-baseline": "central",
    });
    element.textContent = words;
    return element;
  }

  // Takes the hop in the air, and none once the last has landed, from the clock: once for each
  // laying, so that the jumps drawn are those landed as the jumper stands.
  #fly(): void {
    const hop = this.#hop;
    if (hop === undefined) return;
    const now = hopNow(hop.path, performance.now() - hop.began);
    if (now === undefined) this.#hop = undefined;
    else Object.assign(hop, now);
  }

  // Puts the jumper on its place, or where its hop has it.
  #placeJumper(): void {
    const g = this.#jumper;
    const shown = this.#shown;
    const l = this.#layout;
    if (g === undefined || shown?.jumper === undefined || l === undefined) return;
    const hop = this.#hop;
    let p = perch(l, indexOf(shown.line, shown.jumper.at));
    if (hop !== undefined) {
      const [from, to] = [hop.path[hop.hop] as number, hop.path[hop.hop + 1] as number];
      p = hopAt(hopCurve(l, from, to), hop.share);
    }
    g.setAttribute("transform", `translate(${p.x} ${p.y})`);
  }

  #nextFrame(): void {
    this.#cancelFrame();
    const next = () => {
      this.#cancelFrame();
      const before = this.#hop?.hop;
      this.#fly();
      if (this.#hop !== undefined && this.#hop.hop === before) {
        this.#placeJumper();
        this.#nextFrame();
      }
      // Landed: the stage is laid again, with the jump made and, after the last, the next jumps'
      // previews, and tells the shell.
      else this.#lay();
    };
    this.#frame = { request: requestAnimationFrame(next), timer: setTimeout(next, 50) };
  }

  #cancelFrame(): void {
    if (this.#frame === undefined) return;
    cancelAnimationFrame(this.#frame.request);
    clearTimeout(this.#frame.timer);
    this.#frame = undefined;
  }

  #el(name: string, className: string, attributes: Record<string, string>): SVGElement {
    const element = this.#doc.createElementNS(SVG, name);
    if (className !== "") element.setAttribute("class", className);
    for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
    return element;
  }

  // A figure of a thing as its SVG element, a text's words its content.
  #figure(drawn: Drawn): SVGElement {
    const { class: className = "", ...rest } = attributes(drawn);
    const element = this.#el(drawn.el, className, rest);
    if (drawn.el === "text") element.textContent = drawn.text;
    return element;
  }

  #line(className: string, a: Point, b: Point): SVGElement {
    return this.#el("line", className, {
      x1: String(a.x),
      y1: String(a.y),
      x2: String(b.x),
      y2: String(b.y),
    });
  }

  #circle(className: string, at: Point, r: number): SVGElement {
    return this.#el("circle", className, { cx: String(at.x), cy: String(at.y), r: String(r) });
  }
}
