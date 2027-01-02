// The lessons of grade 6 on mirrors, colourings and a sure number on the flat panel of cells, played
// by touch in the platform's host: a ball run to a side of its table and the table mirrored until
// the way ends, and the fork's corners tried; a triangle painted and covered with diamonds, and the
// fork's walks over a board; a board's boxes laid and turned, its shots fired until no ship fits,
// and the fork's pots. What a learner's tap lays is what the rules lay, no button moves while the
// state changes, and the buttons and the dots are gone while the host takes every touch.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { cells } from "../kinds/cells/index.ts";
import type { Move } from "../kinds/cells/kind.ts";
import { engines, parts, quiet, widgetFrame } from "./harness.ts";
import { longest, scenarios, sceneOf, statesOf, vectorScene } from "./scenarios.engines.ts";

const scene = (name: string) => vectorScene("cells", name);
const table = scene("symmetry-6-key");
const other = scene("symmetry-6-fork");
const painted = scene("colourings-6-key-paint");
const covered = scene("colourings-6-key-lay");
const board = scene("colourings-6-fork");
const boxes = scene("sure-to-get-6-key-boxes");
const ship = scene("sure-to-get-6-key");
const shelf = scene("sure-to-get-6-fork");

const RUN: Move = { bounce: { run: "on" } };
const MIRROR: Move = { bounce: { unfold: "on" } };
const corner = (suppose: string): Move => ({ bounce: { suppose } });
const walk = (...cells: string[]): Move => ({ path: { walk: cells } });
const pots = (...suppose: string[]): Move => ({ shots: { suppose } });

