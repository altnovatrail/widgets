// The kind cards as the shell takes it: its name, the version of its scene schema, its rules, its
// drawing, the panel, with a camera that frames its parts, and its handles beside the shell's. The
// drawing is made by the function given, in the document of the widget, so that this module names
// nothing of the DOM.
import { cards } from "../../kinds/cards/index.js";
import type { Move, Scene, State } from "../../kinds/cards/kind.js";
import { offered } from "../../kinds/cards/parts.js";
import { version } from "../../kinds/cards/schema.js";
import type { Drawing, Surface, WidgetKind } from "../../shell/widget.js";
import { cardsHandles } from "./handles.js";
import type { Showings } from "./showing.js";

/** The widget of cards, with its drawing made by the function given. */
export function cardsWidget<D extends Drawing<Scene, State, Move> & Showings>(
  drawing: (surface: Surface<Move>) => D,
): WidgetKind<Scene, State, Move, D> {
  return {
    name: "cards",
    version,
    rules: cards,
    drawing,
    camera: true,
    handles: cardsHandles,
    offered,
  };
}
