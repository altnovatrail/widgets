// What every kind's tests in the engines share alike: a tap and a drag on the parts the widget
// reports, a scene opened with reduced motion and the waits on its states, with Playwright's clock
// and without it; the scene vectors a learner plays; the bundle opened through the test host in
// each engine; and the plays of the vectors, split into shares. Vitest splits a run only by file,
// and its workers run files at once, so each share is a file of its own,
// `vectors-<n>.engines.test.ts`, whose browsers play while the others' do: the tests wait on the
// widget's frames rather than work, and a machine plays several shares in the time of one. What a
// kind's moves are and how its scenes open is its own `play.engines.ts`.
import { readdirSync, readFileSync } from "node:fs";
import { basename } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, afterEach, beforeAll, describe, expect, test } from "vitest";
import { canonicalKey } from "../cores/key.ts";
import type { Json } from "../cores/kind.ts";
import { type Bundle, bundle } from "../scripts/bundle.ts";
import {
  type Box,
  conformance,
  type Engine,
  engines,
  launch,
  type Placed,
  parts as partsOf,
  pointIn,
  quiet,
  messages as sentBy,
  settled,
  statesSent,
  type TestHost,
  widgetFrame,
} from "../template/harness.ts";
import type { Page } from "../template/host.ts";
import { hostOf } from "../template/scenarios.engines.ts";

export type Tab = import("playwright").Page;
export type Message = {
  method?: string;
  id?: number;
  params?: Record<string, unknown>;
  result?: Record<string, unknown>;
};

/** A step of a scene vector's sequence: a move, and the state it plays to or why it is refused. */
export type Step<Move> = { move: Move; state?: Json; refused?: string };

/** A scene vector as the engines play it. */
export type Played<Scene, Move> = {
  scene: Scene;
  seed: string;
  start?: unknown;
  sequences: Step<Move>[][];
};

type Read<V> = readonly { readonly file: string; readonly vector: V }[];

/** The scene vectors of a kind's folder with a start, which a learner plays, by their files' names. */
export function playable<V extends { readonly start?: unknown }>(folder: URL): Read<V> {
  return readdirSync(folder)
    .filter((file) => file.endsWith(".json"))
    .sort()
    .map((file) => ({
      file,
      vector: JSON.parse(readFileSync(new URL(file, folder), "utf8")) as V,
    }))
    .filter(({ vector }) => vector.start !== undefined);
}

/**
 * The vectors an engine plays of a kind's: every one in Chromium, and beyond it the sample, whose
 * vectors between them draw each thing any vector draws, so that what an engine adds of its own —
 * its way with the drawing or with a touch — shows on each thing once.
 */
export const playedIn = <V>(
  engine: Engine,
  vectors: Read<V>,
  sample: readonly string[],
): Read<V> =>
  engine === "chromium" ? vectors : vectors.filter(({ file }) => sample.includes(file));

/** The scene vector of a file among the vectors given. */
export const namedIn =
  <V>(vectors: Read<V>) =>
  (file: string): V =>
    vectors.find((v) => v.file === file)?.vector as V;

