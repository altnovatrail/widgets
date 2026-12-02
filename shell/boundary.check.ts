// Type-checked by ci-lint with the program of the shell, and never run: the shell runs in the
// widget's document, so its program sees the DOM and never Node, and the browser's window and
// ports are what the channel takes. Were the program to see Node, the directive over a line would
// go unused, and that would be the error instead.
import type { WidgetWindow } from "./channel.js";

export const theWindow = (): WidgetWindow => window;
export const thePort = (): MessagePort => new MessageChannel().port1;
export const takesThePort = (port: MessagePort): import("./channel.js").Port => port;

// @ts-expect-error The shell has no Node.
export type NoProcess = typeof process;
// @ts-expect-error The shell has no Node.
export type NoBuffer = typeof Buffer;
// @ts-expect-error The shell has no Node.
export type NoRequire = typeof require;
