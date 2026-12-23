// The kind logic as the shell takes it: its name, the version of its scene schema, its rules, its
// handles beside the shell's, and its drawing, the panel, with a camera that frames its parts. The
// drawing is made by the function given, in the document of the widget, so that this module names
// nothing of the DOM.
import { logic } from "../../kinds/logic/index.js";
import type { Move, Scene, State } from "../../kinds/logic/kind.js";
import { offered } from "../../kinds/logic/parts.js";
import { version } from "../../kinds/logic/schema.js";
import type { Drawing, Surface, WidgetKind } from "../../shell/widget.js";
import { logicHandles } from "./handles.js";
import type { Showings } from "./told.js";

/** The widget of logic, with its drawing made by the function given. */
export function logicWidget<D extends Drawing<Scene, State, Move> & Showings>(
  drawing: (surface: Surface<Move>) => D,
): WidgetKind<Scene, State, Move, D> {
  return {
    name: "logic",
    version,
    rules: logic,
    drawing,
    camera: true,
    handles: logicHandles,
    offered,
  };
}
