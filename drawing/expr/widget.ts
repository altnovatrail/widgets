// The kind expr as the shell takes it: its name, the version of its scene schema, its rules, its
// drawing, the panel, with a camera that frames its parts, and its handles beside the shell's: the
// panel's taps, a fork's supposition and the solver's showings. The drawing is made by the function
// given, in the document of the widget, so that this module names nothing of the DOM.
import { expr } from "../../kinds/expr/index.js";
import type { Move, Scene, State } from "../../kinds/expr/kind.js";
import { offered } from "../../kinds/expr/parts.js";
import { version } from "../../kinds/expr/schema.js";
import type { Drawing, Surface, WidgetKind } from "../../shell/widget.js";
import type { Showings } from "./answer.js";
import { exprHandles } from "./handles.js";

/** The widget of expr, with its drawing made by the function given. */
export function exprWidget<D extends Drawing<Scene, State, Move> & Showings>(
  drawing: (surface: Surface<Move>) => D,
): WidgetKind<Scene, State, Move, D> {
  return {
    name: "expr",
    version,
    rules: expr,
    drawing,
    camera: true,
    handles: exprHandles,
    offered,
  };
}
