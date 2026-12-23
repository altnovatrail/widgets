// The walkers of the flat panel of cells in the engines, run by Playwright's clock. The walk of an
// option's strip, on the fork of the lesson of paths of grade 2: the way drawn as far as the figure
// has come, the cell that stops it ringed at the end alone, and the figure's part reported where it
// lands. The glide to the next cell at ▶ and at a step, and none with reduced motion.
import { afterAll, beforeAll, expect, test } from "vitest";
import { messages, parts, quiet, type TestHost, widgetFrame } from "../../template/harness.ts";
import type { Page } from "../../template/host.ts";
import {
  bundleInEngines,
  click,
  openPaused,
  POLL,
  stateAt,
  stood,
  type Tab,
} from "../play.engines.ts";
import { WALK_MS } from "./flatFigure.ts";
import { named } from "./play.engines.ts";

const slow = { timeout: 90_000 };
const fork = named("paths-2-fork.json").scene;

bundleInEngines("cells", (on) => {
  let clocked: TestHost;
  let page: Tab;

  // The clock once installed stays for the page's life, so its browser is its own.
  beforeAll(async () => {
    clocked = await on.launch();
    page = clocked.tab;
    await page.clock.install({ time: 1_000_000 });
  }, 60_000);

  afterAll(async () => {
    await clocked?.browser.close();
  });

  test(
    "walks an option's strip a cell at a time, the way drawn as far as the figure has come and the cell that stops it ringed at the end",
    slow,
    async () => {
      await openPaused(page, fork);
      const frame = await widgetFrame(page);
      const count = (selector: string) => frame.locator(selector).count();
      const band = async () =>
        (await count("path.flat-way")) === 0
          ? ""
          : ((await frame.locator("path.flat-way").getAttribute("d")) ?? "");
      const asked = page.evaluate(
        (params) => (globalThis as unknown as Page).host.request("call", params),
        { handle: "walk_option", arguments: { option: "b" }, version: 0, batch: 1 },
      );
      await stateAt(page, 1, "the walk", POLL);
      await asked;
      const landing = (await parts(page)).get("figure");
      await page.clock.runFor(WALK_MS.cell * 1.5);
      const early = await band();
      expect(await count("rect.flat-stop")).toBe(0);
      await page.clock.runFor(WALK_MS.cell * 2);
      expect((await band()).length).toBeGreaterThan(early.length);
      expect(await count("rect.flat-stop")).toBe(0);
      await page.clock.runFor(WALK_MS.cell * 3);
      await stood(page);
      expect(await count("rect.flat-stop")).toBe(1);
      expect((await parts(page)).get("figure")).toEqual(landing);
      expect((await messages(page)).filter((m) => m.method === "state")).toHaveLength(1);
    },
  );

  const figure = async (tab: Tab) =>
    (await widgetFrame(tab)).locator("g.flat-figure").getAttribute("transform");

  test.each([
    ["▶ plays an arrow", "paths-key-strip", "strip-play", "A2"],
    ["the piece makes a step", "paths-key", "A2", "A2"],
  ])(
    "glides the walker to the next cell as %s, its part there from the start",
    slow,
    async (_, file, part, cell) => {
      const { scene } = named(`${file}.json`);
      await openPaused(page, scene);
      const from = await figure(page);
      const boxes = await parts(page);
      const size = boxes.get("figure") as { x: number; y: number };
      await click(page, boxes.get(part));
      await stateAt(page, 1, "the step", POLL);
      const landing = (await parts(page)).get("figure") as typeof size;
      const centre = boxes.get(cell) as { x: number; width: number };
      expect(landing.x).toBeGreaterThanOrEqual(centre.x);
      expect(landing.x).toBeLessThan(centre.x + centre.width);
      await page.clock.runFor(WALK_MS.cell / 2);
      const half = await figure(page);
      expect(half).not.toBe(from);
      await page.clock.runFor(WALK_MS.cell);
      await stood(page);
      const at = await figure(page);
      expect(at).not.toBe(half);
      await page.clock.runFor(WALK_MS.cell);
      expect(await figure(page)).toBe(at);
      expect((await parts(page)).get("figure")).toEqual(landing);
    },
  );

  test("lays the walker at once on its next cell with reduced motion", slow, async () => {
    const { tab } = on;
    await on.open(named("paths-key-strip.json").scene);
    const from = await figure(tab);
    await click(tab, (await on.parts()).get("strip-play"));
    await on.stateAt(1);
    const at = await figure(tab);
    expect(at).not.toBe(from);
    await quiet(tab);
    expect(await figure(tab)).toBe(at);
  });
});