/** The centre of a part's box; a part the widget does not report fails the test. */
export const centre = (box: Box | undefined) => {
  if (box === undefined) throw new Error("the widget reports no such part");
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

/**
 * Clicks a part where a touch lands on it: the centre of its box, or within its outline where it
 * reports one, as `pointIn` of the harness gives.
 */
export async function click(page: Tab, part: Placed | undefined): Promise<void> {
  const { x, y } = pointIn(part);
  await page.mouse.click(x, y);
}

/** Drags from the centre of one box to the centre of another. */
export async function drag(page: Tab, from: Box | undefined, to: Box | undefined): Promise<void> {
  const [a, b] = [centre(from), centre(to)];
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move(b.x, b.y, { steps: 8 });
  await page.mouse.up();
}

/**
 * A move no gesture makes — a lesson's fork plays it by its option, the tutor by its handle — made
 * as the handle's call at the version the widget last reported, a batch of its own; it fails unless
 * the call is done.
 */
export async function byHandle(page: Tab, handle: string, args: unknown): Promise<void> {
  const reported = (await statesSent(page)).at(-1);
  const version = (reported?.params?.version as number | undefined) ?? 0;
  const answer = await page.evaluate(
    (params) => (globalThis as unknown as Page).host.request("call", params),
    { handle, arguments: args, version, batch: version + 1 },
  );
  if ((answer as { result?: { outcome?: string } }).result?.outcome !== "done") {
    throw new Error(`the call of ${handle} was not done: ${JSON.stringify(answer)}`);
  }
}

/**
 * How a wait on a page with Playwright's clock polls: its frames stop while the clock is paused,
 * so a wait cannot poll by them.
 */
export const POLL = { polling: 50, timeout: 15_000 } as const;
const WAIT = { timeout: 15_000 } as const;

/**
 * Opens a scene in the test host's tab, with reduced motion, and waits until the widget is quiet.
 * Its motion on from the start, a scene of cells is opened by `openMoving` of its plays.
 */
export async function open(
  tab: Tab,
  scene: unknown,
  options: Record<string, unknown> = {},
): Promise<Message> {
  if (options.reduced_motion === false)
    throw new Error("a scene with its motion opens by openMoving");
  return opened(tab, { scene, ...options });
}

async function opened(tab: Tab, params: Record<string, unknown>): Promise<Message> {
  const ready = (await tab.evaluate((params) => (globalThis as unknown as Page).host.open(params), {
    mode: "grown_up",
    seed: "0",
    language: "en",
    theme: "light",
    reduced_motion: true,
    ...params,
  })) as Message;
  await quiet(tab);
  return ready;
}

/**
 * Opens a lesson's segment — its scenes by name and its steps — at its first step, with reduced
 * motion and the options given, a mode among them, and waits until the widget is quiet.
 */
export async function openSegment(
  tab: Tab,
  segment: Record<string, unknown>,
  options: Record<string, unknown> = {},
): Promise<Message> {
  return opened(tab, { ...options, segment });
}

/**
 * Lays the view of a lesson's step, with the fork's option it plays where one is named, as the host
 * notifies it, and waits until the widget is quiet.
 */
export async function viewStep(tab: Tab, step: number, option?: number): Promise<void> {
  await tab.evaluate(
    (view) => (globalThis as unknown as Page).host.notify("view", view),
    option === undefined ? { step } : { step, option },
  );
  await quiet(tab);
}

/** The undo's chord on the widget's document, in a layout whose letter there is not Latin. */
export async function undoKeys(tab: Tab): Promise<void> {
  await (await widgetFrame(tab))
    .locator("body")
    .dispatchEvent("keydown", { key: "я", code: "KeyZ", ctrlKey: true });
}

/**
 * The tag by the parts a hint shows: one, in the text language, beside every word the panel has
 * written, and a touch at its middle the panel's.
 */
export async function oneHintTag(tab: Tab, says = "Hint"): Promise<void> {
  const tag = (await widgetFrame(tab)).locator(".hint-tag");
  await tag.first().waitFor();
  expect(await tag.allTextContents()).toEqual([says]);
  expect(await tag.getAttribute("data-over")).toBeNull();
  expect(
    await tag.evaluate((el) => {
      const { left, top, width, height } = el.getBoundingClientRect();
      return el.ownerDocument.elementFromPoint(left + width / 2, top + height / 2) === el;
    }),
  ).toBe(false);
}

/** No tag is left by a part, as once the hint is cleared. */
export async function noHintTag(tab: Tab): Promise<void> {
  await quiet(tab);
  expect(await (await widgetFrame(tab)).locator(".hint-tag").count()).toBe(0);
}

/** Lays the widget's iframe at a width of CSS, as a narrower panel has it, and gives the one it had. */
export const frameWidth = (tab: Tab, to: string): Promise<string> =>
  tab.locator("#widget iframe").evaluate((el: { style: { width: string } }, to: string) => {
    const was = el.style.width;
    el.style.width = to;
    return was;
  }, to);

/**
 * Waits for the widget's state at a version and gives it; what was made before it names a failure.
 * A page with the clock polls by `POLL`.
 */
export async function stateAt(
  tab: Tab,
  version: number,
  made = "",
  wait: { readonly polling?: number; readonly timeout: number } = WAIT,
): Promise<Json> {
  await tab
    .waitForFunction(
      (v) =>
        (globalThis as unknown as Page).host.messages.some(
          (m) => m.method === "state" && m.params?.version === v,
        ),
      version,
      wait,
    )
    .catch(async (error: unknown) => {
      const last = (await sentBy(tab)).slice(-4);
      throw new Error(`no state at version ${version} after ${made}: ${JSON.stringify(last)}`, {
        cause: error,
      });
    });
  return (await statesSent(tab)).find((m) => m.params?.version === version)?.params?.state as Json;
}

/** Opens a scene with its motion on a page with the clock, paused once the widget is ready. */
export async function openPaused(page: Tab, scene: unknown, seed = "0"): Promise<void> {
  await page.clock.resume();
  await page.evaluate((params) => (globalThis as unknown as Page).host.open(params), {
    scene,
    mode: "grown_up",
    seed,
    language: "en",
    theme: "light",
    reduced_motion: false,
  });
  await quiet(page);
  // A jump of the clock fires a frame once: the frames that follow it run by runFor.
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
  await page.clock.runFor(2000);
  await stood(page);
}

/** Waits on a page with the clock until the widget's last parts stand still. */
export async function stood(page: Tab): Promise<void> {
  await page.waitForFunction(
    () => {
      const { host } = globalThis as unknown as Page;
      const last = host.messages
        .filter((m) => m.method === "parts" || Array.isArray(m.result?.parts))
        .at(-1);
      return last !== undefined && last.params?.moving !== true;
    },
    undefined,
    POLL,
  );
}

/** What a test of a kind's bundle reaches in one engine, once the browser is open. */
export interface OnHost {
  /** The engine the tests run in. */
  readonly engine: Engine;
  /** The test host's tab, the browser's for the file's tests in the engine. */
  readonly tab: Tab;
  /** Opens a browser of its own on the bundle, in the same engine. */
  launch(): Promise<TestHost>;
  /** Opens a scene with reduced motion, as `open` does, and gives the widget's answer. */
  open(scene: unknown, options?: Record<string, unknown>): Promise<Message>;
  /** The boxes of the parts the widget last reported. */
  parts(): Promise<Map<string, Placed>>;
  /** The widget's state at a version, as `stateAt` waits for it. */
  stateAt(version: number, made?: string): Promise<Json>;
  /** What the widget's line of status says. */
  status(): Promise<string | null>;
  /** The host's call of a handle, at a version and in a batch, and the widget's answer. */
  call(
    handle: string,
    args: Record<string, unknown>,
    version: number,
    batch: number,
  ): Promise<unknown>;
}

/**
 * The tests of a kind's bundle in each engine of `engines()`: the bundle built once for the file,
 * and in each engine the browser of `hostOf` opened on it for the tests `body` makes.
 */
export function bundleInEngines(kind: string, body: (on: OnHost) => void): void {
  let built: Bundle;
  // Built beside the other files' browsers, under whose load it can pass a hook's ten seconds.
  beforeAll(async () => {
    built = await bundle(kind);
  }, 60_000);

  describe.each(engines())(`the bundle of ${kind} in %s`, (engine: Engine) => {
    const tab = hostOf(kind, engine, () => built);
    body({
      engine,
      get tab() {
        return tab();
      },
      launch: () => launch(engine, built),
      open: (scene, options = {}) => open(tab(), scene, options),
      parts: () => partsOf(tab()),
      stateAt: (version, made = "") => stateAt(tab(), version, made),
      status: async () => (await widgetFrame(tab())).locator(".status").textContent(),
      call: (handle, args, version, batch) =>
        tab().evaluate((params) => (globalThis as unknown as Page).host.request("call", params), {
          handle,
          arguments: args,
          version,
          batch,
        }),
    });
  });
}

/**
 * Brings the dark theme and Russian by the settings and waits for what `shown` finds in the
 * widget's frame, a word laid in Russian; gives the background of the widget's page before and
 * after.
 */
export async function laysSettings(
  tab: Tab,
  shown: (frame: import("playwright").Frame) => import("playwright").Locator,
): Promise<{ light: string; dark: string }> {
  const frame = await widgetFrame(tab);
  const background = () =>
    frame.evaluate(() => {
      const page = globalThis as unknown as {
        getComputedStyle(element: unknown): { backgroundColor: string };
        document: { body: unknown };
      };
      return page.getComputedStyle(page.document.body).backgroundColor;
    });
  const light = await background();
  await tab.evaluate(() =>
    (globalThis as unknown as Page).host.notify("settings", { theme: "dark", language: "ru" }),
  );
  await shown(frame).waitFor();
  return { light, dark: await background() };
}

/**
 * Opens a scene whose moves are the host's, then makes them the learner's by the settings: the
 * bar's undo and reset are out of sight and out of the keys' reach, then back. In grown-up mode they
 * keep their room, and no part lies elsewhere than where it lies with the moves the learner's from the
 * start; on a child's task the room is given back, and of the parts only the options are gone, which
 * the host's own buttons say, those named by `gone`, until the moves are the learner's.
 */
export async function laysHostMoves(
  on: OnHost,
  scene: unknown,
  gone: readonly string[] = [],
): Promise<void> {
  await on.open(scene);
  const learner = await on.parts();
  await on.open(scene, { learner_moves: false, mode: "grown_up" });
  const unseen = async () => {
    const frame = await widgetFrame(on.tab);
    expect(await frame.getByRole("button", { name: "Undo" }).count()).toBe(0);
    expect(await frame.getByRole("button", { name: "Start again" }).count()).toBe(0);
  };
  await unseen();
  const grown = await widgetFrame(on.tab);
  expect(await grown.locator(".bar .undo, .bar .reset").count()).toBe(2);
  expect(await on.parts()).toEqual(learner);
  await on.open(scene, { learner_moves: false, mode: "child" });
  await unseen();
  const frame = await widgetFrame(on.tab);
  const undo = frame.getByRole("button", { name: "Undo" });
  const reset = frame.getByRole("button", { name: "Start again" });
  for (const id of gone) expect(learner.has(id), id).toBe(true);
  expect([...(await on.parts()).keys()]).toEqual(
    [...learner.keys()].filter((id) => !gone.includes(id)),
  );
  const partsSent = () =>
    on.tab.evaluate(
      () =>
        (globalThis as unknown as Page).host.messages.filter((m) => m.method === "parts").length,
    );
  const before = await partsSent();
  await on.tab.evaluate(() =>
    (globalThis as unknown as Page).host.notify("settings", { learner_moves: true }),
  );
  await undo.waitFor();
  await reset.waitFor();
  await on.tab.waitForFunction(
    (count) =>
      (globalThis as unknown as Page).host.messages.filter((m) => m.method === "parts").length >
      count,
    before,
  );
  await settled(on.tab);
  expect(await on.parts()).toEqual(learner);
}

/**
 * The test of a scene whose options the host's own buttons say, in each engine of
 * `bundleInEngines`: while the host takes every touch the panel lays none of the parts `gone`
 * names, every other one, and is the lower for it; the settings that make the moves the learner's
 * bring them back where they lie.
 */
export function leavesOptions(on: OnHost, scene: unknown, gone: RegExp): void {
  test("lays no option the host's buttons say while the host takes every touch, and lays them again with the learner's moves", {
    timeout: 60_000,
  }, async () => {
    const height = async () => (await on.tab.locator("#widget iframe").boundingBox())?.height ?? 0;
    await on.open(scene);
    const [learner, high] = [await on.parts(), await height()];
    const ids = [...learner.keys()];
    expect(ids.some((id) => gone.test(id))).toBe(true);
    await on.open(scene, { learner_moves: false, mode: "child" });
    expect([...(await on.parts()).keys()]).toEqual(ids.filter((id) => !gone.test(id)));
    expect(await height()).toBeLessThan(high);
    await on.tab.evaluate(() =>
      (globalThis as unknown as Page).host.notify("settings", { learner_moves: true }),
    );
    await expect.poll(async () => (await on.parts()).size).toBe(learner.size);
    expect(await on.parts()).toEqual(learner);
    await expect.poll(height).toBe(high);
  });
}

/**
 * The test of a scene the learner moves by buttons of the panel, in each engine of
 * `bundleInEngines`: while the host takes every touch a child's task lays none of them, the parts
 * `gone` names, and is the lower for it; in grown-up mode they are unseen by the look `button` matches,
 * every part where it lies with the learner's moves, so that the tutor's handles act on them, and the
 * keys play none; the settings that make the moves the learner's bring them back.
 */
export function leavesButtons(on: OnHost, scene: unknown, gone: RegExp, button: string): void {
  test(`lays none of the buttons ${gone.source} while the host takes every touch, and lays them again with the learner's moves`, {
    timeout: 60_000,
  }, async () => {
    const height = async () => (await on.tab.locator("#widget iframe").boundingBox())?.height ?? 0;
    const seen = async () => {
      const looks = await (await widgetFrame(on.tab)).locator(button).evaluateAll((all) =>
        all.map((element) => {
          const page = globalThis as unknown as {
            getComputedStyle(element: unknown): { visibility: string };
          };
          return page.getComputedStyle(element).visibility;
        }),
      );
      return { laid: looks.length, seen: looks.filter((look) => look === "visible").length };
    };
    await on.open(scene);
    const [learner, high, all] = [await on.parts(), await height(), await seen()];
    const ids = [...learner.keys()];
    expect(ids.some((id) => gone.test(id))).toBe(true);
    expect(all.seen).toBeGreaterThan(0);
    await on.open(scene, { learner_moves: false, mode: "grown_up" });
    expect(await seen()).toEqual({ laid: all.laid, seen: 0 });
    expect(await on.parts()).toEqual(learner);
    expect(await height()).toBe(high);
    await on.open(scene, { learner_moves: false, mode: "child" });
    expect((await seen()).seen).toBe(0);
    const left = [...(await on.parts()).keys()];
    expect(left.filter((id) => gone.test(id))).toEqual([]);
    expect(await height()).toBeLessThan(high);
    await on.tab.evaluate(() =>
      (globalThis as unknown as Page).host.notify("settings", { learner_moves: true }),
    );
    await expect.poll(async () => (await on.parts()).size).toBe(learner.size);
    expect(await on.parts()).toEqual(learner);
    await expect.poll(height).toBe(high);
    expect(await seen()).toEqual(all);
  });
}

/** A scene and the taps on it that change nothing but the words the panel says for the eye. */
export interface Speaks {
  readonly name: string;
  readonly scene: unknown;
  /** The parts tapped, one after another, the last bringing words. */
  readonly taps: readonly string[];
}

/**
 * The tests that words move nothing under a finger, in each engine of `bundleInEngines`: on a
 * phone's panel, in either language, the panel lies where it lay and the widget is as high as it
 * was from its first frame, whatever a tap has the look `said` say.
 */
export function wordsMoveNothing(on: OnHost, said: string, cases: readonly Speaks[]): void {
  test.each(cases.flatMap((c) => ["en", "ru"].map((language) => ({ ...c, language }))))(
    "keeps the panel and its height where they stand on a phone while it speaks: $name, $language",
    { timeout: 60_000 },
    async ({ scene, taps, language }) => {
      await on.open(scene, { mode: "child", language });
      const wide = await frameWidth(on.tab, "298px");
      try {
        await quiet(on.tab);
        const frame = await widgetFrame(on.tab);
        const stands = async () => {
          const panel = await frame.locator("main svg").first().boundingBox();
          const host = await on.tab.locator("#widget iframe").boundingBox();
          return [panel?.y, panel?.height, host?.height].map((n) => Math.round((n ?? 0) * 10) / 10);
        };
        const before = await stands();
        for (const id of taps) {
          await click(on.tab, (await on.parts()).get(id));
          await quiet(on.tab);
          expect(await stands(), `${id}: ${await frame.locator(said).textContent()}`).toEqual(
            before,
          );
        }
        expect(await frame.locator(said).textContent()).not.toBe("");
      } finally {
        await frameWidth(on.tab, wide);
        await settled(on.tab);
      }
    },
  );
}

/**
 * The style of the outline the engine draws round the panel that holds the keys' focus, an SVG, in
 * the widget's frame: "none" where the look takes it off, since the cursor is the panel's own mark;
 * empty where no panel holds the focus.
 */
export async function focusOutline(tab: Tab): Promise<string> {
  const frame = await widgetFrame(tab);
  return frame.evaluate(() => {
    const page = globalThis as unknown as {
      getComputedStyle(element: unknown): { outlineStyle: string };
      document: { activeElement: { tagName: string } | null };
    };
    const focused = page.document.activeElement;
    return focused?.tagName === "svg" ? page.getComputedStyle(focused).outlineStyle : "";
  });
}

/** A panel of one SVG and a part a tap acts on, as `pressing` plays it. */
export interface Presses {
  /** The class of the panel's element, `main.<panel>`. */
  readonly panel: string;
  readonly scene: unknown;
  /**
   * The part, and a selector of what the panel lays once it is tapped; null where the tap plays a
   * move, read by the state the widget sends.
   */
  readonly part: string;
  readonly mark: string | null;
}

/** A panel of one SVG with a part a tap chooses for the next tap, as `choosing` plays it. */
export interface Chooses extends Presses {
  /** A scene where a tap on the part chooses it and plays no move. */
  readonly scene: unknown;
  /** The part a tap chooses, and a selector of what the panel lays for it while it is chosen. */
  readonly part: string;
  readonly mark: string;
  /**
   * Another part a tap acts on, past the first in the keys' order, and the state a tap on it with
   * nothing chosen plays to, null where it plays none.
   */
  readonly next: { readonly part: string; readonly state: Json | null };
}

/**
 * The tests of a panel of one SVG with a part chosen, in each engine of `bundleInEngines`: the keys'
 * cursor stays where it stood after a touch that is no tap; a lesson's step that lays the state
 * that stood lets the part chosen go, so the next tap is the new step's; a click leaves no outline
 * of the engine's round the panel; and the presses `pressing` takes.
 */
export function choosing(on: OnHost, c: Chooses): void {
  const slow = { timeout: 60_000 };
  const svg = async () => (await widgetFrame(on.tab)).locator(`main.${c.panel} > svg`);
  const mark = async () => (await widgetFrame(on.tab)).locator(c.mark).first();
  const states = async () => (await sentBy(on.tab)).filter((m) => m.method === "state");

  test("keeps the keys' cursor where it stood after a touch that is no tap", slow, async () => {
    await on.open(c.scene);
    await (await svg()).focus();
    await on.tab.keyboard.press("Home");
    const first = await on.status();
    const at = await on.parts();
    // Pressed on the part chosen and lifted on another: no tap, so no cursor there.
    await drag(on.tab, at.get(c.part), at.get(c.next.part));
    await on.tab.keyboard.press("ArrowRight");
    await on.tab.keyboard.press("ArrowLeft");
    expect(await on.status()).toBe(first);
    expect(await (await mark()).count()).toBe(0);
    expect(await states()).toHaveLength(0);
  });

  test(
    "lets the part chosen go at a lesson's step that lays the state that stood, and leaves no outline of the engine's after a click",
    slow,
    async () => {
      const step = { scene: "s", moves: [] };
      await openSegment(on.tab, { scenes: { s: c.scene }, steps: [step, step] });
      await click(on.tab, (await on.parts()).get(c.part));
      await (await mark()).waitFor();
      expect(await focusOutline(on.tab)).toBe("none");
      await viewStep(on.tab, 1);
      await (await mark()).waitFor({ state: "detached" });
      // The tap is the new step's own, not one the old step's choice reads.
      const before = (await states()).length;
      await click(on.tab, (await on.parts()).get(c.next.part));
      await quiet(on.tab);
      if (c.next.state === null) expect(await states()).toHaveLength(before);
      else
        await expect.poll(async () => (await states()).at(-1)?.params?.state).toEqual(c.next.state);
    },
  );

  pressing(on, c);
}

/**
 * The tests of a panel of one SVG, in each engine of `bundleInEngines`: a press taps the part only
 * where it is the main button's, and not once its own pointer's cancel or its leaving the panel
 * ended it; another finger's cancel keeps it; the keys' cursor shows once a key moves it, never
 * after a tap.
 */
export function pressing(on: OnHost, c: Presses): void {
  test("lays the keys' cursor once a key moves it, and takes it away at a tap", {
    timeout: 60_000,
  }, async () => {
    await on.open(c.scene);
    const frame = await widgetFrame(on.tab);
    const panel = frame.locator(`main.${c.panel} > svg`);
    const cursor = panel.locator(".mark.cursor");
    const focused = () => panel.evaluate((svg) => svg === svg.ownerDocument.activeElement);
    // A tap focuses the panel in an engine that focuses at a click, and lays no cursor.
    await click(on.tab, (await on.parts()).get(c.part));
    await quiet(on.tab);
    if (on.engine === "chromium") expect(await focused()).toBe(true);
    expect(await cursor.count()).toBe(0);
    await panel.focus();
    await on.tab.keyboard.press("Home");
    await expect.poll(() => cursor.count()).toBe(1);
    // A tap where the cursor shows takes it away; the next key brings it back.
    await click(on.tab, (await on.parts()).get(c.part));
    await expect.poll(() => cursor.count()).toBe(0);
    await panel.focus();
    await on.tab.keyboard.press("End");
    await expect.poll(() => cursor.count()).toBe(1);
  });

  mainPress(on, { ...c, panel: `main.${c.panel} > svg`, ends: ["pointercancel", "pointerleave"] });
}

/** An element that takes presses and a part a tap acts on, as `mainPress` plays it. */
export interface MainPress extends Omit<Presses, "panel"> {
  /** A selector of the element that takes the presses. */
  readonly panel: string;
  /** What ends a press under way: its pointer's cancel, and its leaving a panel that ends it so. */
  readonly ends: readonly ("pointercancel" | "pointerleave")[];
}

/**
 * The test of the presses of a panel, in each engine of `bundleInEngines`: only the main button's
 * taps the part, what ends a press takes its tap, and another finger's cancel leaves it.
 */
export function mainPress(on: OnHost, c: MainPress): void {
  test(`takes a press of the main button alone, ends it at its ${c.ends.join(" and its ")}, and keeps it at another finger's cancel`, {
    timeout: 60_000,
  }, async () => {
    await on.open(c.scene);
    const frame = await widgetFrame(on.tab);
    const panel = frame.locator(c.panel);
    const mark = c.mark;
    const tapped = async () =>
      mark === null
        ? (await sentBy(on.tab)).filter((m) => m.method === "state").length
        : await frame.locator(mark).count();
    const box = (await on.tab.locator("#widget iframe").boundingBox()) as Box;
    const p = pointIn((await on.parts()).get(c.part));
    const at = { clientX: p.x - box.x, clientY: p.y - box.y };
    const press = (type: string, pointerId: number, button = 0) =>
      panel.dispatchEvent(type, { ...at, pointerId, isPrimary: pointerId === 1, button });
    for (const button of [2, 1]) {
      await press("pointerdown", 1, button);
      await press("pointerup", 1, button);
    }
    for (const end of c.ends) {
      await press("pointerdown", 1);
      await press(end, 1);
      await press("pointerup", 1);
    }
    await quiet(on.tab);
    expect(await tapped()).toBe(0);
    await press("pointerdown", 1);
    await press("pointerdown", 2);
    await press("pointercancel", 2);
    await press("pointerup", 1);
    await expect.poll(tapped).toBeGreaterThan(0);
  });
}

/** The time a test of a share is given: three dozen moves on a busy host, several times over. */
const LIMIT = { timeout: 120_000 };

/** The files of the shares, `vectors-<n>.engines.test.ts` beside the module at `url`, in order. */
export function sharesBeside(url: string): string[] {
  return readdirSync(new URL(".", url))
    .filter((file) => /^vectors-[0-9]+\.engines\.test\.ts$/.test(file))
    .sort((a, b) => Number(a.split(/[-.]/)[1]) - Number(b.split(/[-.]/)[1]));
}

/**
 * Deals the vectors among a count of shares, near equal in weight: the heaviest first, each to the
 * share that weighs least so far, the first such share where several do; a tie of weights goes by
 * the file's name. Gives each share's vectors in the list's order.
 */
export function deal<T extends { readonly file: string }>(
  list: readonly T[],
  count: number,
  weight: (item: T) => number,
): T[][] {
  const loads = Array.from({ length: count }, () => 0);
  const owner = new Map<T, number>();
  const heaviest = [...list].sort(
    (a, b) => weight(b) - weight(a) || (a.file < b.file ? -1 : a.file > b.file ? 1 : 0),
  );
  for (const item of heaviest) {
    const share = loads.indexOf(Math.min(...loads));
    owner.set(item, share);
    loads[share] = (loads[share] as number) + weight(item);
  }
  return loads.map((_, share) => list.filter((item) => owner.get(item) === share));
}

/**
 * How long a vector's plays take, as a count: its moves, each waited on — as many taps as a move
 * is made by, where `taps` counts them —, and an opening for each of its sequences, which waits as
 * long, times the openings of each sequence; and the first opening, where the scene is first
 * opened as given.
 */
export function weightOf<Scene, Move>(
  vector: Pick<Played<Scene, Move>, "sequences"> & { readonly scene?: Scene },
  openings = 1,
  first = false,
  taps: (move: Move, scene?: Scene) => number = () => 1,
): number {
  const moves = vector.sequences
    .flat()
    .filter((step) => step.state !== undefined)
    .reduce((sum, step) => sum + taps(step.move, vector.scene), 0);
  return (moves + vector.sequences.length) * openings + (first ? 1 : 0);
}

/** A way a sequence of a vector is opened before its moves are played. */
export type Opening<V> = (tab: Tab, vector: V) => Promise<unknown>;

/** The vector's scene opened with its seed, with reduced motion. */
export const asGiven = (tab: Tab, vector: Pick<Played<unknown, unknown>, "scene" | "seed">) =>
  open(tab, vector.scene, { seed: vector.seed });

/** How a kind's shares play its scene vectors. */
export interface Plays<Scene, Move> {
  readonly kind: string;
  readonly vectors: Read<Played<Scene, Move>>;
  /** The sample `SAMPLE` of the kind's `sample.ts`. */
  readonly sample: readonly string[];
  /** A move as the learner makes it on the widget. */
  readonly touch: (tab: Tab, vector: Played<Scene, Move>, move: Move) => Promise<void>;
  /**
   * How many taps, each a move and a version of its own, the learner makes a move by, where it is
   * more than one — a clock turned by several hours a tap an hour, a peg by weeks and days, as its
   * scene has the buttons —; one where this is left out.
   */
  readonly taps?: (move: Move, scene?: Scene) => number;
  /** How each sequence of a vector's file is opened, each opening played in turn. */
  readonly openings: (file: string) => readonly Opening<Played<Scene, Move>>[];
  /** Whether the scene is first opened as given, once, before its sequences. */
  readonly first?: boolean;
  /** The name of the test of a vector's file played by touch. */
  readonly named: (file: string) => string;
  /** The sample played again with its motion, run by Playwright's clock, in every engine. */
  readonly motion?: {
    readonly openings: readonly Opening<Played<Scene, Move>>[];
    /** How long the clock runs after each move, in milliseconds. */
    readonly run: number;
    readonly named: (file: string) => string;
    /** Whether a vector's scene moves at all: every one does where this is left out. */
    readonly moves?: (file: string) => boolean;
  };
}

/**
 * The plays of a kind whose panel is one SVG, for the module of its plays at `beside`: how long a
 * vector's plays take, as a count — its moves, each waited on, an opening for each sequence, and
 * the first opening, which lays the scene as given —; the files of the shares,
 * `vectors-<n>.engines.test.ts` beside the module, in order; and the plays of the share of the file
 * at a URL — each vector's scene opened as given, then its moves played by touch with reduced
 * motion, and each state held to the vector's, in Chromium every vector, in WebKit and Firefox the
 * sample —, which give how many vectors the share plays in Chromium. Where the panel moves, `run`
 * is how long the clock runs after each move as the sample is played again with its motion.
 */
export function stillPlays<Scene, Move>(
  beside: string,
  plays: Pick<Plays<Scene, Move>, "kind" | "vectors" | "sample" | "touch" | "taps"> & {
    readonly run?: number;
  },
) {
  const { run, ...played } = plays;
  return {
    weight: (vector: Pick<Played<Scene, Move>, "sequences"> & { readonly scene?: Scene }): number =>
      weightOf(vector, 1, true, plays.taps),
    shares: (): string[] => sharesBeside(beside),
    playShare: (url: string): number =>
      playShare(url, {
        ...played,
        openings: () => [asGiven],
        first: true,
        named: (file) => `plays ${file}'s taps by touch and reports its states`,
        ...(run === undefined
          ? {}
          : {
              motion: {
                openings: [
                  (page: Tab, vector: Played<Scene, Move>) =>
                    openPaused(page, vector.scene, vector.seed),
                ],
                run,
                named: (file: string) => `plays ${file}'s taps with their motion`,
              },
            }),
      }),
  };
}

/**
 * The plays of a share of a kind's scene vectors, the share of the file at `url` among the files
 * of the shares, as `deal` gives them out by `weightOf`, so a new vector goes to a share with no
 * change here, and shares take near equal time.
 *
 * Each sequence of a vector's moves is a test of its own, played by touch with reduced motion from
 * each of its openings, and each state held to the vector's: in Chromium every vector, in WebKit
 * and Firefox the sample. Where the kind moves, the sample's vectors are played again with their
 * motion, run by Playwright's clock, in every engine. Each share's file holds that the shares
 * between them play every scene vector of the kind's folder that has a start and that the drawing
 * draws, by `isDrawn` of its `sample.ts` where it has one, each once, since a check plays its own
 * shares alone and sees nothing of the others. Gives how many vectors the share
 * plays in Chromium, which its file holds above none.
 */
export function playShare<Scene, Move>(url: string, plays: Plays<Scene, Move>): number {
  const { kind, vectors, sample, touch, openings, motion } = plays;
  const files = sharesBeside(url);
  const share = files.indexOf(basename(fileURLToPath(url)));
  if (share < 0) throw new Error(`${url} is no file of a share of the vectors`);
  const dealt = (list: typeof vectors, count: (file: string) => number) =>
    deal(list, files.length, ({ file, vector }) =>
      weightOf(vector, count(file), plays.first, plays.taps),
    );
  const mine = (...of: Parameters<typeof dealt>) => dealt(...of)[share] ?? [];
  const sampled = vectors.filter(
    ({ file }) => sample.includes(file) && motion?.moves?.(file) !== false,
  );
  const opened = (file: string) => openings(file).length;
  const touched = (engine: Engine) => mine(playedIn(engine, vectors, sample), opened);
  const moved = motion === undefined ? [] : mine(sampled, () => motion.openings.length);
  // Beyond Chromium a sample may have fewer vectors than the kind has shares: a share left without
  // one starts no browser there, and none for the clock where it plays no motion.
  const busy = engines().filter(
    (engine) =>
      touched(engine).some(({ vector }) => plays.first === true || vector.sequences.length > 0) ||
      moved.some(({ vector }) => vector.sequences.length > 0),
  );

  test(`the shares play every scene vector ${kind} draws once`, LIMIT, async () => {
    const folder = new URL(`../kinds/${kind}/vectors/`, import.meta.url);
    const { isDrawn = () => true }: { isDrawn?: (vector: { scene: unknown }) => boolean } =
      await import(new URL(`./${kind}/sample.ts`, import.meta.url).href);
    const drawn = playable<Played<Scene, Move>>(folder).filter(({ vector }) => isDrawn(vector));
    const played = dealt(vectors, opened).flatMap((list) => list.map(({ file }) => file));
    expect(played.sort((a, b) => (a < b ? -1 : 1))).toEqual(drawn.map(({ file }) => file));
  });

  let built: Bundle;
  // Built beside the other files' browsers, under whose load it can pass a hook's ten seconds.
  beforeAll(async () => {
    built = await bundle(kind);
  }, 60_000);

  describe.each(busy)(
    `the vectors of ${kind}, share ${share + 1} of ${files.length}, in %s`,
    (engine: Engine) => {
      const tabOf = hostOf(kind, engine, () => built);
      // A browser of its own, since the clock once installed stays for the page's life.
      let clocked: TestHost | undefined;
      if (moved.length > 0) {
        beforeAll(async () => {
          clocked = await launch(engine, built);
          await clocked.tab.clock.install({ time: 1_000_000 });
        }, 60_000);

        afterAll(async () => {
          await clocked?.browser.close();
        });

        afterEach(async () => {
          expect(await conformance((clocked as TestHost).tab, kind)).toEqual([]);
        });
      }

      // A test of its own for each vector and each of its sequences, so that the time allowed holds
      // for one sequence, not for all of them, whose count grows with every operation.
      for (const { file, vector } of touched(engine)) {
        const name = plays.named(file);
        if (plays.first === true) {
          test(`${name}: the scene as given`, LIMIT, async () => {
            await asGiven(tabOf(), vector);
          });
        }
        for (const [n, sequence] of vector.sequences.entries()) {
          test(`${name}: sequence ${n + 1} of ${vector.sequences.length}`, LIMIT, async () => {
            const tab = tabOf();
            for (const opening of openings(file)) {
              await opening(tab, vector);
              let version = 0;
              for (const step of sequence) {
                if (step.state === undefined) continue;
                const made = `${file}: ${JSON.stringify(step.move)}`;
                await touch(tab, vector, step.move);
                version += plays.taps?.(step.move, vector.scene) ?? 1;
                const state = await stateAt(tab, version, made);
                await quiet(tab);
                expect(canonicalKey(state), made).toBe(canonicalKey(step.state));
              }
            }
          });
        }
      }

      if (motion === undefined) return;
      for (const { file, vector } of moved) {
        for (const [n, sequence] of vector.sequences.entries()) {
          const name = `${motion.named(file)}: sequence ${n + 1} of ${vector.sequences.length}`;
          test(name, LIMIT, async () => {
            const page = (clocked as TestHost).tab;
            for (const opening of motion.openings) {
              await opening(page, vector);
              let version = 0;
              for (const step of sequence) {
                if (step.state === undefined) continue;
                const made = `${file}: ${JSON.stringify(step.move)}`;
                await touch(page, vector, step.move);
                version += plays.taps?.(step.move, vector.scene) ?? 1;
                const state = await stateAt(page, version, made, POLL);
                expect(canonicalKey(state), made).toBe(canonicalKey(step.state));
                await page.clock.runFor(motion.run);
                await stood(page);
              }
            }
          });
        }
      }
    },
  );
  return mine(vectors, opened).length;
}
