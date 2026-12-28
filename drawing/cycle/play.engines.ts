// What the engines' tests of cycle share: the scene vectors with a start, a move made by touch on
// the parts the widget reports — a hop of several hours a tap an hour, a hop of the peg, round a
// wheel or over a page's dates, a tap of «+7» a week where the scene has it and a tap a day, or the
// handle's one call for more taps than a child would make —, and
// the plays of the vectors, split into shares, as every kind's are in `drawing/play.engines.ts`:
// each vector played at once with reduced motion, and the sample again with its motion. Beside
// them, what the tests of a wheel and of a page read of the frame — the parts' labels, the peg and
// the hops' numbers —, their browser with Playwright's clock, and a day's hop run by it.

import { afterAll, afterEach, beforeAll, expect } from "vitest";
import { isObject } from "../../cores/json.ts";
import { buttonPart, hourButtonPart, hourMinutes } from "../../kinds/cycle/dial.ts";
import { headPart } from "../../kinds/cycle/page.ts";
import { jumpPart, roundPart } from "../../kinds/cycle/parts.ts";
import { roundsOffered } from "../../kinds/cycle/ringPlay.ts";
import { readRingScene } from "../../kinds/cycle/ringScene.ts";
import {
  conformance,
  parts as partsOf,
  messages as sentBy,
  type TestHost,
  widgetFrame,
} from "../../template/harness.ts";
import { HOP_MS } from "../line/layout.ts";
import {
  byHandle,
  click,
  namedIn,
  type OnHost,
  openPaused,
  type Played,
  POLL,
  playable,
  stateAt,
  stillPlays,
  stood,
  type Tab,
} from "../play.engines.ts";
import { SAMPLE } from "./sample.ts";

type Said = { readonly id: string; readonly label: string };

/** What the widget last reported of each part: its label. */
export async function saidOf(page: Tab): Promise<Map<string, Said>> {
  const last = [...(await sentBy(page))]
    .reverse()
    .find((m) => Array.isArray(m.params?.parts) || Array.isArray(m.result?.parts));
  const list = (last?.params?.parts ?? last?.result?.parts ?? []) as Said[];
  return new Map(list.map((part) => [part.id, part]));
}

/** Where the peg is drawn now, its middle, as it stands or flies. */
export async function pegNow(page: Tab): Promise<number[]> {
  const disc = (await widgetFrame(page)).locator("circle.peg:not(.start)");
  return [await disc.getAttribute("cx"), await disc.getAttribute("cy")].map(Number);
}

/** The numbers of the hops written now. */
export const hopsNow = async (page: Tab): Promise<string[]> =>
  (await widgetFrame(page)).locator("text.hop").allTextContents();

/**
 * A browser of its own in the engine with Playwright's clock installed, since the clock once
 * installed stays for the page's life, every message held to the protocol after each test; the
 * tab, once the hook has opened it.
 */
export function clocked(on: OnHost): () => Tab {
  let host: TestHost | undefined;
  beforeAll(async () => {
    host = await on.launch();
    await host.tab.clock.install({ time: 1_000_000 });
  }, 60_000);
  afterAll(async () => {
    await host?.browser.close();
  });
  afterEach(async () => {
    expect(await conformance((host as TestHost).tab, "cycle")).toEqual([]);
  });
  return () => (host as TestHost).tab;
}

/**
 * A tap of «+1» on a scene opened paused, run by the clock: half way the peg has left its start
 * and no number is written; a hop's time on it has landed, its number "1" written and its part
 * reported where it stands.
 */
export async function aDayInAHop(page: Tab, scene: unknown): Promise<void> {
  await openPaused(page, scene);
  const start = await pegNow(page);
  await click(page, (await partsOf(page)).get("on"));
  await stateAt(page, 1, "the hop", POLL);
  const landing = (await partsOf(page)).get("peg");
  await page.clock.runFor(HOP_MS / 2);
  const half = await pegNow(page);
  expect(half).not.toEqual(start);
  expect(await hopsNow(page)).toEqual([]);
  await page.clock.runFor(HOP_MS);
  await stood(page);
  expect(await hopsNow(page)).toEqual(["1"]);
  expect(await pegNow(page)).not.toEqual(half);
  expect((await partsOf(page)).get("peg")).toEqual(landing);
}

type Move =
  | { hop: { clock: string; by: number; minutes?: number } }
  | { hop: { by: number } }
  | { suppose: { clock: string; by: number; hour: "kept" } }
  | { suppose: { by: number; time: string } }
  | { suppose: { length: number } }
  | { suppose: { by: number; apart: number } }
  | { suppose: { answer: number } }
  | { jump: { by: number } | { rounds: number } }
  | { times: number }
  | { begin: string }
  | { choose: string };
