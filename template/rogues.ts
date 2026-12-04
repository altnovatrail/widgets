// Widgets that break the protocol on purpose, which the test host opens at the widgets' origin:
// no kind's bundle would do what they do. They are spec's documents of the host's conformance
// tests, served from the copy of the protocol under conformance/, and the test host's own under
// rogue/, for what spec's documents do not hold: a neighbour, which spec's widget's cases need, and
// a widget that reports it has failed. Each holds one script, which its CSP names by its digest,
// as a bundle's.

import { readdirSync, readFileSync } from "node:fs";
import { basename } from "node:path";
import { WIDGETS } from "./origins.ts";

/** Where spec's document that navigates inside the widgets' domain lands, beside it. */
export const INSIDE_TARGET = `${WIDGETS}/conformance/landing.html?carried=moves`;

/** The path of the neighbour, a second frame of the host's page beside the widget. */
export const NEIGHBOUR = "/rogue/neighbour.html";

/** The path of a widget that answers ready, then reports it has failed. */
export const FAILING = "/rogue/failing.html";

/** A document of the widgets' origin with its script. */
export interface Rogue {
  readonly html: string;
  readonly script: string;
}

/** The one script of a document; throws where it holds another number of them. */
export function scriptIn(html: string): string {
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script[^>]*>/gi)];
  if (
    scripts.length !== 1 ||
    /<script\b/i.test(html.replace(/<script>[\s\S]*?<\/script[^>]*>/i, ""))
  ) {
    throw new Error("a misbehaving widget holds one script, written <script>…</script>");
  }
  return scripts[0]?.[1] ?? "";
}

const documents = new URL("../widget-protocol/conformance/documents/", import.meta.url);

/** spec's documents of the host's cases, by their paths at the widgets' origin. */
export const specDocuments: ReadonlyMap<string, Rogue> = new Map(
  readdirSync(documents)
    .filter((file) => file.endsWith(".html"))
    .sort()
    .map((file) => {
      const html = readFileSync(new URL(file, documents), "utf8");
      return [`/conformance/${basename(file)}`, { html, script: scriptIn(html) }];
    }),
);

// The neighbour, told by its parent, posts a step of a case to the other frame of the page, the
// widget: to its window, with the ports of new channels, or over the first port of its own latest
// connect. Whatever comes back over a port it tells its parent, and that the step is posted.
const neighbour = `let latest;
addEventListener("message", (event) => {
  if (event.source !== parent || event.data?.step === undefined) return;
  const step = event.data.step;
  const frames = Array.from({ length: parent.frames.length }, (_, i) => parent.frames[i]);
  const widget = frames.find((frame) => frame !== window);
  if (step.over === "window") {
    const channels = Array.from({ length: step.ports ?? 0 }, () => new MessageChannel());
    for (const channel of channels) channel.port1.onmessage = (answer) => parent.postMessage({ neighbour: answer.data }, "*");
    if (channels.length > 0) latest = channels[0].port1;
    widget.postMessage(step.message, "*", channels.map((channel) => channel.port2));
  } else {
    latest?.postMessage(step.message);
  }
  parent.postMessage({ neighbour: "posted" }, "*");
});`;

// Answers init with ready, then reports that it cannot go on, as a kind whose drawing threw.
const failing = `addEventListener("message", (event) => {
  if (event.source !== parent || event.data?.method !== "connect" || event.ports[0] === undefined) return;
  const port = event.ports[0];
  port.onmessage = (asked) => {
    if (asked.data?.method !== "init") return;
    const ready = { protocol: asked.data.params.protocol, kind: "failing", kind_version: "1.0", version: 0, parts: [], size: { ratio: 1 } };
    port.postMessage({ jsonrpc: "2.0", id: asked.data.id, result: ready });
    port.postMessage({ jsonrpc: "2.0", method: "failed", params: { version: 0, code: "kind-error" } });
  };
});`;

function own(title: string, script: string): Rogue {
  const html = `<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<title>${title}</title>\n</head>\n<body>\n<script>${script}</script>\n</body>\n</html>\n`;
  return { html, script };
}

/** The misbehaving widgets, by their paths at the widgets' origin. */
export const rogues: ReadonlyMap<string, Rogue> = new Map([
  ...specDocuments,
  [NEIGHBOUR, own("neighbour", neighbour)],
  [FAILING, own("failing", failing)],
]);
