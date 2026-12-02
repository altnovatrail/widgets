// The author's page of a kind: the test host of template/, with a form, for a person — a kind's
// bundle opened in its sandboxed iframe with a scene, a theme, a language and a mode, and what the
// widget sends shown below it — and screenshots of the kind cells on its scene vectors:
//
//   node scripts/look.ts serve [port]        the page for a person, at http://localhost:<port>/
//   node scripts/look.ts shots <folder> [vector…]
//                                            screenshots of the kind cells on its scene vectors
//
// From the repository's root; just author and just look run them. For the screenshots Playwright
// answers the two origins by routes, with no server and no network; a person gets the page and the
// bundle from a server on the loopback interface, at one origin.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";
import { settled } from "../template/harness.ts";
import {
  answer,
  HOST,
  hostPage,
  hostPolicy,
  type Page,
  route,
  vectorScenes,
  WIDGETS,
} from "../template/host.ts";
import { bundle } from "./bundle.ts";

const root = fileURLToPath(new URL("../", import.meta.url));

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
            // A scene the canvas draws, from both places of its eye, each named; the switch
            // moves the eye at once with reduced motion.
            const frame = tab.frameLocator("#widget iframe");
            const canvas = (await frame.locator("canvas").count()) > 0;
            for (const turn of canvas ? [false, true] : [false]) {
              if (turn) {
                const count = await tab.evaluate(
                  () => (globalThis as unknown as Page).host.messages.length,
                );
                await frame.locator("button.view").click();
                await tab.waitForFunction(
                  (n) => (globalThis as unknown as Page).host.messages.length > n,
                  count,
                );
                await settled(tab);
              }
              const view = canvas
                ? `-${await frame.locator("canvas").getAttribute("data-view")}`
                : "";
              const file = join(folder, `${name}${suffix}${view}-${engine}-${theme}.png`);
              await tab.locator("#widget iframe").screenshot({ path: file });
              written.push(file);
            }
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
      "Each scene vector of `kinds/cells/vectors/` that the kind takes, as given and, with `+end`, where its first sequence ends; a scene the canvas draws from both places of its eye, `-table` and `-above`; in Chromium, WebKit and Firefox, light and dark, the interface in Russian.",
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
    // One origin for a person's browser, which the page's CSP lets its iframe load from: the
    // sandbox without allow-same-origin makes the widget's origin opaque all the same.
    // The page and the kind's bundle alone: the misbehaving widgets are the tests'.
    const given =
      path === "/" || path === `/${built.kind}.html`
        ? answer(path === "/" ? HOST : WIDGETS, path, page, built)
        : { status: 404, headers: { "content-type": "text/plain" }, body: "" };
    const headers =
      path === "/"
        ? { ...given.headers, "content-security-policy": hostPolicy("") }
        : given.headers;
    response.writeHead(given.status, headers).end(given.body);
  });
  await new Promise<void>((resolve) => server.listen(port, "127.0.0.1", resolve));
  return server;
}

if (import.meta.main) {
  const [command, ...rest] = process.argv.slice(2);
  if (command === "shots" && rest[0] !== undefined) {
    await shots(rest[0], rest.slice(1));
  } else if (command === "serve") {
    const server = await serve(Number(rest[0] ?? "8040"));
    const { port } = server.address() as import("node:net").AddressInfo;
    console.log(`The author's page of cells: http://localhost:${port}/ — Ctrl+C stops it.`);
  } else {
    throw new Error("usage: node scripts/look.ts serve [port] | shots <folder> [vector…]");
  }
}
