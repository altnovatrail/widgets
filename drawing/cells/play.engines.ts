// What the engines' tests of cells share: the scene vectors with a start, a move of the kind made
// by touch on the parts the widget reports, a scene opened with its motion and from the eye's
// other place, with Playwright's clock and without it; and the plays of the vectors, split into
// shares, as every kind's are in `drawing/play.engines.ts`.
import { expect } from "vitest";
import { aloneNames } from "../../kinds/cells/alone.ts";
import { pullPart } from "../../kinds/cells/aloneParts.ts";
import { productOf } from "../../kinds/cells/factors.ts";
import { cells as kind } from "../../kinds/cells/index.ts";
import { OPTION, optionPart } from "../../kinds/cells/options.ts";
import {
  cardPart,
  leafPart,
  MIRROR_PART,
  splitPart,
  TURN_PART,
  UNFOLD_PART,
  UNTOLD_PART,
} from "../../kinds/cells/parts.ts";
import { UNTOLD } from "../../kinds/cells/pile.ts";
import type { Arrow } from "../../kinds/cells/strip.ts";
import { type Diamond, sidePart } from "../../kinds/cells/triangles.ts";
import {
  type Box,
  parts as partsOf,
  quiet,
  messages as sentBy,
  settled,
  widgetFrame,
} from "../../template/harness.ts";
import type { Page } from "../../template/host.ts";
import {
  asGiven,
  byHandle,
  centre,
  click,
  drag,
  namedIn,
  open,
  type Played,
  POLL,
  playable,
  playShare as playShareOf,
  sharesBeside,
  stood,
  type Tab,
} from "../play.engines.ts";
import { SIDE_REST } from "./flatCuts.ts";
import { layTaps, piecesOf, turnSaid } from "./flatPieces.ts";
import { boxThingPart } from "./flatSquare.ts";
import { arrowPart, boxArrowPart, PLAY_PART } from "./flatStrip.ts";
import { isDrawn, isFlat, SAMPLE } from "./sample.ts";
import { TAB, tabsShown, type Vec2 } from "./table.ts";
import { flatWords } from "./text.ts";

export type Part = { id: string; label: string; box: Box; changed: number };
type Move = Record<string, Record<string, unknown>>;
export type Vector = Played<{ sheet: unknown; operations: Record<string, unknown> }, Move>;

/**
 * The scene vectors of cells with a start, which a learner plays, by their files' names; those of
 * what the drawing does not draw yet are left out.
 */
export const vectors = playable<Vector>(
  new URL("../../kinds/cells/vectors/", import.meta.url),
).filter(({ vector }) => isDrawn(vector));

/** The scene vector of a file. */
export const named = namedIn(vectors);

/** What each part the widget last reported says, by its ID. */
async function labels(page: Tab): Promise<ReadonlyMap<string, string>> {
  const lists = (await sentBy(page)).map(
    (m) => (m.params?.parts ?? m.result?.parts) as readonly Part[] | undefined,
  );
  const last = lists.filter((list) => Array.isArray(list)).at(-1) ?? [];
  return new Map(last.map(({ id, label }) => [id, label]));
}

/** A drag through the boxes in turn, each from the one before to its centre. */
async function trace(page: Tab, boxes: readonly (Box | undefined)[]): Promise<void> {
  const [first, ...rest] = boxes.map(centre);
  if (first === undefined) return;
  await page.mouse.move(first.x, first.y);
  await page.mouse.down();
  for (const next of rest) await page.mouse.move(next.x, next.y, { steps: 8 });
  await page.mouse.up();
}

/**
 * A walk through every cell of a figure that never leaves it: from its first cell, on to a cell
 * beside the last that it has not passed, else back the way it came.
 */
