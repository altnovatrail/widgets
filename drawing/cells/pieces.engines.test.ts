// The panel of pieces of cells in Chromium, WebKit and Firefox, opened by the test host as the
// platform's host opens it, played by touch on the parts the widget reports: a board with its tiles
// and the set under it in slots with letters, at the brief's sizes at the test host's width and on
// a phone's panel; step 4 of the lesson's key laid by taps to the brief's state — a piece chosen,
// turned in its slot and laid, a lay over a tile refused in words, no box but the piece's and no
// height changed on the way —; a figure lifted by a tap on it and on the outline it left, and by
// the undo's chord; the keys; a shape laid many times; the pieces of a task's options chosen by a
// tap, with a board and with none; and a piece laid over another by a lesson's step, faded, the
// squares that differ ringed.
// The scene vectors themselves are played by the files of their shares. Every message the widget
// sends is held to the protocol by the test host. The engines are those the environment's ENGINES
// names, all three without it.
import { beforeAll, expect, test } from "vitest";
import {
  type Box,
  quiet,
  messages as sentBy,
  settled,
  widgetFrame,
} from "../../template/harness.ts";
import {
  bundleInEngines,
  click,
  frameWidth,
  openSegment,
  POLL,
  type Tab,
  undoKeys,
  viewStep,
} from "../play.engines.ts";
import { PANEL, written } from "./flat.fixture.ts";
import { layByTaps, named } from "./play.engines.ts";
import { PLAYED_AT } from "./sample.ts";

const slow = { timeout: 90_000 };

/** The cells the brief's step 4 of the key lays the piece C on, the hole of the floor. */
const HOLE = ["B2", "C2", "C3", "C4"];

