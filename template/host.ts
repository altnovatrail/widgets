// The test host: the platform's host as the widget protocol has it, played in a page for the
// conformance tests in the engines and for a kind's author. The host's page and the widgets are
// two origins of their own: the iframe is sandboxed without allow-same-origin, its src and
// sandbox set before it goes into the page; the widget's document runs under a CSP that lets its
// one script and look alone run; connect is posted once, with one port, at the load of the
// widget's own document, and any later load of the iframe is the widget gone; the page's own CSP
// lets an iframe load from the widgets' origin alone, so that a widget that navigates out
// carries nothing away in a URL; until ready the place is a skeleton, and a widget that does not
// answer is failed. For Playwright both origins are answered by routes, with no server and no
// network, and every other request is refused; a person gets the same page from scripts/look.ts.

import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";
import { protocolVersion } from "../protocol/messages.ts";
import { type Bundle, policy } from "../scripts/bundle.ts";
import { HOST, WIDGETS } from "./origins.ts";
import { rogues } from "./rogues.ts";

export { HOST, OUTSIDE, WIDGETS } from "./origins.ts";

const root = fileURLToPath(new URL("../", import.meta.url));

/** How long the host waits for ready, from the moment it lays the iframe, before it takes the widget for failed. */
export const READY_WITHIN = 10_000;

/** A scene to open, by its name. */
export interface Scene {
  readonly name: string;
  readonly scene: unknown;
}

/** What an origin answers for a path. */
export interface Answer {
  readonly status: number;
  readonly headers: Readonly<Record<string, string>>;
  readonly body: string;
}

/** The scenes of the vectors of a kind that it takes: each vector's scene, by its file's name. */
export function vectorScenes(kind: string, repository: string = root): Scene[] {
  const folder = join(repository, "kinds", kind, "vectors");
  return readdirSync(folder)
    .filter((file) => file.endsWith(".json"))
    .sort()
    .map((file) => ({ file, vector: JSON.parse(readFileSync(join(folder, file), "utf8")) }))
    .filter(({ vector }) => vector.start !== undefined)
    .map(({ file, vector }) => ({ name: basename(file, ".json"), scene: vector.scene }));
}

/** The CSP source of a text by its SHA-256 digest. */
export const digest = (text: string): string =>
  `'sha256-${createHash("sha256").update(text).digest("base64")}'`;

