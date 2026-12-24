// The test host in the engines: each kind's bundle opened as the platform's host opens it, and the
// seed and a kind's failure on the test kind. Every message a kind's widget sends in every test is
// held to the protocol's schemas and versions. spec's conformance tests of both sides are in
// cases.engines.test.ts, the handles and a lesson on each kind of the release with handles of its
// own in <kind>.engines.test.ts.
import { afterAll, afterEach, beforeAll, describe, expect, test } from "vitest";
import { type Bundle, bundle, kinds } from "../scripts/bundle.ts";
import { protocolVersion } from "../shell/messages.ts";
import { dice } from "./dice/kind.ts";
import {
  conformance,
  engines,
  launch,
  messages,
  parts,
  played,
  quiet,
  reply,
  statesSent,
  TEST_KIND,
  type TestHost,
  tap,
  testKind,
} from "./harness.ts";
import { firstScene, type OpenOptions, PAGE_WIDTH, type Page, PHONE_WIDTH } from "./host.ts";
import { slow } from "./scenarios.engines.ts";

const cases = kinds().flatMap((kind) =>
  engines().map((engine) => ({ kind, engine, scene: firstScene(kind) })),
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
  const phase = () => host.tab.evaluate(() => (globalThis as unknown as Page).host.phase);

  test(
    "sends init at the widget's load and takes ready, the panel a skeleton until then",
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
    "lays the iframe as wide as asked, its height by the size the widget asks",
    slow,
    async () => {
      const box = () => host.tab.locator("#widget iframe").boundingBox();
      // The height the widget's last size asks at a width: a proportion, or a height at a width
      // scaled to it. A widget whose words wrap when narrow may ask more at a phone's width.
      const asked = async (width: number) => {
        type Asked = { ratio?: number; width?: number; height?: number };
        const size = (await messages(host.tab))
          .map((m) => (m.params?.size ?? m.result?.size) as Asked | undefined)
          .filter((s) => s !== undefined)
          .at(-1);
        expect(size).toBeDefined();
        const { ratio = 1, width: at = 1, height } = size ?? {};
        return Math.ceil(height !== undefined ? (height * width) / at : width / ratio);
      };
      await open({}, { width: PHONE_WIDTH });
      await quiet(host.tab);
      const narrow = await box();
      const narrowAsked = await asked(PHONE_WIDTH);
      await open();
      await quiet(host.tab);
      const wide = await box();
      expect(narrow?.width).toBe(PHONE_WIDTH);
      expect(wide?.width).toBe(PAGE_WIDTH);
      expect(narrow?.height).toBeCloseTo(narrowAsked, 0);
      expect(wide?.height).toBeCloseTo(await asked(PAGE_WIDTH), 0);
    },
  );

  // spec's cases of the widget's side refuse another major version and the draft's; another minor
  // one is the widget's rule as much, and the host fails the panel at the refusal.
  test(
    "is refused by a widget of another minor version, which names its own, and fails the panel",
    slow,
    async () => {
      const [major, minor] = protocolVersion.split(".").map(Number);
      const answer = await open({ protocol: `${major}.${(minor ?? 0) + 1}` });
      expect(answer.error).toMatchObject({ code: -32001, data: { protocol: protocolVersion } });
      expect(await phase()).toBe("failed");
      expect((await messages(host.tab)).filter((m) => m.method !== undefined)).toEqual([]);
    },
  );

  test(
    "gets a new version with each move the learner makes, and the parts at it",
    slow,
    async () => {
      await open();
      await quiet(host.tab);
      const ids = [...(await parts(host.tab)).keys()];
      for (const [i, id] of ids.entries()) {
        // Eight parts, and on while none of them made a move: a scene may begin with parts that
        // take no tap, as a figure's whole squares do where two halves are joined.
        if (i >= 8 && (await statesSent(host.tab)).length > 0) break;
        await tap(host.tab, (await parts(host.tab)).get(id));
        await quiet(host.tab);
      }
      const states = (await messages(host.tab)).filter((m) => m.method === "state");
      expect(states.length).toBeGreaterThan(0);
      expect(states.map((m) => m.params?.version)).toEqual(states.map((_, i) => i + 1));
      for (const state of states) {
        expect(state.params?.event).toEqual(expect.objectContaining({ by: "learner" }));
      }
    },
  );

  test("shows the skeleton while a kind's document loads slowly", slow, async () => {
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
  });

  // spec's host cases hold no widget that reports it has failed: the test host's own does.
  test("fails a widget that reports it cannot go on", slow, async () => {
    expect((await open({}, { document: "rogue/failing.html" })).result).toMatchObject({
      kind: "failing",
    });
    await host.tab.waitForFunction(() => (globalThis as unknown as Page).host.phase === "failed");
    expect(await host.tab.evaluate(() => (globalThis as unknown as Page).host.failure)).toBe(
      "failed",
    );
    expect(await host.tab.locator("#widget iframe").count()).toBe(0);
    expect(await host.tab.locator("#widget .note").textContent()).toMatch(/could not be shown/);
  });

  test("closes a widget at once, as for a withdrawn bundle", slow, async () => {
    await open();
    await quiet(host.tab);
    await host.tab.evaluate(() => (globalThis as unknown as Page).host.close());
    expect(await phase()).toBe("closed");
    expect(await host.tab.locator("#widget iframe").count()).toBe(0);
    expect(await host.tab.locator("#widget .note").textContent()).toMatch(/no longer be checked/);
  });
});

