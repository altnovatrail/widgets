// What the engines' tests of bars share: the scene vectors with a start, a move made by touch on
// the parts the widget reports — things added, heads grown, rounds dealt, boxes packed or years
// passed a tap each, a thing moved between rows by a tap on it and one on the row it goes to, ten
// of a kind in packs by a tap on a pack, two things paired by a tap on each, a thing taken back by
// a tap on the last added, a head swapped by a tap on a card, a part of a strip or of a row cut or
// moved by its button —, and the plays of the vectors, split into shares, as every kind's are in
// `drawing/play.engines.ts`: each vector played at once with reduced motion, and the sample again
// with its motion.

import { countsOf, standing } from "../../kinds/bars/counts.ts";
import type { DoublingMove } from "../../kinds/bars/doubling.ts";
import { things as bars, bars as whole } from "../../kinds/bars/index.ts";
import type { Move } from "../../kinds/bars/kind.ts";
import type { LeastMove } from "../../kinds/bars/least.ts";
import type { AnyMove } from "../../kinds/bars/modes.ts";
import {
  type PointsMove,
  type PointsScene,
  type PointsState,
  swappedOf,
} from "../../kinds/bars/points.ts";
import { headPart } from "../../kinds/bars/pointsParts.ts";
import { headsGroup, packOf } from "../../kinds/bars/scene.ts";
import type { StoreMove } from "../../kinds/bars/store.ts";
import type { StripsMove, StripsState } from "../../kinds/bars/stripsKind.ts";
import { cutButton, cutPiece, numberPart } from "../../kinds/bars/stripsParts.ts";
import type { TenfoldMove, TenfoldScene } from "../../kinds/bars/tenfold.ts";
import { parts as partsOf, messages as sentBy, widgetFrame } from "../../template/harness.ts";
import type { Page } from "../../template/host.ts";
import {
  byHandle,
  click,
  namedIn,
  type Played,
  POLL,
  playable,
  stillPlays,
  type Tab,
} from "../play.engines.ts";
import { doublingPanel } from "./doublingShown.ts";
import { movedParts } from "./gesture.ts";
import { jobPanel } from "./jobShown.ts";
import { leastPanel } from "./leastShown.ts";
import { CELL_MS } from "./motion.ts";
import { percentPanel } from "./percentShown.ts";
import { plansPanel } from "./plansShown.ts";
import { ratioPanel } from "./ratioShown.ts";
import { SAMPLE } from "./sample.ts";
import { storePanel } from "./storeShown.ts";
import { markPart } from "./tenfoldShown.ts";

export type Vector = Played<unknown, AnyMove>;

/** The scene vectors of bars with a start, by their files' names. */
export const vectors = playable<Vector>(new URL("../../kinds/bars/vectors/", import.meta.url));

/** The scene vector of a file. */
export const named = namedIn(vectors);

/**
 * How many states a move is made by: one for each thing added, taken back, head grown or gone back,
 * round dealt, box packed, year passed or gone back, or thing moved — a thing moved by two taps, the first no
 * move, ten of a kind in packs by a pack —, a choice or a pair one.
 */
export const taps = (move: AnyMove, scene?: unknown): number => {
  if (ofStrips(move)) return "cut" in move ? move.cut.count : tapsTaking(move);
  if ("swap" in move) return Math.abs(move.swap.count);
  if ("shift" in move) return move.shift;
  if ("group" in move) return Math.abs(move.group);
  if ("hour" in move) return Math.abs(move.hour);
  if ("lengthen" in move) return Math.abs(move.lengthen.count);
  if ("growth" in move) return Math.abs(move.growth);
  if ("takers" in move) return Math.abs(move.takers);
  if ("add" in move) return move.add.count;
  if ("take" in move) return move.take.count;
  if ("grow" in move) return Math.abs(move.grow.count);
  if ("deal" in move) return move.deal.count;
  if ("pack" in move) return move.pack.count;
  if ("year" in move) return Math.abs(move.year.count);
  if ("move" in move) return movedBy(move.move.count, move.move.thing, scene);
  return 1;
};

/** Whether a move is one of strips but a tap on an option, which either mode plays alike. */
const ofStrips = (move: AnyMove): move is Exclude<StripsMove, { choose: string }> =>
  "cut" in move || "write" in move || "suppose" in move || ("take" in move && "bar" in move.take);

const tapsTaking = (move: StripsMove): number => ("take" in move ? Math.abs(move.take.count) : 1);

/** The taps that move as many things: a pack for each ten of a kind in packs, the rest one each. */
function movedBy(count: number, thing: string | undefined, scene: unknown): number {
  const read = bars.read(scene);
  const packs = read.ok && thing !== undefined && read.scene.things.get(thing)?.packs === true;
  return packs ? Math.floor(count / packOf) + (count % packOf) : count;
}

