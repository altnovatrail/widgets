// The drawing of cells as the shell takes it: one of the kind's two, by the scene. A scene seen
// flat lies on the flat panel, one SVG that nothing moves, as a lesson lays a sheet under the
// learner's marks; any other lies on the canvas's table, its eye the learner's to turn. A lesson's
// view that lays a scene of the other view takes the drawing laid away and starts the other in the
// same document, with the settings and the highlights that stand; the widget then asks its size
// anew, since the table keeps a ratio and the panel asks the height of its sheet. Of the kind's
// showings each drawing lays its own: the eye turns on the table alone, and a goal of things is
// shown on the flat panel alone, where the things are drawn.
import type { Move, Scene } from "../../kinds/cells/kind.js";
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
import { FlatDrawing } from "./flatDrawing.js";
import type { FlatShowing } from "./flatShowing.js";
import type { Showings, Shown, TurnTo } from "./showing.js";
import { type Screen, TableDrawing } from "./tableDrawing.js";

type Seen = View<Scene, State, Move>;

/** The drawing laid in the document: the flat panel, or the canvas's table. */
type Laid =
  | { readonly flat: true; readonly drawing: FlatDrawing }
  | { readonly flat: false; readonly drawing: TableDrawing };

const flat = (view: Seen): boolean => view.scene.view === "flat";

export class CellsDrawing implements Drawing<Scene, State, Move>, Showings {
  readonly #doc: Document;
  readonly #screen: Screen;
  readonly #surface: Surface<Move>;
  #laid?: Laid;
  #settings?: Settings;
  #highlights: readonly string[] = [];

  constructor(doc: Document, screen: Screen, surface: Surface<Move>) {
    this.#doc = doc;
    this.#screen = screen;
    this.#surface = surface;
  }

  start(view: Seen, settings: Settings): void {
    this.#settings = settings;
    this.#start(view);
  }

  show(view: Seen, change: Change<Move>): void {
    const laid = this.#laid;
    if (laid === undefined) return;
    if (laid.flat === flat(view)) {
      laid.drawing.show(view, change);
      return;
    }
    // A learner at the keys stays at them: the focus would fall to the document with the element
    // that held it.
    const active = this.#doc.activeElement;
    const keyed = active !== null && active !== this.#doc.body;
    laid.drawing.leave();
    const next = this.#start(view).drawing;
    next.highlight(this.#highlights);
    if (keyed) next.focus();
    this.#surface.resized();
  }

  settings(settings: Settings): void {
    this.#settings = settings;
    this.#laid?.drawing.settings(settings);
  }

  parts(): readonly DrawnPart[] | undefined {
    return this.#laid?.drawing.parts();
  }

  size(): Size {
    return this.#laid?.drawing.size() ?? { ratio: 1 };
  }

  highlight(parts: readonly string[]): void {
    this.#highlights = parts;
    this.#laid?.drawing.highlight(parts);
  }

  clear(): void {
    this.#laid?.drawing.clear();
  }

  camera(parts: readonly string[]): void {
    this.#laid?.drawing.camera(parts);
  }

  names(): void {
    this.#laid?.drawing.names();
  }

  solver(shown: Shown, answers: Answers<State, Move>, version: number): void {
    this.#laid?.drawing.solver(shown, answers, version);
  }

  // The handle refuses the turn on a scene seen flat, so only the table is ever asked.
  turn(to: TurnTo): void {
    if (this.#laid?.flat === false) this.#laid.drawing.turn(to);
  }

  // The handles refuse a goal's showing on the table, so only the flat panel is ever asked.
  shows(showing: FlatShowing, version: number): void {
    if (this.#laid?.flat === true) this.#laid.drawing.shows(showing, version);
  }

  // Starts the drawing of the view's scene in the document, in place of whatever lies there.
  #start(view: Seen): Laid {
    const laid: Laid = flat(view)
      ? { flat: true, drawing: new FlatDrawing(this.#doc, this.#surface) }
      : { flat: false, drawing: new TableDrawing(this.#doc, this.#screen, this.#surface) };
    this.#laid = laid;
    laid.drawing.start(view, this.#settings as Settings);
    return laid;
  }
}
