// The drawing of cells on a canvas: the sheet in perspective, seen on the table or from above, with
// the bar and its switch of the view, transparent buttons over the lines' tabs for the keyboard and
// a screen reader, and the learner's touches, drags and keys as moves. It only listens and plays
// the list that tablePlay.ts works out for each frame; frames run while something moves, and stop.
// The tutor's handles of cells lay their showings here: the cells' names and the solver's answers,
// and the eye turned.
import { graphState, type Move, type Scene } from "../../kinds/cells/kind.js";
import type { State } from "../../kinds/cells/sheet.js";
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
import type { Box } from "../frame.js";
import { HintTag } from "../hintTagDrawing.js";
import { keyLetter } from "../keys.js";
import { KeysCursor } from "../panelDrawing.js";
import { type Bar, bar } from "./bar.js";
import {
  arrow,
  carried,
  cornersByTaps,
  cutKey,
  cutMove,
  drawsByTaps,
  drop,
  figureKey,
  foldMove,
  layMove,
  type Placing,
  rectangleMove,
  relay,
} from "./gesture.js";
import { type Place, picture } from "./picture.js";
import {
  cellsBarLines,
  layerKeeper,
  type Showings,
  type Shown,
  sheetMarks,
  type TurnTo,
  type Tutor,
} from "./showing.js";
import { RATIO } from "./tableEye.js";
import { type Item, type Pen, replay, wordBoxes } from "./tableItems.js";
import { lightingOf } from "./tableList.js";
import { TablePlay, type Touch } from "./tablePlay.js";
import {
  type Language,
  language,
  lineLabel,
  placeLabel,
  refusal,
  rest,
  room,
  tapWords,
  text,
} from "./text.js";

/** What the canvas reads of the window it is in, which the bundle's entry alone reaches. */
export interface Screen {
  /** Device pixels to a CSS pixel. */
  dpr(): number;
  /** The value of a custom property of the look on the document's root, as the theme sets it. */
  token(name: string): string;
}

export class TableDrawing implements Drawing<Scene, State, Move>, Omit<Showings, "shows"> {
  readonly #doc: Document;
  readonly #screen: Screen;
  readonly #surface: Surface<Move>;
  #view?: View<Scene, State, Move>;
  #play?: TablePlay;
  #lang: Language = "en";
  #bar?: Bar;
  #canvas?: HTMLCanvasElement;
  #pen?: Pen;
  #tabs?: HTMLElement;
  #tones = new Map<string, string>();
  #highlights: readonly string[] = [];
  /** The tag by the parts a hint shows. */
  readonly #tag: HintTag;
  #tutor?: Tutor & { readonly version: number; readonly shows: Set<Shown> };
  #names = false;
  #focus = 0;
  #cursor?: KeysCursor;
  /** The pointer whose press the panel plays, the main button's; none between presses. */
  #press?: number;
  /** Shift was held with the key that last pressed a tab's button. */
  #shift = false;
  readonly #layer = layerKeeper();
  /** The bar says a cell's label the keys reached. */
  #labelled = false;
  /** The height the widget last asked the host for; -1 while it has none. */
  #asked = -1;
  /** The shell was told the parts move, and is owed word once they stop. */
  #owed = false;
  #frame?: { readonly request: number; readonly timer: ReturnType<typeof setTimeout> };
  /** Ends what the drawing listens to on its document, once it is taken away. */
  readonly #left = new AbortController();
  #resized?: ResizeObserver;

  constructor(doc: Document, screen: Screen, surface: Surface<Move>) {
    this.#doc = doc;
    this.#screen = screen;
    this.#surface = surface;
    this.#tag = new HintTag(doc);
  }

