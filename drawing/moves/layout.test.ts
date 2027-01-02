// Where the panel lays every scene vector at a phone's width, a whole phone's and an iPad's: every
// part within the panel, what a tap acts on a finger's size and apart, the jugs to one scale, the
// two of a road each on a lane, the room of the log the scene's alone.
import { describe, expect, test } from "vitest";
import { inMinutes } from "../../kinds/moves/boat.ts";
import { type JugScene, movers, type RoadScene } from "../../kinds/moves/scene.ts";
import type { Box } from "../frame.ts";
import { layout, middleAt, SIZES, TARGET } from "./layout.ts";
import { signBoxes } from "./logLayout.ts";
import { moverAt, turnedOver, waterFigures } from "./pictures.ts";
import { partsOf, targetsOf } from "./shown.ts";
import {
  named,
  overlap,
  PLAIN,
  sceneOf,
  seenOf,
  vectors,
  WIDTHS,
  within,
} from "./vectors.fixture.ts";

describe.each(WIDTHS)("at a width of %i", (width) => {
  test("lays every part of every scene within the panel, at every state", {
    timeout: 60_000,
  }, () => {
    for (const { file, scene, states } of vectors) {
      const l = layout(scene, width);
      const panel = { x: 0, y: 0, width, height: l.height };
      for (const state of states) {
        for (const part of partsOf({ scene, state }, l, PLAIN)) {
          expect(within(part.box, panel), `${file}: ${part.id}`).toBe(true);
          expect(Math.min(part.box.width, part.box.height), `${file}: ${part.id}`).toBeGreaterThan(
            0,
          );
        }
      }
    }
  });

  test("lays what a tap acts on a finger's size, none over another", { timeout: 60_000 }, () => {
    for (const { file, scene } of vectors) {
      const boxes = targetsOf(seenOf(scene), layout(scene, width));
      for (const [i, { id, box }] of boxes.entries()) {
        expect(box.width, `${file}: ${id}`).toBeGreaterThanOrEqual(TARGET);
        expect(box.height, `${file}: ${id}`).toBeGreaterThanOrEqual(TARGET);
        for (const other of boxes.slice(i + 1)) {
          expect(overlap(box, other.box), `${file}: ${id} and ${other.id}`).toBe(false);
        }
      }
    }
  });

  test("keeps the picture over the log, and the numbers of a line apart", {
    timeout: 60_000,
  }, () => {
    for (const { file, scene } of vectors) {
      const l = layout(scene, width);
      const drawn = l.sides?.mode === "boat" ? Object.values(l.sides.banks) : l.sides?.cells;
      const trays = l.own?.mode === "counters" ? l.own.trays : [];
      const note = (l.train ?? l.road)?.note ?? l.board?.box ?? (trays[0]?.box as Box);
      const timed = scene.mode === "boat" && inMinutes(scene.boat);
      const picture = l.jugs?.jugs.map(({ box }) => box) ?? drawn ?? [note];
      for (const log of l.logs) {
        for (const box of picture) expect(box.y + box.height, file).toBeLessThan(log.box.y);
        for (const [i, column] of log.columns.entries()) {
          // Two logs side by side on a phone have room for two figures and a sign at least.
          expect(column.width, file).toBeGreaterThan(l.own === null && !timed ? 28 : 24);
          const next = log.columns[i + 1];
          if (next !== undefined) {
            expect(column.x + column.width / 2).toBeLessThanOrEqual(next.x - next.width / 2 + 0.01);
          }
        }
        if (log.move !== null) {
          const [from, to] = signBoxes(log.rows[0] as Box, log.move, SIZES[l.device].log);
          expect(from.x).toBeGreaterThanOrEqual(log.index.x + log.index.width / 2 - 0.01);
          const [first] = log.columns;
          expect(to.x + to.width).toBeLessThanOrEqual((first?.x ?? 0) - (first?.width ?? 0) / 2);
        }
      }
    }
  });
});

describe("the jugs", () => {
  test("stand on one floor, each as high as it takes, one too low to tap no lower than that", () => {
    const l = layout(named("moves-pouring-key"), 298);
    const [small, big] = l.jugs?.jugs ?? [];
    expect([small?.body.height, big?.body.height]).toEqual([45, 120]);
    expect((small?.body.y ?? 0) + (small?.body.height ?? 0)).toBe(
      (big?.body.y ?? 0) + (big?.body.height ?? 0),
    );
    const least = layout(
      sceneOf({
        jugs: [
          { id: "a", capacity: 20 },
          { id: "b", capacity: 1 },
        ],
      }),
      298,
    );
    expect(least.jugs?.jugs[1]?.body.height).toBe(SIZES.phone.jugs.least);
    expect([least.jugs?.tap, least.jugs?.sink]).toEqual([null, null]);
  });

  test("hold water by the share of what they take, and none when empty", () => {
    const box = { x: 0, y: 0, width: 60, height: 101.5 };
    expect(waterFigures(box, 0)).toEqual([]);
    expect(waterFigures(box, 0.25)[1]).toMatchObject({ y: 75, height: 2 });
    expect(waterFigures(box, 2)[1]).toMatchObject({ y: 0 });
  });
});

