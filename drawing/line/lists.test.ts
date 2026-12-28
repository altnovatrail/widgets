// Lists of numbers on the stage: each list's words over its cards, the cards one under the other,
// each a finger's target on a phone and an iPad; the tile of the next number and what a tap there
// does; a number held against every list, its numbers left out where they pass the room; and what a
// place says.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { line } from "../../kinds/line/index.ts";
import type { Scene } from "../../kinds/line/kind.ts";
import type { State } from "../../kinds/line/line.ts";
import { enterDoes, release } from "./gesture.ts";
import { layout, placeBox, TARGET } from "./layout.ts";
import { beyondDots, type Cell, cellLabel, type ListsShown } from "./lists.ts";
import { barUnder, picture, stageParts } from "./picture.ts";
import { commonTold } from "./shared.ts";
import { moveParts, stageMarks } from "./showing.ts";

const WIDTHS = [298, 630];
const vector = (name: string, topic = "remainders-4"): Scene => {
  const read = line.read(
    (
      JSON.parse(
        readFileSync(
          new URL(`../../kinds/line/vectors/${topic}-${name}.json`, import.meta.url),
          "utf8",
        ),
      ) as { scene: unknown }
    ).scene,
  );
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return read.scene;
};
const at = (name: string, more: object = {}, width = 298) => {
  const scene = vector(name);
  const state = { ...line.start(scene), ...more } as State;
  const shown = picture(scene, state);
  return { scene, state, shown, l: layout(scene.line, width) };
};
/** A list's cells as text: a card's number, one held "=n", one that falls out "!n". */
const said = (cells: readonly Cell[] = []) =>
  cells
    .map((cell) =>
      cell.of === "card"
        ? `${cell.tried ? "=" : ""}${cell.number}`
        : cell.of === "out"
          ? `!${cell.number}`
          : { more: "…", next: "+", room: "." }[cell.of],
    )
    .join(" ");
const rows = (name: string, more: object = {}) =>
  at(name, more).shown.lists?.lists.map(({ cells }) => said(cells));

describe("the lists on the stage", () => {
  test.each(WIDTHS)("stand one under the other, every card a target, on %i", (width) => {
    for (const name of ["laid-and-chosen", "three-lists", "thousands"]) {
      const { scene, shown, l } = at(name, {}, width);
      const count = scene.line.lists?.length ?? 0;
      const room = scene.line.places / count;
      expect(l.lists?.words).toHaveLength(count);
      for (let i = 0; i < scene.line.places; i++) {
        const box = placeBox(l, i);
        expect(Math.min(box.width, box.height), `${name} ${i}`).toBeGreaterThanOrEqual(TARGET);
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(width);
        if (i >= room) expect(l.spots[i]?.at.x).toBeCloseTo(l.spots[i - room]?.at.x ?? 0);
        // Its list's words stand over the card, clear of a ring round it.
        const words = l.lists?.words[Math.floor(i / room)];
        const top = (l.spots[i]?.at.y ?? 0) - l.thing / 2 - 4;
        expect((words?.at.y ?? 0) + (words?.size ?? 0) / 2).toBeLessThanOrEqual(top);
      }
      const ids = stageParts(shown, l, "en").map(({ id }) => id);
      expect(ids.filter((id) => id.startsWith("list-"))).toHaveLength(count);
      expect(l.labelled.some(Boolean)).toBe(false);
    }
  });

  test("lay the numbers so far, then the tile of the next, and none once full", () => {
    expect(rows("laid-and-chosen")).toEqual(["3 + . . .", "1 + . . ."]);
    expect(rows("laid-and-chosen", { lengths: [5, 3] })).toEqual(["3 8 13 18 23", "1 7 13 + ."]);
    // Lists only to look at go on by dots alone.
    expect(rows("riddle")?.every((row) => row.includes("…") && !row.includes("+"))).toBe(true);
  });

  test("grow with no card or word moving", () => {
    const before = at("laid-and-chosen").l;
    const after = at("laid-and-chosen", { lengths: [5, 5] }).l;
    expect(after).toEqual(before);
  });
});

