// The drawing of line as the shell takes it: one of the kind's two, by the scene. A scene whose
// operation has a picture of its own is laid by aloneDrawing.ts, any other, a line with its places,
// by lineDrawing.ts. A lesson's view that lays a scene of the other takes the drawing laid away and
// starts the other in the same document, with the settings and the highlights that stand; the widget
// then asks its size anew. What the handles read off a line — a count, a rule, an answer — the line's
// drawing alone lays: on a scene with a picture of its own they are refused before they come here,
// but for a count, which has nothing to count there.
import { aloneOf } from "../../kinds/line/aloneParts.js";
import type { Move, Scene } from "../../kinds/line/kind.js";
import type { State } from "../../kinds/line/line.js";
import type { PatternOptions } from "../../kinds/line/pattern.js";
import type { RoundOptions } from "../../kinds/line/round.js";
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
import type { Shown } from "../solver.js";
import { AloneDrawing } from "./aloneDrawing.js";
import { LineDrawing } from "./lineDrawing.js";
import type { Copy } from "./rule.js";
import type { Counting, Showings, Told } from "./showing.js";

type Seen = View<Scene, State, Move>;

const isAlone = (view: Seen): boolean => aloneOf(view.scene) !== undefined;

export class KindDrawing implements Drawing<Scene, State, Move>, Showings {
  readonly #doc: Document;
  readonly #surface: Surface<Move>;
  #laid?: LineDrawing | AloneDrawing;
  #settings?: Settings;
  #highlights: readonly string[] = [];

  constructor(doc: Document, surface: Surface<Move>) {
    this.#doc = doc;
    this.#surface = surface;
  }

  start(view: Seen, settings: Settings): void {
    this.#settings = settings;
    this.#start(view);
  }

  show(view: Seen, change: Change<Move>): void {
    const laid = this.#laid;
    if (laid === undefined) return;
    if (laid instanceof AloneDrawing === isAlone(view)) {
      laid.show(view, change);
      return;
    }
    // A learner at the keys stays at them: the focus would fall to the document with the element
    // that held it.
    const active = this.#doc.activeElement;
    const keyed = active !== null && active !== this.#doc.body;
    laid.leave();
    const next = this.#start(view);
    next.highlight(this.#highlights);
    if (keyed) next.focus();
    this.#surface.resized();
  }

  settings(settings: Settings): void {
    this.#settings = settings;
    this.#laid?.settings(settings);
  }

  parts(): readonly DrawnPart[] | undefined {
    return this.#laid?.parts();
  }

  size(): Size {
    return this.#laid?.size() ?? { ratio: 4 };
  }

  highlight(parts: readonly string[]): void {
    this.#highlights = parts;
    this.#laid?.highlight(parts);
  }

  clear(): void {
    this.#laid?.clear();
  }

  camera(parts: readonly string[]): void {
    this.#laid?.camera(parts);
  }

  solver(shown: Shown, answers: Answers<State, Move>, version: number): void {
    this.#laid?.solver(shown, answers, version);
  }

  count(what: Counting): void {
    this.#line?.count(what);
  }

  period(copies: readonly Copy[]): void {
    this.#line?.period(copies);
  }

  answer(goal: PatternOptions, version: number): void {
    this.#line?.answer(goal, version);
  }

  told(told: Told, version: number): void {
    this.#line?.told(told, version);
  }

  chain(goal: GearsOptions, version: number): void {
    this.#line?.chain(goal, version);
  }

  round(goal: RoundOptions, version: number): void {
    this.#line?.round(goal, version);
  }

  /** The line's own drawing, where it is the one laid. */
  get #line(): LineDrawing | undefined {
    return this.#laid instanceof LineDrawing ? this.#laid : undefined;
  }

  // Starts the drawing of the view's scene in the document, in place of whatever lies there.
  #start(view: Seen): LineDrawing | AloneDrawing {
    const laid = new (isAlone(view) ? AloneDrawing : LineDrawing)(this.#doc, this.#surface);
    this.#laid = laid;
    laid.start(view, this.#settings as Settings);
    return laid;
  }
}
