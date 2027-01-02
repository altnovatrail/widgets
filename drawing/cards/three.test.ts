// Three circles on the panel of cards: labels, totals and the tags of breaks inside the panel and
// clear of one another and of what they name; the paths of the parts; the totals of some parts
// together, their numbers under one another; and the words of a part and what the answer writes.
import { describe, expect, test } from "vitest";
import { things as cards } from "../../kinds/cards/index.ts";
import type { Scene } from "../../kinds/cards/kind.ts";
import { circleIds, type RegionId, regionIds } from "../../kinds/cards/scene.ts";
import { PAGE_WIDTH, PHONE_WIDTH } from "../../template/host.ts";
import type { Box, Point } from "../frame.ts";
import { brokenTag, countSize, tagHeight, type Words, widestTag } from "./circles.ts";
import { act, tapOn, targets } from "./gesture.ts";
import { layout } from "./layout.ts";
import { reckon } from "./picture.ts";
import { answerShown, panelParts, regionsFound } from "./showing.ts";
import { text } from "./text.ts";
import { threePath, totalPill, totalSize, totalTag } from "./three.ts";

const WIDTHS = [PAGE_WIDTH, PHONE_WIDTH, 306, 298] as const;

function read(input: unknown): Scene {
  const r = cards.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
}

const within = (inner: Box, outer: Box) =>
  inner.x >= outer.x - 0.01 &&
  inner.y >= outer.y - 0.01 &&
  inner.x + inner.width <= outer.x + outer.width + 0.01 &&
  inner.y + inner.height <= outer.y + outer.height + 0.01;
const overlap = (a: Box, b: Box) =>
  a.x < b.x + b.width - 0.01 &&
  b.x < a.x + a.width - 0.01 &&
  a.y < b.y + b.height - 0.01 &&
  b.y < a.y + a.height - 0.01;

/** The box of a line of words, as wide as the panel reckons them. */
const line = (w: Words): Box => {
  const width = reckon(w.text) * w.size;
  const x = w.anchor === "start" ? w.x : w.anchor === "end" ? w.x - width : w.x - width / 2;
  return { x, y: w.y - w.size / 2, width, height: w.size };
};

const two: readonly RegionId[] = ["in-1-2", "in-1-3", "in-2-3"];
const both: readonly RegionId[] = ["in-1-2", "in-1-2-3"];
const labels = {
  short: ["draw", "sing", "dance"],
  russian: ["рисуют", "поют", "танцуют"],
  long: ["занимаются гимнастикой", "ездят на велосипеде", "шахматисты и велосипедисты"],
} as const;

/** Three circles with every total told, a box round them and the ways a fork supposes. */
const told = (names: readonly string[], most = 100, more: object = {}) =>
  read({
    circles: {
      sets: names.map((label) => ({ label, total: most })),
      outside: { label: "все дети нашей школы", total: most },
      regions: { "in-1-2-3": 4 },
      totals: [
        { label: "ровно в двух", regions: two, total: most },
        {
          label: `${names[0]?.split(" ")[0]} и ${names[1]?.split(" ")[0]}`,
          regions: both,
          total: "?",
        },
      ],
      suppose: [{ "in-1": 3, out: 2 }],
      ...more,
    },
  });

/** Twenty number cards, four in one circle alone, three where circles share, and a way to suppose. */
const crowded = (more: object = {}, circles: object = {}) => {
  const values = [
    { id: "yes", label: "yes" },
    { id: "no", label: "no" },
  ];
  const held = ["a", "a", "a", "a", "b", "b", "b", "b", "c", "c", "c", "c"];
  const shared = ["ac", "ac", "ac", "abc", "abc", "abc", "bc", "bc"];
  return read({
    signs: ["a", "b", "c"].map((id) => ({ id, label: id, values })),
    groups: [
      {
        id: "g",
        cards: [...held, ...shared].map((of, i) => ({
          id: `k${i}`,
          number: i,
          signs: Object.fromEntries(
            ["a", "b", "c"].map((id) => [id, of.includes(id) ? "yes" : "no"]),
          ),
        })),
      },
    ],
    circles: {
      sets: ["a", "b", "c"].map((sign) => ({ label: sign, total: 14, of: { sign, is: "yes" } })),
      outside: { label: "all", total: 14 },
      cards: "g",
      suppose: [{ "in-1-2": 10 }],
      ...circles,
    },
    ...more,
  });
};

