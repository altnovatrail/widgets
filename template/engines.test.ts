// The test host in the engines: each kind's bundle opened as the platform's host opens it, and the
// host's own side of the protocol held against widgets that break it. Every message a kind's widget
// sends in every test is held to the protocol's schemas and versions.
import { afterAll, afterEach, beforeAll, describe, expect, test } from "vitest";
import { protocolVersion } from "../protocol/messages.ts";
import { type Bundle, bundle, kinds } from "../scripts/bundle.ts";
import {
  conformance,
  engines,
  launch,
  messages,
  parts,
  quiet,
  type TestHost,
  tap,
} from "./harness.ts";
import { type OpenOptions, OUTSIDE, type Page, vectorScenes } from "./host.ts";
import { INSIDE_TARGET } from "./rogues.ts";

const slow = { timeout: 60_000 };

const cases = kinds().flatMap((kind) =>
  engines().map((engine) => ({ kind, engine, scene: vectorScenes(kind)[0]?.scene })),
);

describe.each(cases)("the test host of $kind in $engine", ({ kind, engine, scene }) => {
  let built: Bundle;
  let host: TestHost;

  beforeAll(async () => {
    built = await bundle(kind);
    host = await launch(engine, built);
  }, 60_000);

  afterAll(async () => {
    await host?.browser.close();
  });

  afterEach(async () => {
    expect(await conformance(host.tab, kind)).toEqual([]);
  });

  const init = {
    scene,
    mode: "grown_up",
    seed: "0",
    language: "en",
    theme: "light",
    reduced_motion: true,
  };

  const open = (params: Record<string, unknown> = {}, options: OpenOptions = {}) =>
    host.tab.evaluate(
      ({ params, options }) => (globalThis as unknown as Page).host.open(params, options),
      { params: { ...init, ...params }, options },
    );

  // The host page runs no code compiled from text, by its CSP: each read is a function of its own.
  const read = (key: "phase" | "strays" | "neighbourSaw"): Promise<unknown> =>
    host.tab.evaluate((k) => (globalThis as unknown as Page).host[k], key);

  const phase = () => read("phase");

  test(
    "sends init at the widget's load and takes ready, the place a skeleton until then",
    slow,
    async () => {
      const ready = await open();
      expect(ready.result).toMatchObject({ protocol: protocolVersion, kind, version: 0 });
      expect(ready.result?.parts).not.toEqual([]);
      expect(await phase()).toBe("ready");
      expect(await host.tab.locator("#widget .skeleton").count()).toBe(0);
      await quiet(host.tab);
    },
  );

  test(
    "is refused by a widget of another protocol version, which names its own",
    slow,
    async () => {
      for (const protocol of ["1.0", "0.999"]) {
        const answer = await open({ protocol });
        expect(answer.error).toMatchObject({ code: -32001, data: { protocol: protocolVersion } });
        expect(await phase()).toBe("failed");
        expect((await messages(host.tab)).filter((m) => m.method !== undefined)).toEqual([]);
      }
    },
  );

  test(
    "gets a new version with each move the learner makes, and the parts at it",
    slow,
    async () => {
      await open();
      await quiet(host.tab);
      const ids = [...(await parts(host.tab)).keys()].slice(0, 8);
      for (const id of ids) {
        await tap(host.tab, (await parts(host.tab)).get(id));
        await quiet(host.tab);
      }
      const states = (await messages(host.tab)).filter((m) => m.method === "state");
      expect(states.length).toBeGreaterThan(0);
      expect(states.map((m) => m.params?.version)).toEqual(states.map((_, i) => i + 1));
      for (const state of states) {
        expect(state.params?.events).toEqual([expect.objectContaining({ by: "learner" })]);
      }
    },
  );

  test(
    "is heard over its own port alone: not a neighbour's connect, a second port or the window",
    slow,
    async () => {
      await host.tab.evaluate(() => (globalThis as unknown as Page).host.neighbour());
      const ready = await open({}, { neighbour: true, ports: 2 });
      expect(ready.result).toMatchObject({ kind, version: 0 });
      await host.tab.evaluate(() => {
        const { host } = globalThis as unknown as Page;
        host.connectAgain();
        host.postWindow({ jsonrpc: "2.0", id: "window", method: "init", params: {} });
        host.notify("settings", { theme: "dark" });
      });
      await quiet(host.tab);
      await host.tab.waitForTimeout(300);
      expect(await read("neighbourSaw")).toEqual([]);
      expect(await read("strays")).toEqual([]);
      expect((await messages(host.tab)).filter((m) => m.id === "window")).toEqual([]);
      expect(await phase()).toBe("ready");
    },
  );

  test(
    "shows the skeleton while a widget loads slowly, and fails one that never answers",
    slow,
    async () => {
      host.delays.set(`/${kind}.html`, 1500);
      try {
        const opening = open();
        await host.tab.waitForTimeout(500);
        expect(await phase()).toBe("loading");
        expect(await host.tab.locator("#widget .skeleton").count()).toBe(1);
        expect((await opening).result).toMatchObject({ kind, version: 0 });
        expect(await host.tab.locator("#widget .skeleton").count()).toBe(0);
      } finally {
        host.delays.clear();
      }
      const silent = await open({}, { document: "rogue/silent.html", readyWithin: 1000 });
      expect(silent).toEqual({ failed: "silent" });
      expect(await phase()).toBe("failed");
      expect(await host.tab.locator("#widget iframe").count()).toBe(0);
    },
  );

  test("takes a widget that navigates within the widgets' domain for gone", slow, async () => {
    const answer = await open({}, { document: "rogue/inside.html" });
    expect(answer).toEqual({ failed: "navigated" });
    expect(host.requested).toContain(INSIDE_TARGET);
    expect(await phase()).toBe("failed");
    expect(
      await host.tab.evaluate(() => (globalThis as unknown as Page).host.request("call", {})),
    ).toEqual({ failed: "navigated" });
  });

  // The page's CSP refuses the navigation before any request leaves: Chromium and WebKit then load
  // an error document in the iframe, which the host takes for the widget gone, and Firefox leaves
  // the widget's document where it was, so that it fails for its silence.
  test("lets no widget navigate outside the widgets' domain", slow, async () => {
    const opening = open({}, { document: "rogue/outside.html", readyWithin: 3000 });
    const answer = await opening;
    expect(host.requested.filter((url) => url.startsWith(OUTSIDE))).toEqual([]);
    expect(["navigated", "silent"]).toContain(answer.failed);
    expect(await phase()).toBe("failed");
  });

  test(
    "closes a widget at once, which then reaches it no more however it posts",
    slow,
    async () => {
      await open();
      await quiet(host.tab);
      await host.tab.evaluate(() => (globalThis as unknown as Page).host.close());
      expect(await phase()).toBe("closed");
      expect(await host.tab.locator("#widget iframe").count()).toBe(0);
      expect(await host.tab.locator("#widget .note").textContent()).toMatch(/no longer be checked/);

      void open({}, { document: "rogue/chatter.html", readyWithin: 30_000 });
      await host.tab.waitForFunction(
        () => (globalThis as unknown as Page).host.messages.length > 3,
      );
      await host.tab.evaluate(() => (globalThis as unknown as Page).host.close());
      const count = (await messages(host.tab)).length;
      await host.tab.waitForTimeout(300);
      expect((await messages(host.tab)).length).toBe(count);
      expect(await host.tab.locator("#widget iframe").count()).toBe(0);
    },
  );
});