describe("the road", () => {
  const scene = named("moves-motion-key") as RoadScene;

  test("stands each at its metre, and between two minutes on its way", () => {
    const road = layout(scene, 298).road;
    if (road === null) throw new Error("a road");
    expect(middleAt(road, scene.road, 0, 0)).toBe(road.from);
    expect(middleAt(road, scene.road, 1, 0)).toBe(road.to);
    expect(middleAt(road, scene.road, 0, 7)).toBeCloseTo(middleAt(road, scene.road, 1, 7));
    const [zero, one] = [0, 1].map((m) => middleAt(road, scene.road, 0, m)) as [number, number];
    expect(middleAt(road, scene.road, 0, 0.5)).toBeCloseTo((zero + one) / 2);
  });

  test("gives the button's room back on a child's task whose touches the host takes", () => {
    const [own, hosted] = [layout(scene, 298), layout(scene, 298, true)];
    expect(own.height - hosted.height).toBe(SIZES.phone.road.button);
    expect(hosted.road?.button).toBeNull();
    expect(layout(named("moves-road-look"), 298).road?.button).toBeNull();
  });

  test.each(WIDTHS)("stands the undo and reset beside the button, none over it, at %i", (width) => {
    const { edge, road: sizes } = SIZES[width > 480 ? "ipad" : "phone"];
    const laid = layout(scene, width).road;
    const [button, undo] = [laid?.button as Box, laid?.undo];
    expect(undo).toEqual({ x: width - edge, y: button.y + button.height / 2 });
    expect(button.x).toBeGreaterThanOrEqual(edge);
    expect(width - edge - sizes.undo - (button.x + button.width)).toBeGreaterThanOrEqual(
      sizes.undoGap,
    );
    expect(button.width).toBeGreaterThan(100);
    expect(layout(scene, width, true).road?.undo).toBeNull();
  });

  test("leaves the button its whole width on a panel too narrow for the undo and reset beside it", () => {
    for (const width of [228, 268]) {
      const laid = layout(scene, width).road;
      expect(laid?.undo).toBeNull();
      expect(laid?.button?.width).toBe(SIZES.phone.road.buttonWidth);
      expect(laid?.button?.x).toBe((width - SIZES.phone.road.buttonWidth) / 2);
    }
  });

  test("lays a riddle's numbers under it in one row, in place of the button and the log", () => {
    for (const width of WIDTHS) {
      const l = layout(named("moves-motion-riddle"), width);
      expect(l.logs).toEqual([]);
      const boxes = l.road?.options.map(({ box }) => box) ?? [];
      expect(new Set(boxes.map(({ y }) => y)).size).toBe(1);
      for (const box of boxes) {
        expect(box.y).toBeGreaterThanOrEqual((l.road?.note.y ?? 0) + (l.road?.note.height ?? 0));
        expect(box.y + box.height).toBeLessThan(l.height);
      }
    }
  });

  test("turns a picture seen from the side the way its mover goes, and no face", () => {
    const box = { x: 0, y: 0, width: 44, height: 44 };
    expect(turnedOver("turtle", "right")).toBe(true);
    expect(turnedOver("turtle", "left")).toBe(false);
    expect(turnedOver("bicycle", "left")).toBe(true);
    expect(turnedOver("dog", "left") || turnedOver("dog", "right")).toBe(false);
    expect(moverAt(box, "bus", "left").within).toBeDefined();
    expect(moverAt(box, "bus", "right").within).toBeUndefined();
    for (const picture of movers) {
      expect(moverAt(box, picture, "left").figures.length, picture).toBeGreaterThan(0);
    }
  });
});

describe("the logs", () => {
  test("keep the scene's room, whatever is written", () => {
    expect(layout(named("moves-pouring-key"), 298).logs[0]?.rows).toHaveLength(5);
    expect(layout(named("moves-pouring-measure-4"), 298).logs[0]?.rows).toHaveLength(7);
    expect(layout(named("moves-pouring-largest"), 298).logs[0]?.rows).toHaveLength(13);
  });

  test("of two ways stand side by side, as high as the longer, each under its title", () => {
    const [a, b] = layout(named("moves-pouring-fork"), 298).logs;
    expect([a?.way, b?.way]).toEqual(["small-first", "big-first"]);
    expect([a?.rows.length, b?.rows.length]).toEqual([9, 9]);
    expect(a?.box.height).toBe(b?.box.height);
    expect(a?.title.map(({ text }) => text)).toEqual(["Start with the 3"]);
    const long = named("moves-pouring-fork") as JugScene;
    const ways = (long.ways ?? []).map((way) => ({ ...way, label: "Начинаем с самого большого" }));
    const lines = layout({ ...long, ways }, 298).logs[0]?.title.map(({ text }) => text);
    expect(lines?.length).toBe(2);
    expect(lines?.join(" ")).toBe("Начинаем с самого большого");
  });

  test("of two ways stand whole with the jugs on a phone's sheet, 430 high", () => {
    const fork = layout(named("moves-pouring-fork"), 298);
    expect(fork.height).toBeLessThanOrEqual(430);
    expect(fork.jugs?.jugs[1]?.body.height).toBe(SIZES.phone.jugs.tallOnWays);
    for (const box of [fork.jugs?.tap, fork.jugs?.sink]) expect(box?.y).toBeGreaterThan(0);
  });
});