// The seed and a kind's failure, on the test host's own kind, which draws at random.
describe.each(engines())("the test kind %s", (engine) => {
  let host: TestHost;
  const seed = "18446744073709551615";
  const scene = { faces: 6 };

  beforeAll(async () => {
    host = await launch(engine, await testKind());
  }, 60_000);

  afterAll(async () => {
    await host?.browser.close();
  });

  afterEach(async () => {
    expect(await conformance(host.tab, TEST_KIND)).toEqual([]);
  });

  const open = async (params: Record<string, unknown> = {}) => {
    const answer = await host.tab.evaluate((p) => (globalThis as unknown as Page).host.open(p), {
      scene,
      mode: "child",
      seed,
      language: "en",
      theme: "light",
      reduced_motion: true,
      ...params,
    });
    await quiet(host.tab);
    return answer;
  };
  const rollBy = async (times: number) => {
    for (let i = 0; i < times; i += 1) {
      await tap(host.tab, (await parts(host.tab)).get("die"));
      await quiet(host.tab);
    }
  };
  const states = async () => (await messages(host.tab)).filter((m) => m.method === "state");

  test(
    "gives a widget resumed at a version the numbers a repeat from the scene draws",
    slow,
    async () => {
      await open();
      await rollBy(5);
      const repeat = await states();
      expect(repeat.map((m) => m.params?.version)).toEqual([1, 2, 3, 4, 5]);
      // The engine draws what the rules draw in Node, from the same places of the seed.
      let state = dice.start(scene);
      for (let version = 0; version < 5; version += 1) {
        state = played(dice, scene, state, { roll: {} }, { version, seed });
      }
      expect(repeat.at(-1)?.params?.state).toEqual(state);

      const resumed = await open({ resume: { state: repeat[1]?.params?.state, version: 2 } });
      expect(resumed.result).toMatchObject({ kind: TEST_KIND, version: 2 });
      await rollBy(3);
      expect((await states()).map((m) => m.params)).toEqual(repeat.slice(2).map((m) => m.params));
    },
  );

  test(
    "refuses a show handle that changed the state, which the test host takes for the kind's failure",
    slow,
    async () => {
      await open();
      const answers = await reply(host.tab, { version: 0, batch: 1 }, [
        { handle: "highlight", arguments: { parts: ["die"] } },
        { handle: "peek" },
        { handle: "highlight", arguments: { parts: [] } },
      ]);
      expect(answers.map((a) => a.result)).toEqual([
        { outcome: "done", version: 0 },
        { outcome: "refused", version: 0, reason: "changed-state" },
      ]);
      await quiet(host.tab);
      expect(await states()).toEqual([]);
      const id = answers[1]?.id;
      const index = (await messages(host.tab)).findIndex((m) => m.id === id);
      expect(await conformance(host.tab, TEST_KIND)).toEqual([
        `${TEST_KIND}.html: message ${index} (answer to ${String(id)}): the handle peek was refused for changing the state`,
      ]);
    },
  );
});