// The page's script: plain JavaScript in the host's page, which no build touches, so that the page
// is the host a test drives and nothing between them. The object `host` of its window is what the
// tests drive: open lays a new iframe, each message the widget sends is kept, with what the host
// sent in each opening, and the widget's size sets the iframe's height.
const script = String.raw`
const config = JSON.parse(document.getElementById("config").textContent);
const place = document.getElementById("widget");
const say = (text, phase) => {
  const note = document.createElement("p");
  note.className = "note";
  note.textContent = text;
  place.dataset.phase = phase;
  place.replaceChildren(note);
};
const host = {
  sessions: [],
  messages: [],
  strays: [],
  neighbourSaw: [],
  phase: "empty",
  failure: undefined,
  frame: undefined,
  neighbourFrame: undefined,
  port: undefined,
  next: 1,
  waiting: new Map(),
  timer: undefined,
  // Lays a new iframe and sends init once connect is posted at its first load. Resolves with the
  // answer to init, or with the reason the widget failed before one came.
  open(params, options = {}) {
    host.opened?.({ failed: "replaced" });
    host.opened = undefined;
    host.shut();
    const session = { document: options.document ?? config.kind + ".html", sent: [], received: [] };
    host.sessions.push(session);
    host.session = session;
    host.messages = session.received;
    host.strays = [];
    host.failure = undefined;
    const frame = document.createElement("iframe");
    frame.setAttribute("sandbox", "allow-scripts");
    frame.title = "widget";
    frame.style.width = config.width + "px";
    frame.style.height = "480px";
    frame.src = config.widgets + "/" + session.document;
    const skeleton = document.createElement("div");
    skeleton.className = "skeleton";
    skeleton.setAttribute("aria-hidden", "true");
    host.frame = frame;
    host.phase = "loading";
    place.dataset.phase = "loading";
    place.replaceChildren(frame, skeleton);
    return new Promise((resolve) => {
      host.opened = resolve;
      host.timer = setTimeout(() => host.fail("silent"), options.readyWithin ?? config.readyWithin);
      let loads = 0;
      frame.addEventListener("load", () => {
        loads += 1;
        if (frame !== host.frame) return;
        if (loads === 1) host.connect(frame, params, options);
        else host.fail("navigated");
      });
    });
  },
  async connect(frame, params, options) {
    const channel = new MessageChannel();
    host.port = channel.port1;
    channel.port1.onmessage = (event) => host.receive(event.data);
    const ports = [channel.port2];
    if (options.ports === 2) ports.push(host.stray());
    if (options.neighbour) await host.neighbourConnects(params);
    if (frame !== host.frame || host.port !== channel.port1) return;
    frame.contentWindow.postMessage({ jsonrpc: "2.0", method: "connect" }, "*", ports);
    const answer = await host.request("init", { protocol: config.protocol, ...params });
    // A newer opening, or the host closing this one, settles it in its own way.
    if (frame !== host.frame || host.port !== channel.port1) return;
    if (answer.result !== undefined && host.phase === "loading") {
      clearTimeout(host.timer);
      host.phase = "ready";
      place.dataset.phase = "ready";
      place.querySelector(".skeleton")?.remove();
    }
    const opened = host.opened;
    host.opened = undefined;
    if (answer.error !== undefined) host.fail("init-refused");
    opened?.(answer);
  },
  // A port of a channel the widget must never use: what comes over it is kept apart.
  stray() {
    const extra = new MessageChannel();
    extra.port1.onmessage = (event) => host.strays.push(event.data);
    return extra.port2;
  },
  request(method, params) {
    if (host.port === undefined) return Promise.resolve({ failed: host.failure ?? "closed" });
    const id = host.next++;
    const message = { jsonrpc: "2.0", id, method, params };
    host.session.sent.push(message);
    return new Promise((resolve) => {
      host.waiting.set(id, resolve);
      host.port.postMessage(message);
    });
  },
  notify(method, params) {
    const message = { jsonrpc: "2.0", method, params };
    host.session?.sent.push(message);
    host.port?.postMessage(message);
  },
  receive(message) {
    if (host.port === undefined) return;
    host.messages.push(message);
    const size = message.params?.size ?? message.result?.size;
    if (size !== undefined && host.frame !== undefined) {
      const height = size.height !== undefined ? size.height * config.width / size.width : config.width / size.ratio;
      host.frame.style.height = Math.ceil(height) + "px";
    }
    if (message.id !== undefined && host.waiting.has(message.id)) {
      host.waiting.get(message.id)(message);
      host.waiting.delete(message.id);
    }
    const log = document.getElementById("log");
    if (log !== null) log.textContent = JSON.stringify(message) + "\n" + log.textContent.slice(0, 20000);
  },
  // The port closed and the requests that wait answered, as the place's own end.
  shut() {
    clearTimeout(host.timer);
    host.port?.close();
    host.port = undefined;
    for (const resolve of host.waiting.values()) resolve({ failed: host.failure ?? "closed" });
    host.waiting.clear();
  },
  // The widget failed: it did not answer, its init was refused, or it navigated.
  fail(reason) {
    if (host.phase === "failed" || host.phase === "closed") return;
    host.failure = reason;
    host.session.ended = reason;
    host.phase = "failed";
    host.shut();
    host.frame = undefined;
    say("This part of the lesson could not be shown.", "failed");
    host.opened?.({ failed: reason });
    host.opened = undefined;
  },
  // The host closes the widget at once, as for a withdrawn bundle: the port closed, the iframe
  // out of the page, nothing sent to the widget, and a neutral phrase in its place.
  close() {
    host.phase = "closed";
    if (host.session !== undefined) host.session.ended = "closed";
    host.opened?.({ failed: "closed" });
    host.opened = undefined;
    host.shut();
    host.frame = undefined;
    say("This task can no longer be checked. Try it again.", "closed");
  },
  // Another connect and port to the widget's window after the first.
  connectAgain() {
    host.frame?.contentWindow.postMessage({ jsonrpc: "2.0", method: "connect" }, "*", [host.stray()]);
  },
  // A message to the widget's window rather than its port.
  postWindow(message) {
    host.frame?.contentWindow.postMessage(message, "*");
  },
  // A second widget beside the first, which the tests make post connect to the first.
  neighbour() {
    const frame = document.createElement("iframe");
    frame.setAttribute("sandbox", "allow-scripts");
    frame.title = "neighbour";
    frame.src = config.widgets + "/rogue/neighbour.html";
    host.neighbourFrame = frame;
    host.neighbourSaw = [];
    return new Promise((resolve) => {
      frame.addEventListener("load", resolve, { once: true });
      document.getElementById("neighbours").replaceChildren(frame);
    });
  },
  neighbourConnects(params) {
    return new Promise((resolve) => {
      host.neighbourPosted = resolve;
      host.neighbourFrame.contentWindow.postMessage({ go: true, params: { protocol: config.protocol, ...params } }, "*");
    });
  },
};
// The host speaks to a widget over its port alone: what comes to its own window it hears only
// from the neighbour the tests laid, to tell what that frame's port got back.
window.addEventListener("message", (event) => {
  if (host.neighbourFrame === undefined || event.source !== host.neighbourFrame.contentWindow) return;
  if (event.data?.neighbour === "posted") host.neighbourPosted?.();
  else host.neighbourSaw.push(event.data);
});
window.host = host;
const form = document.getElementById("form");
if (form !== null) {
  const select = document.getElementById("scene");
  for (const { name } of config.scenes) select.append(new Option(name, name));
  const open = () => {
    const chosen = config.scenes.find((s) => s.name === select.value);
    const theme = form.theme.value;
    document.documentElement.dataset.theme = theme;
    host.open({
      scene: chosen.scene,
      mode: form.mode.value,
      seed: "0",
      language: form.language.value,
      theme,
      reduced_motion: form.reduced.checked,
    });
  };
  form.addEventListener("change", open);
  open();
}
`;

