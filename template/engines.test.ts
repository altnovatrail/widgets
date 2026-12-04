// The test host in the engines: each kind's bundle opened as the platform's host opens it, the
// handles and a lesson on cells, and the seed and a kind's failure on the test kind. Every message
// a kind's widget sends in every test is held to the protocol's schemas and versions. spec's
// conformance tests of both sides are in cases.engines.test.ts.
import { readFileSync } from "node:fs";
import { afterAll, afterEach, beforeAll, describe, expect, test } from "vitest";
import type { At, Json, Kind } from "../cores/kind.ts";
import { cells } from "../kinds/cells/index.ts";
import { type Bundle, bundle, kinds } from "../scripts/bundle.ts";
import { protocolVersion } from "../shell/messages.ts";
import { dice } from "./dice/kind.ts";
import {
  conformance,
  engines,
  launch,
  messages,
  parts,
  quiet,
  reply,
  TEST_KIND,
  type TestHost,
  tap,
  testKind,
  widgetFrame,
} from "./harness.ts";
import { firstScene, type OpenOptions, PAGE_WIDTH, type Page, PHONE_WIDTH } from "./host.ts";

const slow = { timeout: 60_000 };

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
  // one is the widget's rule as much, and the host fails the place at the refusal.
  test(
    "is refused by a widget of another minor version, which names its own, and fails the place",
    slow,
    async () => {
      const answer = await open({ protocol: "1.1" });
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
      const ids = [...(await parts(host.tab)).keys()].slice(0, 8);
      for (const id of ids) {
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

// A move of a kind by its rules in Node, at the version it is played at, as the widget plays it.
function played<Scene, State extends Json, Move extends Json>(
  rules: Kind<Scene, State, Move>,
  scene: Scene,
  state: State,
  move: Move,
  at: At,
): State {
  const result = rules.play(scene, state, move, at);
  if (!result.ok) throw new Error(`the rules refuse ${JSON.stringify(move)}: ${result.reason}`);
  return result.state;
}

// The handles and the lesson on a kind of the release, cells, on a task's scene and in a lesson's
// segment: each change a state of its own, the next version, its event marked whose it is.
describe.each(engines())("the handles and the lesson of cells in %s", (engine) => {
  let host: TestHost;
  const vector = JSON.parse(
    readFileSync(new URL("../kinds/cells/vectors/fold-4x4-a1.json", import.meta.url), "utf8"),
  ) as { scene: unknown; seed: string };
  const read = cells.read(vector.scene);
  if (!read.ok) throw new Error("the vector's scene is no scene of cells");
  const scene = read.scene;
  const at = (version: number): At => ({ version, seed: "0" });
  const fold = (line: string) => ({ fold: { line } });

  beforeAll(async () => {
    host = await launch(engine, await bundle("cells"));
  }, 60_000);

  afterAll(async () => {
    await host?.browser.close();
  });

  afterEach(async () => {
    expect(await conformance(host.tab, "cells")).toEqual([]);
  });

  const open = async (params: Record<string, unknown>) => {
    const answer = await host.tab.evaluate((p) => (globalThis as unknown as Page).host.open(p), {
      seed: "0",
      language: "en",
      theme: "light",
      reduced_motion: true,
      ...params,
    });
    await quiet(host.tab);
    return answer;
  };
  const states = async () => (await messages(host.tab)).filter((m) => m.method === "state");
  const undo = async () => {
    await (await widgetFrame(host.tab)).locator("button.undo").click();
    await quiet(host.tab);
  };

  test(
    "runs a reply's calls in order, each change the tutor's, and takes the batch back by one undo",
    slow,
    async () => {
      await open({ scene: vector.scene, mode: "grown_up" });
      const answers = await reply(host.tab, { version: 0, batch: 1 }, [
        { handle: "highlight", arguments: { parts: ["A1"] } },
        { handle: "fold", arguments: { line: "v1" } },
        { handle: "fold", arguments: { line: "h1" } },
      ]);
      expect(answers.map((a) => a.result)).toEqual([
        { outcome: "done", version: 0 },
        { outcome: "done", version: 1 },
        { outcome: "done", version: 2 },
      ]);
      const first = played(cells, scene, cells.start(scene), fold("v1"), at(0));
      const second = played(cells, scene, first, fold("h1"), at(1));
      await quiet(host.tab);
      expect((await states()).map((m) => m.params)).toEqual([
        { version: 1, state: first, event: { by: "tutor", move: fold("v1") } },
        { version: 2, state: second, event: { by: "tutor", move: fold("h1") } },
      ]);

      await undo();
      expect((await states()).at(-1)?.params).toEqual({
        version: 3,
        state: cells.start(scene),
        event: { by: "learner", rewind: "undo" },
      });
    },
  );

  test(
    "stops a reply at its first stale call, once the learner has moved since the version it answers",
    slow,
    async () => {
      await open({ scene: vector.scene, mode: "grown_up" });
      await reply(host.tab, { version: 0, batch: 1 }, [
        { handle: "fold", arguments: { line: "v1" } },
      ]);
      await quiet(host.tab);
      await undo();
      const sent = (await host.tab.evaluate(
        () => (globalThis as unknown as Page).host.sessions.at(-1)?.sent.length,
      )) as number;
      const answers = await reply(host.tab, { version: 1, batch: 2 }, [
        { handle: "highlight", arguments: { parts: ["A1"] } },
        { handle: "fold", arguments: { line: "v2" } },
        { handle: "fold", arguments: { line: "h1" } },
      ]);
      expect(answers.map((a) => a.result)).toEqual([
        { outcome: "done", version: 2 },
        { outcome: "stale", version: 2 },
      ]);
      expect(
        await host.tab.evaluate(
          () => (globalThis as unknown as Page).host.sessions.at(-1)?.sent.length,
        ),
      ).toBe(sent + 2);
      await quiet(host.tab);
      expect((await states()).map((m) => m.params?.version)).toEqual([1, 2]);
    },
  );

  test(
    "refuses a solve handle in child mode on a task's scene, and runs it once grown-up mode opens",
    slow,
    async () => {
      await open({ scene: vector.scene, mode: "child" });
      const refused = await reply(host.tab, { version: 0, batch: 1 }, [
        { handle: "show_names" },
        { handle: "fold", arguments: { line: "v1" } },
        { handle: "show_distance" },
      ]);
      expect(refused.map((a) => a.result)).toEqual([
        { outcome: "done", version: 0 },
        { outcome: "refused", version: 0, reason: "not-allowed" },
      ]);
      await quiet(host.tab);
      expect(await states()).toEqual([]);

      await host.tab.evaluate(() =>
        (globalThis as unknown as Page).host.notify("mode", { mode: "grown_up" }),
      );
      const done = await reply(host.tab, { version: 0, batch: 2 }, [
        { handle: "fold", arguments: { line: "v1" } },
      ]);
      expect(done.map((a) => a.result)).toEqual([{ outcome: "done", version: 1 }]);
      await quiet(host.tab);
    },
  );

  test(
    "lays a lesson's steps by view, a fork's option played from its step's position",
    slow,
    async () => {
      const ready = await open({
        mode: "child",
        segment: {
          scenes: { square: vector.scene },
          steps: [
            { scene: "square", moves: [] },
            {
              scene: "square",
              moves: [fold("v1")],
              fork: [
                { option: 0, move: fold("v2") },
                { option: 2, move: fold("h1") },
              ],
              solver: ["distance"],
            },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "cells", version: 0 });
      const view = async (params: Record<string, unknown>) => {
        await host.tab.evaluate(
          (p) => (globalThis as unknown as Page).host.notify("view", p),
          params,
        );
        await quiet(host.tab);
      };
      const position = played(cells, scene, cells.start(scene), fold("v1"), at(0));
      const option = played(cells, scene, position, fold("h1"), at(1));

      await view({ step: 1 });
      await view({ step: 1, option: 2 });
      // An option with no move in the step's fork is dropped.
      await view({ step: 1, option: 1 });
      // The history starts again at the view: the learner's undo reaches no further back.
      await undo();
      // In a lesson's segment the tutor may solve in child mode: its scenes are no task's.
      const answers = await reply(host.tab, { version: 2, batch: 1 }, [
        { handle: "fold", arguments: { line: "v2" } },
      ]);
      expect(answers.map((a) => a.result)).toEqual([{ outcome: "done", version: 3 }]);
      await view({ step: 0 });
      expect((await states()).map((m) => m.params)).toEqual([
        { version: 1, state: position, event: { by: "walkthrough", step: 1 } },
        { version: 2, state: option, event: { by: "walkthrough", step: 1, option: 2 } },
        {
          version: 3,
          state: played(cells, scene, option, fold("v2"), at(2)),
          event: { by: "tutor", move: fold("v2") },
        },
        { version: 4, state: cells.start(scene), event: { by: "walkthrough", step: 0 } },
      ]);
    },
  );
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