function walk(cells: readonly string[]): string[] {
  const near = (a: string, b: string) =>
    Math.abs(a.charCodeAt(0) - b.charCodeAt(0)) +
      Math.abs(Number(a.slice(1)) - Number(b.slice(1))) ===
    1;
  const [start] = cells as [string];
  const route = [start];
  const back = [start];
  const passed = new Set(route);
  while (passed.size < cells.length) {
    const here = back[back.length - 1] as string;
    const next = cells.find((cell) => !passed.has(cell) && near(here, cell));
    if (next === undefined) back.pop();
    else {
      passed.add(next);
      back.push(next);
    }
    const now = back[back.length - 1];
    if (now === undefined) throw new Error(`the cells of a figure are not joined: ${cells}`);
    route.push(now);
  }
  return route;
}

const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

/** What the flat panel last said, the line a screen reader hears. */
export const saidBy = async (page: Tab): Promise<string> =>
  (await (await widgetFrame(page)).locator(".status").textContent()) ?? "";

/**
 * A figure laid on the flat panel as the learner lays it, from a state with no piece chosen: its
 * piece tapped to choose it, tapped again until it lies in its slot the way the figure lies, as the
 * panel says of it after each tap, and then the cell of the figure's first square in reading order.
 */
export async function layByTaps(
  page: Tab,
  scene: unknown,
  cells: readonly string[],
): Promise<void> {
  const read = kind.read(scene);
  const taps = read.ok ? layTaps(read.scene, cells) : undefined;
  const piece =
    read.ok && taps !== undefined ? piecesOf(read.scene)?.pieces[taps.piece] : undefined;
  if (taps === undefined || piece === undefined) throw new Error(`no piece lies on ${cells}`);
  const w = flatWords("en");
  const chosen = [w.piece(piece.letter, cells.length), w.chosen].join(", ");
  const wanted = [chosen, ...turnSaid(piece, taps.way, "en")].join(", ");
  // What the panel says of the piece: its label and its look, before what to do with it.
  const lies = async () => (await saidBy(page)).split(":")[0];
  // A tap on the piece chooses it, and on the piece chosen turns it; the panel says how it lies.
  const tapped = async (before: string | undefined): Promise<string | undefined> => {
    await click(page, (await partsOf(page)).get(taps.part));
    await expect
      .poll(async () => {
        const now = await lies();
        return now?.startsWith(chosen) === true && now !== before;
      }, POLL)
      .toBe(true);
    // The part's box follows the turn, and the next tap aims at it.
    await settled(page);
    return lies();
  };
  let now = await tapped(undefined);
  for (let turn = 1; now !== wanted && turn < piece.ways.length; turn += 1) now = await tapped(now);
  expect(now, `${taps.part} to lie on ${cells}`).toBe(wanted);
  await click(page, (await partsOf(page)).get(taps.cell));
}

/**
 * The lines whose tabs the widget draws, by its own rule from the boxes of the lines' parts it
 * reports, which stand where each tab stands, drawn or left out: along each edge, the vertical
 * lines' and the horizontal ones'.
 */
export function drawnTabs(at: ReadonlyMap<string, Box>): Set<string> {
  const drawn = new Set<string>();
  for (const pattern of [/^v[0-9]+$/, /^h[0-9]+$/]) {
    const lines = [...at.keys()].filter((id) => pattern.test(id));
    const shown = tabsShown(
      lines.map((id) => {
        const { x, y } = centre(at.get(id));
        return [x, y] as Vec2;
      }),
      2 * TAB.radius + TAB.gap,
    );
    lines.forEach((id, i) => {
      if (shown[i]) drawn.add(id);
    });
  }
  return drawn;
}

/** The button or the part that makes a move of a picture that takes the whole panel, by its part. */
function aloneButton(move: Readonly<Record<string, unknown>>): string | undefined {
  if (move.corner !== undefined) return "turn-corner";
  if (move.strip !== undefined) return "turn-strip";
  const diamond = move.lay ?? move.lift;
  if (Array.isArray(diamond)) return sidePart([...diamond].sort() as unknown as Diamond);
  const tapped = move.paint ?? move.mark ?? move.box;
  if (typeof tapped === "string") return tapped;
  if (move.run !== undefined) return move.run === "on" ? "run" : "back";
  if (move.unfold !== undefined) return "unfold";
  if (move.lay !== undefined) return "lay-triangles";
  if (move.move !== undefined) return "move-triangles";
  if (move.sides !== undefined) return `pair-${Math.min(...(move.sides as readonly number[]))}`;
  return move.side === undefined ? undefined : pullPart(String(move.side), Number(move.by) > 0);
}