bundleInEngines("cells", (on) => {
  let tab: Tab;
  beforeAll(() => {
    tab = on.tab;
  });

  const { open, parts, stateAt, status } = on;
  const states = async () => (await sentBy(tab)).filter((m) => m.method === "state").length;
  const sizes = async () => (await sentBy(tab)).filter((m) => m.method === "size").length;
  const tapOn = async (id: string) => click(tab, (await parts()).get(id));
  const key = () => named("pieces-key.json").scene;
  const said = () => expect.poll(status, POLL);
  const bar = async () => (await widgetFrame(tab)).locator("p.bar-said").textContent();
  const onBar = () => expect.poll(bar, POLL);
  const laid = async (version: number) =>
    (await stateAt(version)) as { polyomino?: unknown; option?: unknown; laid_on?: unknown };

  test(
    "lays the floor with its tiles and the set under it, a slot and a letter for each piece, cells of 48 and one row of four at the test host's width",
    slow,
    async () => {
      const ready = await open(key());
      expect(ready.result).toMatchObject({ kind: "cells", version: 0 });
      // The board, the slots and the line a refusal is said on under them.
      expect(ready.result?.size).toEqual({ width: PLAYED_AT, height: 382 });
      const frame = await widgetFrame(tab);
      const panel = frame.locator("main.flat > svg");
      expect(await panel.count()).toBe(1);
      expect(await panel.getAttribute("aria-label")).toContain(
        "A sheet of 3 by 4 cells, seen from above. 4 pieces under it.",
      );
      expect(await frame.locator("rect.flat-tile.yellow").count()).toBe(8);
      expect(await frame.locator("text.flat-piece-name").allTextContents()).toEqual([..."ABCD"]);
      const at = await parts();
      expect([...at.keys()]).toEqual([
        ...["A1", "A2", "A3", "A4", "B1", "B2", "B3", "B4", "C1", "C2", "C3", "C4"],
        ...["figure-a", "figure-b", "figure-c", "figure-d"],
      ]);
      const [first, last] = [at.get("A1") as Box, at.get("C4") as Box];
      expect(first.width).toBeCloseTo(48);
      expect(last.x + last.width - first.x).toBeCloseTo(4 * 48);
      expect(last.y + last.height - first.y).toBeCloseTo(3 * 48);
      // Each part is its piece's squares: three in a line, and five two wide and three tall.
      const [a, d] = [at.get("figure-a") as Box, at.get("figure-d") as Box];
      expect([a.width, a.height].map(Math.round)).toEqual([144, 48]);
      expect([d.width, d.height].map(Math.round)).toEqual([96, 144]);
      // The slots stand a gap of 12 apart in one row, 612 wide.
      expect(d.x + d.width / 2 - (a.x + a.width / 2)).toBeCloseTo(3 * (144 + 12));
      expect(a.y).toBeGreaterThan(last.y + last.height);
    },
  );

  test(
    "lays step 4 of the lesson's key by taps to the brief's state — the piece chosen, refused over a tile in words, turned in its slot, laid — no box but the piece's and no height changed",
    slow,
    async () => {
      await open(key());
      const frame = await widgetFrame(tab);
      const before = await parts();
      const asked = await sizes();
      // A cell's tap lays nothing while no piece is chosen.
      await tapOn("B2");
      await settled(tab);
      expect(await status()).toBe("Tap a piece first.");
      await onBar().toBe("Tap a piece first.");
      await tapOn("figure-c");
      await frame.locator("rect.mark.picked").waitFor();
      expect(await status()).toBe(
        "C, 4 squares, chosen: tap it again to turn it, tap a cell to lay it there.",
      );
      // As it is drawn the piece covers the tiles A2 and C1, and passes the board from A1.
      await tapOn("A2");
      await said().toBe("It covers a tile. Turn it and try again.");
      // The refusal stands on the line under the panel too, which kept its room: nothing moved.
      await onBar().toBe("It covers a tile. Turn it and try again.");
      await tapOn("A1");
      await said().toBe("The piece does not fit on the board there.");
      expect(await states()).toBe(0);
      // Still chosen, it turns a quarter the way clock hands go: three wide and two tall.
      await tapOn("figure-c");
      await said().toBe("C, 4 squares, chosen, turned a quarter");
      await onBar().toBe("");
      // The words are read in the widget's frame and the parts on the host's page, which may get them
      // later: only the parts themselves say that they are the turned piece's.
      const lies = async () => {
        const { width, height } = (await parts()).get("figure-c") as Box;
        return [width, height].map(Math.round);
      };
      const was = before.get("figure-c") as Box;
      expect([was.width, was.height].map(Math.round)).toEqual([96, 144]);
      await expect.poll(lies, POLL).toEqual([144, 96]);
      const turned = await parts();
      for (const [id, box] of before) {
        if (id !== "figure-c") expect(turned.get(id), id).toEqual(box);
      }
      await tapOn("B2");
      expect((await laid(1)).polyomino).toEqual([HOLE]);
      // The figure lies on the board with its letter, and its slot keeps the outline as it lay.
      await frame.locator("rect.mark.picked").waitFor({ state: "detached" });
      await tab.keyboard.press("ArrowRight");
      await said().toBe("yellow tile");
      await tab.keyboard.press("ArrowLeft");
      await said().toBe("empty, under the piece C");
      await tab.keyboard.press("End");
      await tab.keyboard.press("ArrowLeft");
      await said().toBe("C, 4 squares, turned a quarter, on the board");
      expect(await frame.locator("text.flat-piece-letter").allTextContents()).toEqual(["C"]);
      expect(await frame.locator("path.flat-piece-gone").count()).toBe(1);
      await quiet(tab);
      const after = await parts();
      for (const [id, box] of turned) expect(after.get(id), id).toEqual(box);
      expect(await sizes()).toBe(asked);
      expect(await states()).toBe(1);
    },
  );

  test(
    "lifts a figure by a tap on a cell it covers and on the outline it left in its slot, and by Ctrl and Z",
    slow,
    async () => {
      await open(key());
      const frame = await widgetFrame(tab);
      await layByTaps(tab, key(), HOLE);
      expect((await laid(1)).polyomino).toEqual([HOLE]);
      // One piece at a time: a second is refused as one lying already, to be lifted first.
      await tapOn("figure-a");
      await tapOn("A1");
      await onBar().toBe("One figure is on the board already: lift it to lay another.");
      await tapOn("C3");
      expect((await laid(2)).polyomino).toEqual([]);
      await frame.locator("path.flat-piece-gone").waitFor({ state: "detached" });
      // The piece lies in its slot as it was turned, and is laid again by one tap more.
      await layByTaps(tab, key(), HOLE);
      expect((await laid(3)).polyomino).toEqual([HOLE]);
      await frame.locator("path.flat-piece-gone").waitFor();
      await tapOn("figure-c");
      expect((await laid(4)).polyomino).toEqual([]);
      await layByTaps(tab, key(), HOLE);
      expect((await laid(5)).polyomino).toEqual([HOLE]);
      await undoKeys(tab);
      expect((await laid(6)).polyomino).toEqual([]);
      await quiet(tab);
      expect(await states()).toBe(6);
    },
  );

  test(
    "plays by keys: the arrows move from the cells to the pieces, Enter chooses, turns and lays, Escape lets the piece go",
    slow,
    async () => {
      await open(key());
      const frame = await widgetFrame(tab);
      const panel = frame.locator("main.flat > svg");
      await panel.focus();
      await tab.keyboard.press("End");
      expect(await status()).toBe("D, 5 squares");
      await tab.keyboard.press("ArrowLeft");
      expect(await status()).toBe("C, 4 squares");
      await tab.keyboard.press("Enter");
      await frame.locator("rect.mark.picked").waitFor();
      await tab.keyboard.press("Escape");
      await frame.locator("rect.mark.picked").waitFor({ state: "detached" });
      expect(await status()).toBe("");
      await tab.keyboard.press("Enter");
      await tab.keyboard.press(" ");
      await said().toBe("C, 4 squares, chosen, turned a quarter");
      await tab.keyboard.press("Home");
      for (let i = 0; i < 5; i += 1) await tab.keyboard.press("ArrowRight");
      expect(await status()).toBe("empty");
      await tab.keyboard.press("Enter");
      expect((await laid(1)).polyomino).toEqual([HOLE]);
    },
  );

  test(
    "lays the brief's sizes on a phone's panel — cells of 32, two rows of two slots of 96, 204 wide — and step 4 there",
    slow,
    async () => {
      await open(key());
      const wide = await frameWidth(tab, `${PANEL}px`);
      try {
        await quiet(tab);
        const at = await parts();
        const [first, last] = [at.get("A1") as Box, at.get("C4") as Box];
        expect(first.width).toBeCloseTo(32);
        expect(last.x + last.width - first.x).toBeCloseTo(128);
        expect(last.y + last.height - first.y).toBeCloseTo(96);
        const [a, b, c, d] = ["a", "b", "c", "d"].map((id) => at.get(`figure-${id}`) as Box);
        const mid = (box: Box | undefined) => (box?.x ?? 0) + (box?.width ?? 0) / 2;
        expect(mid(b) - mid(a)).toBeCloseTo(96 + 12);
        expect(mid(c)).toBeCloseTo(mid(a));
        expect(mid(d)).toBeCloseTo(mid(b));
        expect(c?.y).toBeGreaterThan((a?.y ?? 0) + 96);
        // The set stands in the middle under the board.
        expect((mid(a) + mid(b)) / 2).toBeCloseTo((first.x + last.x + last.width) / 2);
        for (const box of [a, b, c, d]) {
          expect(Math.min(box?.width ?? 0, box?.height ?? 0)).toBeGreaterThanOrEqual(32);
        }
        await layByTaps(tab, key(), HOLE);
        expect((await laid(1)).polyomino).toEqual([HOLE]);
      } finally {
        await frameWidth(tab, wide);
        await settled(tab);
      }
    },
  );

  test(
    "lays grade 2's pair of six pieces by taps, every piece in two rows on a phone's panel and in one at the test host's width, a lay past the boat's cut corner and a third piece refused in words",
    slow,
    async () => {
      const boat = named("pieces-2-key.json").scene;
      const pair = [
        ["A1", "A2", "B1", "B2", "C2"],
        ["A3", "A4", "B3", "B4", "C3"],
      ];
      const rows = async () => {
        const at = await parts();
        const six = ["a", "b", "c", "d", "e", "f"].map((id) => at.get(`figure-${id}`) as Box);
        for (const box of six) expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(24);
        expect((at.get("A1") as Box).width).toBeGreaterThanOrEqual(24);
        // The slots of a row overlap in height, those of two rows never.
        const below = (a: Box, b: Box) => b.y >= a.y + a.height;
        return 1 + Number(six.some((box) => below(six[0] as Box, box)));
      };
      await open(boat);
      expect(await rows()).toBe(1);
      const wide = await frameWidth(tab, `${PANEL}px`);
      try {
        await quiet(tab);
        expect(await rows()).toBe(2);
        // C as it is drawn, its first square on B1, would lie over the corner C1 cut off.
        await tapOn("figure-c");
        await tapOn("B1");
        await onBar().toBe("The piece does not fit on the board there.");
        await tab.keyboard.press("Escape");
        for (const cells of pair) await layByTaps(tab, boat, cells);
        expect((await laid(2)).polyomino).toEqual(pair);
        // Two others that leave cells bare in their place: a third piece is refused.
        for (const [i, part] of ["figure-c", "figure-f"].entries()) {
          await tapOn(part);
          await laid(3 + i);
        }
        for (const [i, cells] of [
          ["A1", "B1"],
          ["A2", "B2", "B3"],
        ].entries()) {
          await layByTaps(tab, boat, cells);
          await laid(5 + i);
        }
        // F keeps the turn it lay in.
        await tapOn("figure-f");
        await tapOn("A3");
        await onBar().toBe("No more figures go on the board: lift one to lay another.");
        expect(await states()).toBe(6);
      } finally {
        await frameWidth(tab, wide);
        await settled(tab);
      }
    },
  );

  test(
    "keeps a shape in its slot however many of it lie, each laid by taps and none with a letter",
    slow,
    async () => {
      const rug = named("pieces-corner-tiles-rug.json");
      await open(rug.scene);
      const frame = await widgetFrame(tab);
      const lays = (rug.sequences ?? [])
        .flat()
        .flatMap((step) => {
          const cells = (step.move.polyomino?.lay as { cells?: string[] } | undefined)?.cells;
          return cells === undefined || step.state === undefined ? [] : [cells];
        })
        .slice(0, 2);
      expect(lays).toHaveLength(2);
      const before = await parts();
      let version = 0;
      for (const cells of lays) {
        await layByTaps(tab, rug.scene, cells);
        version += 1;
        expect((await laid(version)).polyomino).toHaveLength(version);
      }
      await quiet(tab);
      expect(await frame.locator("path.flat-piece-gone").count()).toBe(0);
      expect(await frame.locator("text.flat-piece-letter, text.flat-piece-name").count()).toBe(0);
      expect([...(await parts()).keys()]).toEqual([...before.keys()]);
    },
  );

  test(
    "chooses a piece of a task's options by a tap, rings it and lets it go by a second, under a board of tiles and with no board",
    slow,
    async () => {
      await open(named("pieces-riddle.json").scene);
      const frame = await widgetFrame(tab);
      expect(await frame.locator("rect.flat-tile.blue").count()).toBe(6);
      expect([...(await parts()).keys()].slice(-4)).toEqual(
        ["a", "b", "c", "d"].map((id) => `option-${id}`),
      );
      // No cell of a riddle's board takes a tap.
      await tapOn("B2");
      await tapOn("option-b");
      expect((await laid(1)).option).toBe("b");
      await frame.locator("rect.flat-chosen").waitFor();
      await tapOn("option-b");
      expect((await laid(2)).option).toBeNull();
      await frame.locator("rect.flat-chosen").waitFor({ state: "detached" });
      // The pieces of a fork lie alone: the panel lays no cell.
      await open(written("pieces-fork"));
      const at = await parts();
      expect([...at.keys()]).toEqual(["a", "b", "c", "d"].map((id) => `option-${id}`));
      expect(await (await widgetFrame(tab)).locator("rect.flat-cell").count()).toBe(0);
      await tapOn("option-d");
      expect((await laid(1)).option).toBe("d");
    },
  );

  test(
    "lays a piece over another by a lesson's step, faded on that piece's squares, the squares left over and bare ringed, and none where it covers it",
    slow,
    async () => {
      const fork = written("pieces-fork");
      const over = (piece: string) => ({ scene: "fork", moves: [{ lay_on: { piece, on: "a" } }] });
      await openSegment(tab, { scenes: { fork }, steps: [over("d"), over("b")] });
      const frame = await widgetFrame(tab);
      const at = await parts();
      // The T covers three of the four squares at its best: one left over and one bare.
      expect(await frame.locator("rect.flat-over").count()).toBe(4);
      expect(await frame.locator("rect.flat-left").count()).toBe(2);
      await frame.locator("main.flat > svg").focus();
      await tab.keyboard.press("End");
      await said().toBe("D, 4 squares, laid over A");
      const a = at.get("option-a") as Box;
      const faded = (await frame.locator("path.flat-over-edge").boundingBox()) as Box;
      expect(faded.x + faded.width / 2).toBeGreaterThan(a.x - 48);
      expect(faded.x + faded.width / 2).toBeLessThan(a.x + a.width + 48);
      // The same piece turned covers it: nothing is left.
      await viewStep(tab, 1);
      await frame.locator("rect.flat-left").first().waitFor({ state: "detached" });
      expect(await frame.locator("rect.flat-over").count()).toBe(4);
      await quiet(tab);
      expect(await parts()).toEqual(at);
    },
  );
});
