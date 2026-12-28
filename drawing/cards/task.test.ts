// A card of a task: its text within its frame, side by side with others and across the panel, the
// room of its tag, and whether a card holds its words.
import { describe, expect, test } from "vitest";
import { CARD_SIZES, cardBox, LEADING, reckon } from "./picture.ts";
import { holdsWords, taskBox, usual } from "./task.ts";

describe("the box of a task's card", () => {
  test("holds its text within its frame, at least a large card's size", () => {
    const text = "Which basket holds three apples and no pears?";
    const within = (box: ReturnType<typeof taskBox>) => {
      for (const line of box.lines) {
        expect(line.look).toBe("text");
        expect(line.x + usual(line.text) * line.size).toBeLessThanOrEqual(box.width - line.x);
        expect(line.room).toBe(box.width - 2 * line.x);
        expect(line.y + (line.size * LEADING) / 2).toBeLessThanOrEqual(box.height);
      }
    };
    for (const on of ["ipad", "phone"] as const) {
      const box = taskBox(text, 96, on);
      expect(box.width).toBeGreaterThanOrEqual(CARD_SIZES[on].large.width);
      expect(box.height).toBeGreaterThanOrEqual(cardBox(CARD_SIZES[on].large, [], "A").height);
      expect(box.lines.map((l) => l.text).join(" ")).toBe(text);
      within(box);
      within(taskBox("Шишка жужжит: ЖЖЖЖЖЖЖЖЖЖЖЖ ШИШКА", 104, on));
      within(taskBox("WWWWWWWWWWWWWWWWW mmmmmmmmmmmm 🍎🍎🍎🍎🍎🍎🍎🍎🍎", 104, on));
    }
    expect(taskBox(text, 20, "phone").width).toBe(CARD_SIZES.phone.large.width);
    expect(taskBox("Short?", 200, "ipad").height).toBe(
      cardBox(CARD_SIZES.ipad.large, [], "A").height,
    );
    expect(taskBox(text.repeat(6), 200, "ipad").height).toBeGreaterThan(200);
  });

  test("across the panel is as high as its text, an option's at least", () => {
    const text = "Сложи 27 и 45 столбиком. Какая цифра в десятках ответа?";
    const beside = taskBox(text, 286, "phone");
    const across = taskBox(text, 286, "phone", true);
    expect(across.width).toBe(286);
    expect(across.lines.map((l) => l.text).join(" ")).toBe(text);
    // The letters are larger than side by side, and the first line stays under the chosen tag.
    expect(across.lines[0]?.size).toBeGreaterThan(beside.lines[0]?.size ?? 0);
    expect(across.lines[0]?.x).toBeGreaterThan(beside.lines[0]?.x ?? 0);
    const first = across.lines[0] as { x: number; size: number };
    expect(across.height).toBeCloseTo(2 * first.x + across.lines.length * first.size * LEADING);
    expect(taskBox("Да?", 286, "phone", true).height).toBe(36);
    expect(taskBox("Да?", 700, "ipad", true).height).toBe(48);
  });

  test("a tap chooses from leaves its tag room above the text on a phone alone", () => {
    const text = "Which basket holds three apples and no pears? And which holds one of each?";
    const still = taskBox(text, 96, "phone");
    const picked = taskBox(text, 96, "phone", false, true);
    const lower = (picked.lines[0]?.y ?? 0) - (still.lines[0]?.y ?? 0);
    expect(lower).toBeGreaterThan(0);
    expect(picked.height).toBeCloseTo(still.height + lower);
    expect(picked.lines.map((l) => ({ ...l, y: l.y - lower }))).toEqual(
      still.lines.map((l) => ({ ...l, y: expect.closeTo(l.y) })),
    );
    for (const [on, across] of [
      ["phone", true],
      ["ipad", true],
      ["ipad", false],
    ] as const) {
      expect(taskBox(text, 230, on, across, true)).toEqual(taskBox(text, 230, on, across));
    }
  });

  test("reckons a letter at its usual width, any other sign at its widest", () => {
    expect(usual("basket")).toBeLessThan(reckon("basket"));
    expect(usual("Сложи")).toBeLessThan(reckon("Сложи"));
    expect(usual("—🍎")).toBe(reckon("—🍎"));
    expect(usual("")).toBe(0);
  });

  test("beside others tells whether it holds each word of its text", () => {
    expect(holdsWords("Add 27 and 45.", 92, "phone")).toBe(true);
    // No word breaks, but the text takes more than three lines.
    const long = "Add 27 and 45 in a column. Then tell how many tens there are.";
    expect(holdsWords(long, 92, "phone")).toBe(false);
    expect(holdsWords(long, 92, "ipad")).toBe(true);
    expect(holdsWords("Сложи 27 и 45 столбиком.", 92, "phone")).toBe(false);
    expect(holdsWords("Сложи 27 и 45 столбиком.", 230, "ipad")).toBe(true);
    // A card is a large creature's width at least, whatever it is given.
    expect(holdsWords("two", 1, "phone")).toBe(true);
    expect(holdsWords("", 92, "phone")).toBe(true);
  });
});
