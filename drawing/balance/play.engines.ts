// What the engines' tests of balance share: the scene vectors with a start that the panel plays, a
// move made by touch on the parts the widget reports, and the plays of the vectors, split into
// shares, as every kind's are in `drawing/play.engines.ts`. The panel has no motion, so each
// vector is played once, at once.

import { balance } from "../../kinds/balance/index.ts";
import type { End } from "../../kinds/balance/lever.ts";
import { isLever, leverStanding } from "../../kinds/balance/leverKind.ts";
import { rowItemsOf } from "../../kinds/balance/parts.ts";
import { isTrial } from "../../kinds/balance/trial.ts";
import { parts as partsOf, statesSent } from "../../template/harness.ts";
import {
  byHandle,
  click,
  namedIn,
  type Played,
  playable,
  stillPlays,
  type Tab,
} from "../play.engines.ts";
import { leverTapped } from "./leverGesture.ts";
import { isDrawn, SAMPLE } from "./sample.ts";
import { trialTapOn } from "./trialGesture.ts";

type WeighMove =
  | { off: string; balance: number; count?: number }
  | { swap: string; balance: number | "?"; by: number }
  | { share: number; balance: number };
type PanSupposition =
  | { take: string; from: string; balance: number; count?: number }
  | { put: string; on: string; balance: number; count?: number };
type BeamMove =
  | { distance: { group: End; number: number } }
  | { shift: { group: End; by?: number; to?: number } }
  | { place: number };
type Move =
  | WeighMove
  | { suppose: PanSupposition }
  | { suppose: { shape: string; number: number } }
  | { suppose: { together: number } }
  | { choose: string | number }
  | { order: { at: number; thing: string } }
  | { suppose: { thing: string } }
  | { swap: { shape: string; number: number } }
  | { take: { thing: string; row: number } }
  | { suppose: { take: string | number; from: string; row: number } }
  | { join: number }
  | { halve: true }
  | { share: true }
  | { put: number; on: "left" | "right" | "beside" }
  | { weigh: true | { left: number[]; right: number[] } }
  | BeamMove;
export type Vector = Played<unknown, Move>;

/**
 * The scene vectors of balance with a start that the panel plays by touch, by their files' names.
 */
export const vectors = playable<Vector>(
  new URL("../../kinds/balance/vectors/", import.meta.url),
).filter(({ vector }) => isDrawn(vector));

/** The first copy of a shape on the rows, which a tap chooses it by. */
function firstCopy(vector: Vector, shape: string): string {
  const read = balance.read(vector.scene);
  if (!read.ok) throw new Error("the vector's scene is no scene of balance");
  const first = rowItemsOf(read.scene).find(
    (it) => "thing" in it.token && it.token.thing === shape,
  );
  if (first === undefined) throw new Error(`no copy of ${shape} lies on the rows`);
  return first.id;
}

/** Whether a move is one on the balances of things: off, share, or a swap of a thing. */
const isWeigh = (move: Move): move is WeighMove =>
  "off" in move || "balance" in move || ("swap" in move && typeof move.swap === "string");

/**
 * The first copy of a thing on a pan the widget reports, by the pan's part: the thing once on it,
 * "b1-left-melon", or its first of two or more, "b1-left-melon-1".
 */
function copyOn(parts: ReadonlyMap<string, unknown>, pan: string, thing: string): string {
  for (const id of [`${pan}-${thing}`, `${pan}-${thing}-1`]) if (parts.has(id)) return id;
  throw new Error(`no ${thing} lies on ${pan}`);
}

/** How many of a thing lie on a pan, by the parts of its copies the widget reports. */
function countOn(parts: ReadonlyMap<string, unknown>, pan: string, thing: string): number {
  if (parts.has(`${pan}-${thing}`)) return 1;
  let n = 0;
  while (parts.has(`${pan}-${thing}-${n + 1}`)) n += 1;
  return n;
}

/**
 * The pan of a balance that holds a thing, by the parts the widget reports, or of the "?", whose
 * right pan is the one a move changes.
 */
function panOf(parts: ReadonlyMap<string, unknown>, at: number | "?", thing: string): string {
  if (at === "?") return "asked-right";
  const id = `b${at}`;
  const pan = [`${id}-left`, `${id}-right`].find((p) => countOn(parts, p, thing) > 0);
  if (pan === undefined) throw new Error(`no ${thing} lies on ${id}`);
  return pan;
}

/**
 * A move on the balances as the learner makes it: a thing off both pans by a tap on it on its left
 * pan and then on its right; a swap by a tap on the thing where it lies and then where it lies
 * alone on the balance that weighs it; a share by a tap on a thing of the balance as many as the
 * share, then on the balance's share pill.
 */
async function weighTouch(page: Tab, things: readonly string[], move: WeighMove): Promise<void> {
  const parts = await partsOf(page);
  if ("off" in move && move.count !== undefined) {
    const { off, ...rest } = move;
    return byHandle(page, "off", { thing: off, ...rest });
  }
  if ("off" in move) {
    await click(page, parts.get(copyOn(parts, `b${move.balance}-left`, move.off)));
    await click(page, (await partsOf(page)).get(copyOn(parts, `b${move.balance}-right`, move.off)));
    return;
  }
  if ("swap" in move) {
    const pan = panOf(parts, move.balance, move.swap);
    await click(page, parts.get(copyOn(parts, pan, move.swap)));
    const by = panOf(parts, move.by, move.swap);
    await click(page, (await partsOf(page)).get(copyOn(parts, by, move.swap)));
    return;
  }
  const pans = [`b${move.balance}-left`, `b${move.balance}-right`];
  const on = pans
    .flatMap((pan) => things.map((thing) => ({ pan, thing })))
    .find(({ pan, thing }) => countOn(parts, pan, thing) === move.share);
  if (on === undefined) throw new Error(`no thing of ${move.share} lies on b${move.balance}`);
  await click(page, parts.get(copyOn(parts, on.pan, on.thing)));
  await click(page, (await partsOf(page)).get(`b${move.balance}-share`));
}

