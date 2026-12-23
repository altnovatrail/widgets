// The kind balance as the shell takes it: its name, the version of its scene schema, its rules, its
// drawing, the panel, with a camera that frames its parts, and its handles beside the shell's. The
// drawing is made by the function given, in the document of the widget, so that this module names
// nothing of the DOM.
import { balance } from "../../kinds/balance/index.js";
import type { Move, Scene, State } from "../../kinds/balance/kind.js";
import { offered } from "../../kinds/balance/parts.js";
import { version } from "../../kinds/balance/schema.js";
import type { Drawing, Surface, WidgetKind } from "../../shell/widget.js";
import type { Showings } from "./answer.js";
import { balanceHandles } from "./handles.js";

/** The widget of balance, with its drawing made by the function given. */
export function balanceWidget<D extends Drawing<Scene, State, Move> & Showings>(
  drawing: (surface: Surface<Move>) => D,
): WidgetKind<Scene, State, Move, D> {
  return {
    name: "balance",
    version,
    rules: balance,
    drawing,
    camera: true,
    handles: balanceHandles,
    offered,
  };
}
