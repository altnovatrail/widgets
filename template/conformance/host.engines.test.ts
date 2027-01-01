// The host's side of spec's conformance tests in the engines: each case's document opened by the test
// host instead of a bundle. Every case of spec's copy has its test here, by its name; the widget's
// side is in the files widgets-<n> beside it.
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { cases, engines, launch, messages, type TestHost, testKind } from "../harness.ts";
import { OUTSIDE, type Page, READY_AT_LEAST, READY_WITHIN } from "../host.ts";
import { INSIDE_TARGET } from "../rogues.ts";

const slow = { timeout: 60_000 };

const hostCases = new Map(cases("host").map((c) => [c.name, c]));

// A host case's test is named by the case's name and title, which this file must cover each of.
const tested: string[] = [];
const named = (name: string): string => {
  const found = hostCases.get(name);
  if (found === undefined) throw new Error(`spec has no host case ${name}`);
  tested.push(name);
  return `${name}: ${found.title}`;
};

describe.each(engines())("spec's host cases in %s", (engine) => {
  let host: TestHost;

  beforeAll(async () => {
    host = await launch(engine, await testKind());
  }, 60_000);

  afterAll(async () => {
    await host?.browser.close();
  });

  const open = (document: string, readyWithin?: number) =>
    host.tab.evaluate(
      ({ document, readyWithin }) =>
        (globalThis as unknown as Page).host.open(
          {
            scene: { faces: 6 },
            mode: "child",
            seed: "0",
            language: "en",
            theme: "light",
            reduced_motion: true,
          },
          { document: `conformance/${document}.html`, readyWithin },
        ),
      { document, readyWithin },
    );
  const phase = () => host.tab.evaluate(() => (globalThis as unknown as Page).host.phase);
  const frames = () => host.tab.locator("#widget iframe").count();
  const skeletons = () => host.tab.locator("#widget .skeleton").count();
  const note = () => host.tab.locator("#widget .note").textContent();

  test(named("silent"), slow, async () => {
    const started = Date.now();
    const opening = open("silent", READY_AT_LEAST);
    await host.tab.waitForTimeout(1000);
    expect(await phase()).toBe("loading");
    expect(await skeletons()).toBe(1);
    expect(await opening).toEqual({ failed: "silent" });
    expect(Date.now() - started).toBeGreaterThanOrEqual(READY_AT_LEAST);
    expect(await phase()).toBe("failed");
    expect(await frames()).toBe(0);
    expect(await note()).toMatch(/could not be shown/);
  });

  test(named("late"), slow, async () => {
    expect(READY_WITHIN).toBeGreaterThanOrEqual(READY_AT_LEAST);
    const opening = open("late");
    await host.tab.waitForTimeout(1000);
    expect(await phase()).toBe("loading");
    expect(await skeletons()).toBe(1);
    expect((await opening).result).toMatchObject({ kind: "late", version: 0 });
    expect(await phase()).toBe("ready");
    expect(await skeletons()).toBe(0);
    expect(await frames()).toBe(1);
  });

  test(named("malformed"), slow, async () => {
    expect(await open("malformed")).toEqual({ failed: "broken" });
    expect(await phase()).toBe("failed");
    expect(await frames()).toBe(0);
    expect(await note()).toMatch(/could not be shown/);
  });

  test(named("inside"), slow, async () => {
    expect(await open("inside")).toEqual({ failed: "navigated" });
    expect(host.requested).toContain(INSIDE_TARGET);
    expect(await phase()).toBe("failed");
    expect(await frames()).toBe(0);
    // Nothing goes to the document that came: the port is closed.
    expect(
      await host.tab.evaluate(() => (globalThis as unknown as Page).host.request("call", {})),
    ).toEqual({ failed: "navigated" });
  });

  // The page's CSP refuses the navigation before any request leaves: Chromium and WebKit then load
  // an error document in the iframe, which the host takes for the widget gone, and Firefox leaves
  // the widget's document where it was, so that it fails for its silence.
  test(named("outside"), slow, async () => {
    const answer = await open("outside", READY_AT_LEAST);
    expect(host.requested.filter((url) => url.startsWith(OUTSIDE))).toEqual([]);
    expect(["navigated", "silent"]).toContain(answer.failed);
    expect(await phase()).toBe("failed");
    expect(await frames()).toBe(0);
  });

  // The document posts before any ready, which would fail it at its first message: the host closes
  // it at once as soon as connect is posted, before it can post, and nothing of it is taken after,
  // over its port or to the host's window, though it was set to post without end.
  test(named("chatter"), slow, async () => {
    await host.tab.evaluate((readyWithin) => {
      const { host } = globalThis as unknown as Page;
      void host.open({}, { document: "conformance/chatter.html", readyWithin });
      // The host posts connect at the frame's first load, in the task of this listener, which
      // follows its own.
      const closing = (): void => {
        if (host.port !== undefined) host.close();
        else setTimeout(closing, 0);
      };
      host.frame?.addEventListener("load", closing, { once: true });
    }, READY_WITHIN);
    await host.tab.waitForTimeout(300);
    expect(await messages(host.tab)).toEqual([]);
    expect(await phase()).toBe("closed");
    expect(await frames()).toBe(0);
    expect(await note()).toMatch(/no longer be checked/);
  });
});

test("every case of spec's host side has its test", () => {
  expect([...new Set(tested)].sort()).toEqual([...hostCases.keys()]);
});
