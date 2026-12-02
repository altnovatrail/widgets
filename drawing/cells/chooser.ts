// Which of the two drawings lays a scene: the canvas, for a scene it draws whole — the sheet in
// perspective, seen on the table or from above —, else the flat drawing in SVG. A lesson's step may
// bring another scene, and with it the other drawing: the one laid stops, the other starts with the
// view and the settings as they are, and the host is asked for its size.
import type { Move, Scene } from "../../kinds/cells/kind.js";
import type { State } from "../../kinds/cells/sheet.js";
import type { Size } from "../../protocol/messages.js";
import type { Change, Drawing, DrawnPart, Settings, View } from "../../shell/widget.js";
import type { Showings, Shown } from "./showing.js";
import { onCanvas } from "./tablePlay.js";

/** One of the drawings: it lays itself in the document, and stops, its listeners gone, when the other takes over. */
export interface Sheet extends Drawing<Scene, State, Move>, Showings {
  camera(parts: readonly string[]): void;
  stop(): void;
}

/** The drawing of cells, made of the two, each made by a function when a scene needs it. */
export class ChosenDrawing implements Sheet {
  readonly #flat: () => Sheet;
  readonly #canvas: () => Sheet;
  readonly #resized: () => void;
  #laid?: { readonly sheet: Sheet; readonly canvas: boolean };
  #settings?: Settings;

  constructor(flat: () => Sheet, canvas: () => Sheet, resized: () => void) {
    this.#flat = flat;
    this.#canvas = canvas;
    this.#resized = resized;
  }

  get #sheet(): Sheet {
    if (this.#laid === undefined) throw new Error("the drawing of cells has not started");
    return this.#laid.sheet;
  }

  start(view: View<Scene, State, Move>, settings: Settings): void | Promise<void> {
    this.#settings = settings;
    const canvas = onCanvas(view.scene);
    const sheet = canvas ? this.#canvas() : this.#flat();
    this.#laid = { sheet, canvas };
    return sheet.start(view, settings);
  }

  show(view: View<Scene, State, Move>, change: Change<Move>): void {
    const canvas = onCanvas(view.scene);
    if (canvas === this.#laid?.canvas) {
      this.#sheet.show(view, change);
      return;
    }
    this.#laid?.sheet.stop();
    const sheet = canvas ? this.#canvas() : this.#flat();
    this.#laid = { sheet, canvas };
    void sheet.start(view, this.#settings as Settings);
    this.#resized();
  }

  settings(settings: Settings): void {
    this.#settings = settings;
    this.#sheet.settings(settings);
  }

  parts(): readonly DrawnPart[] | undefined {
    return this.#sheet.parts();
  }

  size(): Size {
    return this.#sheet.size();
  }

  highlight(parts: readonly string[]): void {
    this.#sheet.highlight(parts);
  }

  clear(): void {
    this.#sheet.clear();
  }

  camera(parts: readonly string[]): void {
    this.#sheet.camera(parts);
  }

  names(): void {
    this.#sheet.names();
  }

  solver(shown: Shown, answers: Parameters<Showings["solver"]>[1], version: number): void {
    this.#sheet.solver(shown, answers, version);
  }

  stop(): void {
    this.#laid?.sheet.stop();
  }
}
