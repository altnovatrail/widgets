// The author's page of a kind: the test host of template/, with a form, for a person — a kind's
// bundle opened in its sandboxed iframe with a scene, a theme, a language, a mode and a width, and
// what the widget sends shown below it — and screenshots of a kind on its scene vectors:
//
//   node scripts/look.ts serve [port] [kind]  the page for a person, at http://localhost:<port>/,
//                                             and the page that measures a card's characters at
//                                             /type
//   node scripts/look.ts shots <folder> [--phone] [--kind=<kind>] [vector…]
//                                             screenshots of a kind, cells where none is named,
//                                             on its scene vectors, the iframe at a phone's width
//                                             with --phone
//
// From the repository's root; just author and just look run them. For the screenshots Playwright
// answers the two origins by routes, with no server and no network; a person gets the page and the
// bundle from a server on the loopback interface, at one origin.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { ENGINES, quiet, settled, widgetFrame } from "../template/harness.ts";
import {
  answer,
  HOST,
  hostPage,
  hostPolicy,
  type Page,
  PHONE_WIDTH,
  route,
  vectorScenes,
  WIDGETS,
} from "../template/host.ts";
import { type Bundle, bundle, kinds } from "./bundle.ts";
import {
  CAMERA_MOMENTS,
  ending,
  FOLD_MOMENTS,
  gallery,
  lookWords,
  MOVING,
  type Moment,
  shotFile,
  TURN,
  VIEWS,
  wanted,
} from "./look-gallery.ts";
import { FRAME_MS } from "./prototype-difference.ts";
import { typePage } from "./type-page.ts";

const root = fileURLToPath(new URL("../", import.meta.url));

type Engine = (typeof ENGINES)[number];
type Theme = "light" | "dark";

// What a function Playwright runs in the widget's document reaches there: no type of the DOM
// stands in this program.
type Widget = {
  document: { querySelector(selector: string): { click(): void } };
  requestAnimationFrame(callback: () => void): number;
  began?: number;
};

async function shots(
  kind: string,
  folder: string,
  names: readonly string[],
  width?: number,
): Promise<void> {
  const playwright = await import("playwright");
  const built = await bundle(kind);
  const scenes = vectorScenes(kind).filter((s) => wanted(names, s.name));
  const vectors = new Map(
    scenes.map((s) => [
      s.name,
      JSON.parse(readFileSync(join(root, "kinds", kind, "vectors", `${s.name}.json`), "utf8")),
    ]),
  );
  mkdirSync(folder, { recursive: true });
  const page = hostPage({ kind, widgets: WIDGETS, scenes, form: false, width });
  const written: string[] = [];
  for (const engine of ENGINES) {
    const browser = await playwright[engine].launch();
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
          const end = ending(vectors.get(name));
          const moments = [
            { moment: "", resume: undefined },
            ...(end === undefined ? [] : [{ moment: "end", resume: end }]),
          ];
          for (const { moment, resume } of moments) {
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
            // From both places of the canvas's eye, and turned off the place above by a drag begun
            // off the sheet, at its lower left corner, as the learner turns it; the switch moves
            // the eye at once with reduced motion.
            const frame = tab.frameLocator("#widget iframe");
            const seen = async () =>
              (await frame.locator("canvas").getAttribute("data-view")) ?? "";
            // Acts on the widget and waits until the parts it sends again stand.
            const acted = async (act: () => Promise<void>) => {
              const count = await tab.evaluate(
                () => (globalThis as unknown as Page).host.messages.length,
              );
              await act();
              await tab.waitForFunction(
                (n) => (globalThis as unknown as Page).host.messages.length > n,
                count,
              );
              await settled(tab);
            };
            const toggle = () => frame.locator("button.view").click();
            // A drawing with no eye, the switch nowhere, is shot once as it lies.
            if ((await frame.locator("button.view").count()) === 0) {
              const file = shotFile({ vector: name, moment, view: "", engine, theme });
              await tab.locator("#widget iframe").screenshot({ path: join(folder, file) });
              written.push(file);
              continue;
            }
            for (const step of ["place", "switch", "drag"] as const) {
              if (step === "switch") await acted(toggle);
              if (step === "drag") {
                // A large sheet's eye stands above first, and on the table after the switch.
                if ((await seen()) !== "above") await acted(toggle);
                await acted(async () => {
                  const canvas = await frame.locator("canvas").boundingBox();
                  if (canvas === null) throw new Error("the widget shows no canvas");
                  const [x, y] = TURN.from(canvas);
                  await tab.mouse.move(x, y);
                  await tab.mouse.down();
                  await tab.mouse.move(x + TURN.by[0], y + TURN.by[1], { steps: 8 });
                  await tab.mouse.up();
                  await tab.mouse.move(0, 0);
                });
                if ((await seen()) !== "turned") {
                  throw new Error(`${name}: the drag off the sheet did not turn the eye`);
                }
              }
              const view = await seen();
              const file = shotFile({ vector: name, moment, view, engine, theme });
              await tab.locator("#widget iframe").screenshot({ path: join(folder, file) });
              written.push(file);
            }
          }
        }
        await context.close();
        if (kind === "cells" && wanted(names, MOVING.vector)) {
          written.push(...(await motion(browser, built, engine, theme, folder, width)));
        }
      }
    } finally {
      await browser.close();
    }
  }
  writeFileSync(join(folder, "index.md"), gallery(written, width !== undefined, kind));
  console.log(`${written.length} screenshots in ${folder}`);
}

