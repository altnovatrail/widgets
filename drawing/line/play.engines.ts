// What the engines' tests of line share: the scene vectors with a start, a move of the kind made by
// touch on the parts the widget reports, a scene opened with its motion, and the plays of the
// vectors, split into shares, as every kind's are in `drawing/play.engines.ts`.
import { type Box, messages, parts as partsOf, quiet } from "../../template/harness.ts";
import type { Page } from "../../template/host.ts";
import {
  asGiven,
  centre,
  click,
  namedIn,
  type Played,
  playable,
  playShare as playShareOf,
  sharesBeside,
  stood,
  type Tab,
  weightOf,
} from "../play.engines.ts";
import { isDrawn, SAMPLE } from "./sample.ts";

type Move = Record<string, unknown>;
export type Vector = Played<
  {
    line: {
      vertical?: boolean;
      closed?: boolean;
      first?: number;
      holds?: readonly (string | null)[];
      things?: Readonly<Record<string, unknown>>;
    };
    operations: Record<string, unknown>;
  },
  Move
>;

/**
 * The scene vectors of line with a start, which a learner plays, by their files' names, but those
 * the drawing does not draw yet.
 */
export const vectors = playable<Vector>(
  new URL("../../kinds/line/vectors/", import.meta.url),
).filter(({ vector }) => isDrawn(vector));

/** The scene vector of a file. */
export const named = namedIn(vectors);

/**
 * A stroke across the line at a place, as a saw cuts, through the place's box the widget reports:
 * a row's down through it, an upright line's across, a ring's out from its middle through it.
 */
export async function stroke(
  page: Tab,
  scene: Vector["scene"],
  box: Box | undefined,
  at: ReadonlyMap<string, Box>,
): Promise<void> {
  if (box === undefined) throw new Error("the widget reports no such place");
  let from: { x: number; y: number };
  let to: { x: number; y: number };
  const c = centre(box);
  if (scene.line.closed === true) {
    const places = [...at.entries()]
      .filter(([id]) => /^[0-9]+$/.test(id))
      .map(([, b]) => centre(b));
    const middle = {
      x: places.reduce((s, p) => s + p.x, 0) / places.length,
      y: places.reduce((s, p) => s + p.y, 0) / places.length,
    };
    const length = Math.hypot(c.x - middle.x, c.y - middle.y);
    const out = { x: (c.x - middle.x) / length, y: (c.y - middle.y) / length };
    from = { x: c.x - out.x * 20, y: c.y - out.y * 20 };
    to = { x: c.x + out.x * 20, y: c.y + out.y * 20 };
  } else if (scene.line.vertical === true) {
    from = { x: box.x + 2, y: c.y };
    to = { x: box.x + box.width - 2, y: c.y };
  } else {
    from = { x: c.x, y: box.y + 4 };
    to = { x: c.x, y: box.y + box.height - 2 };
  }
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 8 });
  await page.mouse.up();
}

/** Whether a place is one to fill on the scene's line: the "?" or empty, by what the scene gives it. */
function toFill(scene: Vector["scene"], place: number): boolean {
  const held = scene.line.holds?.[place - (scene.line.first ?? 0)];
  return held === undefined || held === null || held === "?";
}

/**
 * A move of the kind as the learner makes it on the widget: a place tapped for a post, or for a cut
 * where the scene has no posts to put, else a stroke across the line there; a jump's button
 * pressed; a fill as a place tapped and then the thing in Pip's box; a choice as the thing in the
 * box tapped; a mark of a gear's way as the gear tapped and then the way on the panel. Where the
 * scene plays fills, a tap on a place to fill chooses it, so a post there is
 * a second tap. A supposition has no gesture — a lesson's fork plays it by its option, the tutor by
 * its handle —, so it is the handle's call, at the version the widget last reported. A change of a
 * queue as `change` sets it out.
 */
export async function touch(page: Tab, scene: Vector["scene"], move: Move): Promise<void> {
  const [op] = Object.keys(move) as [string];
  const inner = move[op];
  if (op === "suppose") return suppose(page, inner);
  if (op === "change") return change(page, scene, inner as Record<string, string>);
  const at = await partsOf(page);
  if (op === "jump") return click(page, at.get(inner as string));
  if (op === "choose") return click(page, at.get(`box-${inner as string}`));
  const { at: number, thing, way } = inner as { at: number; thing?: string; way?: string };
  const place = String(number);
  if (op === "turn") {
    await click(page, at.get(place));
    return click(page, at.get(`way-${way as string}`));
  }
  if (op === "fill") {
    await click(page, at.get(place));
    return click(page, at.get(`box-${thing as string}`));
  }
  if (op === "cut" && Object.hasOwn(scene.operations, "post")) {
    return stroke(page, scene, at.get(place), at);
  }
  if (Object.hasOwn(scene.operations, "fill") && toFill(scene, number)) {
    await click(page, at.get(place));
  }
  return click(page, at.get(place));
}

