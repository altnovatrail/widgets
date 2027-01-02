// The kind cards as the shell takes it: its name, the version of its scene schema, its rules, its
// drawing, the panel, with a camera that frames its parts, and its handles beside the shell's. The
// drawing is made by the function given, in the document of the widget, so that this module names
// nothing of the DOM.
import { cards } from "../../kinds/cards/index.js";
import type { AnyMove, AnyScene, AnyState } from "../../kinds/cards/modes.js";
import { offered } from "../../kinds/cards/parts.js";
import { version } from "../../kinds/cards/schema.js";
import type { Drawing, Surface, WidgetKind } from "../../shell/widget.js";
import { cardsHandles } from "./handles.js";
import type { Answering } from "./modeHandles.js";

/** The widget of cards, with its drawing made by the function given. */
export function cardsWidget<D extends Drawing<AnyScene, AnyState, AnyMove> & Answering>(
  drawing: (surface: Surface<AnyMove>) => D,
): WidgetKind<AnyScene, AnyState, AnyMove, D> {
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
