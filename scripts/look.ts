// The author's page of a kind: a host that opens the kind's bundle in a sandboxed iframe with a
// scene, a theme, a language and a mode, and shows what the widget sends. It plays the platform's
// host as the protocol has it — the iframe's sandbox without allow-same-origin, the bundle under a
// CSP that lets it alone run, connect posted once at the load of its document with one port — and
// serves three uses:
//
//   node scripts/look.ts serve [port]        the page for a person, at http://localhost:<port>/
//   node scripts/look.ts shots <folder> [vector…]
//                                            screenshots of the kind cells on its scene vectors
//
// From the repository's root; just author and just look run them. For Playwright the page and the
// bundle are answered by routes at two origins of their own, with no server and no network; for a
// person, by a server on the loopback interface. The page's script drives the widget through the
// object `host` of its window, which the drawing's tests in the engines use too.

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";
import { protocolVersion } from "../protocol/messages.ts";
import { type Bundle, bundle, policy } from "./bundle.ts";

const root = fileURLToPath(new URL("../", import.meta.url));

/** The origin of the host's page, which Playwright's routes answer. */
export const HOST = "http://host.localhost";

/** The origin of the widgets, another than the host's, as the platform's widgets have a domain of their own. */
export const WIDGETS = "http://widgets.localhost";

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

// The page's script: plain JavaScript in the host's page, which no build touches. `host.open`
// lays a new iframe and sends init once connect is posted; every message the widget sends is
// kept, and the widget's size sets the iframe's height.
const script = String.raw`
const config = JSON.parse(document.getElementById("config").textContent);
const host = {
  messages: [],
  frame: undefined,
  port: undefined,
  next: 1,
  waiting: new Map(),
  open(params) {
    host.messages = [];
    host.port?.close();
    const box = document.getElementById("widget");
    const frame = document.createElement("iframe");
    frame.setAttribute("sandbox", "allow-scripts");
    frame.title = "widget";
    frame.style.width = config.width + "px";
    frame.style.height = "480px";
    frame.src = config.widgets + "/" + config.kind + ".html";
    box.replaceChildren(frame);
    host.frame = frame;
    return new Promise((resolve) => {
      frame.addEventListener("load", () => {
        const channel = new MessageChannel();
        host.port = channel.port1;
        channel.port1.onmessage = (event) => host.receive(event.data);
        frame.contentWindow.postMessage({ jsonrpc: "2.0", method: "connect" }, "*", [channel.port2]);
        resolve(host.request("init", { protocol: config.protocol, ...params }));
      }, { once: true });
    });
  },
  request(method, params) {
    const id = host.next++;
    return new Promise((resolve) => {
      host.waiting.set(id, resolve);
      host.port.postMessage({ jsonrpc: "2.0", id, method, params });
    });
  },
  notify(method, params) {
    host.port.postMessage({ jsonrpc: "2.0", method, params });
  },
  receive(message) {
    host.messages.push(message);
    const size = message.params?.size ?? message.result?.size;
    if (size !== undefined) {
      const height = size.height !== undefined ? size.height * config.width / size.width : config.width / size.ratio;
      host.frame.style.height = Math.ceil(height) + "px";
    }
    if (message.id !== undefined && host.waiting.has(message.id)) {
      host.waiting.get(message.id)(message);
      host.waiting.delete(message.id);
    }
    const log = document.getElementById("log");
    if (log !== null) {
      log.textContent = JSON.stringify(message) + "\n" + log.textContent.slice(0, 20000);
    }
  },
};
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
<title>The author's page of ${options.kind}</title>
<style>
:root { color-scheme: light; background: #eef0ea; color: #1b2320; font-family: system-ui, sans-serif; }
:root[data-theme="dark"] { color-scheme: dark; background: #101412; color: #e7ece9; }
body { margin: 16px; }
form { display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 12px; }
iframe { display: block; border: 0; }
#log { font: 12px ui-monospace, monospace; white-space: pre-wrap; max-height: 240px; overflow: auto; }
</style>
</head>
<body>
${form}
<div id="widget"></div>
<pre id="log"></pre>
<script id="config" type="application/json">${config}</script>
<script>${script}</script>
</body>
</html>
`;
}

/** What one of the two origins answers for a path: the host's page, the bundle under its CSP, or nothing. */
export function answer(
  origin: string,
  path: string,
  page: string,
  built: Bundle,
): { readonly status: number; readonly headers: Record<string, string>; readonly body: string } {
  if (origin === HOST && path === "/") {
    return { status: 200, headers: { "content-type": "text/html; charset=utf-8" }, body: page };
  }
  if (origin === WIDGETS && path === `/${built.kind}.html`) {
    return {
      status: 200,
      headers: {
        "content-type": "text/html; charset=utf-8",
        "content-security-policy": policy(built),
      },
      body: built.html,
    };
  }
  return { status: 404, headers: { "content-type": "text/plain" }, body: "" };
}

/** A Playwright context's routes for both origins; nothing else is answered. */
export async function route(
  context: import("playwright").BrowserContext,
  page: string,
  built: Bundle,
): Promise<void> {
  await context.route("**/*", (request) => {
    const url = new URL(request.request().url());
    const { status, headers, body } = answer(url.origin, url.pathname, page, built);
    return url.origin === HOST || url.origin === WIDGETS
      ? request.fulfill({ status, headers, body })
      : request.abort();
  });
}