describe("a number held against the lists", () => {
  test("is ringed where it stands, and laid between two numbers where it does not", () => {
    expect(rows("fork", { supposed: { number: 18 } })).toEqual(["6 12 =18 … .", "9 =18 … . ."]);
    expect(rows("fork", { supposed: { number: 15 } })).toEqual(["6 12 !15 18 …", "9 !15 18 … ."]);
    expect(rows("fork", { supposed: { number: 3 } })).toEqual(["!3 6 … . .", "!3 9 … . ."]);
  });

  test("leaves out the numbers of a list too long for its room, never the ones beside it", () => {
    expect(rows("fork", { supposed: { number: 54 } })).toEqual(["6 … 42 48 =54", "9 … 36 45 =54"]);
    expect(rows("fork", { supposed: { number: 55 } })).toEqual(["6 … 54 !55 60", "9 … 54 !55 63"]);
  });

  test("says where it stands or falls, in both languages", () => {
    const label = (number: number, id: string, lang: "en" | "ru" = "en") => {
      const { shown, l } = at("fork", { supposed: { number } });
      return stageParts(shown, l, lang).find((part) => part.id === id);
    };
    expect(label(18, "3")?.label).toBe("Ada: every 6 days — 18, the number tried stands here");
    expect(label(15, "3")?.label).toContain("the number tried, 15, falls between 12 and 18");
    expect(label(15, "3", "ru")?.label).toContain("15 попадает между 12 и 18");
    expect(label(3, "1")?.label).toContain("the number tried, 3, is less than the first");
    expect(label(3, "1", "ru")?.label).toContain("3 меньше первого");
    expect(label(18, "3")?.look).toBe("18 supposed");
    expect(label(15, "3")?.look).toBe("15 break");
  });
});

describe("a tap on a list", () => {
  const tap = (place: number, lengths: number[]) => {
    const { shown, l } = at("laid-and-chosen", { lengths });
    const box = placeBox(l, place - 1);
    const p = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    const { focus, ...does } = release(shown, l, p, p, 1, undefined);
    expect(focus).toBe(place - 1);
    return does;
  };

  test("past its last number lays the next, and on a card does nothing", () => {
    expect(tap(2, [1, 1])).toEqual({ move: { next: 1 } });
    expect(tap(10, [1, 1])).toEqual({ move: { next: 2 } });
    expect(tap(1, [1, 1])).toEqual({});
    expect(tap(5, [5, 1])).toEqual({});
  });

  test("is Enter's too, with the undo under the lists", () => {
    const { shown } = at("laid-and-chosen");
    expect(enterDoes(shown)).toBe("next");
    expect(barUnder(shown)).toBe(true);
  });

  test("tells each place for a reader of the screen", () => {
    const { shown, l } = at("laid-and-chosen");
    const label = (id: string) => stageParts(shown, l, "en").find((p) => p.id === id)?.label;
    expect(label("1")).toBe("In rows of 5: 3 left over — 3");
    expect(label("2")).toBe("In rows of 5: 3 left over — Next number");
    expect(label("3")).toBe("In rows of 5: 3 left over — nothing yet");
    const looked = at("riddle");
    const third = stageParts(looked.shown, looked.l, "en").find((p) => p.id === "3");
    expect(third?.label).toContain("and so on");
  });
});

describe("a scene that lays numbers and supposes one", () => {
  const asking = vector("key-lists");
  // A supposition is played on a scene that asks nothing.
  const read = line.read({
    line: {
      places: 10,
      first: 1,
      lists: asking.line.lists,
    },
    operations: { next: {}, suppose: {} },
  });
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  const scene = read.scene;
  const state = { ...line.start(scene), lengths: [3, 3], supposed: { number: 8 } } as State;

  test("keeps the tile of the next number beside the one supposed", () => {
    const shown = picture(scene, state);
    expect(shown.lists?.lists.map(({ cells }) => said(cells))).toEqual([
      "3 =8 + . .",
      "1 7 !8 13 +",
    ]);
    const l = layout(scene.line, 298);
    const p = l.spots[2]?.at ?? { x: 0, y: 0 };
    expect(release(shown, l, p, p, 1)).toMatchObject({ move: { next: 1 } });
  });

  test("rings the answer where its card shows, not where it would stand, and has none unseen", () => {
    const far = { ...state, supposed: { number: 43 } } as State;
    expect(picture(scene, far).lists?.lists.map(({ cells }) => said(cells))).toEqual([
      "3 … 33 38 =43",
      "1 … 31 37 =43",
    ]);
    expect(commonTold(asking, far)).toBeNull();
    expect(commonTold(asking, { ...state, supposed: null } as State)?.rings).toEqual([3, 7]);
    expect(commonTold(asking, line.start(asking))).toBeNull();
  });
});

