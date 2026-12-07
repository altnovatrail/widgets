// The kind cycle as the shell takes it: its name, the version of its scene schema, its rules and its
// drawing, the panel, with a camera that frames its parts and the solver's showings; and its
// handles beside the shell's. The drawing is made by the function given, in the document of the
// widget, so that this module names nothing of the DOM.
import { cycle } from "../../kinds/cycle/index.js";
import type { Move, Scene, State } from "../../kinds/cycle/kind.js";
import { version } from "../../kinds/cycle/schema.js";
import type { Drawing, Surface, WidgetKind } from "../../shell/widget.js";
import type { SceneShowings } from "../handles.js";
import { cycleHandles } from "./handles.js";
import type { Showing } from "./shown.js";

/** The widget of cycle, with its drawing made by the function given. */
export function cycleWidget<D extends Drawing<Scene, State, Move> & SceneShowings<Showing>>(
  drawing: (surface: Surface<Move>) => D,
): WidgetKind<Scene, State, Move, D> {
  return { name: "cycle", version, rules: cycle, drawing, camera: true, handles: cycleHandles };
}
