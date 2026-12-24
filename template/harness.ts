// The Playwright harness of the test host: the engines a run takes, a browser of one of them with
// the host's page and the widgets' origin answered by routes, and the waits and reads the tests
// share. Every opening of a widget is held to the protocol by `conformance`.

import { readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { At, Json, Kind } from "../cores/kind.ts";
import { type Bundle, bundle } from "../scripts/bundle.ts";
import { conform } from "./conform.ts";
import {
  HOST,
  hostPage,
  type Kept,
  type Page,
  route,
  type Session,
  type Step,
  WIDGETS,
} from "./host.ts";
import { check } from "./schemas.ts";

const root = fileURLToPath(new URL("../", import.meta.url));

/** The engines of the browsers the platform's host is held to. */
export const ENGINES = ["chromium", "webkit", "firefox"] as const;

export type Engine = (typeof ENGINES)[number];

/**
 * The engines a run takes, from the environment's ENGINES, a list by commas: each check with the
 * browsers sets its one, so that CI runs the engines side by side, a job each; without it, all
 * three.
 */
export function engines(
  environment: Readonly<Record<string, string | undefined>> = process.env,
): Engine[] {
  const value = environment.ENGINES;
  if (value === undefined || value.trim() === "") return [...ENGINES];
  const named = value.split(",").map((name) => name.trim());
  for (const name of named) {
    if (!(ENGINES as readonly string[]).includes(name)) {
      throw new Error(`ENGINES names ${name}, which is none of ${ENGINES.join(", ")}`);
    }
  }
  return ENGINES.filter((engine) => named.includes(engine));
}

/** The name of the test host's own kind, which draws at random and is never released. */
export const TEST_KIND = "dice";

/** The bundle of the test host's own kind, built from template/dice/. */
export function testKind(): Promise<Bundle> {
  return bundle(TEST_KIND, root, fileURLToPath(new URL("./dice/", import.meta.url)));
}

/** A call of a tutor's reply: a handle and its arguments. */
export interface Call {
  readonly handle: string;
  readonly arguments?: Readonly<Record<string, unknown>>;
}

/**
 * Sends a tutor's reply as the platform's host does: its calls in order, each by call with the
 * state's version the reply answers and the reply's batch, and stops at the first that is not
 * done. Gives the answers of the calls sent.
 */
export async function reply(
  tab: Pick<import("playwright").Page, "evaluate">,
  reply: { readonly version: number; readonly batch: number },
  calls: readonly Call[],
): Promise<(Kept & { readonly failed?: string })[]> {
  const answers: (Kept & { readonly failed?: string })[] = [];
  for (const call of calls) {
    const params = {
      handle: call.handle,
      arguments: call.arguments ?? {},
      version: reply.version,
      batch: reply.batch,
    };
    const answer = await tab.evaluate(
      (p) => (globalThis as unknown as Page).host.request("call", p),
      params,
    );
    answers.push(answer);
    if (answer.result?.outcome !== "done") break;
  }
  return answers;
}

/**
 * A move of a kind by its rules in Node, at the version it is played at, as the widget plays it:
 * the state a scenario holds the widget's to. Throws where the rules refuse the move.
 */
export function played<Scene, State extends Json, Move extends Json>(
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

/** A box in CSS pixels. */
export interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** A browser of one engine with the test host's page open in a tab. */
export interface TestHost {
  readonly browser: import("playwright").Browser;
  readonly tab: import("playwright").Page;
  /** Every URL the tab asked for, answered or refused. */
  readonly requested: string[];
  /** How long the routes wait before they answer a path, in milliseconds. */
  readonly delays: Map<string, number>;
}

/** Starts an engine and opens the test host's page with a kind's bundle at the widgets' origin. */
export async function launch(engine: Engine, built: Bundle): Promise<TestHost> {
  const playwright = await import("playwright");
  const browser = await playwright[engine].launch();
  const context = await browser.newContext({ viewport: { width: 700, height: 900 } });
  const requested: string[] = [];
  const delays = new Map<string, number>();
  const page = hostPage({ kind: built.kind, widgets: WIDGETS, scenes: [], form: false });
  await route(context, page, built, { requested, delay: (path) => delays.get(path) ?? 0 });
  const tab = await context.newPage();
  await tab.goto(`${HOST}/`);
  return { browser, tab, requested, delays };
}

/** What the widget sent since it was last opened. */
export function messages(tab: import("playwright").Page): Promise<Kept[]> {
  return tab.evaluate(() => (globalThis as unknown as Page).host.messages) as Promise<Kept[]>;
}

/** The states the widget sent since it was last opened, without the parts that go with each. */
export function statesSent(tab: import("playwright").Page): Promise<Kept[]> {
  return tab.evaluate(() =>
    (globalThis as unknown as Page).host.messages.filter((m) => m.method === "state"),
  ) as Promise<Kept[]>;
}

/** The widget's frame, where the drawing's own document is read: the iframe in the widget's panel, never a neighbour. */
export async function widgetFrame(
  tab: import("playwright").Page,
): Promise<import("playwright").Frame> {
  const frame = await (await tab.$("#widget iframe"))?.contentFrame();
  if (frame === null || frame === undefined) throw new Error("the page holds no widget");
  return frame;
}

/**
 * Waits until the widget has laid out what it last got and sent nothing for 300 ms: the host
 * sizes the iframe after a size, and the widget then sends its parts where the new layout lays
 * them. Two frames of the widget's document come first, so that a resize the widget has still to
 * take is taken, and the time is counted after them, so that a slow engine is waited for.
 */
export async function quiet(tab: import("playwright").Page): Promise<void> {
  // The count alone: the messages themselves grow with a lesson, and every wait would carry them.
  const sent = () => tab.evaluate(() => (globalThis as unknown as Page).host.messages.length);
  let count = -1;
  let still = 0;
  while (true) {
    await widgetFrame(tab)
      .then((frame) =>
        frame.evaluate(
          () =>
            new Promise<void>((resolve) => {
              const page = globalThis as unknown as { requestAnimationFrame(f: () => void): void };
              page.requestAnimationFrame(() => page.requestAnimationFrame(resolve));
            }),
        ),
      )
      .catch(() => undefined);
    const now = await sent();
    still = now === count ? still + 1 : 0;
    if (still === 3) return;
    count = now;
    await tab.waitForTimeout(100);
  }
}

/**
 * Waits until the widget's last parts are laid, not moving. After the iframe's width is changed they
 * may still be the old layout's: a read of the new one waits by `quiet`.
 */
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

/** A point in CSS pixels. */
export interface Point {
  readonly x: number;
  readonly y: number;
}

/**
 * A part where it lies on the host's page: its box, and its outline where it reports one — the
 * faces in sight of a part drawn in depth, whose box takes in its neighbours'.
 */
export interface Placed extends Box {
  readonly outline?: readonly (readonly Point[])[];
}

/** The parts the widget last reported, where they lie on the host's page. */
export async function parts(tab: import("playwright").Page): Promise<Map<string, Placed>> {
  const frame = (await tab.locator("#widget iframe").boundingBox()) as Box;
  const last = (await tab.evaluate(() =>
    [...(globalThis as unknown as Page).host.messages]
      .reverse()
      .find((m) => Array.isArray(m.params?.parts) || Array.isArray(m.result?.parts)),
  )) as Kept | undefined;
  const list = (last?.params?.parts ?? last?.result?.parts ?? []) as readonly {
    readonly id: string;
    readonly box: Box;
    readonly outline?: readonly (readonly Point[])[];
  }[];
  const on = (p: Point) => ({ x: frame.x + p.x, y: frame.y + p.y });
  return new Map(
    list.map((p) => [
      p.id,
      {
        x: frame.x + p.box.x,
        y: frame.y + p.box.y,
        width: p.box.width,
        height: p.box.height,
        ...(p.outline === undefined ? {} : { outline: p.outline.map((poly) => poly.map(on)) }),
      },
    ]),
  );
}

/** The area and the centroid of a polygon, by the shoelace formula. */
function centroid(polygon: readonly Point[]): { readonly area: number } & Point {
  let twice = 0;
  let x = 0;
  let y = 0;
  for (const [i, a] of polygon.entries()) {
    const b = polygon[(i + 1) % polygon.length] as Point;
    const cross = a.x * b.y - b.x * a.y;
    twice += cross;
    x += (a.x + b.x) * cross;
    y += (a.y + b.y) * cross;
  }
  return { area: Math.abs(twice) / 2, x: x / (3 * twice), y: y / (3 * twice) };
}

/**
 * The middle of the widest stretch of the level line through a point that lies within a polygon,
 * by the even-odd rule: within it, where the polygon is not convex and the point is not.
 */
function across(polygon: readonly Point[], { y }: Point): Point {
  const xs = polygon
    .map((a, i) => [a, polygon[(i + 1) % polygon.length] as Point] as const)
    .filter(([a, b]) => a.y < y !== b.y < y)
    .map(([a, b]) => a.x + ((y - a.y) / (b.y - a.y)) * (b.x - a.x))
    .sort((p, q) => p - q);
  let best = { x: Number.NaN, width: -1 };
  for (let i = 0; i + 1 < xs.length; i += 2) {
    const [from, to] = [xs[i] as number, xs[i + 1] as number];
    if (to - from > best.width) best = { x: (from + to) / 2, width: to - from };
  }
  return { x: best.x, y };
}

/**
 * Where a touch lands on a part: on the largest polygon of its outline, which lies on the part
 * alone — on the level line through its centroid, in the middle of the widest stretch of it within
 * the polygon, so a polygon not convex is touched within it too —, or the centre of its box where
 * it reports none. A part drawn in depth has its box over its neighbours', so the centre of its box
 * may lie on another part.
 */
export function pointIn(part: Placed | undefined): Point {
  if (part === undefined) throw new Error("the widget reports no such part");
  const largest = (part.outline ?? [])
    .filter((polygon) => polygon.length >= 3)
    .map((polygon) => ({ polygon, ...centroid(polygon) }))
    .reduce<({ readonly polygon: readonly Point[]; readonly area: number } & Point) | undefined>(
      (best, c) => (best === undefined || c.area > best.area ? c : best),
      undefined,
    );
  if (largest !== undefined && largest.area > 0) return across(largest.polygon, largest);
  return { x: part.x + part.width / 2, y: part.y + part.height / 2 };
}

/** Taps a part where a touch lands on it, as `pointIn` gives. */
export async function tap(tab: import("playwright").Page, part: Placed | undefined): Promise<void> {
  const { x, y } = pointIn(part);
  await tab.mouse.click(x, y);
}

/**
 * What breaks the protocol in every opening of a widget of a kind since the last call, each
 * problem named by the opening's document; the misbehaving widgets of the tests are left out.
 */
export async function conformance(tab: import("playwright").Page, kind: string): Promise<string[]> {
  const sessions = (await tab.evaluate(() =>
    (globalThis as unknown as Page).host.sessions.splice(0),
  )) as Session[];
  return sessions
    .filter((session) => session.document === `${kind}.html`)
    .flatMap((session) =>
      conform(session, check).map((problem) => `${session.document}: ${problem}`),
    );
}

/** A case of spec's conformance tests, as its schema has it, by its file's name. */
export interface Case {
  readonly name: string;
  readonly side: "host" | "widget";
  readonly title: string;
  readonly document?: string;
  readonly steps?: readonly Step[];
  readonly answers?: readonly Answered[];
  readonly must: readonly string[];
}

/** An answer of the widget to a request, as a case of the widget's side lists it. */
export interface Answered {
  readonly id: unknown;
  readonly outcome?: string;
  readonly error?: number;
}

/** The cases of a side of spec's conformance tests, from the copy of the protocol, by name. */
export function cases(side: "host" | "widget", repository: string = root): Case[] {
  const folder = join(repository, "widget-protocol", "conformance", side);
  return readdirSync(folder)
    .filter((file) => file.endsWith(".json"))
    .sort()
    .map((file) => ({
      name: basename(file, ".json"),
      ...JSON.parse(readFileSync(join(folder, file), "utf8")),
    }));
}

/**
 * A widget case's steps as a host speaks them to a bundle of the protocol version given, as the
 * protocol has its runner do: the init of a step marked scene that names the bundle's major
 * version and a minor version no higher than the bundle's names the bundle's own, and every other
 * step stays as the case writes it, an init of another major version or of the draft's among
 * them. Undefined where such an init names a later minor version than the bundle's: the case is
 * then not run, since its messages may be ones the bundle does not know.
 */
export function spokenIn(steps: readonly Step[], version: string): Step[] | undefined {
  const [major, minor] = version.split(".").map(Number) as [number, number];
  let later = false;
  const spoken = steps.map((step) => {
    const message = step.message as { method?: unknown; params?: { protocol?: unknown } };
    const named = step.scene === true && message?.method === "init" ? message.params?.protocol : "";
    const [theirMajor, theirMinor] =
      typeof named === "string" && /^\d+\.\d+$/.test(named) ? named.split(".").map(Number) : [];
    if (theirMajor !== major || theirMinor === undefined) return step;
    if (theirMinor > minor) {
      later = true;
      return step;
    }
    return { ...step, message: { ...message, params: { ...message.params, protocol: version } } };
  });
  return later ? undefined : spoken;
}

/**
 * The answers among the messages the widget sent, as a case lists them: a result by its outcome,
 * ready where it names none, and an error by its code.
 */
export function answersOf(sent: readonly Kept[]): Answered[] {
  return sent
    .filter((message) => message.method === undefined)
    .map((message) =>
      message.error !== undefined
        ? { id: message.id, error: message.error.code }
        : { id: message.id, outcome: String(message.result?.outcome ?? "ready") },
    );
}