describe.each(engines())(
  "the lessons of mirrors, colourings and boxes of grade 6 on cells in %s",
  (engine) => {
    const { tab, open, states, view, hint, drawn, tapOn, words } = scenarios("cells", engine);
    const at = (given: unknown, moves: readonly Move[]) =>
      statesOf(cells, sceneOf(cells, given), moves).at(-1);
    const lines = async () => {
      await quiet(tab());
      return (await widgetFrame(tab())).locator(".pic-line").allTextContents();
    };
    const sent = async () => (await states()).map((m) => (m.params as { state: unknown }).state);
    const narrow = async () => {
      await frameWidth(tab(), "298px");
      await quiet(tab());
    };
    const unseen = async (look: string) =>
      (await widgetFrame(tab())).locator(look).first().isVisible();

    test(
      "runs the ball, mirrors its table to the corner, and tries the fork's corners",
      longest,
      async () => {
        await open({
          mode: "child",
          segment: {
            scenes: { table, other },
            steps: [
              { scene: "table", moves: [] },
              { scene: "table", moves: [RUN, MIRROR] },
              {
                scene: "other",
                moves: [],
                fork: [
                  { option: 0, move: corner("upper-left") },
                  { option: 1, move: corner("upper-right") },
                  { option: 2, move: corner("lower-right") },
                ],
              },
            ],
          },
        });
        await narrow();
        expect(await hint(["upper-left"], 0, 1)).toEqual({ outcome: "done", version: 0 });
        const before = await parts(tab());
        await tapOn("unfold");
        expect(await words("p.bar-said")).toBe("Run to a side first.");
        await tapOn("run");
        expect(await lines()).toEqual(["Bounces: 1 · Squares: 2"]);
        await tapOn("unfold", "unfold", "unfold", "unfold", "unfold");
        expect(await lines()).toEqual(["Bounces: 5 · Squares: 10"]);
        expect(await drawn(".pic-face")).toBe(6);
        const whole = [RUN, MIRROR, MIRROR, MIRROR, MIRROR, MIRROR];
        expect((await sent()).at(-1)).toEqual(at(table, whole));
        const after = await parts(tab());
        for (const id of ["run", "unfold", "back"]) expect(after.get(id)).toEqual(before.get(id));
        await view({ step: 1 });
        await tapOn("back");
        expect(await drawn(".pic-face")).toBe(1);
        await view({ step: 2, option: 0 });
        expect(await drawn(".pic-supposed")).toBe(1);
        await view({ step: 2, option: 2 });
        expect((await sent()).at(-1)).toEqual(at(other, [corner("lower-right")]));
      },
    );

    test(
      "paints a triangle, covers it with diamonds, and tries the fork's walks",
      longest,
      async () => {
        const start = ["A2", "A1", "B1", "C1", "C2", "B2", "B3"];
        await open({
          mode: "child",
          segment: {
            scenes: { painted, covered, board },
            steps: [
              { scene: "painted", moves: [] },
              { scene: "covered", moves: [] },
              {
                scene: "board",
                moves: [],
                fork: [
                  { option: 0, move: walk(...start, "C3", "C4", "B4", "A4", "A3") },
                  {
                    option: 1,
                    move: walk(...start, "A3", "A4", "A5", "B5", "B4", "C4", "C5"),
                  },
                ],
              },
            ],
          },
        });
        await narrow();
        const ups = ["A1", "B1", "B3", "C1", "C3", "C5", "D1", "D3", "D5", "D7"];
        await tapOn(...ups);
        expect(await drawn(".pic-small.painted")).toBe(10);
        expect((await sent()).at(-1)).toEqual(
          at(
            painted,
            ups.map((paint) => ({ triangles: { paint } })),
          ),
        );
        await view({ step: 1 });
        await tapOn("side-A1-B2");
        expect(await words("p.bar-said")).toBe("This diamond is the task's: it stays.");
        await tapOn("side-B1-C2", "side-B1-C2", "side-C1-C2", "side-C4-C5", "side-D4-D5");
        await tapOn("side-D6-D7");
        expect(await lines()).toEqual(["Diamonds: 6", "Under them: painted 6, bare 6"]);
        expect(await drawn(".pic-dot")).toBe(0);
        await view({ step: 2, option: 0 });
        await view({ step: 2, option: 1 });
        expect((await sent()).at(-1)).toEqual(
          at(board, [walk(...start, "A3", "A4", "A5", "B5", "B4", "C4", "C5")]),
        );
      },
    );

    test(
      "lays and turns boxes, fires until no ship fits, and tries the fork's pots",
      longest,
      async () => {
        const many = ["A1", "A3", "A5", "A7", "B2", "B4", "B6", "C1", "C3", "C5", "C7"];
        await open({
          mode: "child",
          segment: {
            scenes: { boxes, ship, shelf },
            steps: [
              { scene: "boxes", moves: [] },
              { scene: "ship", moves: [] },
              {
                scene: "shelf",
                moves: [],
                fork: [
                  { option: 0, move: pots("A1", "A4", "A7", "C2", "C5") },
                  { option: 1, move: pots(...many) },
                ],
              },
            ],
          },
        });
        await narrow();
        await tapOn("D4");
        expect(await words("p.bar-said")).toBe("A box does not fit here.");
        await tapOn("A1", "A1", "A2", "A2", "A3", "A4", "D1");
        expect(await lines()).toEqual(["Boxes: 5"]);
        await view({ step: 1 });
        await tapOn("A1", "B2", "C3", "A4", "D1");
        expect(await lines()).toEqual(["Shots: 5", "Here a ship still fits"]);
        expect(await drawn(".pic-ship")).toBe(1);
        await tapOn("A1", "B2", "C3", "A4", "D1", "A3", "B2", "C1", "C4", "D3");
        expect(await lines()).toEqual(["Shots: 5", "No ship fits any more"]);
        await view({ step: 2, option: 0 });
        expect(await drawn(".pic-touch")).toBe(0);
        await view({ step: 2, option: 1 });
        expect(await lines()).toEqual(["Pots: 11"]);
        expect(await drawn(".pic-touch")).toBe(12);
        expect((await sent()).at(-1)).toEqual(at(shelf, [pots(...many)]));
      },
    );

    test(
      "runs and mirrors to where the picture stands still, its buttons hidden under the host's moves",
      longest,
      async () => {
        const taps = ["run", "unfold", "unfold", "back"];
        await open({ scene: table, mode: "child", reduced_motion: true });
        await tapOn(...taps);
        const stands = await parts(tab());
        await open({ scene: table, mode: "child", reduced_motion: false });
        await tapOn(...taps);
        await expect.poll(() => parts(tab())).toEqual(stands);
        for (const [given, look] of [
          [table, ".pic-button"],
          [covered, ".pic-dot"],
        ] as const) {
          await open({ scene: given, mode: "child", learner_moves: false });
          expect(await unseen(look), look).toBe(false);
        }
      },
    );
  },
);
