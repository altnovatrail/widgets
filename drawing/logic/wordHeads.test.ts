// The heads of columns whose things are known by words alone: across where each of a list fits in
// two lines, else every one of the list turned, within its column and no longer than it may be; and
// the panel that lays them, a table of five days on a phone among them.
import { describe, expect, test } from "vitest";
import { PAGE_WIDTH } from "../../template/host.ts";
import { LEAST_NAME, wordsWidth } from "../line/words.ts";
import { layout, SIZES } from "./layout.ts";
import { heldOf, stateLaid } from "./showing.ts";
import { itemWords, memberWords } from "./text.ts";
import { named, PANEL } from "./vectors.fixture.ts";
import { wordHeads } from "./wordHeads.ts";

const days = ["понедельник", "вторник", "среда"];

describe("the heads of a list in words", () => {
  test("are written across at the type asked where each fits its column", () => {
    const heads = wordHeads(["Mon", "Tue"], 47, 12, 72);
    expect(heads.map((h) => h.lines.map((l) => [l.text, l.size, l.turned]))).toEqual([
      [["Mon", 12, undefined]],
      [["Tue", 12, undefined]],
    ]);
  });

  test("share one smaller size where a longer word asks it, and break in two lines at a space", () => {
    const [long, short] = wordHeads(["top shelf", "floor"], 40, 12, 72);
    expect(long?.lines.map((l) => l.text)).toEqual(["top", "shelf"]);
    expect(long?.lines[0]?.size).toBe(short?.lines[0]?.size);
    expect(long?.lines.every((l) => l.turned === undefined)).toBe(true);
  });

  test("are broken at no no-break space, turned too", () => {
    const [head] = wordHeads(["over 10\u00a0kg"], 29, 12, 40);
    expect(head?.lines.map(({ text }) => text)).toEqual(["over", "10\u00a0kg"]);
    // But where what it holds is longer than the most.
    const [held] = wordHeads(["понедельник\u00a0вечером"], 29, 12, 90);
    expect(held?.lines.map(({ text }) => text)).toEqual(["понедельник", "вечером"]);
  });

  test("are all turned where one of them does not fit, none longer than the most", () => {
    const heads = wordHeads(days, 39, 12, 72);
    for (const [i, head] of heads.entries()) {
      expect(head.lines).toHaveLength(1);
      const [line] = head.lines;
      expect(line).toMatchObject({
        text: days[i],
        turned: true,
        at: { x: 19.5, y: head.height / 2 },
      });
      expect(line?.size).toBeGreaterThanOrEqual(LEAST_NAME);
      expect(head.height).toBeLessThanOrEqual(72 + 6);
      expect(line?.room).toBeGreaterThanOrEqual(Math.min(72, wordsWidth(days[i] as string, 12)));
    }
  });

  test("turned and too long for the most, stand in two lines beside each other in the column", () => {
    const [head] = wordHeads(["нижняя полочка", "понедельник"], 29, 12, 60);
    expect(head?.lines.map((l) => l.text)).toEqual(["нижняя", "полочка"]);
    const [a, b] = (head?.lines ?? []).map((l) => l.at.x) as [number, number];
    expect(b - a).toBeGreaterThanOrEqual(head?.lines[0]?.size as number);
    expect((a + b) / 2).toBe(14.5);
  });
});

describe("a table of things in words", () => {
  const scene = named("ordering-5-days");

  test("of five on a phone keeps under 400 with its slots, each cell a finger's size", () => {
    const l = layout(scene, PANEL);
    expect(l.height).toBeLessThanOrEqual(400);
    expect(l.stamps).toEqual([]);
    for (const { box } of [...(l.table?.cells ?? []), ...l.slots]) {
      expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(32);
    }
    const heads = l.written.filter((w) => w.turned === true);
    expect(heads.map((w) => w.text)).toEqual([
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
    ]);
    for (const [i, w] of heads.entries()) {
      const head = l.table?.things[i]?.box;
      expect(w.at.x).toBeCloseTo((head?.x ?? 0) + (head?.width ?? 0) / 2);
      expect(w.room).toBeLessThanOrEqual((head?.height ?? 0) - 2);
    }
  });

  test("on an iPad's writes them across", () => {
    const l = layout(scene, PAGE_WIDTH);
    expect(l.written.some((w) => w.turned === true)).toBe(false);
    expect(l.written.filter((w) => w.text === "Wednesday")).toHaveLength(1);
    expect(l.table?.columns[0]?.box.width).toBe(SIZES.ipad.table.five.column);
  });

  test("names a thing by its words, among the options and in a slot of its own", () => {
    const lists = named("ordering-5-words");
    expect(itemWords(lists, "mon", "ru")).toBe("Monday");
    expect(memberWords(lists, "fri", "en")).toBe("Friday");
    const l = layout(lists, PANEL);
    expect(l.items.map((i) => i.id)).toEqual(["mon", "tue", "fri"]);
    expect(l.stamps).toHaveLength(3);
    // A day put in a name's slot stands there as its words.
    const { box: _, ...rest } = named("logic-cases");
    const worded = {
      ...rest,
      box: ["pencil"],
      what: rest.what.map((thing) =>
        thing.id === "pencil" ? { id: "pencil", words: "Monday" } : thing,
      ),
    } as typeof scene;
    const name = worded.who.find((m) => !worded.given.has(m.id))?.id as string;
    const held = heldOf(worded, { pairs: { [name]: "pencil" }, chosen: null });
    const laid = stateLaid(worded, held, layout(worded, PANEL), "en");
    expect(laid.written.map((w) => [w.look, w.text])).toEqual([["held filled", "Monday"]]);
    expect(laid.stamps).toEqual([]);
  });
});
