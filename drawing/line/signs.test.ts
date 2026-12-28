// A row with signs on the stage: each sign between its two cards, one line where the cards fit and
// else two, no pair parted by the turn and the second line under the first; the arcs over neighbours
// with what they leave; the last card of an odd row left out, added alone or taken away; what a tap
// does; and what a card says of its sign. And lists of divisors, which end at 1.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { line } from "../../kinds/line/index.ts";
import type { Scene } from "../../kinds/line/kind.ts";
import type { State } from "../../kinds/line/line.ts";
import { release } from "./gesture.ts";
import { layout, placeBox, TARGET } from "./layout.ts";
import type { Cell } from "./lists.ts";
import { pairsLaid } from "./pairs.ts";
import { goesOn, picture, stageParts } from "./picture.ts";
import { commonTold } from "./shared.ts";
import { firstLine, signsLaid, signsLayout } from "./signs.ts";

const PHONES = [298, 390];
const vector = (name: string): Scene => {
  const read = line.read(
    (
      JSON.parse(
        readFileSync(new URL(`../../kinds/line/vectors/${name}.json`, import.meta.url), "utf8"),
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
  return {
    scene,
    state,
    shown,
    l: layout(scene.line, width, undefined, undefined, undefined, undefined, goesOn(scene)),
  };
};
const neighbours = (n: number) => Array.from({ length: n }, (_, i) => [2 * i + 1, 2 * i + 2]);
const key = "clever-counting-5-key";
const fork = "clever-counting-5-fork";
const twelve = "clever-counting-5-twelve";

describe("a row with signs", () => {
  test.each([...PHONES, 630])("writes each sign clear of the cards beside it, on %i", (width) => {
    for (const name of [key, fork, twelve, "clever-counting-5-riddle"]) {
      const { scene, l } = at(name, {}, width);
      const signs = signsLaid(scene.line, l);
      expect(signs.map(({ text }) => text).join("")).toBe(
        "−+".repeat(scene.line.places).slice(0, scene.line.places - 1),
      );
      signs.forEach(({ at: p, size }, i) => {
        const card = l.spots[i + 1]?.at ?? { x: 0, y: 0 };
        expect(p.y).toBe(card.y);
        expect(p.x + size / 3).toBeLessThanOrEqual(card.x - l.thing / 2);
        expect(p.x - size / 3).toBeGreaterThanOrEqual(0);
        const before = l.spots[i]?.at ?? { x: 0, y: 0 };
        if (before.y === card.y) {
          expect(p.x - size / 3).toBeGreaterThanOrEqual(before.x + l.thing / 2);
        }
      });
      for (let i = 0; i < scene.line.places; i++) {
        const box = placeBox(l, i);
        expect(Math.min(box.width, box.height), `${name} ${i}`).toBeGreaterThanOrEqual(TARGET);
        expect(box.x + box.width).toBeLessThanOrEqual(width);
      }
    }
  });

  test("stands in two lines on a phone and in one where it fits, no pair parted by the turn", () => {
    expect([4, 7, 8, 9, 10, 11, 12].map(firstLine)).toEqual([2, 4, 4, 6, 6, 6, 6]);
    for (const width of PHONES) {
      for (const name of [key, fork, twelve]) {
        const { l } = at(name, {}, width);
        const rows = l.lines?.rows ?? [];
        expect(rows).toHaveLength(2);
        expect((rows[1]?.[0] ?? 1) % 2).toBe(0);
        expect(l.spots[rows[1]?.[0] ?? 0]?.at.x).toBeCloseTo(l.spots[0]?.at.x ?? 0);
      }
    }
    expect(at(twelve, {}, 630).l.lines?.rows).toHaveLength(1);
    expect(at("clever-counting-5-riddle").l.lines?.rows).toHaveLength(1);
  });

  test("goes on past its last card inside the stage", () => {
    for (const places of [4, 6, 12]) {
      for (const width of [...PHONES, 630]) {
        const laid = signsLayout({ places }, width, true);
        expect(laid.onward?.x, `${places} on ${width}`).toBeLessThanOrEqual(width);
        expect(laid.onward?.y).toBe(laid.spots.at(-1)?.y);
      }
    }
  });
});

describe("the arcs over neighbours", () => {
  test("say what the two leave, over the line their cards stand on, no card moving", () => {
    const { shown, l } = at(key, { pairs: neighbours(5) });
    const { arcs, rings } = pairsLaid(shown, l);
    expect(arcs.map(({ text }) => text.text)).toEqual(["5", "5", "5", "5", "5"]);
    expect(rings).toEqual([]);
    arcs.forEach(({ text }, i) => {
      const card = l.spots[2 * i]?.at.y ?? 0;
      expect(text.at.y).toBeLessThan(card - l.thing / 2);
      expect(text.at.y).toBeGreaterThan(card - l.thing / 2 - 20);
    });
    expect(at(key).l).toEqual(l);
    // The second card of a pair with the first of the next: less by 5.
    const between = at(key, { pairs: [[2, 3]] });
    expect(pairsLaid(between.shown, between.l).arcs[0]?.text.text).toBe("−5");
  });

  test("go on over the turn of the line, down to the card there, inside the stage", () => {
    for (const width of PHONES) {
      const { shown, l } = at(key, { pairs: [[6, 7]] }, width);
      const [arc] = pairsLaid(shown, l).arcs;
      const [a, b] = [l.spots[5]?.at ?? { x: 0, y: 0 }, l.spots[6]?.at ?? { x: 0, y: 0 }];
      expect(b.y).toBeGreaterThan(a.y);
      expect(arc?.path.match(/M /g)).toHaveLength(2);
      const box = arc?.box ?? { x: -1, y: -1, width: -1, height: -1 };
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.width).toBeGreaterThan(0);
      expect(box.x + box.width).toBeCloseTo(b.x);
      expect(arc?.text).toMatchObject({ text: "−5" });
      expect(arc?.text.at.y).toBeLessThan(b.y - l.thing / 2);
      expect(arc?.text.at.y).toBeGreaterThan(a.y + l.thing / 2);
      const numbers = [...(arc?.path ?? "").matchAll(/-?[\d.]+/g)].map(Number);
      expect(Math.min(...numbers)).toBeGreaterThanOrEqual(0);
      expect(Math.max(...numbers)).toBeLessThanOrEqual(width);
    }
  });

  test("supposed leave the last card out, add it alone, or take it away, ringed", () => {
    const of = (more: object) => {
      const { shown, l } = at(fork, { supposed: { pairs: 4, ...more } });
      const { arcs, rings } = pairsLaid(shown, l);
      const label = (lang: "en" | "ru") =>
        stageParts(shown, l, lang).find(({ id }) => id === "9")?.label;
      return { own: arcs[4]?.text.text, rings: rings.length, en: label("en"), ru: label("ru") };
    };
    expect(of({})).toMatchObject({ own: undefined, rings: 1 });
    expect(of({}).en).toContain("added, left out of the pairs");
    expect(of({ alone: true })).toMatchObject({ own: "+5", rings: 0 });
    expect(of({ alone: true }).en).toContain("added alone");
    expect(of({ off: true })).toMatchObject({ own: "−5", rings: 1 });
    expect(of({ off: true }).en).toContain("taken away alone");
    expect(of({ off: true }).ru).toContain("со знаком плюс");
  });

  test("are said of the arc and of its cards, each card by its sign", () => {
    const label = (id: string, lang: "en" | "ru" = "en") => {
      const { shown, l } = at(key, { pairs: [[1, 2]] });
      return stageParts(shown, l, lang).find((part) => part.id === id)?.label;
    };
    expect(label("pair-1-2")).toBe("Pair: leaves 5");
    expect(label("pair-1-2", "ru")).toContain("остаётся 5");
    expect(label("1")).toContain("in a pair, which leaves 5");
    expect(label("1")).not.toContain("added");
    expect(label("2")).toContain("taken away, in a pair");
    expect(label("3")).toContain("added");
  });
});

describe("a tap on a card with a sign", () => {
  const tap = (place: number, picked?: number, pairs: number[][] = []) => {
    const { shown, l } = at(key, { pairs });
    const box = placeBox(l, place - 1);
    const p = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    const { focus, ...does } = release(shown, l, p, p, 1, picked);
    expect(focus).toBe(place - 1);
    return does;
  };

  test("joins it with a neighbour, over the turn of the line too, and on another chooses anew", () => {
    expect(tap(2, 1)).toEqual({ move: { pair: [1, 2] }, picked: null });
    expect(tap(6, 7)).toEqual({ move: { pair: [6, 7] }, picked: null });
    expect(tap(4, 1)).toEqual({ picked: 4 });
    expect(tap(1, undefined, [[1, 2]])).toEqual({ move: { pair: [1, 2] }, picked: null });
  });
});

describe("lists of divisors", () => {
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
    at(`gcd-lcm-5-${name}`, more).shown.lists?.lists.map(({ cells }) => said(cells));

  test("go down from the number itself, and end at 1 with no tile after it", () => {
    expect(rows("short-list")).toEqual(["12 + . . . .", "8 + . . . ."]);
    expect(rows("short-list", { lengths: [6, 4] })).toEqual(["12 6 4 3 2 1", "8 4 2 1 . ."]);
    expect(rows("key-ring")).toEqual(["72 36 24 18", "48 24 16 12"]);
    expect(rows("vegetable-beds")).toEqual(["70 … . . .", "98 … . . .", "112 … . . ."]);
  });

  test("show the answer of a count by its option framed, the number shared ringed in each list", () => {
    const { scene, state } = at("gcd-lcm-5-key");
    expect(commonTold(scene, state)).toEqual({ laid: [], box: ["n5"], rings: [3, 6] });
    const plank = at("gcd-lcm-5-key-plank");
    expect(commonTold(plank.scene, plank.state)).toMatchObject({ box: ["p3"], rings: [3, 6] });
    // With no option of the count the number shared is not shown in its place.
    const beds = at("gcd-lcm-5-vegetable-beds", { lengths: [5, 5, 5] });
    expect(commonTold(beds.scene, beds.state)).toBeNull();
  });

  test("hold a number where it stands, or between two of them", () => {
    const held = (number: number) => rows("divisors-supposed", { supposed: { number } });
    expect(held(8)).toEqual(["72 36 24 18 12 9 =8 …", "48 24 16 12 =8 … . ."]);
    expect(held(60)).toEqual(["72 !60 36 … . . . .", "!60 48 … . . . . ."]);
    expect(held(1)).toEqual(["72 … 8 6 4 3 2 =1", "48 … 8 6 4 3 2 =1"]);
  });

  test("say of a number out that it is greater than the first, less than the last, or between", () => {
    const label = (number: number, id: string, lang: "en" | "ru" = "en") => {
      const { shown, l } = at("gcd-lcm-5-divisors-supposed", { supposed: { number } });
      return stageParts(shown, l, lang).find((part) => part.id === id)?.label;
    };
    expect(label(60, "9")).toContain("the number tried, 60, is greater than the first");
    expect(label(60, "9", "ru")).toContain("60 больше первого");
    expect(label(60, "2")).toContain("falls between 72 and 36");
    expect(label(0, "8")).toContain("the number tried, 0, is less than the last, 1");
    expect(label(0, "8", "ru")).toContain("0 меньше последнего, 1");
  });
});
