// The panel of things at the sizes of the lesson of counting: on a phone's sheet of 306 two holders
// side by side take four things to a line, three take three, a group of 20 alone three lines,
// nine to a line, each thing 28 on a pitch of 32 and its number 11 px in its top right corner, the options
// 44 by 36 at least, five in a line; on an iPad a thing 44 on a pitch of 50. And each holder's
// backdrop, a thing's picture and label, and the numbers and the faded things a state lays.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { cards } from "../../kinds/cards/index.ts";
import type { Scene, State } from "../../kinds/cards/kind.ts";
import { holders } from "../../kinds/cards/scene.ts";
import { PAGE_WIDTH } from "../../template/host.ts";
import { examples, type Layout, layout, ROOM, TARGET } from "./layout.ts";
import { describe as said, thingLabel } from "./picture.ts";
import { chosenOf, markBox, numberBadge, numbersOf, panelParts, pipTagged } from "./showing.ts";
import { holderFigures, holdersInLine, perLine, THING_SIZES, thingDrawn } from "./things.ts";

/** The sheet of a phone of 390 CSS px, beside the tool bar. */
const SHEET = 306;

const vector = (file: string): { scene: Scene; states: State[] } => {
  const v = JSON.parse(
    readFileSync(new URL(`../../kinds/cards/vectors/${file}`, import.meta.url), "utf8"),
  ) as { scene: unknown; sequences: { state?: State }[][] };
  const r = cards.read(v.scene);
  if (!r.ok) throw new Error(`${file} is no scene`);
  return {
    scene: r.scene,
    states: v.sequences.flatMap((s) => s.flatMap((step) => (step.state ? [step.state] : []))),
  };
};
const scene = (file: string) => vector(file).scene;

/** The things of a group in lines, by their tops. */
const linesOf = (l: Layout, group: string) => {
  const tops = new Map<number, number>();
  for (const c of l.cards.filter((card) => card.group === group)) {
    tops.set(c.box.y, (tops.get(c.box.y) ?? 0) + 1);
  }
  return [...tops.values()];
};

const pitchOf = (l: Layout, group: string) => {
  const [a, b] = l.cards.filter((c) => c.group === group);
  return (b?.box.x ?? 0) - (a?.box.x ?? 0);
};

describe("the phone", () => {
  test("lays two holders side by side, four things to a line, each 28 on a pitch of 32", () => {
    const l = layout(scene("lesson-count-key.json"), SHEET);
    const [a, b] = l.groups;
    expect(a?.box.y).toBe(b?.box.y);
    expect((a?.box.x ?? 0) + (a?.box.width ?? 0)).toBeLessThan(b?.box.x ?? 0);
    expect(linesOf(l, "A")).toEqual([4, 2]);
    expect(linesOf(l, "B")).toEqual([4, 1]);
    expect(l.cards.every((c) => c.thing && c.box.width === 28 && c.box.height === 28)).toBe(true);
    expect(pitchOf(l, "A")).toBe(32);
    expect(l.cards.every((c) => c.lines.length === 0)).toBe(true);
  });

  test("lays three holders side by side, three things to a line", () => {
    const l = layout(scene("count-objects-box-most-balls.json"), SHEET);
    expect(new Set(l.groups.map((g) => g.box.y)).size).toBe(1);
    expect(linesOf(l, "A")).toEqual([3, 3, 1]);
    expect(holdersInLine(3, SHEET - 2 * ROOM.phone.side, "phone")).toBe(3);
    expect(perLine(96, "phone")).toBe(3);
  });

  test("lays a group of 20 alone in three lines, nine to a line", () => {
    expect(linesOf(layout(scene("count-twenty.json"), SHEET), "g")).toEqual([9, 9, 2]);
  });

  test("writes a number 11 px in a thing's top right corner, inside it", () => {
    const card = { x: 10, y: 20, width: 28, height: 28 };
    for (const n of [1, 7, 20]) {
      const badge = numberBadge(card, n, "phone");
      expect(badge.text.size).toBe(11);
      expect(badge.text.text).toBe(String(n));
      expect(badge.box.y).toBe(card.y);
      expect(badge.box.x + badge.box.width).toBe(card.x + card.width);
      expect(badge.box.x).toBeGreaterThanOrEqual(card.x);
      expect(badge.box.height).toBeLessThanOrEqual(card.height / 2);
    }
    expect(numberBadge(card, 3, "ipad").text.size).toBe(THING_SIZES.ipad.number);
  });

  test("lays the options 44 by 36 at least, five in a line", () => {
    const l = layout(scene("lesson-count-key.json"), SHEET);
    expect(l.options).toHaveLength(5);
    expect(new Set(l.options.map((o) => o.box.y)).size).toBe(1);
    for (const o of l.options) {
      expect(o.box.width).toBeGreaterThanOrEqual(44);
      expect(o.box.height).toBeGreaterThanOrEqual(36);
    }
  });

  test("gives every thing a tap chooses 28 by 28 at least, past a target's 24", () => {
    const l = layout(scene("lesson-count-key.json"), SHEET);
    const chosen = l.cards.filter((c) => c.choosable);
    expect(chosen).toHaveLength(11);
    expect(chosen.every((c) => c.box.width >= 28 && c.box.height >= 28)).toBe(true);
    expect(28).toBeGreaterThan(TARGET);
  });
});

describe("the iPad", () => {
  test("lays a thing 44 on a pitch of 50, its holders side by side", () => {
    const l = layout(scene("lesson-count-key.json"), PAGE_WIDTH);
    expect(l.cards.every((c) => c.box.width === 44)).toBe(true);
    expect(pitchOf(l, "A")).toBe(50);
    expect(l.groups[0]?.box.y).toBe(l.groups[1]?.box.y);
  });
});