const style = `
:root { color-scheme: light; background: #eef0ea; color: #1b2320; font-family: system-ui, sans-serif; }
:root[data-theme="dark"] { color-scheme: dark; background: #101412; color: #e7ece9; }
body { margin: 16px; }
form { display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 12px; }
#widget { position: relative; }
iframe { display: block; border: 0; }
#neighbours iframe { width: 1px; height: 1px; }
.skeleton { position: absolute; inset: 0; border-radius: 8px; background: linear-gradient(90deg, #dfe3da, #eef0ea, #dfe3da); }
:root[data-theme="dark"] .skeleton { background: linear-gradient(90deg, #1b221e, #26302b, #1b221e); }
.note { margin: 0; padding: 24px; border-radius: 8px; background: #dfe3da; }
:root[data-theme="dark"] .note { background: #1b221e; }
#log { font: 12px ui-monospace, monospace; white-space: pre-wrap; max-height: 240px; overflow: auto; }
`;

/**
 * The CSP of the host's page: its own script and look alone, by their digests, and an iframe from
 * the widgets' origin alone — the page's own for a person, who gets both from one server.
 */
export function hostPolicy(widgets: string): string {
  return [
    "default-src 'none'",
    `script-src ${digest(script)}`,
    `style-src ${digest(style)}`,
    `frame-src ${widgets === "" ? "'self'" : widgets}`,
    "base-uri 'none'",
    "form-action 'none'",
  ].join("; ");
}