describe("three circles", () => {
  for (const [name, said] of Object.entries(labels)) {
    test(`keep ${name} labels whole, inside the box and clear of the circles and of one another`, () => {
      for (const width of WIDTHS) {
        const c = layout(told(said), width).circles;
        if (c === null) throw new Error("no circles");
        expect(c.circles.map((one) => one.label.map((w) => w.text).join(" "))).toEqual(said);
        const boxes = c.circles.flatMap((one) => [
          ...one.label.map(line),
          ...(one.total === null ? [] : [one.total.box]),
        ]);
        const all = [...boxes, ...(c.outside?.label ?? []).map(line)];
        all.forEach((box, i) => {
          expect(within(box, c.box), `${width}`).toBe(true);
          for (const other of all.slice(i + 1)) expect(overlap(box, other), `${width}`).toBe(false);
          for (const { centre, radius } of c.circles) {
            const x = Math.min(Math.max(centre.x, box.x), box.x + box.width);
            const y = Math.min(Math.max(centre.y, box.y), box.y + box.height);
            expect(Math.hypot(x - centre.x, y - centre.y)).toBeGreaterThanOrEqual(radius);
          }
        });
        for (const { label } of c.circles) {
          for (const w of label) expect(w.size).toBeGreaterThanOrEqual(10);
        }
      }
    });
  }

  test("lay the tag of each break over its total, clear of the others, of four figures too", () => {
    const ways = Object.values(labels).flatMap((said) =>
      [100, 1000].map((most) => [told(said, most), most] as const),
    );
    for (const [scene, most] of [...ways, [crowded(), 14] as const]) {
      for (const width of WIDTHS) {
        for (const lang of ["en", "ru"] as const) {
          const l = layout(scene, width);
          const c = l.circles;
          if (c === null) throw new Error("no circles");
          const says = text(lang).holds(most + 9, most);
          const tags = [...circleIds, "outside" as const].map((id) => brokenTag(c, { id }, says));
          tags.forEach((tag, i) => {
            expect(within(tag.box, c.box), `${width}`).toBe(true);
            expect(tag.text.size).toBeGreaterThanOrEqual(10);
            for (const region of c.regions) {
              for (const held of [region.box, ...region.cards.map((card) => card.box)]) {
                expect(overlap(tag.box, held), `${width}: ${region.id}`).toBe(false);
              }
            }
            for (const other of tags.slice(i + 1)) {
              expect(overlap(tag.box, other.box), `${width}`).toBe(false);
            }
          });
        }
      }
    }
  });

  test("stand no higher than a lesson's sheet on a phone with short labels", () => {
    const scene = read({ circles: { sets: labels.short.map((label) => ({ label, total: 9 })) } });
    expect(layout(scene, 298).circles?.box.height ?? 999).toBeLessThanOrEqual(230);
  });

  test("stand lower over a row of options on an iPad, as a riddle's sheet asks, and as before on a phone", () => {
    const circles = {
      sets: labels.russian.map((label) => ({ label })),
      regions: { "in-1-2": "?", "in-1-2-3": 6 },
      totals: [{ label: "рисуют и поют", regions: both, total: 14 }],
    };
    const options = [6, 8, 14, 20].map((n) => ({ id: `o${n}`, label: `${n}`, number: n }));
    const plain = read({ circles });
    const riddle = read({ circles, options, choose: {} });
    for (const width of WIDTHS) {
      const radius = (scene: Scene) => layout(scene, width).circles?.circles[0].radius ?? 0;
      if (width === PAGE_WIDTH) expect(radius(riddle)).toBeLessThan(radius(plain));
      else expect(radius(riddle)).toBe(radius(plain));
    }
    const l = layout(riddle, PAGE_WIDTH);
    expect(l.height).toBeLessThanOrEqual(400);
    // Hidden by a step, the options leave the circles as they are.
    expect(
      layout(
        riddle,
        PAGE_WIDTH,
        options.map((o) => o.id),
      ).circles,
    ).toEqual(l.circles);
  });

  test("grow with the cards of their fullest part", () => {
    const scene = (n: number) =>
      read({
        signs: [
          {
            id: "s",
            label: "s",
            values: [
              { id: "yes", label: "y" },
              { id: "no", label: "n" },
            ],
          },
        ],
        groups: [
          {
            id: "g",
            cards: Array.from({ length: n }, (_, i) => ({
              id: `c${i}`,
              number: 1000 - i,
              signs: { s: "yes" },
            })),
          },
        ],
        circles: {
          sets: ["yes", "yes", "no"].map((is) => ({ label: is, of: { sign: "s", is } })),
          cards: "g",
        },
      });
    for (const width of WIDTHS) {
      const radius = (n: number) => layout(scene(n), width).circles?.circles[0].radius ?? 0;
      expect(radius(3)).toBeGreaterThan(radius(1));
      // Four figures fit a small card.
      const { cards: laid } = layout(scene(1), width);
      const [card] = laid;
      const [words] = card?.lines ?? [];
      expect(reckon("1000") * (words?.size ?? 99)).toBeLessThanOrEqual((card?.box.width ?? 0) - 1);
    }
  });

  test("bound each part by arcs end to end, and the part outside by the box too", () => {
    const centres: readonly Point[] = [
      { x: 100, y: 100 },
      { x: 210, y: 100 },
      { x: 155, y: 195 },
    ];
    const box = { x: 0, y: 0, width: 320, height: 300 };
    for (const at of regionIds) {
      const path = threePath(at, centres, 100, box);
      expect(path.endsWith("Z"), at).toBe(true);
      const [, start = ""] = /M (\S+ \S+) A/.exec(path) ?? [];
      const ends = [...path.matchAll(/A 100 100 0 [01] [01] (\S+ \S+)/g)].map((m) => m[1] ?? "");
      expect(ends, at).toHaveLength(3);
      const [x, y] = start.split(" ").map(Number);
      const [a, b] = (ends.at(-1) ?? "").split(" ").map(Number);
      expect(a, at).toBeCloseTo(x ?? 0, 2);
      expect(b, at).toBeCloseTo(y ?? 0, 2);
    }
    expect(threePath("out", centres, 100, box)).toMatch(/^M 0 0 H 320 V 300 H 0 Z M /);
    // Circles that do not meet bound no part they share.
    const apart = [0, 300, 600].map((x) => ({ x, y: 0 }));
    expect(threePath("in-1-2", apart, 100, null)).toBe("");
  });
});