/**
 * A move of the kind as the learner makes it on the widget: a drawn tab or a cell tapped, the cell
 * of a width's number to count the table out by it, a piece tapped and then its cell, a fold along a
 * line whose tab is left out dragged across the line in the sheet's middle row or column, or a fold
 * of paper dragged across its line there, from the cell beside the line on the side laid over to the
 * cell across it, or a cut dragged from a cell beside its side onto the cell across it, or a figure
 * laid by a drag through each of its cells, and lifted by a tap on one, or a rectangle dragged from
 * one corner to the other, a rectangle of one cell out to a cell beside and back; and on the flat
 * panel a cell that holds a thing tapped to choose it, the cell the piece steps to, the row of an
 * option, ▶ tapped for the strip's next arrow, an empty arrow of the strip tapped and then an
 * arrow of the row of options to put it there, a cell of a square tapped and then a thing among the options to
 * put it there, and a figure laid by taps on its piece and on a cell, and
 * lifted by a tap on one of its cells, a side tapped to cut it, a line of paper tapped to fold its
 * narrower part over, ⟳ tapped once for each quarter the card turns and its mirror tapped to show it
 * as the mirror does, a leaf of a pile tapped where it is in sight to choose it, lift it off or put
 * it in the row, "It cannot be told" tapped, a clear card tapped to lay it, a prime of the row tapped
 * to split a tree by it, a leaf and then a tray tapped to put it there, the end of a line tapped, and the button of a picture that takes the whole panel. A count from an end, a piece laid over another and a cell's candidates no
 * gesture makes — a lesson's fork plays them by its option, the tutor by their handles —, so each
 * is its handle's call; so is a leaf chosen where a tap lifts it or rows it, and a move on a leaf
 * none of which is in sight, every move of paper only shown and folds opened several at once.
 */
