// The widget's end of the channel: the one port its parent passes with connect. The window's
// listener must be added by the first script the document runs, before any import that waits:
// connect is posted once, at the load of the widget's document, and a message to a window with no
// listener is lost.
import { schemas, toWidgetRef } from "./protocol.js";

/** An end of a MessageChannel, as the shell uses it. */
export interface Port {
  postMessage(message: unknown): void;
  addEventListener(type: "message", listener: (event: { readonly data: unknown }) => void): void;
  start(): void;
  close(): void;
}

/** A message posted to the widget's window. */
export interface WindowMessage {
  /** The window that posted it. */
  readonly source: unknown;
  readonly data: unknown;
  readonly ports: readonly Port[];
}

/** The widget's window, as the channel uses it. */
export interface WidgetWindow {
  /** The window of the page that holds the widget's iframe. */
  readonly parent: unknown;
  addEventListener(type: "message", listener: (event: WindowMessage) => void): void;
  removeEventListener(type: "message", listener: (event: WindowMessage) => void): void;
}

/**
 * Waits for connect on the window and gives its first port to `connected`, once. Connect counts
 * only from the window's parent: any other frame of the page, a second widget among them, can
 * post to this window too, and the parent's window is one they cannot be, while the origin of a
 * widget sandboxed without allow-same-origin tells nothing. Once connected the listener is
 * removed, so every later message and port the window gets is ignored.
 */
export function listen(window: WidgetWindow, connected: (port: Port) => void): void {
  const listener = (event: WindowMessage): void => {
    if (event.source !== window.parent) return;
    if (schemas.errors(toWidgetRef("connect_notification"), event.data, true).length > 0) return;
    const port = event.ports[0];
    if (port === undefined) return;
    window.removeEventListener("message", listener);
    connected(port);
  };
  window.addEventListener("message", listener);
}
