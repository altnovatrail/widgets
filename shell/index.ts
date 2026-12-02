// The shell's entry for a kind's bundle: called by the first script the widget's document runs.

import type { Json } from "../cores/kind.js";
import { listen, type WidgetWindow } from "./channel.js";
import { Shell } from "./shell.js";
import type { WidgetKind } from "./widget.js";

export type * from "./widget.js";

/**
 * Starts the widget of a kind in its window: listens for connect at once, and runs the shell over
 * the port it brings.
 */
export function startWidget<Scene, State extends Json, Move extends Json>(
  window: WidgetWindow,
  kind: WidgetKind<Scene, State, Move>,
): void {
  listen(window, (port) => {
    new Shell(port, kind).open();
  });
}