/** The version of the widget's last reported parts; -1 before any. */
const partsVersion = (page: Tab): Promise<number> =>
  page.evaluate(() => {
    const parts = (globalThis as unknown as Page).host.messages.filter((m) => m.method === "parts");
    return (parts.at(-1)?.params?.version as number | undefined) ?? -1;
  });

/** Waits for the parts of a state past the version given, which the widget reports at once. */
const partsPast = (page: Tab, before: number): Promise<unknown> =>
  page.waitForFunction(
    (v) =>
      (globalThis as unknown as Page).host.messages.some(
        (m) => m.method === "parts" && (m.params?.version as number) > v,
      ),
    before,
    POLL,
  );

/**
 * Things moved between rows as the learner moves them: a tap on the last thing of the row they
 * leave — of the kind the move names, or the row's last, as the kind takes one where it names none;
 * a pack of the kind while ten or more are still to move —, read off the state the widget sent
 * last, and a tap on the row they join.
 */
async function moveBy(page: Tab, vector: Vector, move: Extract<Move, { move: unknown }>) {
  const read = bars.read(vector.scene);
  if (!read.ok) throw new Error("a scene the kind does not take");
  const { from, to, count, thing } = move.move;
  let left = count;
  while (left > 0) {
    const before = await partsVersion(page);
    const own = standing(read.scene, countsOf(read.scene, await stateNow(page, vector))).filter(
      (st) => st.group === from && (thing === undefined || st.thing === thing),
    );
    const pack = left >= packOf ? own.filter((st) => st.ten).at(-1) : undefined;
    const last = pack ?? own.filter((st) => !st.ten).at(-1);
    const parts = await partsOf(page);
    await click(page, parts.get(last?.part ?? ""));
    await (await widgetFrame(page)).locator(".picked").first().waitFor({ timeout: POLL.timeout });
    await click(page, parts.get(to));
    left -= last?.ten === true ? packOf : 1;
    if (left > 0) await partsPast(page, before);
  }
}

/** The state the widget sent last, or the vector's start. */
async function stateNow(page: Tab, vector: Vector): Promise<unknown> {
  const sent = (await sentBy(page)).filter((m) => m.method === "state");
  return sent.at(-1)?.params?.state ?? (vector.start as { state?: unknown }).state;
}

/** Two things paired as the learner pairs them: a tap on the first, then one on the second. */
async function pairBy(page: Tab, move: Extract<Move, { pair: unknown }>) {
  const [x, y] = move.pair.things;
  const parts = await partsOf(page);
  await click(page, parts.get(x));
  await (await widgetFrame(page)).locator(".picked").first().waitFor({ timeout: POLL.timeout });
  await click(page, parts.get(y));
}

/**
 * Things taken back as the learner takes them, one at a time: a tap on the last thing of the kind
 * in the group, or on the last head grown, read off the state the widget sent last, each after the
 * parts of the tap before.
 */
async function takeBy(
  page: Tab,
  vector: Vector,
  back: { from: string; thing: string; count: number },
) {
  const read = bars.read(vector.scene);
  if (!read.ok) throw new Error("a scene the kind does not take");
  const { from, thing, count } = back;
  for (let i = 0; i < count; i++) {
    const before = await partsVersion(page);
    const last = standing(read.scene, countsOf(read.scene, await stateNow(page, vector)))
      .filter((st) => st.group === from && st.thing === thing)
      .at(-1);
    await click(page, (await partsOf(page)).get(last?.part ?? ""));
    if (i + 1 < count) await partsPast(page, before);
  }
}

/**
 * A move on strips: a tap on the button that cuts for each cut, on the next part of the last cut or
 * the last one crossed out for each part taken or given back, read off the state the widget sent
 * last, or on a number; a number supposed, which no tap makes, by its handle.
 */
async function touchStrips(
  page: Tab,
  vector: Vector,
  move: Exclude<StripsMove, { choose: string }>,
): Promise<void> {
  if ("suppose" in move) {
    const { suppose } = move;
    // A scene of percents, of two plans or of a job supposes at its "?" by the same handle.
    const args =
      "unit" in suppose
        ? { of: "unit", number: suppose.unit }
        : { of: "asked", number: suppose.asked };
    return byHandle(page, "suppose", args);
  }
  for (let i = 0; i < taps(move); i++) {
    const before = await partsVersion(page);
    let id =
      "write" in move ? numberPart(move.write) : cutButton("cut" in move ? move.cut.bar : "");
    if ("take" in move) {
      const { bar, count } = move.take;
      const taken = ((await stateNow(page, vector)) as StripsState).cuts?.[bar] as number[];
      id = cutPiece(bar, taken.length, (taken.at(-1) ?? 0) + (count > 0 ? 1 : 0));
    }
    await click(page, (await partsOf(page)).get(id));
    if (i + 1 < taps(move)) await partsPast(page, before);
  }
}