export type Vector = Played<unknown, Move>;

/** The scene vectors of cycle with a start, by their files' names. */
export const vectors = playable<Vector>(new URL("../../kinds/cycle/vectors/", import.meta.url));

/** The scene vector of a file. */
export const named = namedIn(vectors);

/** Whether a scene of the wheel hops a week at once, so the panel has «+7». */
const weekly = (scene: unknown): boolean =>
  isObject(scene) &&
  isObject(scene.operations) &&
  isObject(scene.operations.hop) &&
  scene.operations.hop.week === true;

/**
 * The parts a move's taps land on, in turn: a clock's button, of the move's hop where it turns by
 * both, the way it turns, a tap a hop; the
 * peg's «+7» for each week on where the scene has it, then «+1» or «−1» a day a tap; or the clock
 * or the day to choose, or the heading the 1st is laid under; or on a ring the button of the jump,
 * of the rounds or of the next digit. No tap supposes: the tutor's handle does.
 */
export function tapsOf(move: Move, scene?: unknown): string[] {
  if ("choose" in move) return [move.choose];
  if ("begin" in move) return [headPart(move.begin)];
  if ("suppose" in move) return [];
  if ("times" in move) return Array.from({ length: move.times }, () => "times");
  if ("jump" in move) return jumpTaps(move.jump, scene);
  const { hop } = move;
  const days = Math.abs(hop.by);
  const way = hop.by < 0 ? "back" : "on";
  if ("clock" in hop) {
    const part = hop.minutes === hourMinutes ? hourButtonPart : buttonPart;
    return Array.from({ length: days }, () => part(hop.clock, way));
  }
  const weeks = hop.by > 0 && weekly(scene) ? Math.floor(days / 7) : 0;
  return [
    ...Array.from({ length: weeks }, () => "week"),
    ...Array.from({ length: days - 7 * weeks }, () => way),
  ];
}

/** The rounds a scene's panel has a button for; none where the scene is no ring of digits. */
function roundButtons(scene: unknown): readonly number[] {
  const read = readRingScene(scene);
  return read.ok && read.scene.mode === "digits" ? roundsOffered(read.scene) : [];
}

/**
 * The button of a ring a jump taps, and how often: a size of its own, so many rounds where the panel
 * has a button for them, or rounds and places by one.
 */
function jumpTaps(jump: { by: number } | { rounds: number }, scene: unknown): string[] {
  const rests = isObject(scene) && isObject(scene.ring) && "places" in scene.ring;
  if ("by" in jump) {
    return rests ? [jumpPart(jump.by)] : Array.from({ length: jump.by }, () => "on");
  }
  return roundButtons(scene).includes(jump.rounds)
    ? [roundPart(jump.rounds)]
    : Array.from({ length: jump.rounds }, () => roundPart(1));
}

/** The most taps a move is made by: a year's 365 are the handle's, as a fork's option makes them. */
const MOST_TAPS = 24;

/** Whether a move is a hop the handle makes at once, in place of so many taps. */
const atOnce = (move: Move, scene?: unknown): move is Extract<Move, { hop: unknown }> =>
  "hop" in move && tapsOf(move, scene).length > MOST_TAPS;

/** How many moves and versions a move is made by: a tap each, or the handle's one. */
export const taps = (move: Move, scene?: unknown): number =>
  "suppose" in move || atOnce(move, scene) ? 1 : tapsOf(move, scene).length;

/** A move as it is made: a tap on each part it names in turn, or the tutor's call at once. */
export async function touch(page: Tab, vector: Vector, move: Move): Promise<void> {
  if ("suppose" in move) {
    // The handle takes a clock and its hops: that the hour is kept is the move's own word.
    const { hour: _kept, ...args } = { hour: "kept", ...move.suppose };
    return byHandle(page, "suppose", args);
  }
  if (atOnce(move, vector.scene)) return byHandle(page, "hop", move.hop);
  const at = await partsOf(page);
  for (const id of tapsOf(move, vector.scene)) await click(page, at.get(id));
}

/**
 * The plays of the panel: how long a vector's plays take, as a count; the files of the shares,
 * `vectors-<n>.engines.test.ts` beside this module, in order; and the plays of a share of the scene
 * vectors, in Chromium every vector the panel draws, in WebKit and Firefox the sample `SAMPLE`, and
 * the sample again with its motion in every engine, the clock run past a hop after each tap.
 */
export const { weight, shares, playShare } = stillPlays(import.meta.url, {
  kind: "cycle",
  vectors,
  sample: SAMPLE,
  touch,
  taps,
  run: 2 * HOP_MS,
});
