// The kind moves as the shell takes it: its name, the version of its scene schema, its rules and
// its drawing, the panel, with a camera that frames its parts and the solver's showings; its handles
// beside the shell's; and the trail of moves, which its log is written from. The drawing is made by
// the function given, in the document of the widget, so that this module names nothing of the DOM.
import { moves } from "../../kinds/moves/index.js";
import type { Move, State } from "../../kinds/moves/kind.js";
import type { Scene } from "../../kinds/moves/scene.js";
import { version } from "../../kinds/moves/schema.js";
import type { Drawing, Surface, WidgetKind } from "../../shell/widget.js";
import type { SceneShowings } from "../handles.js";
import { movesHandles } from "./handles.js";
import type { Showing } from "./showings.js";

/** The widget of moves, with its drawing made by the function given. */
export function movesWidget<D extends Drawing<Scene, State, Move> & SceneShowings<Showing>>(
  drawing: (surface: Surface<Move>) => D,
): WidgetKind<Scene, State, Move, D> {
  return {
    name: "moves",
    version,
    rules: moves,
    drawing,
    camera: true,
    trail: true,
    handles: movesHandles,
  };
}
