// The kind solids as the shell takes it: its name, the version of its scene schema, its rules, its
// drawing, the panel, with a camera that frames its parts, and its handles beside the shell's. The
// drawing is made by the function given, in the document of the widget, so that this module names
// nothing of the DOM.
import { solids } from "../../kinds/solids/index.js";
import type { Move, Scene, State } from "../../kinds/solids/kind.js";
import { offered } from "../../kinds/solids/parts.js";
import { version } from "../../kinds/solids/schema.js";
import type { Drawing, Surface, WidgetKind } from "../../shell/widget.js";
import type { Showings } from "./answer.js";
import { solidsHandles } from "./handles.js";

/** The widget of solids, with its drawing made by the function given. */
export function solidsWidget<D extends Drawing<Scene, State, Move> & Showings>(
  drawing: (surface: Surface<Move>) => D,
): WidgetKind<Scene, State, Move, D> {
  return {
    name: "solids",
    version,
    rules: solids,
    drawing,
    camera: true,
    handles: solidsHandles,
    offered,
  };
}