describe("the totals of some parts together", () => {
  const totals = (words: readonly string[], more: object = {}) =>
    read({
      circles: {
        sets: labels.short.map((label) => ({ label })),
        totals: words.map((label, i) => ({ label, regions: [regionIds[i]], total: 10 + i })),
        ...more,
      },
    });
  const long = ["рисуют и поют", "рисуют и танцуют, но не поют", "все три", "ровно в одном кружке"];

  test("lie under the circles, whole, inside the panel and clear of one another", () => {
    for (const width of WIDTHS) {
      for (const scene of [totals(long), told(labels.long)]) {
        const l = layout(scene, width);
        const bottom = (l.circles?.box.y ?? 0) + (l.circles?.box.height ?? 0);
        l.totals.forEach((t, i) => {
          expect(t.box.x).toBeGreaterThanOrEqual(0);
          expect(t.box.x + t.box.width).toBeLessThanOrEqual(width);
          expect(t.box.y).toBeGreaterThanOrEqual(bottom);
          for (const part of [...t.label.map(line), t.total.box]) {
            expect(within(part, t.box), `${width}: ${t.id}`).toBe(true);
          }
          for (const w of t.label) expect(overlap(line(w), t.total.box)).toBe(false);
          for (const other of l.totals.slice(i + 1)) expect(overlap(t.box, other.box)).toBe(false);
        });
        expect(l.totals.map((t) => t.label.map((w) => w.text).join(" "))).toEqual(
          scene.circles?.totals.map((t) => t.label),
        );
      }
    }
  });

  test("write their numbers under one another where each has a line of its own", () => {
    const columns = (width: number, words: readonly string[]) =>
      new Set(layout(totals(words), width).totals.map((t) => t.total.box.x)).size;
    expect(columns(298, long)).toBe(1);
    expect(columns(PAGE_WIDTH, ["a", "b", "c"])).toBe(3);
  });

  test('keep under a "?" the room of the number the tutor\'s answer writes there', () => {
    for (const [most, digits] of [
      [100, "300"],
      [900, "1800"],
    ] as const) {
      for (const width of WIDTHS) {
        const asked = layout(told(labels.short, most), width).totals[1];
        if (asked === undefined) throw new Error("no total");
        const device = width === PAGE_WIDTH ? "ipad" : "phone";
        const pill = totalPill(asked, Number(digits), device);
        expect(pill.width).toBeGreaterThan(reckon(digits) * totalSize(device));
        expect(within(pill, asked.box), `${width}`).toBe(true);
        for (const w of asked.label) expect(overlap(pill, line(w)), `${width}`).toBe(false);
      }
    }
  });

  test("leave the room of one a step hides, and none where it hides every one", () => {
    const scene = totals(["a", "b"]);
    const whole = layout(scene, 306);
    const one = layout(scene, 306, ["total-1"]);
    expect(one.totals).toEqual(whole.totals.slice(1));
    expect(one.height).toBe(whole.height);
    const none = layout(scene, 306, ["total-1", "total-2"]);
    expect(none.totals).toEqual([]);
    expect(none.height).toBeLessThan(whole.height);
    expect(none.circles).toEqual(whole.circles);
  });

  test("have the tag of a break over their number, inside their own line", () => {
    for (const most of [7, 1000]) {
      for (const width of WIDTHS) {
        const [laid] = layout(told(labels.long, most), width).totals;
        if (laid === undefined) throw new Error("no total");
        const device = width === PAGE_WIDTH ? "ipad" : "phone";
        for (const lang of ["en", "ru"] as const) {
          const tag = totalTag(laid, text(lang).holds(most + 1, most), device);
          expect(tag.box.x).toBeLessThan(laid.total.box.x);
          expect(tag.box.x + tag.box.width).toBeLessThanOrEqual(laid.box.x + laid.box.width + 0.01);
          for (const w of laid.label) expect(overlap(tag.box, line(w)), `${width}`).toBe(false);
          expect(tag.box.height).toBeLessThanOrEqual(laid.box.height);
          expect(tag.text.size).toBeGreaterThanOrEqual(11);
        }
      }
    }
    expect(tagHeight(12.5)).toBeGreaterThanOrEqual(24);
  });

  test("ask for a tag of four figures only where one may have them", () => {
    const tag = (most: number, way: object) =>
      widestTag(told(labels.short, most, { suppose: [way] }).circles as never);
    expect(tag(100, { "in-1": 3 })).toBe("000, а не 000");
    expect(tag(1000, { "in-1": 3 })).toBe("0000, а не 0000");
    expect(tag(100, { "in-1": 600, "in-2": 500 })).toBe("0000, а не 0000");
    expect([countSize("?", 18), countSize(100, 18), countSize(1000, 18)]).toEqual([18, 18, 13.5]);
  });
});

