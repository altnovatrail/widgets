// The kind cells as the shell takes it: its name, the version of its scene schema, its rules, its
// drawing, with a camera that frames its parts, and its handles beside the shell's. The drawing is
// made by the function given, in the document of the widget, so that this module names nothing of
// the DOM.
import { cells } from "../../kinds/cells/index.js";
import type { Move, Scene } from "../../kinds/cells/kind.js";
import { registry } from "../../kinds/cells/registry.js";
import type { State } from "../../kinds/cells/sheet.js";
import type { Drawing, Surface, WidgetKind } from "../../shell/widget.js";
import { cellsHandles } from "./handles.js";
import type { Showings } from "./showing.js";

/** The widget of cells, with its drawing made by the function given. */
export function cellsWidget<D extends Drawing<Scene, State, Move> & Showings>(
  drawing: (surface: Surface<Move>) => D,
): WidgetKind<Scene, State, Move, D> {
  return {
    name: "cells",
    version: registry.version,
    rules: cells,
    drawing,
    camera: true,
    handles: cellsHandles,
  };
}