/** Heads swapped or given back: a tap on the last card of the row each leaves. */
async function touchPoints(
  page: Tab,
  vector: Vector,
  move: Extract<PointsMove, { swap: unknown }>,
): Promise<void> {
  const read = whole.read(vector.scene);
  if (!read.ok) throw new Error("a scene the kind does not take");
  const scene = read.scene as PointsScene;
  for (let i = 0; i < taps(move); i++) {
    const before = await partsVersion(page);
    const swapped = swappedOf(scene, (await stateNow(page, vector)) as PointsState);
    const [first, second] = scene.kinds;
    const id =
      move.swap.count > 0 ? headPart(first.id, scene.free - swapped) : headPart(second.id, swapped);
    await click(page, (await partsOf(page)).get(id));
    if (i + 1 < taps(move)) await partsPast(page, before);
  }
}

/**
 * A move as the learner makes it: a tap on its button or its option, once for each thing. A thing
 * added past its group's room moves what lies under it, the group's own button among them, so
 * each tap after the first waits for the parts of the state the tap before played and lands where
 * they stand; the widget reports them at once, before any motion of the bar ends.
 */
export async function touch(page: Tab, vector: Vector, move: AnyMove): Promise<void> {
  if (ofStrips(move)) return touchStrips(page, vector, move);
  if ("swap" in move) return touchPoints(page, vector, move);
  if ("split" in move || "divide" in move || "shift" in move) {
    const at = "split" in move ? ratioPanel.tapped(move) : percentPanel.tapped(move);
    return touchPart(page, vector, move, at[0]);
  }
  if ("group" in move) return touchPart(page, vector, move, plansPanel.tapped(move)[0]);
  if ("slice" in move || "hour" in move) {
    return touchPart(page, vector, move, jobPanel.tapped(move)[0]);
  }
  if ("help" in move || "close" in move || "mark" in move || "lay" in move) {
    return touchLaid(page, vector, move);
  }
  if ("lengthen" in move) return touchPart(page, vector, move, leastPanel.tapped(move)[0]);
  if ("growth" in move || "takers" in move) {
    return touchPart(page, vector, move, storePanel.tapped(move)[0]);
  }
  if ("move" in move) return moveBy(page, vector, move);
  if ("pair" in move) return pairBy(page, move);
  if ("take" in move) return takeBy(page, vector, move.take);
  if ("grow" in move && move.grow.count < 0) {
    const read = bars.read(vector.scene);
    const heads = read.ok ? headsGroup(read.scene.groups)?.heads : null;
    if (heads == null) throw new Error("a scene that shows no heads");
    const { in: from, count } = move.grow;
    return takeBy(page, vector, { from, thing: heads.grown, count: -count });
  }
  return touchPart(page, vector, move, movedParts({ move })[0]);
}

/** A helper, two closed or shares painted by a tap; every strip laid at once, no tap, by its handle. */
async function touchLaid(
  page: Tab,
  vector: Vector,
  move: Extract<
    DoublingMove | TenfoldMove | LeastMove | StoreMove,
    { help: number } | { close: number } | { mark: number } | { lay: readonly number[] }
  >,
): Promise<void> {
  if ("lay" in move) return byHandle(page, "lay", { lengths: [...move.lay] });
  if (!("mark" in move)) return touchPart(page, vector, move, doublingPanel.tapped(move)[0]);
  const read = whole.read(vector.scene);
  if (!read.ok) throw new Error("a scene the kind does not take");
  return touchPart(page, vector, move, markPart(read.scene as TenfoldScene, move.mark));
}

/** A tap on a part for each time the move takes one, each after the parts of the tap before. */
async function touchPart(
  page: Tab,
  vector: Vector,
  move: AnyMove,
  id: string | undefined,
): Promise<void> {
  if (id === undefined) throw new Error(`no tap makes ${JSON.stringify(move)}`);
  for (let i = 0; i < taps(move); i++) {
    const before = await partsVersion(page);
    const part = (await partsOf(page)).get(id);
    if (part === undefined)
      throw new Error(`${JSON.stringify(vector.scene).slice(0, 80)}: no part ${id}`);
    await click(page, part);
    if (i + 1 < taps(move)) await partsPast(page, before);
  }
}

/**
 * The plays of the panel: how long a vector's plays take, as a count; the files of the shares,
 * `vectors-<n>.engines.test.ts` beside this module, in order; and the plays of a share of the scene
 * vectors, in Chromium every vector the panel draws, in WebKit and Firefox the sample `SAMPLE`, and
 * the sample again with its motion in every engine, the clock run past a thing's cells filling
 * after each tap.
 */
export const { weight, shares, playShare } = stillPlays(import.meta.url, {
  kind: "bars",
  vectors,
  sample: SAMPLE,
  touch,
  taps,
  run: 2 * 4 * CELL_MS,
});
