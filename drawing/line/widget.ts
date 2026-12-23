// The kind line as the shell takes it: its name, the version of its scene schema, its rules, its
// drawing, with a camera that frames its parts, and its handles beside the shell's. The drawing is
// made by the function given, in the document of the widget, so that this module names nothing of
// the DOM.
import { line } from "../../kinds/line/index.js";
import type { Move, Scene } from "../../kinds/line/kind.js";
import type { State } from "../../kinds/line/line.js";
import { offered } from "../../kinds/line/parts.js";
import { registry } from "../../kinds/line/registry.js";
import type { Drawing, Surface, WidgetKind } from "../../shell/widget.js";
import { lineHandles } from "./handles.js";
import type { Showings } from "./showing.js";

/** The widget of line, with its drawing made by the function given. */
export function lineWidget<D extends Drawing<Scene, State, Move> & Showings>(
  drawing: (surface: Surface<Move>) => D,
): WidgetKind<Scene, State, Move, D> {
  return {
    name: "line",
    version: registry.version,
    rules: line,
    drawing,
    camera: true,
    handles: lineHandles,
    offered,
  };
}