describe("the marks and the answer", () => {
  test("a path's number stands at the foot of a place with no card yet", () => {
    const { shown, l } = at("laid-and-chosen");
    const [mark] = stageMarks(shown, l, [{ id: "2", kind: "path", label: "1" }]);
    const { x, y } = l.spots[1]?.at ?? { x: 0, y: 0 };
    expect(mark).toMatchObject({ label: { at: { x, y: y + l.thing / 2 - 8 }, text: "1" } });
  });

  test("a next number's mark goes on the place it is laid, and a list's frames it whole", () => {
    const { shown, l, state } = at("laid-and-chosen", { lengths: [2, 1] });
    const stage = (move: { next: number }) => moveParts(shown, { state, move }, state);
    expect(stage({ next: 1 })).toEqual(["2"]);
    expect(stage({ next: 2 })).toEqual(["6"]);
    expect(stage({ next: 9 })).toEqual([]);
    expect(stageMarks(shown, l, [{ id: "list-2", kind: "highlight" }])).toHaveLength(1);
    expect(stageMarks(shown, l, [{ id: "list-3", kind: "highlight" }])).toEqual([]);
  });

  test("the answer frames its card, and rings it in each list that has come to it", () => {
    const { scene, state } = at("laid-and-chosen", { lengths: [3, 2] });
    expect(commonTold(scene, state)).toEqual({ laid: [], box: ["n13"], rings: [3] });
    expect(commonTold(scene, line.start(scene))?.rings).toEqual([]);
    // A fork that asks nothing has no answer to show.
    expect(commonTold(vector("fork"), line.start(vector("fork")))).toBeUndefined();
  });
});

describe("a list of divisors with no place for them all", () => {
  const dots = (name: string, topic: string, width: number) => {
    const scene = vector(name, topic);
    const l = layout(scene.line, width);
    const lists = picture(scene, line.start(scene)).lists as ListsShown;
    return { l, lists, dots: beyondDots(lists, l) };
  };

  test.each([250, ...WIDTHS])("goes on in dots past its last card, clear of it, on %i", (width) => {
    // Four of the six divisors of 12, and all four of 8.
    const { l, lists, dots: laid } = dots("box", "gcd-lcm-5", width);
    expect(lists.lists.map(({ beyond }) => beyond)).toEqual([true, false]);
    expect(laid).toHaveLength(3);
    const last = placeBox(l, 3);
    for (const { x, y } of laid) {
      expect(y).toBeCloseTo(last.y + last.height / 2);
      expect(x).toBeGreaterThan(last.x + last.width + 3);
      expect(x).toBeLessThan(width - 2);
    }
  });

  test.each([250, ...WIDTHS])(
    "has room for its dots with its cards as many as a line holds, on %i",
    (width) => {
      for (const name of ["divisors-supposed", "bunches"]) {
        const scene = vector(name, "gcd-lcm-5");
        const l = layout(scene.line, width);
        const lists = picture(scene, line.start(scene)).lists as ListsShown;
        const full = { ...lists, lists: lists.lists.map((list) => ({ ...list, beyond: true })) };
        const laid = beyondDots(full, l);
        expect(laid).toHaveLength(3 * lists.lists.length);
        expect(Math.max(...laid.map(({ x }) => x)), name).toBeLessThanOrEqual(width - 1.5);
        expect(Math.min(...l.spots.map(({ at: { x } }) => x)) - l.thing / 2).toBeGreaterThan(4);
      }
    },
  );

  test("is said to go on, at its last card", () => {
    const { lists } = dots("box", "gcd-lcm-5", 298);
    expect([3, 2, 7].map((index) => cellLabel(lists, index, "en"))).toEqual([
      "Divisors of 12 — 3, and so on",
      "Divisors of 12 — 4",
      "Divisors of 8 — 1",
    ]);
  });

  test("goes on in none where every divisor stands, nor does a list by steps, which never ends", () => {
    for (const [name, topic] of [
      ["short-list", "gcd-lcm-5"],
      ["laid-and-chosen", "remainders-4"],
    ] as const) {
      expect(dots(name, topic, 630).dots, name).toEqual([]);
    }
  });
});
