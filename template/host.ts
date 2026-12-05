// The test host: the platform's host as the widget protocol has it, played in a page for the
// conformance tests in the engines and for a kind's author. The host's page and the widgets are
// two origins of their own: the iframe is sandboxed without allow-same-origin, its src and
// sandbox set before it goes into the page; the widget's document runs under a CSP that lets its
// one script and look alone run; connect is posted once, with one port, at the load of the
// widget's own document, and any later load of the iframe is the widget gone; the page's own CSP
// lets an iframe load from the widgets' origin alone, so that a widget that navigates out
// carries nothing away in a URL; until ready the place is a skeleton, and a widget that does not
// answer in time is failed, as is one that sends what the protocol refuses: each message is read
// as it comes, by the shell's own reader of the schemas in a second script of the page, built
// from template/page.ts. For Playwright both origins are answered by routes, with no server and no
// network, and every other request is refused; a person gets the same page from scripts/look.ts.

import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";
import { type Bundle, policy, scriptOf } from "../scripts/bundle.ts";
import { protocolVersion } from "../shell/messages.ts";
import type { Kept, Session } from "./conform.ts";
import { type Answer, HOST, routeOrigins, WIDGETS } from "./origins.ts";
import { NEIGHBOUR, type Rogue, rogues } from "./rogues.ts";

export type { Kept, Session } from "./conform.ts";

export { type Answer, HOST, OUTSIDE, routeOrigins, WIDGETS } from "./origins.ts";

const root = fileURLToPath(new URL("../", import.meta.url));

/**
 * How long the host waits for ready, from the moment it lays the iframe, before it takes the widget
 * for failed: at least five seconds, as the protocol has it.
 */
export const READY_WITHIN = 10_000;

/** The least time for ready the protocol lets a host give, in milliseconds. */
export const READY_AT_LEAST = 5_000;

// The page's second script, the reading of the widget's messages, built once for every page.
// Its text, inline in the page, must not end its element early, as a bundle's script must not.
const reading = await scriptOf(fileURLToPath(new URL("./page.ts", import.meta.url)), root);
if (/<\/script|<!--/i.test(reading))
  throw new Error("the reading of the host's page would end its element");