describe("a tap on three circles", () => {
  test("chooses a part anywhere in it, on each of its cards too, and nothing off the circles' box", () => {
    const scene = crowded({ choose: { from: [], regions: true } });
    for (const width of WIDTHS) {
      const l = layout(scene, width);
      const c = l.circles;
      if (c === null) throw new Error("no circles");
      for (const { id, box, cards: held } of c.regions) {
        for (const b of [box, ...held.map((card) => card.box)]) {
          const at = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
          expect(tapOn(scene, l, at, at), `${width}: ${id}`).toBe(id);
        }
      }
      expect(tapOn(scene, l, { x: -5, y: 50 }, { x: -5, y: 50 })).toBeUndefined();
    }
  });

  test("chooses the third circle's total to fill, and a part of it", () => {
    const sets = [{ label: "a" }, { label: "b" }, { label: "c", total: "?" }];
    const scene = read({
      circles: { sets, fill: { at: ["circle-3", "in-2-3"], numbers: [3, 12] } },
    });
    expect(targets(scene)).toEqual(["circle-3", "in-2-3", "number-3", "number-12"]);
    expect(act(scene, cards.start(scene), undefined, "circle-3")).toEqual({ gap: "circle-3" });
    expect(act(scene, cards.start(scene), "in-2-3", "number-12")).toEqual({
      move: { fill: { at: "in-2-3", number: 12 } },
      gap: "in-2-3",
    });
  });
});

