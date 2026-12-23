// The kind tree as the shell takes it: its name, the version of its scene schema, its rules and its
// drawing, the panel, with a camera that frames its parts and the solver's showings; and its
// handles beside the shell's. The drawing is made by the function given, in the document of the
// widget, so that this module names nothing of the DOM.
import { tree } from "../../kinds/tree/index.js";
import type { Move, Scene, State } from "../../kinds/tree/kind.js";
import { offered } from "../../kinds/tree/parts.js";
import { version } from "../../kinds/tree/schema.js";
import type { Drawing, Surface, WidgetKind } from "../../shell/widget.js";
import type { SceneShowings } from "../handles.js";
import { treeHandles } from "./handles.js";
import type { Showing } from "./showings.js";

/** The widget of tree, with its drawing made by the function given. */
export function treeWidget<D extends Drawing<Scene, State, Move> & SceneShowings<Showing>>(
  drawing: (surface: Surface<Move>) => D,
): WidgetKind<Scene, State, Move, D> {
  return {
    name: "tree",
    version,
    rules: tree,
    drawing,
    camera: true,
    handles: treeHandles,
    offered,
  };
}