  start(view: View<Scene, State, Move>, settings: Settings): void {
    const doc = this.#doc;
    this.#view = view;
    this.#play = new TablePlay(picture(view.scene, view.state));
    const root = doc.createElement("main");
    root.className = "cells";
    // The document outlives the canvas where the kind lays its other drawing in its place.
    const until = this.#left.signal;
    const laid = bar(
      doc,
      {
        undo: () => this.#act(() => this.#surface.undo()),
        reset: () => this.#act(() => this.#surface.reset()),
        view: () => this.#toggle(),
      },
      until,
    );
    const stage = doc.createElement("div");
    stage.className = "stage";
    const canvas = doc.createElement("canvas");
    canvas.setAttribute("role", "application");
    canvas.tabIndex = 0;
    this.#cursor = new KeysCursor(canvas, () => this.#draw());
    const tabs = doc.createElement("div");
    tabs.className = "tabs";
    stage.append(canvas, tabs);
    root.append(laid.element, stage);
    doc.body.replaceChildren(root);
    this.#bar = laid;
    this.#canvas = canvas;
    this.#tabs = tabs;
    this.#pen = canvas.getContext("2d") ?? undefined;
    // Whatever the learner presses or keys anywhere in the document, the eye then keeps its place as
    // the width changes: caught before the canvas, the bar or a tab's button acts on it.
    const hold = () => this.#play?.hold();
    doc.addEventListener("pointerdown", hold, { capture: true, signal: until });
    doc.addEventListener("keydown", hold, { capture: true, signal: until });
    canvas.addEventListener("pointerdown", (event) => this.#down(event));
    canvas.addEventListener("pointermove", (event) => this.#move(event));
    canvas.addEventListener("pointerup", (event) => this.#up(event));
    // A press ends at its own pointer's cancel alone: a palm the browser takes back leaves the
    // finger's tap or drag.
    canvas.addEventListener("pointercancel", (event) => {
      if (this.#press !== event.pointerId) return;
      this.#press = undefined;
      this.#play?.cancel();
      this.#draw();
    });
    canvas.addEventListener("pointerleave", () => {
      this.#play?.leave();
      this.#draw();
    });
    canvas.addEventListener("keydown", (event) => this.#key(event));
    canvas.addEventListener("focus", () => this.#draw());
    canvas.addEventListener("blur", () => this.#draw());
    // Sized first, so that the first frame, which settings draws, takes the framing at once, the
    // eye stands where the canvas's width puts it, and the parts are ready for the shell's answer
    // to init.
    this.#fit();
    this.settings(settings);
    this.#asked = this.size().height ?? -1;
    const resized = new ResizeObserver(() => {
      this.#fit();
      // Until the learner touches the widget, a new width may stand the eye at the other place.
      this.#layEye();
      const height = this.size().height ?? -1;
      if (height !== this.#asked) {
        this.#asked = height;
        this.#surface.resized();
      }
      this.#owed = true;
      this.#draw();
    });
    resized.observe(canvas);
    resized.observe(laid.element);
    this.#resized = resized;
  }

  /**
   * Takes the drawing away for good, where the kind lays its other drawing in its place: it draws
   * no frame more — an engine may tell the canvas or a tab's button that held the focus of its blur as
   * it is removed —, listens to its document no more and watches no size. Its elements go with
   * whatever is laid next.
   */
  leave(): void {
    this.#cancelFrame();
    this.#left.abort();
    this.#resized?.disconnect();
    this.#tag.remove();
  }

  /** Gives the canvas the keys' focus, as the kind does for the drawing it lays in another's place. */
  focus(): void {
    this.#canvas?.focus();
  }

  show(view: View<Scene, State, Move>, change: Change<Move>): void {
    const play = this.#play as TablePlay;
    if (this.#tutor?.version !== view.version) this.#tutor = undefined;
    const shown = picture(view.scene, view.state);
    if (view.scene !== this.#view?.scene) {
      play.restart(shown);
      this.#focus = 0;
      // The words of the scene before go with it, and would not fit the new scene's room.
      this.#say("");
    } else play.show(shown, change.move, change.animate, performance.now());
    this.#view = view;
    this.#lay();
  }

  settings(settings: Settings): void {
    const lang = language(settings.language);
    // Words said in another language would not fit the room the new one keeps.
    if (lang !== this.#lang) this.#say("");
    this.#lang = lang;
    const html = this.#doc.documentElement;
    html.dataset.theme = settings.theme;
    html.lang = settings.language;
    const play = this.#play as TablePlay;
    play.reduced = settings.reducedMotion;
    this.#tones.clear();
    this.#bar?.words(this.#lang);
    this.#bar?.moves(settings.learnerMoves);
    this.#lay();
  }

  parts(): readonly DrawnPart[] | undefined {
    const canvas = this.#canvas;
    const play = this.#play;
    if (canvas === undefined || play === undefined) return undefined;
    const r = canvas.getBoundingClientRect();
    const scroller = this.#doc.scrollingElement;
    const parts = play.parts(this.#lang, {
      x: r.left + (scroller?.scrollLeft ?? 0),
      y: r.top + (scroller?.scrollTop ?? 0),
    });
    if (parts === undefined) this.#owed = true;
    return parts;
  }

  size(): Size {
    const width = this.#doc.documentElement.clientWidth;
    if (width <= 0) return { ratio: RATIO };
    const bar = this.#bar?.element.getBoundingClientRect().height ?? 0;
    return { width, height: Math.ceil(bar + width / RATIO) };
  }

  highlight(parts: readonly string[]): void {
    this.#highlights = parts;
    this.#draw();
  }

  clear(): void {
    this.#tutor = undefined;
    this.#names = false;
    this.#play?.frameParts([]);
    this.#owed = true;
    this.#laySolver();
    this.#draw();
  }

  names(): void {
    this.#names = true;
    this.#draw();
  }

  solver(shown: Shown, answers: Answers<State, Move>, version: number): void {
    if (this.#tutor?.version !== version) this.#tutor = { version, answers, shows: new Set() };
    this.#tutor.shows.add(shown);
    this.#laySolver();
    this.#draw();
  }

  camera(parts: readonly string[]): void {
    this.#play?.frameParts(parts);
    this.#owed = true;
    this.#draw();
  }

  turn(to: TurnTo): void {
    this.#play?.turnTo(to, performance.now());
    this.#owed = true;
    this.#lay();
  }

  // The canvas's pixels to its box, and its box to the sheet's framing.
  #fit(): void {
    const canvas = this.#canvas;
    if (canvas === undefined) return;
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(2, this.#screen.dpr() || 1);
    const width = Math.round(r.width * dpr);
    const height = Math.round(r.height * dpr);
    if (width > 0 && canvas.width !== width) canvas.width = width;
    if (height > 0 && canvas.height !== height) canvas.height = height;
    this.#play?.resize({ width: r.width, height: r.height, dpr });
  }

  // Lays what changed outside a frame: the words, the switch, the tabs' buttons, the solver's lines.
  #lay(): void {
    const play = this.#play;
    if (play === undefined || this.#canvas === undefined) return;
    const said = text(this.#lang);
    const shown = play.picture;
    this.#canvas.setAttribute(
      "aria-label",
      [
        said.sheet(shown.rows, shown.cols),
        ...(shown.operations.has("cut") ? [said.cutKeys] : []),
        ...(drawsByTaps(shown)
          ? [said.figureKeys]
          : shown.operations.has("polyomino")
            ? [said.figureShift]
            : []),
        ...(shown.operations.has("polyomino") ? [said.figureTurns] : []),
        // Where the scene lays figures, a tap, Shift and Enter and a drag are theirs, and the
        // kind refuses a rectangle beside them.
        ...(cornersByTaps(shown)
          ? [said.rectangleKeys]
          : shown.operations.has("rectangle") && !shown.operations.has("polyomino")
            ? [said.rectangleShift]
            : []),
      ].join(" "),
    );
    this.#layEye();
    const tabs = this.#tabs as HTMLElement;
    const names = shown.lines.map((line) => line.name);
    const buttons = [...tabs.children] as HTMLButtonElement[];
    if (buttons.map((b) => b.dataset.line).join() !== names.join()) {
      tabs.replaceChildren(
        ...shown.lines.map((line) => {
          const button = this.#doc.createElement("button");
          button.type = "button";
          button.className = "tab-button";
          button.dataset.line = line.name;
          // The button's click alone folds — Enter's, Space's, a screen reader's —, so that no key
          // folds twice; the key says whether Shift lays the other side over.
          button.addEventListener("keydown", (event) => {
            if (event.key === "Enter" || event.key === " ") this.#shift = event.shiftKey;
          });
          button.addEventListener("click", () => {
            const other = this.#shift;
            this.#shift = false;
            this.#tab(line.name, other);
          });
          button.addEventListener("focus", () => {
            play.light(line.name);
            this.#draw();
          });
          button.addEventListener("blur", () => {
            // A key that never became a click leaves no Shift for the next fold.
            this.#shift = false;
            play.light(undefined);
            this.#draw();
          });
          return button;
        }),
      );
    }
    for (const button of tabs.children as HTMLCollectionOf<HTMLButtonElement>) {
      const line = shown.lines.find((l) => l.name === button.dataset.line);
      if (line !== undefined)
        button.setAttribute("aria-label", lineLabel(line.vertical, line.k, this.#lang));
    }
    this.#bar?.keep(rest(shown.operations, this.#lang), room(shown.operations, this.#lang));
    this.#laySolver();
    this.#draw();
  }

  // The switch names the place it sends the eye to — the other, or, turned, the one it was turned
  // off —, and the canvas where the eye stands, for whoever reads the document: the author's
  // screenshots name it.
  #layEye(): void {
    const play = this.#play;
    if (play === undefined || this.#canvas === undefined) return;
    const other = play.position === "table" ? "above" : "table";
    this.#bar?.view(text(this.#lang).view(play.turned ? play.position : other));
    this.#canvas.dataset.view = play.turned ? "turned" : play.position;
  }

  // Puts each tab's button over its disc, as the parts' boxes have it.
  #placeTabs(parts: readonly DrawnPart[]): void {
    const r = (this.#canvas as HTMLCanvasElement).getBoundingClientRect();
    const scroller = this.#doc.scrollingElement;
    const x0 = r.left + (scroller?.scrollLeft ?? 0);
    const y0 = r.top + (scroller?.scrollTop ?? 0);
    for (const button of (this.#tabs as HTMLElement).children as HTMLCollectionOf<HTMLElement>) {
      const part = parts.find((p) => p.id === button.dataset.line);
      if (part === undefined) continue;
      // Through the style's object, which the bundle's CSP allows where a style attribute would not.
      button.style.setProperty("left", `${part.box.x - x0}px`);
      button.style.setProperty("top", `${part.box.y - y0}px`);
      button.style.setProperty("width", `${part.box.width}px`);
      button.style.setProperty("height", `${part.box.height}px`);
    }
  }

  /** The boxes of the words painted on the canvas, on the document as the parts' boxes are. */
  #written(canvas: HTMLCanvasElement, items: readonly Item[]): readonly Box[] {
    const r = canvas.getBoundingClientRect();
    const scroller = this.#doc.scrollingElement;
    const scale = r.width / canvas.width;
    return wordBoxes(items).map((box) => ({
      x: r.left + (scroller?.scrollLeft ?? 0) + box.x * scale,
      y: r.top + (scroller?.scrollTop ?? 0) + box.y * scale,
      width: box.width * scale,
      height: box.height * scale,
    }));
  }

  #laySolver(): void {
    const view = this.#view;
    if (view === undefined) return;
    this.#bar?.solver(
      cellsBarLines(
        text(this.#lang),
        view.lesson?.solver,
        this.#tutor,
        // The graph holds a state that shows a count as the state without it.
        (layers) => this.#layer(view, graphState(view.scene, view.state), layers),
        view.state,
      ),
    );
  }

  #tone(token: string): string {
    let tone = this.#tones.get(token);
    if (tone === undefined) {
      tone = this.#screen.token(token);
      this.#tones.set(token, tone);
    }
    return tone;
  }

  // Draws the frame now, and asks for the next while something moves; tells the shell once the
  // parts have stopped. A frame the browser does not give, in a hidden frame among them, the timer
  // makes up for.
  #draw(): void {
    this.#cancelFrame();
    if (this.#left.signal.aborted) return;
    const play = this.#play;
    const pen = this.#pen;
    const canvas = this.#canvas;
    if (play === undefined || canvas === undefined) return;
    const view = this.#view as View<Scene, State, Move>;
    const shown = play.picture;
    const keyed = this.#cursor?.shown === true;
    const cursor = keyed ? shown.places[this.#focus]?.name : undefined;
    play.cursor = keyed ? this.#focus : undefined;
    const marks = sheetMarks(shown, view.lesson, this.#tutor, this.#highlights, cursor);
    play.lighting = lightingOf((token) => this.#tone(token));
    const frame = play.draw(performance.now(), marks, this.#names);
    if (pen !== undefined) {
      replay(
        frame.items,
        pen,
        (token) => this.#tone(token),
        this.#tone("display"),
        canvas.width,
        canvas.height,
      );
    }
    if (frame.moving) this.#tag.remove();
    else {
      const parts = this.parts();
      if (parts !== undefined) this.#placeTabs(parts);
      const written = this.#highlights.length === 0 ? [] : this.#written(canvas, frame.items);
      const root = canvas.parentElement ?? undefined;
      this.#tag.lay(this.#highlights, root, parts, this.#lang, written);
      if (this.#owed) {
        this.#owed = false;
        this.#surface.settled();
      }
    }
    if (frame.animating) {
      const next = () => this.#draw();
      this.#frame = { request: requestAnimationFrame(next), timer: setTimeout(next, 50) };
    }
  }

  #cancelFrame(): void {
    if (this.#frame === undefined) return;
    cancelAnimationFrame(this.#frame.request);
    clearTimeout(this.#frame.timer);
    this.#frame = undefined;
  }

  #toggle(): void {
    this.#play?.toggle(performance.now());
    this.#owed = true;
    this.#lay();
  }

  // Says the words in the bar, and whether they are a cell's label, which the bar keeps no room for.
  #say(words: string, labelled = false): void {
    this.#labelled = labelled;
    this.#bar?.say(words);
  }

  #act(act: () => boolean): void {
    this.#say("");
    act();
  }

  // Plays a move, saying why where the rules refuse it: whether they took it.
  #playMove(move: Move): boolean {
    this.#say("");
    const taken = this.#surface.play(move);
    if (!taken.ok) {
      this.#say(refusal(taken.reason, this.#lang, Object.keys(move)[0]));
      this.#play?.show(this.#play.picture, undefined, false, performance.now());
      this.#draw();
    }
    return taken.ok;
  }

  #touch(touch: Touch | undefined): void {
    const play = this.#play as TablePlay;
    const shown = play.picture;
    if (touch?.kind === "fold") this.#playMove(foldMove(shown, touch.line, touch.side));
    else if (touch?.kind === "drop") this.#playMove(drop(shown, touch.piece, touch.index));
    else if (touch?.kind === "lay") this.#playMove(layMove(shown, touch.cells));
    else if (touch?.kind === "rectangle") {
      this.#playMove(rectangleMove(shown, touch.from, touch.to));
    } else if (touch?.kind === "cut") {
      const move = cutMove(shown, touch.from, touch.to);
      if (move !== undefined) this.#playMove(move);
      else this.#say(text(this.#lang).cutHow);
    } else if (touch?.kind === "path") {
      for (const index of touch.to) if (!this.#playMove(drop(play.picture, "path", index))) break;
    } else if (touch?.kind === "back") this.#act(() => this.#surface.undo());
    else if (touch?.kind === "turn") {
      this.#owed = true;
      this.#layEye();
    } else if (touch?.kind === "carry") {
      if (touch.to === undefined) {
        this.#playMove({ polyomino: { lift: { cell: shown.places[touch.from]?.name as string } } });
      } else this.#relay(touch.from, carried(shown, touch.from, touch.to));
    } else if (touch?.kind === "cell") {
      this.#focus = touch.index;
      const tapped = play.tapCell(touch.index, touch.piece, touch.near);
      if (tapped.move !== undefined) this.#playMove(tapped.move);
      else {
        const words = tapWords(tapped, this.#lang, this.#labelled);
        if (words !== undefined) this.#say(words);
      }
    }
  }

  // Lays the figure on a cell again where place takes its cells, the rules asked first: the lift
  // and the lay they take, or their refusal said with the figure left where it lies.
  #relay(index: number, place: Placing): boolean {
    const view = this.#view as View<Scene, State, Move>;
    const play = this.#play as TablePlay;
    const relaid = relay(view.scene, view.state, play.picture, index, place);
    if ("reason" in relaid) {
      this.#say(refusal(relaid.reason, this.#lang));
      play.show(play.picture, undefined, false, performance.now());
      return false;
    }
    // The rules took both; a shell that refuses the lay all the same gets the lift taken back.
    const [lift, lay] = relaid.moves;
    if (lift === undefined || lay === undefined || !this.#playMove(lift)) return false;
    if (this.#playMove(lay)) return true;
    this.#surface.undo();
    return false;
  }

  #tab(name: string, other: boolean): void {
    const play = this.#play as TablePlay;
    const shown = play.picture;
    const line = shown.lines.find((l) => l.name === name);
    if (line === undefined) return;
    play.finish();
    this.#touch(play.tab(line, other));
  }

  #point(event: PointerEvent): readonly [number, number] {
    const r = (this.#canvas as HTMLCanvasElement).getBoundingClientRect();
    return [event.clientX - r.left, event.clientY - r.top];
  }

  #down(event: PointerEvent): void {
    const play = this.#play;
    if (play === undefined || !event.isPrimary || event.button !== 0) return;
    event.preventDefault();
    this.#press = event.pointerId;
    this.#canvas?.setPointerCapture?.(event.pointerId);
    this.#touch(play.down(this.#point(event), performance.now()));
    this.#draw();
  }

  #move(event: PointerEvent): void {
    if (!event.isPrimary || this.#play === undefined) return;
    const moved = this.#play.move(this.#point(event), performance.now());
    if (typeof moved === "object") this.#touch(moved);
    if (moved !== false) this.#draw();
  }

  #up(event: PointerEvent): void {
    const play = this.#play;
    if (play === undefined || this.#press !== event.pointerId) return;
    this.#press = undefined;
    this.#touch(play.up(performance.now()));
    this.#draw();
  }

  #key(event: KeyboardEvent): void {
    const play = this.#play;
    if (play === undefined || event.target !== this.#canvas) return;
    const shown = play.picture;
    // Shift alone with an arrow cuts: with another modifier the keys are the system's or a screen
    // reader's, and a key held down would only be refused as cut already, or on a sketch taken back.
    const alone = event.shiftKey && !event.ctrlKey && !event.metaKey && !event.altKey;
    const cut = alone ? cutKey(shown, this.#focus, event.key) : undefined;
    const to = arrow(shown, this.#focus, event.key);
    const bare = !event.ctrlKey && !event.metaKey && !event.altKey;
    const turned = bare
      ? figureKey(shown, this.#focus, keyLetter(event.key, event.code))
      : undefined;
    // A key that moves the cursor or acts at its cell shows it in the frame each draws anew.
    const enter = event.key === "Enter" || event.key === " ";
    if (turned !== undefined || cut !== undefined || to !== undefined || enter) {
      this.#cursor?.keyed();
    }
    if (turned !== undefined) {
      event.preventDefault();
      // The cursor goes with its cell, which stays under the figure.
      const [row, col] = turned(Math.floor(this.#focus / shown.cols), this.#focus % shown.cols);
      if (!event.repeat && this.#relay(this.#focus, turned)) this.#focus = row * shown.cols + col;
      this.#draw();
    } else if (event.key === "Escape" && play.dropHand()) {
      event.preventDefault();
      this.#say("");
      this.#draw();
    } else if (cut !== undefined) {
      event.preventDefault();
      // The cell's label, which names its sides cut, says a cut taken to whoever hears the bar.
      if (!event.repeat && this.#playMove(cut)) {
        const now = play.picture;
        this.#say(placeLabel(now.places[this.#focus] as Place, now, this.#lang), true);
      }
      this.#draw();
    } else if (to !== undefined) {
      event.preventDefault();
      this.#focus = to;
      this.#say(placeLabel(shown.places[this.#focus] as Place, shown, this.#lang), true);
      this.#draw();
    } else if (enter) {
      event.preventDefault();
      // Shift alone makes it the tap that only figures take, where the scene lays them, else the
      // one only the rectangle takes, where it draws one; held down, it would lay the one cell it
      // has just added, or draw the rectangle of the corner it has just taken.
      const said = text(this.#lang);
      const figures = alone && shown.operations.has("polyomino");
      const framing = alone && !figures && shown.operations.has("rectangle");
      const figure = figures && !event.repeat ? play.figureCell(this.#focus) : undefined;
      const corner = framing && !event.repeat ? play.rectangleCell(this.#focus) : undefined;
      if (!figures && !framing) this.#touch({ kind: "cell", index: this.#focus });
      else if (figure?.move !== undefined) this.#playMove(figure.move);
      else if (figure?.began === true) {
        this.#say(drawsByTaps(shown) ? said.layHow : said.layShift);
      } else if (corner?.move !== undefined) this.#playMove(corner.move);
      else if (corner?.cornered === true) {
        this.#say(cornersByTaps(shown) ? said.cornerHow : said.cornerShift);
      }
      this.#draw();
    }
  }
}