export async function touch(page: Tab, scene: Vector["scene"], move: Move): Promise<void> {
  const [op] = Object.keys(move) as [string];
  const inner = move[op] as Record<string, unknown>;
  // A whole walk laid at once is a fork's alone, as a supposition is.
  const whole = op === "path" && inner.walk !== undefined;
  if (whole || ["count_from", "lay_on", "walk_option", "candidates"].includes(op)) {
    return byHandle(page, op, inner);
  }
  const at = await partsOf(page);
  // A tap on an option names it by its ID alone.
  if (op === OPTION) return click(page, at.get(optionPart(String(move[op]))));
  if (op === "overlay") return click(page, at.get(cardPart(inner.card as number)));
  if (op === "pile") {
    if (inner.leaf === UNTOLD && at.has(UNTOLD_PART)) return click(page, at.get(UNTOLD_PART));
    const pile = scene.operations.pile as { lift?: true; row?: true };
    const [tap] = Object.keys(inner) as [string];
    const part = at.get(leafPart(String(inner[tap])));
    const taps = tap === (pile.lift === true ? "lift" : pile.row === true ? "row" : "leaf");
    // A leaf lifted into the row has its place's box and is tapped there, which lays it back.
    const slotted = [...at].some(
      ([id, box]) => id.startsWith("place-") && box.x === part?.x && box.y === part.y,
    );
    return taps && (part?.outline !== undefined || slotted)
      ? click(page, part)
      : byHandle(page, op, inner);
  }
  if (op === "factors") {
    if (inner.split !== undefined) return click(page, at.get(splitPart(inner.split as number)));
    if (inner.suppose !== undefined) return byHandle(page, op, inner);
    // A prime put in a tray: a tap on a leaf that lies in none, then on the tray; one in a tray is
    // taken back by a tap on it.
    const { prime, to, from } = inner.gather as { prime: number; to?: number[]; from?: number[] };
    const said = await labels(page);
    const label = (id: string) => said.get(id) ?? "";
    const own = [...at.keys()].filter(
      (id) => id.split("-").slice(0, 2).join("-") === `factor-${prime}`,
    );
    const number = productOf(from ?? to ?? []);
    const [leaf] = own.filter((id) =>
      from === undefined ? !label(id).includes("in the") : label(id).endsWith(`number ${number}`),
    );
    await click(page, at.get(leaf as string));
    if (to === undefined) return;
    const holds = to.length === 0 ? ": empty" : `: ${number} = `;
    const tray = [...at.keys()].find((id) => /^A[1-4]$/.test(id) && label(id).includes(holds));
    return click(page, at.get(tray as string));
  }
  if (op === "lines") {
    return inner.suppose === undefined
      ? click(page, at.get(inner.line as string))
      : byHandle(page, op, inner);
  }
  if (aloneNames.some((name) => name === op)) {
    // A supposition has no button, and neither have sides where no pairs stand under the picture.
    const button = at.get(aloneButton(inner) ?? "");
    return button === undefined ? byHandle(page, op, inner) : click(page, button);
  }
  if (op === "card") {
    if (inner.mirror !== undefined) return click(page, at.get(MIRROR_PART));
    for (let i = 0; i < cardTaps(move); i++) await click(page, at.get(TURN_PART));
    return;
  }
  const pieces = Object.keys(scene.operations).filter(
    (o) => !["fold", "paint", "paper"].includes(o),
  );
  const rows = [...at.keys()].filter((id) => /^[A-Z]1$/.test(id)).length;
  const cols = [...at.keys()].filter((id) => /^A[0-9]+$/.test(id)).length;
  const cell = (row: number, col: number) => at.get(`${letters[row]}${col + 1}`);
  if (op === "fold") {
    const line = inner.line as string;
    if (drawnTabs(at).has(line)) return click(page, at.get(line));
    // A line whose tab crowded tabs leave out: a drag across it in the middle row or column.
    const k = Number(line.slice(1));
    if (line.startsWith("v")) {
      const row = Math.floor(rows / 2);
      return drag(page, cell(row, k - 1), cell(row, k));
    }
    const col = Math.floor(cols / 2);
    return drag(page, cell(k - 1, col), cell(k, col));
  }
  if (op === "paint" || op === "choose") return click(page, at.get(inner.cell as string));
  if (op === "fill") {
    // A thing put on a cell of a square: a tap on the cell, then on the thing among the options.
    await click(page, at.get(inner.at as string));
    return click(page, at.get(boxThingPart(inner.thing as string)));
  }
  if (op === "strip") {
    // An arrow put on an empty one: a tap on the arrow of the strip, then on the box's arrow.
    const fill = inner.fill as { at: number; arrow: Arrow } | undefined;
    if (fill === undefined) return click(page, at.get(PLAY_PART));
    await click(page, at.get(arrowPart(fill.at)));
    return click(page, at.get(boxArrowPart(fill.arrow)));
  }
  if (op === "cut") {
    // On the flat panel a side is a part of its own, tapped.
    if (isFlat(scene)) {
      // A second tap on a side at once is the bounce of the first, which the panel leaves out.
      const side = inner.side as string;
      const last = (await sentBy(page)).filter((m) => m.method === "state").at(-1)?.params;
      const cut = (last?.state as { cut?: readonly string[] } | undefined)?.cut ?? [];
      if (cut.includes(side)) await page.waitForTimeout(SIDE_REST);
      return click(page, at.get(side));
    }
    // "v2:B" lies between B2 and B3, "h1:3" between A3 and B3.
    const [line, place] = (inner.side as string).split(":") as [string, string];
    const k = Number(line.slice(1));
    if (line.startsWith("v")) {
      const row = letters.indexOf(place);
      return drag(page, cell(row, k - 1), cell(row, k));
    }
    return drag(page, cell(k - 1, Number(place) - 1), cell(k, Number(place) - 1));
  }
  if (op === "polyomino") {
    const lift = inner.lift as { cell: string } | undefined;
    if (lift !== undefined) return click(page, at.get(lift.cell));
    const { cells } = inner.lay as { cells: string[] };
    if (isFlat(scene)) return layByTaps(page, scene, cells);
    return trace(
      page,
      walk(cells).map((name) => at.get(name)),
    );
  }
  if (op === "rectangle") {
    const [from, to] = [at.get(inner.from as string), at.get(inner.to as string)];
    if (inner.from !== inner.to) return drag(page, from, to);
    // Out to a cell beside, the next column's or the next row's, and back.
    const name = inner.from as string;
    const [row, col] = [letters.indexOf(name[0] as string), Number(name.slice(1)) - 1];
    const beside = [cell(row, col + 1), cell(row, col - 1), cell(row + 1, col), cell(row - 1, col)];
    return trace(page, [from, beside.find((box) => box !== undefined), to]);
  }
  if (op === "sieve") {
    // The cell that holds the width's number; a width below a table begun late has none.
    const { cols, numbers } = scene.sheet as { cols: number; numbers: { first: number } };
    const index = (inner.by as number) - numbers.first;
    if (index < 0) return byHandle(page, "sieve", inner);
    return click(page, at.get(`${letters[Math.floor(index / cols)]}${(index % cols) + 1}`));
  }
  if (op === "paper") {
    // Paper only shown takes no tap, and no tap opens two folds: a fork's option, or the tutor.
    const { shown } = scene.operations.paper as { shown?: true };
    if (shown === true || (inner.unfold as { folds?: number } | undefined)?.folds !== undefined) {
      const [part] = Object.keys(inner) as [string];
      return byHandle(page, `paper_${part}`, inner[part]);
    }
    const punch = inner.punch as { cell: string } | undefined;
    if (punch !== undefined) return click(page, at.get(punch.cell));
    if (inner.unfold !== undefined) return click(page, at.get(UNFOLD_PART));
    const fold = inner.fold as { line: string; lay: string };
    // On the flat panel a line is a part of its own, tapped: its narrower part folds over.
    if (isFlat(scene)) {
      // A line may cross another at its middle, where that one takes the tap: a quarter along
      // the line is its own.
      const band = at.get(fold.line);
      if (band === undefined) throw new Error(`the widget reports no line ${fold.line}`);
      // A slanting line runs from corner to corner of its part's box, and no other crosses it there.
      if (/^d/.test(fold.line)) return click(page, band);
      const across = band.width >= band.height;
      return page.mouse.click(
        band.x + band.width * (across ? 0.25 : 0.5),
        band.y + band.height * (across ? 0.5 : 0.25),
      );
    }
    const k = Number(fold.line.slice(1));
    const [near, far] = fold.lay === "left" || fold.lay === "top" ? [k - 1, k] : [k, k - 1];
    if (fold.line.startsWith("v")) {
      const row = Math.floor(rows / 2);
      return drag(page, cell(row, near), cell(row, far));
    }
    const col = Math.floor(cols / 2);
    return drag(page, cell(near, col), cell(far, col));
  }
  // On the table a piece is chosen by a tap before its move; the flat panel has no such tap.
  const chosen = pieces.length > 1 || Object.hasOwn(scene.operations, "paint");
  if (chosen && !isFlat(scene)) await click(page, at.get(op));
  return click(page, at.get(inner.to as string));
}

