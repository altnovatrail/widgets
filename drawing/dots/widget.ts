// The kind dots as the shell takes it: its name, the version of its scene schema, its rules and its
// drawing, the panel, with a camera that frames its parts; and its handles beside the shell's. The
// drawing is made by the function given, in the document of the widget, so that this module names
// nothing of the DOM.
import { dots } from "../../kinds/dots/index.js";
import type { Move, Scene, State } from "../../kinds/dots/kind.js";
import { version } from "../../kinds/dots/schema.js";
import type { Drawing, Surface, WidgetKind } from "../../shell/widget.js";
import { dotsHandles } from "./handles.js";

/** The widget of dots, with its drawing made by the function given. */
export function dotsWidget<D extends Drawing<Scene, State, Move>>(
  drawing: (surface: Surface<Move>) => D,
): WidgetKind<Scene, State, Move, D> {
  return { name: "dots", version, rules: dots, drawing, camera: true, handles: dotsHandles };
}