/** A scene to open, by its name. */
export interface Scene {
  readonly name: string;
  readonly scene: unknown;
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

/**
 * The scene of a kind's first scene vector with a start whose sequences play a move to a state, its
 * vector of cases, `cases.json`, first where it has one, or
 * of its first with a start where none does, which the scenarios and spec's widget cases open, so
 * that a learner's taps there make moves; it throws where the kind has none, rather than open the
 * widget on no scene.
 */
export function firstScene(kind: string, repository: string = root): unknown {
  const cases = "cases.json";
  const folder = join(repository, "kinds", kind, "vectors");
  // A kind's vector of its cases, where it has one, comes first: the vectors of its tasks are named
  // by the tasks, and one named before it would take its place unseen.
  const vectors = readdirSync(folder)
    .filter((file) => file.endsWith(".json"))
    .sort((a, b) => Number(b === cases) - Number(a === cases) || (a < b ? -1 : a > b ? 1 : 0))
    .map(
      (file) =>
        JSON.parse(readFileSync(join(folder, file), "utf8")) as {
          scene: unknown;
          start?: unknown;
          sequences?: readonly (readonly { state?: unknown }[])[];
        },
    )
    .filter((vector) => vector.start !== undefined);
  const moves = (vector: (typeof vectors)[number]) =>
    (vector.sequences ?? []).some((sequence) => sequence.some((step) => step.state !== undefined));
  const first = vectors.find(moves) ?? vectors[0];
  if (first === undefined) {
    throw new Error(`the kind ${kind} has no scene vector with a start in kinds/${kind}/vectors/`);
  }
  return first.scene;
}

/** The CSP source of a text by its SHA-256 digest. */
export const digest = (text: string): string =>
  `'sha256-${createHash("sha256").update(text).digest("base64")}'`;

// The page's script: plain JavaScript in the host's page, which no build touches, so that the page
// is the host a test drives and nothing between them. The object `host` of its window is what the
// tests drive: open lays a new iframe, each message the widget sends is read as it comes and kept,
// with what the host sent in each opening, and the widget's size sets the iframe's height. The
// reading, `conformance` of the page's second script, is the one the tests run after.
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
  reading: undefined,
  next: 1,
  waiting: new Map(),
  timer: undefined,
  width: config.width,
  // Lays a new iframe of a document at the widgets' origin, as wide as asked, the place a
  // skeleton, and resolves at the first load of its own document.
  lay(name, width = config.width) {
    host.opened?.({ failed: "replaced" });
    host.opened = undefined;
    host.shut();
    const session = { document: name ?? config.kind + ".html", sent: [], received: [] };
    host.sessions.push(session);
    host.session = session;
    host.messages = session.received;
    host.reading = window.conformance();
    host.strays = [];
    host.failure = undefined;
    const frame = document.createElement("iframe");
    frame.setAttribute("sandbox", "allow-scripts");
    frame.title = "widget";
    host.width = width;
    frame.style.width = width + "px";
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
      let loads = 0;
      frame.addEventListener("load", () => {
        loads += 1;
        if (frame !== host.frame) return;
        if (loads === 1) resolve(frame);
        else host.fail("navigated");
      });
    });
  },
  // Lays a new iframe and sends init once connect is posted at its first load. Resolves with the
  // answer to init, or with the reason the widget failed before one came. The time for ready runs
  // from the moment the iframe goes into the page, even where the widget took the port.
  open(params, options = {}) {
    const laid = host.lay(options.document, options.width);
    return new Promise((resolve) => {
      host.opened = resolve;
      host.timer = setTimeout(() => host.fail("silent"), options.readyWithin ?? config.readyWithin);
      laid.then((frame) => host.connect(frame, params));
    });
  },
  async connect(frame, params) {
    const channel = new MessageChannel();
    host.port = channel.port1;
    channel.port1.onmessage = (event) => host.receive(event.data);
    frame.contentWindow.postMessage({ jsonrpc: "2.0", method: "connect" }, "*", [channel.port2]);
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
  // Plays a case of the widget's side of spec's conformance tests in the host's place: the kind's
  // bundle laid as open lays it, then each step posted as it is written, the kind's scene put into
  // the params where the step says so — from this page, or from the neighbour the tests laid —, to
  // the widget's window with the ports of new channels, or over the first port of the latest
  // connect of the same sender. The widget's port is the first port of this page's first connect:
  // what comes over it is read and kept as any opening's, and over any other port kept apart.
  async play(steps, scene) {
    const frame = await host.lay();
    let latest;
    for (const step of steps) {
      const message = step.scene === true ? { ...step.message, params: { ...step.message.params, scene } } : step.message;
      if (step.from === "neighbour") {
        await new Promise((resolve) => {
          host.neighbourPosted = resolve;
          host.neighbourFrame.contentWindow.postMessage({ step: { ...step, message } }, "*");
        });
      } else if (step.over === "window") {
        const channels = Array.from({ length: step.ports ?? 0 }, () => new MessageChannel());
        channels.forEach((channel, index) => {
          if (index === 0 && host.port === undefined) {
            host.port = channel.port1;
            channel.port1.onmessage = (event) => host.receive(event.data);
          } else {
            channel.port1.onmessage = (event) => host.strays.push(event.data);
          }
        });
        if (channels.length > 0) latest = channels[0].port1;
        frame.contentWindow.postMessage(message, "*", channels.map((channel) => channel.port2));
      } else {
        if (latest !== undefined && latest === host.port) {
          host.session.sent.push(message);
          host.reading.sent(message);
        }
        latest?.postMessage(message);
      }
    }
  },
  request(method, params) {
    if (host.port === undefined) return Promise.resolve({ failed: host.failure ?? "closed" });
    const id = host.next++;
    const message = { jsonrpc: "2.0", id, method, params };
    host.session.sent.push(message);
    host.reading.sent(message);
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
  // Each message is read as it comes, against the schemas and the order of the protocol, and one
  // that fails them fails the widget before the host takes anything of it.
  receive(message) {
    if (host.port === undefined) return;
    host.messages.push(message);
    const broken = host.reading.received(message).find((problem) => problem.fails);
    if (broken !== undefined) {
      host.fail("broken");
      return;
    }
    // A widget that cannot go on says so, and the host shows its place as failed.
    if (message.method === "failed") {
      host.fail("failed");
      return;
    }
    const size = message.params?.size ?? message.result?.size;
    if (size !== undefined && host.frame !== undefined) {
      const height = size.height !== undefined ? size.height * host.width / size.width : host.width / size.ratio;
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
  // The widget failed: it did not answer, its init was refused, it sent what the protocol
  // refuses, or it navigated.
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
  // A second frame beside the widget, which posts to it the steps of a case marked the neighbour's.
  neighbour() {
    const frame = document.createElement("iframe");
    frame.setAttribute("sandbox", "allow-scripts");
    frame.title = "neighbour";
    frame.src = config.widgets + config.neighbour;
    host.neighbourFrame = frame;
    host.neighbourSaw = [];
    return new Promise((resolve) => {
      frame.addEventListener("load", resolve, { once: true });
      document.getElementById("neighbours").replaceChildren(frame);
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
    }, { width: Number(form.width.value) });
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
    `script-src ${digest(reading)} ${digest(script)}`,
    `style-src ${digest(style)}`,
    `frame-src ${widgets === "" ? "'self'" : widgets}`,
    "base-uri 'none'",
    "form-action 'none'",
  ].join("; ");
}

/** The iframe's width in CSS pixels where the page is given none. */
export const PAGE_WIDTH = 640;

/** A phone's width in portrait, in CSS pixels, at which a person or a test may open a widget. */
export const PHONE_WIDTH = 390;

/** The host's page: a form to open a scene where `form` is true, and the widget's place. */
export function hostPage(options: {
  readonly kind: string;
  readonly widgets: string;
  readonly scenes: readonly Scene[];
  readonly form: boolean;
  readonly width?: number;
}): string {
  const width = options.width ?? PAGE_WIDTH;
  const widths = [...new Set([width, PHONE_WIDTH])]
    .map((w) => `<option value="${w}">${w} px${w === PHONE_WIDTH ? ", a phone" : ""}</option>`)
    .join("");
  const config = JSON.stringify({
    kind: options.kind,
    widgets: options.widgets,
    protocol: protocolVersion,
    width,
    readyWithin: READY_WITHIN,
    neighbour: NEIGHBOUR,
    scenes: options.form ? options.scenes : [],
  }).replace(/</g, "\\u003c");
  const form = options.form
    ? `<form id="form">
<label>Scene <select id="scene" name="scene"></select></label>
<label>Theme <select name="theme"><option>light</option><option>dark</option></select></label>
<label>Language <select name="language"><option>ru</option><option>en</option></select></label>
<label>Mode <select name="mode"><option value="child">child</option><option value="grown_up">grown-up</option></select></label>
<label>Width <select name="width">${widths}</select></label>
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
<script>${reading}</script>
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
        "content-security-policy": roguePolicy(rogue),
      },
      body: rogue.html,
    };
  }
  return { status: 404, headers: { "content-type": "text/plain" }, body: "" };
}

/** The CSP of a misbehaving widget: its one script alone runs, and nothing loads, as a bundle's. */
export function roguePolicy(rogue: Rogue): string {
  return [
    "default-src 'none'",
    `script-src ${digest(rogue.script)}`,
    "base-uri 'none'",
    "form-action 'none'",
  ].join("; ");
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

/** What a function Playwright runs in the host's page reaches there: no type of the DOM stands in this program. */
export interface Page {
  readonly host: {
    readonly sessions: Session[];
    readonly messages: readonly Kept[];
    readonly strays: readonly unknown[];
    readonly neighbourSaw: readonly unknown[];
    readonly phase: "empty" | "loading" | "ready" | "failed" | "closed";
    readonly failure?: string;
    /** The widget's iframe, while the host keeps it. */
    readonly frame?: {
      addEventListener(type: "load", listener: () => void, options?: { once: boolean }): void;
    };
    /** The widget's port, once connect is posted and while the host keeps it. */
    readonly port?: unknown;
    open(params: unknown, options?: OpenOptions): Promise<Kept & { readonly failed?: string }>;
    request(method: string, params: unknown): Promise<Kept & { readonly failed?: string }>;
    notify(method: string, params: unknown): void;
    close(): void;
    play(steps: readonly Step[], scene: unknown): Promise<void>;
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
  /** How long the host waits for ready, in milliseconds: at least `READY_AT_LEAST`. */
  readonly readyWithin?: number;
  /** The iframe's width in CSS pixels, the page's by default. */
  readonly width?: number;
}

/** A step of a case of the widget's side of spec's conformance tests, as its schema has it. */
export interface Step {
  readonly over: "window" | "port";
  readonly from: "parent" | "neighbour";
  readonly ports?: number;
  readonly scene?: boolean;
  readonly message: unknown;
}