// The frames of a fold from each place, and of the eye's move each way, on Playwright's clock: the
// widget opened anew with its motion for each, the motion begun in a frame of the widget's, as a
// key presses a button, and each frame shot in the middle of its time.
async function motion(
  browser: import("playwright").Browser,
  built: Bundle,
  engine: Engine,
  theme: Theme,
  folder: string,
  width: number | undefined,
): Promise<string[]> {
  const context = await browser.newContext({
    viewport: { width: 700, height: 900 },
    colorScheme: theme,
  });
  const scene = vectorScenes("cells").find((s) => s.name === MOVING.vector)?.scene;
  await route(
    context,
    hostPage({ kind: "cells", widgets: WIDGETS, scenes: [], form: false, width }),
    built,
  );
  const tab = await context.newPage();
  await tab.clock.install({ time: 1_000_000 });
  await tab.goto(`${HOST}/`);
  const written: string[] = [];
  const open = async () => {
    await tab.clock.resume();
    await tab.evaluate(
      async ({ scene, theme }) => {
        const page = globalThis as unknown as Page;
        page.document.documentElement.dataset.theme = theme;
        await page.host.open({
          scene,
          mode: "child",
          seed: "0",
          language: "ru",
          theme,
          reduced_motion: false,
        });
      },
      { scene, theme },
    );
    await quiet(tab);
    await tab.clock.pauseAt(await tab.evaluate(() => Date.now() + 1000));
    await tab.clock.runFor(1000);
  };
  const press = async (selector: string): Promise<number> => {
    const frame = await widgetFrame(tab);
    await frame.evaluate((selector) => {
      const page = globalThis as unknown as Widget;
      page.requestAnimationFrame(() => {
        page.began = Date.now();
        page.document.querySelector(selector).click();
      });
    }, selector);
    await tab.clock.runFor(FRAME_MS);
    const began = await frame.evaluate(() => (globalThis as unknown as Widget).began);
    if (began === undefined) throw new Error(`${selector} was not pressed`);
    return began;
  };
  const shoot = async (began: number, moments: readonly Moment[], view: string) => {
    for (const { moment, ms } of moments) {
      const now = await tab.evaluate(() => Date.now());
      await tab.clock.runFor(began + ms + FRAME_MS / 2 - now);
      const file = shotFile({ vector: MOVING.vector, moment, view, engine, theme });
      await tab.locator("#widget iframe").screenshot({ path: join(folder, file) });
      written.push(file);
    }
  };
  // Where the eye stands: its first place goes by the iframe's width.
  const place = async () =>
    (await (await widgetFrame(tab)).locator("canvas").getAttribute("data-view")) ?? "";
  for (const view of VIEWS) {
    await open();
    if ((await place()) !== view) {
      await press("button.view");
      await tab.clock.runFor(1000);
    }
    await shoot(await press(`button.tab-button[data-line="${MOVING.line}"]`), FOLD_MOMENTS, view);
  }
  await open();
  for (const _ of VIEWS) {
    const from = await place();
    await shoot(await press("button.view"), CAMERA_MOMENTS, from);
    await tab.clock.runFor(1000);
  }
  await context.close();
  return written;
}

/** Serves the author's page of a kind on the loopback interface, at a port, 0 for any free one. */
export async function serve(port: number, kind = "cells"): Promise<import("node:http").Server> {
  const built = await bundle(kind);
  const page = hostPage({ kind, widgets: "", scenes: vectorScenes(kind), form: true });
  const server = createServer((request, response) => {
    const path = new URL(request.url ?? "/", "http://localhost").pathname;
    // Beside the kind's page, the page that measures a card's characters, under a policy of its
    // own; the same page a device opens as a file.
    if (path === "/type") {
      const { html, policy } = typePage();
      response
        .writeHead(200, { "content-type": "text/html", "content-security-policy": policy })
        .end(html);
      return;
    }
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
  const words = lookWords(rest);
  if (command === "shots" && words !== undefined && kinds().includes(words.kind)) {
    await shots(words.kind, words.folder, words.names, words.phone ? PHONE_WIDTH : undefined);
  } else if (command === "serve" && kinds().includes(rest[1] ?? "cells")) {
    const kind = rest[1] ?? "cells";
    const server = await serve(Number(rest[0] ?? "8040"), kind);
    const { port } = server.address() as import("node:net").AddressInfo;
    console.log(`The author's page of ${kind}: http://localhost:${port}/ — Ctrl+C stops it.`);
  } else {
    throw new Error(
      "usage: node scripts/look.ts serve [port] [kind] | shots <folder> [--phone] [--kind=<kind>] [vector…]",
    );
  }
}