/** How many taps a move of the card takes: one on the mirror, or one on ⟳ for each quarter. */
export function cardTaps(move: Move): number {
  const card = move.card;
  if (card === undefined || card.mirror !== undefined) return 1;
  return typeof card.quarters === "number" ? card.quarters : 1;
}

/**
 * Opens a scene with reduced motion, at the eye's other place if turned, then turns its motion on
 * by the settings, and waits until the widget is quiet. With its motion on from the start, the
 * widget glides into its first framing after the host sizes it, a glide eased frame by frame, and
 * the eye takes half a second to the other place, each reporting nothing until it ends: under load
 * a wait on the widget's messages ends before them, and a touch made then lands where its part no
 * longer is. Motion that a test times is run by Playwright's clock, by `openPaused`.
 */
export async function openMoving(tab: Tab, scene: unknown, turned = false): Promise<void> {
  await open(tab, scene);
  if (turned) await other(tab);
  const before = (await sentBy(tab)).length;
  await tab.evaluate(() =>
    (globalThis as unknown as Page).host.notify("settings", { reduced_motion: false }),
  );
  // The shell reports the parts again after any settings.
  await tab.waitForFunction(
    (n) => (globalThis as unknown as Page).host.messages.length > n,
    before,
  );
  await quiet(tab);
}

