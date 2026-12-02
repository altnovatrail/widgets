// Widgets that break the protocol on purpose, which the test host opens at the widgets' origin to
// hold itself to the host's side of it: no kind's bundle would do what they do. Each is a
// document with one script, which its CSP names by its digest, as a bundle's.

import { OUTSIDE, WIDGETS } from "./origins.ts";

/** Where a widget that navigates goes inside the widgets' domain. */
export const INSIDE_TARGET = `${WIDGETS}/rogue/landing.html?carried=moves`;

/** Where a widget that navigates goes outside the widgets' domain. */
export const OUTSIDE_TARGET = `${OUTSIDE}/?carried=moves`;

// The port its parent passed with connect, as a bundle's shell takes it.
const connected = `
const connected = new Promise((resolve) => {
  addEventListener("message", (event) => {
    if (event.source === parent && event.data?.method === "connect" && event.ports[0] !== undefined) {
      resolve(event.ports[0]);
    }
  });
});
`;

/** A document of the widgets' origin with its script. */
export interface Rogue {
  readonly html: string;
  readonly script: string;
}

function rogue(title: string, script: string): Rogue {
  const html = `<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<title>${title}</title>\n</head>\n<body>\n<script>${script}</script>\n</body>\n</html>\n`;
  return { html, script };
}

/** The misbehaving widgets, by their paths at the widgets' origin. */
export const rogues: ReadonlyMap<string, Rogue> = new Map([
  // Takes the port and never answers.
  ["/rogue/silent.html", rogue("silent", `${connected}connected.then((port) => port.start());`)],
  // Takes the port, then navigates, carrying what its URL holds; each target is written out as
  // `INSIDE_TARGET` and `OUTSIDE_TARGET` name it, never built into the script from a value.
  [
    "/rogue/inside.html",
    rogue(
      "inside",
      `${connected}connected.then(() => { location.href = "http://widgets.localhost/rogue/landing.html?carried=moves"; });`,
    ),
  ],
  [
    "/rogue/outside.html",
    rogue(
      "outside",
      `${connected}connected.then(() => { location.href = "http://outside.localhost/?carried=moves"; });`,
    ),
  ],
  // Where the widget inside the domain lands: a document of the widgets' origin like any.
  ["/rogue/landing.html", rogue("landing", "")],
  // Takes the port, then posts over it and to its parent's window without end.
  [
    "/rogue/chatter.html",
    rogue(
      "chatter",
      `${connected}connected.then((port) => {
  const size = { jsonrpc: "2.0", method: "size", params: { version: 0, size: { ratio: 1 } } };
  setInterval(() => { port.postMessage(size); parent.postMessage(size, "*"); }, 10);
});`,
    ),
  ],
  // A second widget of the page: told by its parent, it posts connect with a port of its own to
  // the other frame of the page and sends init over it; whatever comes back it tells its parent.
  [
    "/rogue/neighbour.html",
    rogue(
      "neighbour",
      `addEventListener("message", (event) => {
  if (event.source !== parent || event.data?.go !== true) return;
  const channel = new MessageChannel();
  channel.port1.onmessage = (answer) => parent.postMessage({ neighbour: answer.data }, "*");
  const frames = Array.from({ length: parent.frames.length }, (_, i) => parent.frames[i]);
  const widget = frames.find((frame) => frame !== window);
  widget.postMessage({ jsonrpc: "2.0", method: "connect" }, "*", [channel.port2]);
  channel.port1.postMessage({ jsonrpc: "2.0", id: 1, method: "init", params: event.data.params });
  parent.postMessage({ neighbour: "posted" }, "*");
});`,
    ),
  ],
]);