/** What a function Playwright runs in the host's page reaches there: no type of the DOM stands in this program. */
export interface Page {
  readonly host: {
    readonly messages: readonly {
      readonly method?: string;
      readonly id?: number;
      readonly params?: { readonly moving?: boolean } & Record<string, unknown>;
      readonly result?: Record<string, unknown>;
    }[];
    open(params: unknown): Promise<unknown>;
    request(
      method: string,
      params: unknown,
    ): Promise<{ readonly result?: unknown; readonly error?: unknown }>;
    notify(method: string, params: unknown): void;
  };
  readonly document: { readonly documentElement: { readonly dataset: Record<string, string> } };
}

/** Waits until the widget's last parts are laid, not moving. */
export async function settled(tab: import("playwright").Page): Promise<void> {
  await tab.waitForFunction(() => {
    const { host } = globalThis as unknown as Page;
    // The parts the widget last sent: a notification of them, or the ready answer that holds them.
    const parts = host.messages.filter(
      (m) => m.method === "parts" || Array.isArray(m.result?.parts),
    );
    const last = parts.at(-1);
    return last !== undefined && last.params?.moving !== true;
  });
}

async function shots(folder: string, names: readonly string[]): Promise<void> {
  const { chromium, firefox, webkit } = await import("playwright");
  const built = await bundle("cells");
  const scenes = vectorScenes("cells").filter((s) => names.length === 0 || names.includes(s.name));
  const vectors = new Map(
    scenes.map((s) => [
      s.name,
      JSON.parse(readFileSync(join(root, "kinds/cells/vectors", `${s.name}.json`), "utf8")),
    ]),
  );
  mkdirSync(folder, { recursive: true });
  const page = hostPage({ kind: "cells", widgets: WIDGETS, scenes, form: false });
  const written: string[] = [];
  for (const [engine, type] of [
    ["chromium", chromium],
    ["webkit", webkit],
    ["firefox", firefox],
  ] as const) {
    const browser = await type.launch();
    try {
      for (const theme of ["light", "dark"] as const) {
        const context = await browser.newContext({
          viewport: { width: 700, height: 900 },
          colorScheme: theme,
        });
        await route(context, page, built);
        const tab = await context.newPage();
        await tab.goto(`${HOST}/`);
        for (const { name, scene } of scenes) {
          // The scene as given, and where its first sequence ends, resumed at its version.
          const steps = (vectors.get(name).sequences?.[0] ?? []).filter(
            (s: { state?: unknown }) => s.state !== undefined,
          );
          const ends =
            steps.length === 0
              ? []
              : [{ suffix: "+end", resume: { state: steps.at(-1).state, version: steps.length } }];
          for (const { suffix, resume } of [{ suffix: "", resume: undefined }, ...ends]) {
            await tab.evaluate(
              async ({ scene, theme, resume }) => {
                const page = globalThis as unknown as Page;
                page.document.documentElement.dataset.theme = theme;
                await page.host.open({
                  scene,
                  mode: "child",
                  seed: "0",
                  language: "ru",
                  theme,
                  reduced_motion: true,
                  ...(resume === undefined ? {} : { resume }),
                });
              },
              { scene, theme, resume },
            );
            await settled(tab);
            const file = join(folder, `${name}${suffix}-${engine}-${theme}.png`);
            await tab.locator("iframe").screenshot({ path: file });
            written.push(file);
          }
        }
        await context.close();
      }
    } finally {
      await browser.close();
    }
  }
  writeFileSync(
    join(folder, "index.md"),
    [
      "# Screenshots of the drawing of cells",
      "",
      "Each scene vector of `kinds/cells/vectors/` that the kind takes, as given and, with `+end`, where its first sequence ends; in Chromium, WebKit and Firefox, light and dark, the interface in Russian.",
      "Taken again by `just look <folder>`.",
      "",
      ...written.map((file) => `- [${basename(file)}](${basename(file)})`),
      "",
    ].join("\n"),
  );
  console.log(`${written.length} screenshots in ${folder}`);
}

/** Serves the author's page of cells on the loopback interface, at a port, 0 for any free one. */
export async function serve(port: number): Promise<import("node:http").Server> {
  const built = await bundle("cells");
  const page = hostPage({ kind: "cells", widgets: "", scenes: vectorScenes("cells"), form: true });
  const server = createServer((request, response) => {
    const path = new URL(request.url ?? "/", "http://localhost").pathname;
    // One origin for a person's browser: the sandbox without allow-same-origin makes the widget's
    // origin opaque all the same.
    const { status, headers, body } = answer(path === "/" ? HOST : WIDGETS, path, page, built);
    response.writeHead(status, headers).end(body);
  });
  await new Promise<void>((resolve) => server.listen(port, "127.0.0.1", resolve));
  return server;
}

if (import.meta.main) {
  const [command, ...rest] = process.argv.slice(2);
  if (command === "shots" && rest[0] !== undefined) {
    await shots(rest[0], rest.slice(1));
  } else if (command === "serve") {
    const port = Number(rest[0] ?? "8040");
    await serve(port);
    console.log(`The author's page of cells: http://localhost:${port}/ — Ctrl+C stops it.`);
  } else {
    throw new Error("usage: node scripts/look.ts serve [port] | shots <folder> [vector…]");
  }
}