/** The host's page: a form to open a scene where `form` is true, and the widget's place. */
export function hostPage(options: {
  readonly kind: string;
  readonly widgets: string;
  readonly scenes: readonly Scene[];
  readonly form: boolean;
  readonly width?: number;
}): string {
  const config = JSON.stringify({
    kind: options.kind,
    widgets: options.widgets,
    protocol: protocolVersion,
    width: options.width ?? 640,
    readyWithin: READY_WITHIN,
    scenes: options.form ? options.scenes : [],
  }).replace(/</g, "\\u003c");
  const form = options.form
    ? `<form id="form">
<label>Scene <select id="scene" name="scene"></select></label>
<label>Theme <select name="theme"><option>light</option><option>dark</option></select></label>
<label>Language <select name="language"><option>ru</option><option>en</option></select></label>
<label>Mode <select name="mode"><option value="child">child</option><option value="grown_up">grown-up</option></select></label>
<label><input type="checkbox" name="reduced"> Reduced motion</label>
</form>`
    : "";
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>The test host of ${options.kind}</title>
<style>${style}</style>
</head>
<body>
${form}
<div id="widget" data-phase="empty"></div>
<div id="neighbours"></div>
<pre id="log"></pre>
<script id="config" type="application/json">${config}</script>
<script>${script}</script>
</body>
</html>
`;
}

const html = { "content-type": "text/html; charset=utf-8" };

/**
 * What one of the origins answers for a path: the host's page under its CSP, the kind's bundle and
 * the misbehaving widgets of the tests under theirs at the widgets' origin, or nothing.
 */
export function answer(origin: string, path: string, page: string, built: Bundle): Answer {
  if (origin === HOST && path === "/") {
    return {
      status: 200,
      headers: { ...html, "content-security-policy": hostPolicy(WIDGETS) },
      body: page,
    };
  }
  if (origin === WIDGETS && path === `/${built.kind}.html`) {
    return {
      status: 200,
      headers: { ...html, "content-security-policy": policy(built) },
      body: built.html,
    };
  }
  const rogue = origin === WIDGETS ? rogues.get(path) : undefined;
  if (rogue !== undefined) {
    return {
      status: 200,
      headers: {
        ...html,
        "content-security-policy": `default-src 'none'; script-src ${digest(rogue.script)}`,
      },
      body: rogue.html,
    };
  }
  return { status: 404, headers: { "content-type": "text/plain" }, body: "" };
}

/**
 * A Playwright context's routes: each request an answer gives is answered, after the delay it
 * names, and every other one is refused, so that nothing reaches the network. Each URL requested,
 * answered or not, is kept in `requested`.
 */
export async function routeOrigins(
  context: import("playwright").BrowserContext,
  answers: (origin: string, path: string) => Answer | undefined,
  options: { readonly requested?: string[]; readonly delay?: (path: string) => number } = {},
): Promise<void> {
  await context.route("**/*", async (request) => {
    const url = new URL(request.request().url());
    options.requested?.push(url.href);
    const given = answers(url.origin, url.pathname);
    if (given === undefined) return request.abort();
    const wait = options.delay?.(url.pathname) ?? 0;
    if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
    return request.fulfill({
      status: given.status,
      headers: { ...given.headers },
      body: given.body,
    });
  });
}

/** The routes of the host's page and the widgets' origin. */
export function route(
  context: import("playwright").BrowserContext,
  page: string,
  built: Bundle,
  options: { readonly requested?: string[]; readonly delay?: (path: string) => number } = {},
): Promise<void> {
  return routeOrigins(
    context,
    (origin, path) =>
      origin === HOST || origin === WIDGETS ? answer(origin, path, page, built) : undefined,
    options,
  );
}

/** A message as the host keeps it. */
export interface Kept {
  readonly jsonrpc?: string;
  readonly method?: string;
  readonly id?: number | string | null;
  readonly params?: { readonly moving?: boolean } & Record<string, unknown>;
  readonly result?: Record<string, unknown>;
  readonly error?: { readonly code: number; readonly message: string; readonly data?: unknown };
}

/** One opening of a widget: the document, what the host sent and what it received. */
export interface Session {
  readonly document: string;
  /** Why the host gave the widget up — failed or closed —, absent while it keeps it. */
  readonly ended?: string;
  readonly sent: readonly Kept[];
  readonly received: readonly Kept[];
}

/** What a function Playwright runs in the host's page reaches there: no type of the DOM stands in this program. */
export interface Page {
  readonly host: {
    readonly sessions: Session[];
    readonly messages: readonly Kept[];
    readonly strays: readonly unknown[];
    readonly neighbourSaw: readonly unknown[];
    readonly phase: "empty" | "loading" | "ready" | "failed" | "closed";
    readonly failure?: string;
    open(params: unknown, options?: OpenOptions): Promise<Kept & { readonly failed?: string }>;
    request(method: string, params: unknown): Promise<Kept & { readonly failed?: string }>;
    notify(method: string, params: unknown): void;
    close(): void;
    connectAgain(): void;
    postWindow(message: unknown): void;
    neighbour(): Promise<void>;
  };
  readonly document: {
    readonly documentElement: { readonly dataset: Record<string, string> };
    querySelector(selector: string): unknown;
  };
}

/** How the host opens a widget, beyond its init. */
export interface OpenOptions {
  /** The widget's document at the widgets' origin, the kind's bundle by default. */
  readonly document?: string;
  /** Two ports in connect, the second one the widget must leave. */
  readonly ports?: 1 | 2;
  /** The neighbour posts connect to the widget, with a port of its own, before the host does. */
  readonly neighbour?: boolean;
  /** How long the host waits for ready, in milliseconds. */
  readonly readyWithin?: number;
}