describe("a group of things", () => {
  test("stands in no band of examples, its label above its holder's backdrop", () => {
    const s = scene("lesson-count-riddle.json");
    expect(examples(s).size).toBe(0);
    const l = layout(s, SHEET);
    for (const g of l.groups) {
      expect(g.holder).toBe("basket");
      expect(g.heading.map((t) => t.text)).toEqual([g.id]);
      expect(g.backdrop?.y).toBeGreaterThan(g.heading[0]?.y ?? 0);
      for (const c of l.cards.filter((card) => card.group === g.id)) {
        const back = g.backdrop as NonNullable<typeof g.backdrop>;
        expect(c.box.x).toBeGreaterThanOrEqual(back.x);
        expect(c.box.y).toBeGreaterThanOrEqual(back.y);
        expect(c.box.x + c.box.width).toBeLessThanOrEqual(back.x + back.width);
        expect(c.box.y + c.box.height).toBeLessThanOrEqual(back.y + back.height);
      }
    }
  });

  test("with no holder and no label lays its things on no backdrop's figures", () => {
    const l = layout(scene("count-objects-hens-pigs-legs.json"), SHEET);
    expect(l.groups[0]?.holder).toBeNull();
    expect(l.groups[0]?.heading).toEqual([]);
    expect(holderFigures(null, { x: 0, y: 0, width: 10, height: 10 }, "phone")).toEqual([]);
  });

  test("stands in a second line of holders where three would take fewer than three to a line", () => {
    expect(holdersInLine(3, 200, "phone")).toBe(2);
    expect(holdersInLine(4, 100, "phone")).toBe(1);
  });

  test("draws each holder within its box, a tree's trunk below its crown", () => {
    const box = { x: 10, y: 20, width: 120, height: 70 };
    for (const holder of holders) {
      const figures = holderFigures(holder, box, "ipad");
      expect(figures.length, holder).toBeGreaterThan(0);
      expect(
        figures.every((f) => f.look.startsWith(`h-${holder}`)),
        holder,
      ).toBe(true);
      for (const f of figures) {
        if (f.el !== "rect") continue;
        expect(f.x, holder).toBeGreaterThanOrEqual(box.x);
        expect(f.y + f.height, holder).toBeLessThanOrEqual(box.y + box.height);
      }
    }
    const crown = holderFigures("tree", box, "phone").find((f) => f.look === "h-tree");
    expect(crown?.el === "rect" && crown.height).toBe(box.height - THING_SIZES.phone.trunk);
  });
});

describe("a thing", () => {
  const key = scene("lesson-count-key.json");
  const apple = key.groups[0]?.cards[0] as NonNullable<Scene["groups"][number]["cards"][number]>;

  test("is drawn by the line's picture, and as its face alone where the set lacks the name", () => {
    expect(thingDrawn(apple).length).toBeGreaterThan(0);
    expect(thingDrawn({ ...apple, picture: "unicorn" })).toEqual([]);
    expect(thingDrawn({ ...apple, picture: null })).toEqual([]);
  });

  test("is labelled by its kind's word, or its picture's name where the scene names no sign", () => {
    expect(thingLabel(key, apple)).toBe("apple");
    expect(said(key, apple)).toBe("apple");
    expect(thingLabel({ ...key, signs: [] }, apple)).toBe("apple");
    expect(thingLabel({ ...key, signs: [] }, { ...apple, picture: "kiwi" })).toBe("kiwi");
  });

  test("takes no tag «Pip shows» and a mark of its own corners", () => {
    const l = layout(key, SHEET);
    expect(pipTagged(key, l, ["A-apple-1"], new Set())).toEqual([]);
    const box = { x: 0, y: 0, width: 28, height: 28 };
    expect(markBox(box, "ring", THING_SIZES.phone.corner).r).toBe(7.5);
    expect(markBox(box, "answer", 2).r).toBe(0);
  });
});

describe("the numbers a state lays", () => {
  test("number the fruits tapped in the scene's order, group by group, whatever the taps' order", () => {
    const { scene: key, states } = vector("lesson-count-key.json");
    const first = numbersOf(key, states[0] as State);
    expect([...first.numbers]).toEqual([["B-pear-1", 1]]);
    const seven = numbersOf(key, states[6] as State);
    expect([...seven.numbers.values()]).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(seven.numbers.get("A-apple-1")).toBe(1);
    expect(seven.numbers.get("B-pear-1")).toBe(5);
    const parts = panelParts(key, states[6] as State, layout(key, SHEET), "en");
    expect(parts.find((p) => p.id === "B-pear-1")?.look).toBe("chosen, number 5");
    expect(parts.find((p) => p.id === "A-carrot-1")?.look).toBe("");
    const ru = panelParts(key, states[6] as State, layout(key, SHEET), "ru");
    expect(ru.find((p) => p.id === "A-apple-1")?.look).toBe("выбрано, номер 1");
  });

  test("number the first of each kind and fade the others on a count of kinds, its option chosen", () => {
    const { scene: fork, states } = vector("lesson-count-fork.json");
    const kinds = states[2] as State;
    const { numbers, faded } = numbersOf(fork, kinds);
    expect([...numbers.values()]).toEqual([1, 2, 3]);
    expect(faded.size).toBe(4);
    expect([...chosenOf(fork, kinds)]).toEqual(["kinds"]);
    const parts = panelParts(fork, kinds, layout(fork, SHEET), "en");
    expect(parts.find((p) => p.id === "kinds")?.look).toBe("chosen");
    expect(parts.filter((p) => p.look === "faded")).toHaveLength(4);
    expect(numbersOf(fork, states[3] as State).numbers.size).toBe(0);
  });
});