/**
 * A move of the learner's weighing: a tap on the thing where a tap makes that move at the state last
 * sent, and on the button; a thing put elsewhere, and pans laid and weighed at once, are their
 * handles' calls.
 */
async function trialTouch(
  page: Tab,
  vector: Vector,
  move: Extract<Move, { put: unknown } | { weigh: unknown }>,
): Promise<void> {
  const parts = await partsOf(page);
  if ("weigh" in move) {
    if (move.weigh !== true) return byHandle(page, "weigh", move.weigh);
    return click(page, parts.get("weigh"));
  }
  const read = balance.read(vector.scene);
  if (!read.ok || !isTrial(read.scene))
    throw new Error("the vector's scene weighs no things alike");
  const sent = (await statesSent(page)).at(-1)?.params as { readonly state?: unknown } | undefined;
  const id = `thing-${move.put}`;
  const box = { x: 0, y: 0, width: 0, height: 0 };
  const tapped = trialTapOn(read.scene, sent?.state, { id, box, alike: move.put });
  if ("on" in tapped && tapped.on === move.on) return click(page, parts.get(id));
  return byHandle(page, "put", { thing: move.put, on: move.on });
}

/**
 * A move on a beam: a tap on the distance and then on its number, or on the button that makes it; a
 * group set at once, or moved by what no button moves, is its handle's call.
 */
async function beamTouch(page: Tab, vector: Vector, move: BeamMove): Promise<void> {
  const read = balance.read(vector.scene);
  if (!read.ok || !isLever(read.scene)) throw new Error("the vector's scene is no beam");
  const scene = read.scene;
  const sent = (await statesSent(page)).at(-1)?.params as { readonly state?: unknown } | undefined;
  const ids = leverTapped(scene, move, leverStanding(scene, sent?.state).pivot);
  for (const id of ids) await click(page, (await partsOf(page)).get(id));
  if (ids.length > 0) return;
  if ("shift" in move) return byHandle(page, "shift", move.shift);
  if ("place" in move) return byHandle(page, "place", { at: move.place });
}

/** The scene vector of a file. */
export const named = namedIn(vectors);

/**
 * A move as the learner makes it, on the parts the widget reports: a choice or a supposition by a
 * tap on its option, a thing put on the row by a tap on its place and then on its option; on rows,
 * a number chosen by a tap on it in the row of options, and a number written in a shape by a tap on the
 * shape's first copy and then on the number, a row added into the new row or taken off it by a tap on it
 * and half of the new row or its share taken by a tap on its button. On a fork a tap on a thing's option supposes it, so a
 * choice of a thing there is no tap's and fails. Beside the box, a take off both sides of a row and
 * a supposition off one side have no gesture — a lesson's fork plays them by its options, the tutor
 * by their handles —, so each is its handle's call; so are several of a thing off both pans at once
 * and a supposition on one pan, a fork's too.
 */
export async function touch(page: Tab, vector: Vector, move: Move): Promise<void> {
  const scene = vector.scene as { suppose?: unknown; things?: Record<string, unknown> };
  if ("put" in move || "weigh" in move) return trialTouch(page, vector, move);
  if ("distance" in move || "shift" in move || "place" in move) {
    return beamTouch(page, vector, move);
  }
  if (isWeigh(move)) return weighTouch(page, Object.keys(scene.things ?? {}), move);
  if ("join" in move || "halve" in move || "share" in move) {
    const button = "halve" in move ? "halve" : "share";
    await click(page, (await partsOf(page)).get("join" in move ? `row-${move.join}` : button));
    return;
  }
  if ("take" in move) return byHandle(page, "take", move.take);
  if ("swap" in move) {
    await click(page, (await partsOf(page)).get(firstCopy(vector, move.swap.shape)));
    await click(page, (await partsOf(page)).get(`number-${move.swap.number}`));
    return;
  }
  if ("choose" in move && typeof move.choose === "number") {
    await click(page, (await partsOf(page)).get(`number-${move.choose}`));
    return;
  }
  if ("choose" in move && scene.suppose === true && scene.things?.[move.choose] !== undefined) {
    throw new Error(`no tap chooses the thing ${move.choose} on a fork: a tap there supposes it`);
  }
  if ("order" in move) {
    await click(page, (await partsOf(page)).get(`order-${move.order.at}`));
    await click(page, (await partsOf(page)).get(`option-${move.order.thing}`));
    return;
  }
  const tapped = "choose" in move ? { thing: move.choose } : move.suppose;
  if ("take" in tapped || "put" in tapped || "shape" in tapped || "together" in tapped)
    return byHandle(page, "suppose", tapped);
  await click(page, (await partsOf(page)).get(`option-${tapped.thing}`));
}

/**
 * The plays of a panel with no motion: how long a vector's plays take, as a count; the files of
 * the shares, `vectors-<n>.engines.test.ts` beside this module, in order; and the plays of a share
 * of the scene vectors, in Chromium every vector the panel plays, in WebKit and Firefox the sample
 * `SAMPLE`.
 */
export const { weight, shares, playShare } = stillPlays(import.meta.url, {
  kind: "balance",
  vectors,
  sample: SAMPLE,
  touch,
});
