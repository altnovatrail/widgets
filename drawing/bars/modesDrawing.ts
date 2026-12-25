// The drawing of bars as the shell takes it: one of the kind's three, by the scene's mode. Things in
// groups and rows lie on one panel, strips of amounts on another, heads with their points on a third.
// A lesson's view that lays a scene of another mode takes the panel laid away and starts that one in
// the same document, with the
// settings and the highlights that stand; the widget then asks its size anew.
import type { Move, Scene, State } from "../../kinds/bars/kind.js";
import type { AnyMove, AnyScene, AnyState } from "../../kinds/bars/modes.js";
import { isPoints, isStrips } from "../../kinds/bars/modes.js";
import type { PointsMove, PointsScene, PointsState } from "../../kinds/bars/points.js";
import type { StripsMove, StripsScene, StripsState } from "../../kinds/bars/stripsKind.js";
import type { Size } from "../../shell/messages.js";
import type { Change, Drawing, DrawnPart, Settings, Surface, View } from "../../shell/widget.js";
import type { SceneShowings } from "../handles.js";
import { BarsDrawing } from "./barsDrawing.js";
import { PointsDrawing } from "./pointsDrawing.js";
import type { PointsShowing } from "./pointsShown.js";
import type { AnyShowing } from "./show.js";
import type { Showing } from "./showings.js";
import { StripsDrawing } from "./stripsDrawing.js";
import type { StripsShowing } from "./stripsShown.js";

type Seen = View<AnyScene, AnyState, AnyMove>;
type ThingsView = View<Scene, State, Move>;
type StripsView = View<StripsScene, StripsState, StripsMove>;
type PointsView = View<PointsScene, PointsState, PointsMove>;

/** The panel laid in the document. The kind reads a state and a move by the scene's own mode. */
type Laid =
  | { readonly mode: "things"; readonly drawing: BarsDrawing }
  | { readonly mode: "strips"; readonly drawing: StripsDrawing }
  | { readonly mode: "points"; readonly drawing: PointsDrawing };

const modeOf = (scene: AnyScene): Laid["mode"] => {
  if (isStrips(scene)) return "strips";
  return isPoints(scene) ? "points" : "things";
};

export class ModesDrawing
  implements Drawing<AnyScene, AnyState, AnyMove>, SceneShowings<AnyShowing>
{
  readonly #doc: Document;
  readonly #surface: Surface<AnyMove>;
  #laid?: Laid;
  #settings?: Settings;
  #highlights: readonly string[] = [];

  constructor(doc: Document, surface: Surface<AnyMove>) {
    this.#doc = doc;
    this.#surface = surface;
  }

  start(view: Seen, settings: Settings): void {
    this.#settings = settings;
    this.#start(view);
  }

  show(view: Seen, change: Change<AnyMove>): void {
    const laid = this.#laid;
    if (laid === undefined) return;
    if (laid.mode === modeOf(view.scene)) {
      if (laid.mode === "strips") {
        laid.drawing.show(view as StripsView, change as Change<StripsMove>);
      } else if (laid.mode === "points") {
        laid.drawing.show(view as PointsView, change as Change<PointsMove>);
      } else laid.drawing.show(view as ThingsView, change as Change<Move>);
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
    return this.#laid?.drawing.size() ?? { ratio: 2 };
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

  // The handles read a showing off the scene laid, so it is that scene's mode's.
  shows(showing: AnyShowing, version: number): void {
    const laid = this.#laid;
    if (laid?.mode === "strips") laid.drawing.shows(showing as StripsShowing, version);
    else if (laid?.mode === "points") laid.drawing.shows(showing as PointsShowing, version);
    else laid?.drawing.shows(showing as Showing, version);
  }

  // Starts the panel of the view's scene in the document, in place of whatever lies there.
  #start(view: Seen): Laid {
    const settings = this.#settings as Settings;
    const mode = modeOf(view.scene);
    if (mode === "strips") {
      const drawing = new StripsDrawing(this.#doc, this.#surface);
      this.#laid = { mode, drawing };
      drawing.start(view as StripsView, settings);
    } else if (mode === "points") {
      const drawing = new PointsDrawing(this.#doc, this.#surface);
      this.#laid = { mode, drawing };
      drawing.start(view as PointsView, settings);
    } else {
      const drawing = new BarsDrawing(this.#doc, this.#surface);
      this.#laid = { mode, drawing };
      drawing.start(view as ThingsView, settings);
    }
    return this.#laid;
  }
}
