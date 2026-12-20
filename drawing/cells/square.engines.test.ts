// A square to fill on the flat panel of cells in Chromium, WebKit and Firefox, opened by the test
// host as the platform's host opens it, played by touch on the parts the widget reports: the key's
// square with its "?" and the row of options of things under it, a part for each cell, thing, row, column,
// the box and each thing of the box; step 4 of the key filled by taps to the brief's state — a cell chosen and
// ringed, a thing of the box with no cell chosen answered in words, the undo's chord, no box and no
// height changed —; the fork's candidates by their handle, faded or small in their cell and
// ringed; a frame of a sum dashed round its cells with its sum; and the brief's sizes on a phone's
// panel. The scene vectors themselves are played by the files of their shares. Every message the
// widget sends is held to the protocol by the test host. The engines are those the environment's
// ENGINES names, all three without it.
import { beforeAll, expect, test } from "vitest";
import {
  type Box,
  quiet,
  messages as sentBy,
  settled,
  widgetFrame,
} from "../../template/harness.ts";
import { bundleInEngines, click, frameWidth, POLL, type Tab, undoKeys } from "../play.engines.ts";
import { PANEL } from "./flat.fixture.ts";
import { named } from "./play.engines.ts";

const slow = { timeout: 90_000 };

/** The brief's step 4 of the key: each empty cell and the thing put there, in the learner's order. */
const FILLS = [
  ["A3", "rabbit"],
  ["B1", "fox"],
  ["B2", "rabbit"],
  ["C2", "owl"],
  ["C3", "fox"],
] as const;

/** The state the brief's step 4 compares, with the member the scene's candidates keep. */
const STEP_4 = {
  marks: {},
  filled: { A3: "rabbit", B1: "fox", B2: "rabbit", C2: "owl", C3: "fox" },
  candidates_at: null,
};

bundleInEngines("cells", (on) => {
  let tab: Tab;
  beforeAll(() => {
    tab = on.tab;
  });

  const { open, parts, stateAt, status, call } = on;
  const states = async () => (await sentBy(tab)).filter((m) => m.method === "state").length;
  const sizes = async () => (await sentBy(tab)).filter((m) => m.method === "size").length;
  const tapOn = async (id: string) => click(tab, (await parts()).get(id));
  const key = () => named("rows-and-columns-key.json").scene;
  const laid = async (selector: string) => (await widgetFrame(tab)).locator(selector).count();

  test(
    'lays the key\'s square with its "?" and the row of options of things under it, a part for each cell, thing, row, column and thing of the box',
    slow,
    async () => {
      await open(key());
      expect([...(await parts()).keys()]).toEqual([
        ...["A1", "A2", "A3", "B1", "B2", "B3", "C1", "C2", "C3"],
        ...["thing-owl", "thing-fox", "thing-rabbit"],
        ...["row-A", "row-B", "row-C", "column-1", "column-2", "column-3"],
        ...["box", "box-owl", "box-fox", "box-rabbit"],
      ]);
      const at = await parts();
      const [a1, box] = [at.get("A1") as Box, at.get("box") as Box];
      expect(a1.width).toBeCloseTo(96);
      // A row and a column lie round their cells' run.
      expect(at.get("row-A")?.width).toBeCloseTo(3 * a1.width);
      expect(at.get("column-1")?.height).toBeCloseTo(3 * a1.height);
      expect(box.y).toBeGreaterThan(a1.y + 3 * 96);
      expect(await laid("g.flat-asked")).toBe(1);
      // Four things on the sheet and three in the box.
      expect(await laid("g.thing")).toBe(7);
      expect(await laid("text.flat-caption")).toBe(0);
    },
  );

  test(
    "fills step 4 of the key by taps to the brief's state, a cell chosen and ringed, the box tapped first answered in words, the undo taking the last back, no box and no height changed",
    slow,
    async () => {
      await open(key());
      const before = await parts();
      const asked = await sizes();
      await tapOn("box-owl");
      await expect.poll(status, POLL).toBe("Tap a cell to fill first.");
      await tapOn("B2");
      await (await widgetFrame(tab)).locator("rect.mark.picked").waitFor();
      await expect.poll(status, POLL).toBe("?: tap a thing among the options to put it here.");
      // The cell chosen let go by a second tap.
      await tapOn("B2");
      await (await widgetFrame(tab)).locator("rect.mark.picked").waitFor({ state: "detached" });
      expect(await states()).toBe(0);
      let version = 0;
      for (const [cell, thing] of FILLS) {
        await tapOn(cell);
        await tapOn(`box-${thing}`);
        version += 1;
        await stateAt(version);
      }
      expect(await stateAt(5)).toEqual(STEP_4);
      await quiet(tab);
      expect(await laid("g.flat-asked")).toBe(1);
      expect(await laid("g.thing")).toBe(7 + 5);
      await undoKeys(tab);
      expect(await stateAt(6)).toEqual({ ...STEP_4, filled: { ...STEP_4.filled, C3: undefined } });
      await quiet(tab);
      const after = await parts();
      for (const [id, box] of before) expect(after.get(id), id).toEqual(box);
      expect(await sizes()).toBe(asked);
    },
  );

  test(
    "lays the fork's candidates by their handle, two small in a line or one faded, ringed, no box moved",
    slow,
    async () => {
      await open(named("rows-and-columns-fork.json").scene);
      const before = await parts();
      const done = { result: { outcome: "done" } };
      expect(await call("candidates", { cell: "B3" }, 0, 1)).toMatchObject(done);
      expect(await stateAt(1)).toMatchObject({ candidates_at: "B3" });
      await quiet(tab);
      expect(await laid("g.flat-candidate")).toBe(2);
      expect(await laid("rect.flat-candidates")).toBe(1);
      expect(await call("candidates", { cell: "C3" }, 1, 2)).toMatchObject(done);
      await stateAt(2);
      await quiet(tab);
      expect(await laid("g.flat-candidate.one")).toBe(1);
      expect(await laid("rect.flat-candidates")).toBe(1);
      const after = await parts();
      for (const [id, box] of before) expect(after.get(id), id).toEqual(box);
    },
  );

  test(
    "draws a frame of a sum dashed round its cells with its sum, a part of its own, on a phone's panel in cells of 72 and the row of options in cells of 40 or more",
    slow,
    async () => {
      await open(named("rows-and-columns-frame-of-five.json").scene);
      const wide = await frameWidth(tab, `${PANEL}px`);
      try {
        await quiet(tab);
        const at = await parts();
        const [a2, b2] = [at.get("A2") as Box, at.get("B2") as Box];
        expect(a2.width).toBeCloseTo(72);
        const frame = at.get("frame-f1") as Box;
        expect(frame.width).toBeCloseTo(a2.width);
        expect(frame.height).toBeCloseTo(b2.y + b2.height - a2.y);
        expect(await laid("rect.flat-frame")).toBe(1);
        expect(await (await widgetFrame(tab)).locator("text.sum-number").textContent()).toBe("5");
        for (const id of ["box-one", "box-two", "box-three"]) {
          const box = at.get(id) as Box;
          expect(box.width, id).toBeGreaterThanOrEqual(40);
          expect(box.height, id).toBeGreaterThanOrEqual(40);
        }
      } finally {
        await frameWidth(tab, wide);
        await settled(tab);
      }
    },
  );
});