/**
 * A change of a queue by touch, its names' places read off the state the widget last reported, or
 * off the scene before any: a name passing, a tap on it and then on the place just in front; a name
 * leaving, a tap on it and then the button of leaving, once the widget reports it; a name joining,
 * a tap on the first empty place behind the queue and then on the name in Pip's box.
 */
async function change(
  page: Tab,
  scene: Vector["scene"],
  inner: Readonly<Record<string, string>>,
): Promise<void> {
  const line = scene.line;
  const holds = line.holds ?? [];
  const isName = (id: string | null | undefined) =>
    id !== null && id !== undefined && (line.things?.[id] as { name?: string })?.name !== undefined;
  const start = holds.findIndex(isName);
  const front = (line.first ?? 0) + start;
  const reported = (await messages(page)).filter((m) => m.method === "state").at(-1);
  const kept = (reported?.params?.state as { queue?: readonly string[] } | undefined)?.queue;
  const queue = kept ?? (holds.slice(start).filter(isName) as string[]);
  const placeOf = (name: string) => String(front + queue.indexOf(name));
  const at = await partsOf(page);
  if (inner.joins !== undefined) {
    await click(page, at.get(String(front + queue.length)));
    return click(page, at.get(`box-${inner.joins}`));
  }
  const name = inner.passes ?? inner.leaves;
  if (name === undefined || !queue.includes(name)) {
    throw new Error(`no change of a name in the queue to make by touch: ${JSON.stringify(inner)}`);
  }
  await click(page, at.get(placeOf(name)));
  if (inner.passes !== undefined) {
    return click(page, at.get(String(front + queue.indexOf(name) - 1)));
  }
  await page.waitForFunction(() => {
    const last = (globalThis as unknown as Page).host.messages
      .filter((m) => m.method === "parts")
      .at(-1);
    return (last?.params?.parts as readonly { id: string }[] | undefined)?.some(
      (p) => p.id === "leaves",
    );
  });
  return click(page, (await partsOf(page)).get("leaves"));
}

/** The handle of a supposition called at the version the widget last reported, a batch of its own. */
async function suppose(page: Tab, args: unknown): Promise<void> {
  const reported = (await messages(page)).filter((m) => m.method === "state").at(-1);
  const version = (reported?.params?.version as number | undefined) ?? 0;
  const answer = await page.evaluate(
    (params) => (globalThis as unknown as Page).host.request("call", params),
    { handle: "suppose", arguments: args, version, batch: version + 1 },
  );
  if ((answer as { result?: { outcome?: string } }).result?.outcome !== "done") {
    throw new Error(`the supposition was not made: ${JSON.stringify(answer)}`);
  }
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

/** How long a vector's plays take, as a count: its moves, each waited on, and an opening for each sequence. */
export const weight = (vector: Pick<Vector, "sequences">): number => weightOf(vector);

/** The files of the shares,`vectors-<n>.engines.test.ts` beside this module, in order. */
export const shares = (): string[] => sharesBeside(import.meta.url);

/**
 * The plays of a share of the scene vectors, the share of the file at `url`: each vector's moves
 * played by touch with reduced motion and each state held to the vector's, in Chromium every
 * vector, in WebKit and Firefox the sample `SAMPLE`; the sample's vectors played again with their
 * motion, run by Playwright's clock, in every engine. Gives how many vectors the share plays in
 * Chromium, which its file holds above none.
 */
export function playShare(url: string): number {
  return playShareOf(url, {
    kind: "line",
    vectors,
    sample: SAMPLE,
    touch: (page, vector, move) => touch(page, vector.scene, move),
    openings: () => [asGiven],
    named: (file) => `plays ${file}'s moves by touch and reports its states`,
    motion: {
      openings: [(page, vector) => openPaused(page, vector.scene, vector.seed)],
      run: 1000,
      named: (file) => `plays ${file}'s moves with their motion`,
    },
  });
}