describe("the words of three circles", () => {
  const says = (lang: "en" | "ru", sets: readonly string[]) => {
    const scene = read({
      circles: {
        sets: sets.map((label) => ({ label, total: 5 })),
        outside: { label: "all" },
        totals: [
          { label: "just two", regions: two, total: 7 },
          { label: "two at least", regions: [...two, "in-1-2-3"], total: "?" },
        ],
        regions: { "in-1-2-3": 4 },
        suppose: [{ "in-1-2": 3, "in-1-3": 3, "in-2-3": 2, "in-3": 1 }],
      },
    });
    const state = { chosen: [], supposed: scene.circles?.suppose[0] ?? {} };
    const l = layout(scene, PAGE_WIDTH);
    return new Map(panelParts(scene, state, l, lang).map((p) => [p.id, p] as const));
  };

  test("name each part by the circles it lies in and those it does not, in both languages", () => {
    const en = says("en", ["a cat", "a dog", "a fish"]);
    expect(regionIds.map((at) => en.get(at)?.label)).toEqual([
      "a cat, not a dog and not a fish",
      "both a cat and a dog, not a fish",
      "a dog, not a cat and not a fish",
      "both a cat and a fish, not a dog",
      "all of a cat, a dog and a fish: 4",
      "both a dog and a fish, not a cat",
      "a fish, not a cat and not a dog",
      "none of a cat, a dog, a fish",
    ]);
    const ru = says("ru", ["кошка", "собака", "рыбка"]);
    expect(regionIds.map((at) => ru.get(at)?.label)).toEqual([
      "кошка, но не собака и не рыбка",
      "и кошка, и собака, но не рыбка",
      "собака, но не кошка и не рыбка",
      "и кошка, и рыбка, но не собака",
      "и кошка, и собака, и рыбка: 4",
      "и собака, и рыбка, но не кошка",
      "рыбка, но не кошка и не собака",
      "ни кошка, ни собака, ни рыбка",
    ]);
  });

  test("say a total of parts and what its parts hold where a supposition breaks it", () => {
    const en = says("en", ["a", "b", "c"]);
    expect(en.get("total-1")).toMatchObject({ label: "just two: 7", look: "8, not 7" });
    expect(en.get("total-2")).toMatchObject({ label: "two at least: asked", look: "" });
    expect(en.get("circle-3")?.look).toBe("10, not 5");
    expect(says("ru", ["а", "б", "в"]).get("total-1")?.look).toBe("8, а не 7");
  });
});

describe("the answer on three circles", () => {
  test("writes the parts the givens tell, and a total asked whose parts they tell", () => {
    const scene = read({
      circles: {
        sets: [{ label: "a", total: 29 }, { label: "b", total: "?" }, { label: "c" }],
        totals: [
          { label: "all", regions: ["in-1-2-3"], total: 6 },
          { label: "a and b", regions: both, total: 13 },
          { label: "a and c", regions: ["in-1-3", "in-1-2-3"], total: 10 },
          { label: "just two with a", regions: ["in-1-2", "in-1-3"], total: "?" },
          { label: "just two", regions: two, total: "?" },
        ],
      },
      goal: { regions: ["in-1"] },
    });
    expect(answerShown(scene)?.regions).toEqual([
      { id: "total-4", n: 11 },
      { id: "in-1", n: 12 },
      { id: "in-1-2", n: 7 },
      { id: "in-1-3", n: 4 },
      { id: "in-1-2-3", n: 6 },
    ]);
    expect(regionsFound(scene, { regions: {} })).toEqual([]);
  });
});
