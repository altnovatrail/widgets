// The kind boxes as the shell takes it: its name, the version of its scene schema, its rules and its
// drawing, the panel, with a camera that frames its parts and the solver's showings; and its
// handles beside the shell's. The drawing is made by the function given, in the document of the
// widget, so that this module names nothing of the DOM.
import { boxes } from "../../kinds/boxes/index.js";
import type { Move, Scene, State } from "../../kinds/boxes/kind.js";
import { offered } from "../../kinds/boxes/parts.js";
import { version } from "../../kinds/boxes/schema.js";
import type { Drawing, Surface, WidgetKind } from "../../shell/widget.js";
import type { SceneShowings } from "../handles.js";
import { boxesHandles } from "./handles.js";
import type { Showing } from "./showings.js";

/** The widget of boxes, with its drawing made by the function given. */
export function boxesWidget<D extends Drawing<Scene, State, Move> & SceneShowings<Showing>>(
  drawing: (surface: Surface<Move>) => D,
): WidgetKind<Scene, State, Move, D> {
  return {
    name: "boxes",
    version,
    rules: boxes,
    drawing,
    camera: true,
    handles: boxesHandles,
    offered,
  };
}
