// The kind bars as the shell takes it: its name, the version of its scene schema, its rules and its
// drawing, the panel, with a camera that frames its parts and the solver's showings; and its
// handles beside the shell's. The drawing is made by the function given, in the document of the
// widget, so that this module names nothing of the DOM.
import { bars } from "../../kinds/bars/index.js";
import type { Move, Scene, State } from "../../kinds/bars/kind.js";
import { offered } from "../../kinds/bars/parts.js";
import { version } from "../../kinds/bars/schema.js";
import type { Drawing, Surface, WidgetKind } from "../../shell/widget.js";
import type { SceneShowings } from "../handles.js";
import { barsHandles } from "./handles.js";
import type { Showing } from "./showings.js";

/** The widget of bars, with its drawing made by the function given. */
export function barsWidget<D extends Drawing<Scene, State, Move> & SceneShowings<Showing>>(
  drawing: (surface: Surface<Move>) => D,
): WidgetKind<Scene, State, Move, D> {
  return {
    name: "bars",
    version,
    rules: bars,
    drawing,
    camera: true,
    handles: barsHandles,
    offered,
  };
}
