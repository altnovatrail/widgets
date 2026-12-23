// The kind cipher as the shell takes it: its name, the version of its scene schema, its rules and
// its drawing, the panel, with a camera that frames its parts and the solver's showings; and its
// handles beside the shell's: the panel's taps, a fork's supposition and the solver's showings. The
// drawing is made by the function given, in the document of the widget, so that this module names
// nothing of the DOM.
import { cipher } from "../../kinds/cipher/index.js";
import type { Move, Scene, State } from "../../kinds/cipher/kind.js";
import { offered } from "../../kinds/cipher/parts.js";
import { version } from "../../kinds/cipher/schema.js";
import type { Drawing, Surface, WidgetKind } from "../../shell/widget.js";
import type { SceneShowings } from "../handles.js";
import { cipherHandles } from "./handles.js";
import type { Showing } from "./showings.js";

/** The widget of cipher, with its drawing made by the function given. */
export function cipherWidget<D extends Drawing<Scene, State, Move> & SceneShowings<Showing>>(
  drawing: (surface: Surface<Move>) => D,
): WidgetKind<Scene, State, Move, D> {
  return {
    name: "cipher",
    version,
    rules: cipher,
    drawing,
    camera: true,
    handles: cipherHandles,
    offered,
  };
}
