// The kind expr as the shell takes it: its name, the version of its scene schema, its rules, its
// drawing, the panel, with a camera that frames its parts. Its handles are the shell's until the
// panel's own come beside them. The drawing is made by the function given, in the document of the
// widget, so that this module names nothing of the DOM.
import { expr } from "../../kinds/expr/index.js";
import type { Move, Scene, State } from "../../kinds/expr/kind.js";
import { version } from "../../kinds/expr/schema.js";
import type { Drawing, Surface, WidgetKind } from "../../shell/widget.js";

/** The widget of expr, with its drawing made by the function given. */
export function exprWidget<D extends Drawing<Scene, State, Move>>(
  drawing: (surface: Surface<Move>) => D,
): WidgetKind<Scene, State, Move, D> {
  return { name: "expr", version, rules: expr, drawing, camera: true };
}
