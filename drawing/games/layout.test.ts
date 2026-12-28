// Where the panel of games lays a scene, in Node: every part of every scene vector within the panel
// and apart from the others, every target a finger's size, the room the scene's alone, and what a
// step hides or a hosted task takes giving its room back only from the panel's foot.
import { describe, expect, test } from "vitest";
import type { Box } from "../frame.ts";
import { type Layout, layout } from "./layout.ts";
import { targetsOf } from "./shown.ts";
import {
  named,
  overlap,
  PANEL,
  sceneOf,
  seenOf,
  vectors,
  WIDTHS,
  within,
} from "./vectors.fixture.ts";

/** What lies apart on the panel, each room one box. */
const roomsOf = (l: Layout): Box[] => [
  ...[l.turn, l.left].filter((box) => box !== null),
  ...l.heaps.flatMap(({ name, things }) => [...(name === null ? [] : [name]), ...things]),
  ...(l.strip?.cells ?? []),
  ...l.buttons.map(({ box }) => box),
  ...l.table,
  ...(l.log === null ? [] : [l.log.box]),
];

describe("the layout", () => {
  test("keeps every room of every scene within the panel, none over another", {
    timeout: 60_000,
  }, () => {
    for (const { file, scene } of vectors) {
      for (const width of WIDTHS) {
        const l = layout(scene, width);
        const rooms = roomsOf(l);
        const panel = { x: 0, y: 0, width: l.width, height: l.height };
        rooms.forEach((room, i) => {
          expect(within(room, panel), `${file} at ${width}: ${i}`).toBe(true);
          for (const other of rooms.slice(i + 1)) {
            expect(overlap(room, other), `${file} at ${width}: ${i}`).toBe(false);
          }
        });
        for (const box of [l.answer, l.go]) {
          if (box !== null) expect(within(box, panel), file).toBe(true);
        }
      }
    }
  });

  test("gives every target 24 by 24, the turn the learner's or the opponent's", {
    timeout: 60_000,
  }, () => {
    for (const { file, scene, states } of vectors) {
      for (const width of [...WIDTHS, 481, 546]) {
        for (const state of states) {
          const chosen = scene.board.of === "heaps" ? "heap-1.thing-1" : undefined;
          for (const { id, box } of targetsOf({ scene, state }, layout(scene, width), chosen)) {
            expect(
              Math.min(box.width, box.height),
              `${file} at ${width}: ${id}`,
            ).toBeGreaterThanOrEqual(24);
          }
        }
      }
    }
  });

  test("lays the undo beside the buttons where they leave it room, and else none on the panel", () => {
    const key = named("games-heap-8");
    expect(layout(key, PANEL).undo).toBeNull();
    const wide = layout(key, 640);
    expect(wide.undo?.x).toBe(632);
    expect(Math.max(...wide.buttons.map(({ box }) => box.x + box.width))).toBeLessThan(632 - 200);
    expect(wide.answer?.y).toBe(wide.buttons[0]?.box.y);
  });

  test("lays the table in one row while it fits, and past it in rows of ten or twenty", () => {
    const rows = (table: number, width: number): number => {
      const l = layout(sceneOf({ heap: 8, take: [1], table }), width);
      return new Set(l.table.map(({ y }) => y)).size;
    };
    expect([rows(10, PANEL), rows(11, PANEL), rows(36, PANEL)]).toEqual([1, 2, 4]);
    expect([rows(15, 640), rows(16, 640), rows(36, 640)]).toEqual([1, 1, 2]);
    expect([rows(15, 481), rows(16, 481), rows(36, 481)]).toEqual([1, 2, 4]);
  });

  test("lays two heaps one under the other from one left end, within a phone's step at most", () => {
    const l = layout(named("games-heaps-named"), PANEL);
    const [first, second] = l.heaps;
    expect(first?.things[0]?.x).toBe(second?.things[0]?.x);
    expect(second?.name?.y).toBeGreaterThan(first?.things.at(-1)?.y ?? 0);
    expect([l.left, l.go]).toEqual([null, l.answer]);
    expect(l.log?.rows).toHaveLength(6);
    const largest = named("games-heaps-largest");
    expect(layout(largest, 390).height).toBeLessThanOrEqual(350);
    expect(layout(largest, 640).height).toBeLessThanOrEqual(510);
    expect(layout(largest, 390, ["take"])).toEqual({ ...layout(largest, 390), go: null });
  });

  test("a section a step hides keeps its room while one shown lies under it", () => {
    const key = named("games-heap-8");
    const all = layout(key, PANEL);
    const table = layout(key, PANEL, ["table"]);
    expect(table.table).toEqual([]);
    expect(table.log).toEqual(all.log);
    expect(table.height).toBe(all.height);
    const log = layout(key, PANEL, ["log"]);
    expect(log.table).toEqual(all.table);
    expect(log.height).toBeLessThan(all.height);
    expect(layout(key, PANEL, ["log", "table"]).height).toBeLessThan(log.height);
  });

  test("a button a step hides keeps its room, and the undo its place", () => {
    const key = named("games-4-key");
    for (const width of WIDTHS) {
      const all = layout(key, width);
      const none = layout(key, width, ["take-1", "take-2"]);
      expect(none).toEqual({ ...all, buttons: [] });
      expect(layout(key, width, ["take-1"]).buttons).toEqual(all.buttons.slice(1));
      expect(layout(key, width, ["answer"])).toEqual({ ...all, answer: null });
      expect(targetsOf(seenOf(key), none).map(({ id }) => id)).toEqual(
        [1, 2, 3, 4, 5, 6, 7].map((n) => `number-${n}`),
      );
    }
  });

  test("a hosted task lays no button nor its room, and a scene to look at no line of the turn", () => {
    const key = named("games-heap-8");
    const hosted = layout(key, PANEL, [], true);
    expect([hosted.buttons, hosted.answer, hosted.undo]).toEqual([[], null, null]);
    expect(hosted.height).toBeLessThan(layout(key, PANEL).height);
    const look = layout(named("games-picture"), PANEL);
    expect([look.turn, look.left, look.log, look.buttons]).toEqual([null, null, null, []]);
    expect(targetsOf(seenOf(named("games-picture")), look)).toEqual([]);
  });
});