/** The switch of the view in the widget's bar, which a scene the canvas draws alone shows. */
export const switcher = async (tab: Tab) => (await widgetFrame(tab)).locator("button.view");

/**
 * Sends the eye to the other place and waits for the parts: with reduced motion alone, which
 * lays the eye at once; with motion the first message after the switch may still be the opening's.
 */
export async function other(tab: Tab): Promise<void> {
  const before = (await sentBy(tab)).length;
  await (await switcher(tab)).click();
  await tab.waitForFunction(
    (n) => (globalThis as unknown as Page).host.messages.length > n,
    before,
  );
  await settled(tab);
  await quiet(tab);
}

/**
 * Opens a scene with its motion on a page with the clock, at the eye's other place if turned, the
 * clock paused once the widget is ready and has its size.
 */
export async function openPaused(
  page: Tab,
  scene: unknown,
  turned = false,
  seed = "0",
): Promise<void> {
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
  if (turned) {
    await (await widgetFrame(page)).locator("button.view").click();
    await page.clock.runFor(2000);
    await quiet(page);
  }
  // A jump of the clock fires a frame once: the frames that follow it run by runFor.
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
  await page.clock.runFor(2000);
  await stood(page);
}

/** The files of the shares, `vectors-<n>.engines.test.ts` beside this module, in order. */
export const shares = (): string[] => sharesBeside(import.meta.url);

/**
 * The plays of a share of the scene vectors, the share of the file at `url`, dealt by weight, a
 * vector's played from both places of the eye weighing twice.
 *
 * Each vector's moves are played by touch with reduced motion and each state held to the vector's:
 * in Chromium every vector, from the eye's first place, and those of the sample `SAMPLE` from the
 * other place too; in WebKit and Firefox the sample from both places. A scene seen flat lies on
 * the flat panel, which has no eye and no motion, and is played once. The sample's other vectors are
 * played again with their motion, run by Playwright's clock, from both places, in every engine: a
 * vector's states are the same either way, and the motion's own path — the spring's frames, the
 * parts while they move — the sample draws on each thing any vector draws. Gives how many vectors
 * the share plays in Chromium, which its file holds above none.
 */
export function playShare(url: string): number {
  const onTable = (file: string) => !isFlat(named(file).scene);
  const places = (file: string) =>
    SAMPLE.includes(file) && onTable(file) ? [false, true] : [false];
  // The switch of the view is the canvas's alone: a scene seen flat shows none.
  const opening = (file: string, turned: boolean) => async (tab: Tab, vector: Vector) => {
    await asGiven(tab, vector);
    expect(await (await switcher(tab)).count(), file).toBe(onTable(file) ? 1 : 0);
    if (turned) await other(tab);
  };
  return playShareOf(url, {
    kind: "cells",
    vectors,
    sample: SAMPLE,
    touch: (page, vector, move) => touch(page, vector.scene, move),
    taps: (move) => cardTaps(move as Move),
    openings: (file) => places(file).map((turned) => opening(file, turned)),
    named: (file) =>
      `plays ${file}'s moves by touch, ${onTable(file) ? `from ${places(file).length === 2 ? "both places of the eye" : "the eye's first place"}` : "on the flat panel"}, and reports its states`,
    motion: {
      openings: [false, true].map(
        (turned) => (page: Tab, vector: Vector) =>
          openPaused(page, vector.scene, turned, vector.seed),
      ),
      run: 4000,
      named: (file) => `plays ${file}'s moves with their motion, from both places of the eye`,
      moves: onTable,
    },
  });
}
