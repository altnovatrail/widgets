// Circles on the panel of cards, two or three: each part's room and its cards inside the circles it
// lies in and clear of the others, every target a finger's size and apart, on an iPad and on a
// phone's sheet; a tap on a slot and a number of the box; the parts' labels and what they show;
// and the counts the tutor's answer writes.
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { things as cards } from "../../kinds/cards/index.ts";
import type { Scene } from "../../kinds/cards/kind.ts";
import { parts } from "../../kinds/cards/parts.ts";
import { regionIn } from "../../kinds/cards/scene.ts";
import { PAGE_WIDTH, PHONE_WIDTH } from "../../template/host.ts";
import type { Box } from "../frame.ts";
import {
  brokenTag,
  CIRCLE_SIZES,
  countBox,
  numberPills,
  regionBox,
  regionPath,
  says,
  type Words,
} from "./circles.ts";
import { act, aimed, tapOn, targets } from "./gesture.ts";
import { layout, partBoxes, TARGET } from "./layout.ts";
import { reckon } from "./picture.ts";
import { answerShown, panelParts, regionsFound, tapped } from "./showing.ts";
import { refusal, text } from "./text.ts";

const folder = new URL("../../kinds/cards/vectors/", import.meta.url);

/** The scenes of circles the kind takes, by their files' names. */
const vectors = readdirSync(folder)
  .filter((file) => file.endsWith(".json"))
  .sort()
  .flatMap((file) => {
    const vector = JSON.parse(readFileSync(new URL(file, folder), "utf8")) as { scene: unknown };
    const r = cards.read(vector.scene);
    return r.ok && r.scene.circles !== null ? [{ file, scene: r.scene }] : [];
  });
const named = (file: string) => vectors.find((v) => v.file === file)?.scene as Scene;

const corners = (b: Box) => [
  [b.x, b.y],
  [b.x + b.width, b.y],
  [b.x, b.y + b.height],
  [b.x + b.width, b.y + b.height],
];
const within = (inner: Box, outer: Box) =>
  inner.x >= outer.x - 0.01 &&
  inner.y >= outer.y - 0.01 &&
  inner.x + inner.width <= outer.x + outer.width + 0.01 &&
  inner.y + inner.height <= outer.y + outer.height + 0.01;
const overlap = (a: Box, b: Box) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

describe("two circles", () => {
  test("are among the vectors, with a box round them, things, number cards and slots", () => {
    expect(vectors.length).toBeGreaterThanOrEqual(10);
  });

  // The phone's sheet is 306 wide on a phone of 390.
  for (const width of [PAGE_WIDTH, PHONE_WIDTH, 306, 298]) {
    test(`at ${width} CSS px lay each part inside its circles, its cards within it, every target a finger's size, none over another`, {
      timeout: 60_000,
    }, () => {
      for (const { file, scene } of vectors) {
        const l = layout(scene, width);
        const c = l.circles;
        expect(c, file).not.toBeNull();
        if (c === null) continue;
        expect(c.box.x, file).toBeGreaterThanOrEqual(0);
        expect(c.box.x + c.box.width, file).toBeLessThanOrEqual(width);
        for (const circle of c.circles) {
          expect(circle.centre.x - circle.radius, file).toBeGreaterThanOrEqual(c.box.x);
          expect(circle.centre.x + circle.radius, file).toBeLessThanOrEqual(c.box.x + c.box.width);
          for (const t of circle.label) {
            expect(t.text.length, file).toBeGreaterThan(0);
          }
        }
        for (const region of c.regions) {
          if (region.id === "out") {
            expect(within(region.box, c.box), `${file}: out`).toBe(true);
          }
          for (const { id, box } of [{ id: "", box: region.box }, ...region.cards]) {
            if (id !== "") expect(box.width, `${file}: ${id}`).toBeGreaterThanOrEqual(TARGET);
            expect(within(box, region.box), `${file}: ${id}`).toBe(true);
            // Of three circles the box round a part's cards may reach over its arcs, no card may.
            if (id === "" && c.circles.length === 3 && region.cards.length > 0) continue;
            c.circles.forEach(({ centre, radius }, i) => {
              const at = `${file}: ${region.id} ${id}`;
              if (regionIn[region.id][i]) {
                for (const [x, y] of corners(box)) {
                  const d = Math.hypot((x as number) - centre.x, (y as number) - centre.y);
                  expect(d, at).toBeLessThanOrEqual(radius);
                }
              } else if (region.id !== "out") {
                const nx = Math.min(Math.max(centre.x, box.x), box.x + box.width);
                const ny = Math.min(Math.max(centre.y, box.y), box.y + box.height);
                const d = Math.hypot(nx - centre.x, ny - centre.y);
                expect(d, at).toBeGreaterThanOrEqual(radius);
              }
            });
          }
          if (region.written !== null) {
            expect(within(region.written.box, region.box), `${file}: ${region.id}`).toBe(true);
          }
        }
        const aims = aimed(scene, l);
        expect(aims.map((a) => a.id)).toEqual(
          targets(scene).filter((id) => aims.some((a) => a.id === id)),
        );
        aims.forEach((a, i) => {
          expect(a.box.width, `${file}: ${a.id}`).toBeGreaterThanOrEqual(TARGET);
          expect(a.box.height, `${file}: ${a.id}`).toBeGreaterThanOrEqual(TARGET);
          expect(a.box.x + a.box.width, `${file}: ${a.id}`).toBeLessThanOrEqual(width);
          for (const b of aims.slice(i + 1)) {
            expect(overlap(a.box, b.box), `${file}: ${a.id} and ${b.id}`).toBe(false);
          }
        });
        const boxes = partBoxes(l);
        for (const part of parts(scene))
          expect(boxes.has(part.id), `${file}: ${part.id}`).toBe(true);
      }
    });
  }

  test("lay the cards of a part in lines of two, centred, and the box's numbers on lines within the width", () => {
    const l = layout(named("attributes-circles-numbers-has-two.json"), 306);
    const counts = (l.circles?.regions ?? []).map((r) => r.cards.length);
    expect(counts.reduce((a, b) => a + b, 0)).toBe(12);
    const pills = numberPills([3, 5, 6, 14, 100, 2, 7, 9], 0, 0, 200, "phone");
    expect(pills.pills).toHaveLength(8);
    expect(pills.height).toBeGreaterThan(CIRCLE_SIZES.phone.pill.height);
    for (const p of pills.pills) expect(p.box.x + p.box.width).toBeLessThanOrEqual(200);
  });

  test("find no room where a part is too small, and draw each part's shape", () => {
    const centres = [
      { x: 100, y: 100 },
      { x: 185, y: 100 },
    ] as const;
    expect(regionBox("in-1-2", centres, 100, 4, 90, 150)).toBeNull();
    expect(regionBox("in-1", centres, 100, 4, 250, 30)).toBeNull();
    expect(regionBox("in-2", centres, 100, 4, 40, 40)).not.toBeNull();
    for (const at of ["in-1", "in-1-2", "in-2"] as const) {
      expect(regionPath(at, centres, 100, null)).toMatch(/^M .* Z$/);
    }
    expect(regionPath("out", centres, 100, { x: 0, y: 0, width: 300, height: 220 })).toContain(
      "H 300",
    );
  });
});

/** The box round lines of words, as wide as the panel reckons them. */
const around = (words: readonly Words[]): Box => {
  const boxes = words.map((w) => {
    const width = reckon(w.text) * w.size;
    return { x: w.anchor === "start" ? w.x : w.x - width / 2, y: w.y - w.size / 2, width };
  });
  const x = Math.min(...boxes.map((b) => b.x));
  const y = Math.min(...boxes.map((b) => b.y));
  const size = words[0]?.size ?? 0;
  return {
    x,
    y,
    width: Math.max(...boxes.map((b) => b.x + b.width)) - x,
    height: Math.max(...boxes.map((b) => b.y)) + size - y,
  };
};

describe("the words of two circles", () => {
  const circles = (a: string, b: string, whole: string) => {
    const r = cards.read({
      circles: {
        sets: [
          { label: a, total: 10 },
          { label: b, total: 7 },
        ],
        outside: { label: whole, total: 18 },
        regions: { "in-1-2": "?", out: 4 },
      },
    });
    if (!r.ok) throw new Error(JSON.stringify(r.errors));
    return r.scene;
  };

  test.each([
    ["a cat", "a dog", "18 children"],
    ["кошка", "собака", "18 детей"],
    ["прыгают через скакалку сегодня", "can jump over the longest rope", "18 детей в нашем классе"],
  ])("keep %s, %s and %s whole and clear of one another", (a, b, whole) => {
    for (const width of [PAGE_WIDTH, PHONE_WIDTH, 306]) {
      const c = layout(circles(a, b, whole), width).circles;
      if (c === null || c.outside === null) throw new Error("no circles");
      const [one, two] = c.circles;
      expect([one, two].map((x) => x.label.map((w) => w.text).join(" "))).toEqual([a, b]);
      const all = [
        around(c.outside.label),
        around(one.label),
        around(two.label),
        one.total?.box as Box,
        two.total?.box as Box,
      ];
      all.forEach((x, i) => {
        expect(within(x, c.box), String(width)).toBe(true);
        for (const y of all.slice(i + 1)) expect(overlap(x, y), String(width)).toBe(false);
      });
      for (const w of one.label) expect(w.size).toBeGreaterThanOrEqual(14);
    }
  });

  test.each([
    ["шахматисты", "велосипедисты"],
    ["ездят на велосипеде", "занимаются гимнастикой"],
  ])("break no word of %s and %s, the type smaller where the longest asks", (a, b) => {
    for (const width of [PAGE_WIDTH, PHONE_WIDTH, 306, 298]) {
      const c = layout(circles(a, b, "18 детей"), width).circles;
      if (c === null) throw new Error("no circles");
      const [one, two] = c.circles;
      const said = [one, two].map((x) => x.label.map((w) => w.text).join(" "));
      expect(said, String(width)).toEqual([a, b]);
      expect(overlap(around(one.label), around(two.label)), String(width)).toBe(false);
      for (const x of [one, two]) {
        expect(within(around(x.label), c.box), String(width)).toBe(true);
        for (const w of x.label) expect(w.size).toBeGreaterThanOrEqual(10);
      }
    }
  });

  test("write the box's total once: not where its label says it", () => {
    expect(says("18 children", 18)).toBe(true);
    expect(says("118 children", 18)).toBe(false);
    expect(says("children", 18)).toBe(false);
    expect(says(null, 18)).toBe(false);
    expect(says("18 children", "?")).toBe(false);
    expect(layout(circles("a", "b", "18 children"), 306).circles?.outside?.total).toBeNull();
    expect(layout(circles("a", "b", "children"), 306).circles?.outside?.total?.shows).toBe(18);
  });

  test("lay circles no larger than their fullest part needs", () => {
    const radius = (file: string, width: number) =>
      layout(named(file), width).circles?.circles[0].radius ?? 0;
    // Two lines of cards in the task of numbers, three at the limit of a part.
    for (const width of [PAGE_WIDTH, 306]) {
      const { pitch, radius: most } = CIRCLE_SIZES[width === 306 ? "phone" : "ipad"];
      expect(radius("attributes-2-key.json", width)).toBeLessThan(most);
      expect(radius("attributes-2-key.json", width)).toBeGreaterThan(2 * pitch);
      expect(radius("attributes-2-riddle.json", width)).toBe(
        radius("attributes-2-key.json", width),
      );
    }
    const full = cards.read({
      signs: [
        {
          id: "s",
          label: "s",
          values: [
            { id: "yes", label: "yes" },
            { id: "no", label: "no" },
          ],
        },
      ],
      groups: [
        {
          id: "g",
          cards: [1, 2, 3, 4, 5, 6].map((n) => ({ id: `c${n}`, number: n, signs: { s: "yes" } })),
        },
      ],
      circles: {
        cards: "g",
        sets: [
          { label: "a", of: { sign: "s", is: "yes" } },
          { label: "b", of: { sign: "s", is: "no" } },
        ],
      },
    });
    if (!full.ok) throw new Error(JSON.stringify(full.errors));
    const more = layout(full.scene, PAGE_WIDTH).circles?.circles[0].radius ?? 0;
    expect(more).toBeGreaterThan(radius("attributes-2-key.json", PAGE_WIDTH));
  });
});

describe("a lesson's step on two circles", () => {
  const options = [3, 4, 7, 14, 17].map((n) => `option-${n}`);
  const key = () => named("attributes-2-key.json");

  test("that hides the box lays the options next to the circles, and none with both hidden", () => {
    for (const width of [PAGE_WIDTH, 306]) {
      const bare = layout(key(), width, [...options, "box"]);
      const chosen = layout(key(), width, ["box"]);
      const filled = layout(key(), width, options);
      for (const l of [chosen, filled]) expect(l.circles).toEqual(bare.circles);
      expect(bare.options).toEqual([]);
      expect(bare.numbers).toBeNull();
      expect(bare.rules).toEqual([]);
      expect(chosen.numbers).toBeNull();
      expect(chosen.options).toEqual(layout(key(), width).options);
      // The options hidden leave their room, with no hairline of their own over it.
      expect(filled.options).toEqual([]);
      expect(filled.numbers).toEqual(layout(key(), width).numbers);
      expect(filled.rules).toHaveLength(1);
      expect(bare.height).toBeLessThan(chosen.height);
      expect(chosen.height).toBeLessThan(filled.height);
    }
  });
});

describe("a box of numbers under a row of tiles", () => {
  const r = cards.read({
    groups: [
      {
        id: "chain",
        layout: "chain",
        cards: [
          { id: "t1", tile: [3, 6] },
          { id: "gap", tile: ["?", "?"] },
          { id: "t3", tile: [2, 5] },
        ],
      },
      {
        id: "tiles",
        cards: [
          { id: "A", tile: [6, 4] },
          { id: "B", tile: [6, 2] },
        ],
      },
    ],
    place: { box: "tiles" },
    circles: {
      sets: [
        { label: "a", total: 9 },
        { label: "b", total: 7 },
      ],
      fill: { at: ["in-1"], numbers: [3, 5] },
    },
  });

  test("keeps its place where a step hides the tiles", () => {
    if (!r.ok) throw new Error(JSON.stringify(r.errors));
    const numbers = (hidden: readonly string[]) => layout(r.scene, PAGE_WIDTH, hidden).numbers;
    expect(numbers([])).not.toBeNull();
    expect(numbers(["tiles"])).toEqual(numbers([]));
  });
});

describe("two circles supposed", () => {
  const fork = () => named("attributes-2-fork.json");
  const add = { chosen: [], supposed: { "in-1": 14, "in-2": 9 } };

  test("say the counts laid and what a circle broken holds, in both languages", () => {
    const l = layout(fork(), PAGE_WIDTH);
    const looks = (lang: "en" | "ru") =>
      new Map(panelParts(fork(), add, l, lang).map((p) => [p.id, p.look] as const));
    expect(looks("en").get("in-1")).toBe("supposed 14");
    expect(looks("en").get("in-1-2")).toBe("");
    expect(looks("en").get("circle-1")).toBe("20, not 14");
    expect(looks("ru").get("in-2")).toBe("предположено 9");
    expect(looks("ru").get("circle-2")).toBe("15, а не 9");
    for (const lang of ["en", "ru"] as const) {
      expect(refusal("not-supposable", lang)).not.toBe(text(lang).refused);
    }
    expect(tapped(fork())({ move: { suppose: add.supposed } })).toEqual([]);
  });

  test("lay each count within its part, and each tag over its total, clear of the other", () => {
    const boxed = named("circles-suppose-box.json");
    for (const scene of [fork(), boxed]) {
      for (const width of [PAGE_WIDTH, PHONE_WIDTH, 306]) {
        for (const lang of ["en", "ru"] as const) {
          const c = layout(scene, width).circles;
          if (c === null) throw new Error("no circles");
          for (const region of c.regions) {
            expect(within(countBox(region, c.size), region.box), region.id).toBe(true);
          }
          const laid = (["circle-1", "circle-2", "outside"] as const).flatMap((id) =>
            id === "outside" && c.outside === null
              ? []
              : [brokenTag(c, { id }, text(lang).holds(300, 100))],
          );
          const tags = laid.map((tag) => tag.box);
          for (const tag of laid) expect(tag.text.size).toBeGreaterThanOrEqual(12);
          tags.forEach((tag, i) => {
            expect(within(tag, c.box), String(width)).toBe(true);
            for (const other of tags.slice(i + 1)) expect(overlap(tag, other)).toBe(false);
          });
        }
      }
    }
  });

  test("lay the tag of the box's total beside its label, however long the label is", () => {
    const boxed = named("circles-suppose-box.json");
    const circles = boxed.circles;
    if (circles?.outside == null) throw new Error("no box");
    for (const label of ["18 детей в нашем классе", "18 children in our whole class", "All"]) {
      const scene = {
        ...boxed,
        circles: { ...circles, outside: { ...circles.outside, label, total: 18 } },
      };
      for (const width of [PAGE_WIDTH, PHONE_WIDTH, 306, 298]) {
        const c = layout(scene, width).circles;
        if (c?.outside == null) throw new Error("no box laid");
        for (const lang of ["en", "ru"] as const) {
          const tag = brokenTag(c, { id: "outside" }, text(lang).holds(24, 18)).box;
          expect(within(tag, c.box)).toBe(true);
          for (const words of [c.outside.label, ...c.circles.map((one) => one.label)])
            expect(overlap(tag, around(words)), `${label} ${width}`).toBe(false);
        }
      }
    }
  });
});

describe("a tap on two circles", () => {
  const scene = () => named("circles-key-fill.json");
  const start = () => cards.start(scene());

  test("chooses a slot, writes a number in it and keeps it chosen, tapped again too", () => {
    expect(act(scene(), start(), undefined, "in-1")).toEqual({ gap: "in-1" });
    expect(act(scene(), start(), "in-1", "in-1")).toEqual({ gap: "in-1" });
    expect(act(scene(), start(), "in-1", "in-2")).toEqual({ gap: "in-2" });
    expect(act(scene(), start(), "in-1", "number-6")).toEqual({
      move: { fill: { at: "in-1", number: 6 } },
      gap: "in-1",
    });
  });

  test("says to tap a part first where a number is tapped with none chosen", () => {
    expect(act(scene(), start(), undefined, "number-6")).toEqual({ gapFirst: true });
  });

  test("chooses a part where a tap chooses it", () => {
    const choosing = named("circles-choose-part.json");
    expect(targets(choosing)).toContain("in-1-2");
    expect(act(choosing, cards.start(choosing), undefined, "in-1-2")).toEqual({
      move: { choose: "in-1-2" },
    });
  });

  test("is on the slot and the number a fill writes", () => {
    expect(tapped(scene())({ move: { fill: { at: "in-1", number: 6 } } })).toEqual([
      "in-1",
      "number-6",
    ]);
    expect(tapped(scene())({ move: { fill: {} } as never })).toEqual([]);
  });
});

describe("the parts of two circles", () => {
  test("say each circle, part and number, and what a slot holds, in English and Russian", () => {
    const s = named("circles-key-fill.json");
    const state = { chosen: [], filled: { "in-1": 6 } };
    const l = layout(s, PAGE_WIDTH);
    const en = new Map(panelParts(s, state, l, "en", "in-2").map((p) => [p.id, p] as const));
    expect(en.get("circle-1")?.label).toBe("a cat: 11");
    expect(en.get("in-1")?.label).toBe("a cat, not a dog");
    expect(en.get("in-2")?.label).toBe("a dog, not a cat: empty");
    expect(en.get("in-1")?.look).toBe("written 6");
    expect(en.get("in-2")?.look).toBe("chosen");
    expect(en.get("in-1-2")?.label).toBe("both a cat and a dog: asked");
    expect(en.get("out")?.label).toBe("neither a cat nor a dog: 6");
    expect(en.get("box")?.label).toBe("Numbers");
    expect(en.get("number-14")?.label).toBe("14");
    const ru = new Map(panelParts(s, state, l, "ru").map((p) => [p.id, p] as const));
    expect(ru.get("in-1")?.look).toBe("написано 6");
    expect(ru.get("in-1-2")?.label).toBe("и a cat, и a dog: спрошено");
    const totals = named("circles-fill-totals.json");
    const t = new Map(
      panelParts(totals, cards.start(totals), layout(totals, PAGE_WIDTH), "en").map(
        (p) => [p.id, p.label] as const,
      ),
    );
    expect(t.get("circle-1")).toBe("a cat: empty");
    expect(t.get("in-1")).toBe("a cat, not a dog");
  });

  test("have words for a fill refused and for the slot chosen, in both languages", () => {
    for (const lang of ["en", "ru"] as const) {
      expect(refusal("not-fillable", lang)).not.toBe(text(lang).refused);
      expect(refusal("not-in-box", lang)).not.toBe(text(lang).refused);
      expect(text(lang).partFirst.length).toBeGreaterThan(0);
      expect(text(lang).region("out", "a", "b")).toContain("a");
    }
  });
});

describe("how many are outside a circle", () => {
  const cannot = () => named("attributes-5-key-cannot.json");
  /** The scene with its words in Russian, a little longer than the English. */
  const russian = (file: string): Scene => {
    const { scene } = JSON.parse(readFileSync(new URL(file, folder), "utf8")) as {
      scene: { circles: { sets: { label: string }[]; miss: object } };
    };
    const circles = {
      ...scene.circles,
      sets: scene.circles.sets.map((set, i) => ({
        ...set,
        label: ["плавание", "коньки", "велосипед"][i],
      })),
      miss: { label: "не умеют" },
    };
    const r = cards.read({ ...scene, circles });
    if (!r.ok) throw new Error(JSON.stringify(r.errors));
    return r.scene;
  };

  test("stands under each circle's name, a finger's target clear of the circles, in the sheet's height", () => {
    const files = [
      "circles-three-miss-fill.json",
      "attributes-5-key-example.json",
      "attributes-5-box.json",
    ] as const;
    for (const [width, most] of [
      [298, [440, 370, 340]],
      [640, [540, 430, 420]],
    ] as const) {
      for (const [i, file] of files.entries()) {
        for (const scene of [named(file), russian(file)]) {
          const l = layout(scene, width);
          const c = l.circles;
          if (c === null) throw new Error("no circles");
          expect(l.height, `${file} ${width}`).toBeLessThanOrEqual(most[i] as number);
          for (const { miss, total, label } of c.circles) {
            if (miss === null || total === null) throw new Error("no count");
            expect(miss.box.height).toBeGreaterThanOrEqual(TARGET);
            expect(miss.size).toBeGreaterThanOrEqual(10);
            expect(within(miss.box, miss.touch)).toBe(true);
            expect(within(total.box, miss.touch)).toBe(true);
            expect(within(miss.touch, c.box)).toBe(true);
            expect(miss.box.y).toBeGreaterThan(label.at(-1)?.y as number);
            for (const { centre, radius } of c.circles) {
              const x = Math.min(Math.max(centre.x, miss.box.x), miss.box.x + miss.box.width);
              const y = Math.min(Math.max(centre.y, miss.box.y), miss.box.y + miss.box.height);
              expect(Math.hypot(x - centre.x, y - centre.y)).toBeGreaterThanOrEqual(radius);
            }
          }
        }
      }
    }
  });

  test("is written by a tap on the name, the total or itself, and is no choice", () => {
    const scene = cannot();
    const l = layout(scene, PAGE_WIDTH);
    const c = l.circles?.circles[1];
    const name = c?.label[0];
    for (const at of [
      { x: (name?.x ?? 0) - 6, y: name?.y ?? 0 },
      { x: (c?.miss?.box.x ?? 0) + 8, y: (c?.miss?.box.y ?? 0) + 8 },
    ]) {
      expect(tapOn(scene, l, at, at)).toBe("miss-2");
    }
    expect(act(scene, cards.start(scene), undefined, "miss-2")).toEqual({
      move: { miss: "circle-2" },
    });
    expect(tapped(scene)({ move: { miss: "circle-2" } })).toEqual(["miss-2"]);
    expect(tapped(scene)({ move: { miss: "circle-9" } as never })).toEqual([]);
  });

  test("is under the finger where the part outside, all round it, is a tap's too", () => {
    const { circles } = cannot();
    const sets = (circles?.sets ?? []).map(({ label, total }) => ({ label, total }));
    const given = { outside: { total: 45 }, miss: { label: "cannot" } };
    const fill = { at: ["out", "in-1-2"], numbers: [1, 2] };
    for (const scene of [
      { circles: { ...given, sets, fill } },
      { circles: { ...given, sets }, choose: { regions: true } },
      { circles: { ...given, sets: sets.slice(0, 2) }, choose: { regions: true } },
    ]) {
      const r = cards.read(scene);
      if (!r.ok) throw new Error(JSON.stringify(r.errors));
      for (const width of [298, 640]) {
        const l = layout(r.scene, width);
        for (const { miss } of l.circles?.circles ?? []) {
          if (miss === null) throw new Error("no count");
          const at = {
            x: miss.box.x + miss.box.width / 2,
            y: miss.box.y + miss.box.height / 2,
          };
          expect(tapOn(r.scene, l, at, at)).toBe(miss.id);
        }
      }
    }
  });

  test("is said by the circle's name and the scene's words, asked until it is written", () => {
    const scene = cannot();
    const state = { chosen: [], missed: ["circle-1"] } as const;
    const says = (lang: "en" | "ru") =>
      new Map(panelParts(scene, state, layout(scene, PAGE_WIDTH), lang).map((p) => [p.id, p]));
    expect(says("en").get("miss-1")).toMatchObject({ label: "swim, cannot", look: "written 6" });
    expect(says("en").get("miss-2")).toMatchObject({ label: "skate, cannot: asked", look: "" });
    expect(says("ru").get("miss-1")?.look).toBe("написано 6");
    for (const lang of ["en", "ru"] as const) {
      expect(refusal("not-missable", lang)).not.toBe(text(lang).refused);
    }
  });
});

describe("two circles with nothing outside them told", () => {
  const circles = {
    sets: [
      { label: "swim", total: 8 },
      { label: "skate", total: 7 },
    ],
  };
  const laid = (more: object) => {
    const r = cards.read({ circles: { ...circles, outside: { total: 10 }, ...more } });
    if (!r.ok) throw new Error(JSON.stringify(r.errors));
    return layout(r.scene, 640);
  };

  test("stand with their labels beside them, lower than over a strip for those outside", () => {
    const [tight, strip] = [laid({}), laid({ regions: { out: "?" } })];
    expect([tight.circles?.shaped, strip.circles?.shaped]).toEqual([true, false]);
    expect(tight.height).toBeLessThan(strip.height - 100);
    expect(laid({ fill: { at: ["out"], numbers: [1, 2] } }).circles?.shaped).toBe(false);
    expect(laid({ suppose: [{ "in-1-2": 5 }] }).circles?.shaped).toBe(false);
  });
});

describe("the answer on two circles", () => {
  test("writes the counts the givens tell and the totals they make, none where the scene tells them", () => {
    const whistle = named("attributes-whistle-or-cartwheel.json");
    expect(answerShown(whistle)?.regions).toEqual([
      { id: "in-1", n: 5 },
      { id: "in-2", n: 3 },
    ]);
    const totals = named("circles-fill-totals.json");
    expect(regionsFound(totals, { regions: {} })).toEqual([
      { id: "circle-1", n: 4 },
      { id: "circle-2", n: 5 },
    ]);
    expect(regionsFound(named("circles-untold.json"), { counts: [1, 2] })).toEqual([]);
  });

  test("writes under a bound only the one part it asks, and the box's total asked", () => {
    const most = named("circles-most-both.json");
    expect(answerShown(most)?.regions).toEqual([{ id: "in-1-2", n: most.answer?.value }]);
    const r = cards.read({
      circles: {
        sets: [
          { label: "a", total: 9 },
          { label: "b", total: 7 },
        ],
        outside: { label: "all", total: "?" },
        regions: { "in-1-2": 4, out: 2 },
      },
      goal: { regions: ["in-1", "in-1-2", "in-2", "out"] },
    });
    if (!r.ok) throw new Error(JSON.stringify(r.errors));
    expect(answerShown(r.scene)?.regions).toEqual([
      { id: "outside", n: 14 },
      { id: "in-1", n: 5 },
      { id: "in-2", n: 3 },
    ]);
  });

  test("rings the option of the answer where one names it", () => {
    const shown = answerShown(named("circles-choose-part.json"));
    expect(shown?.parts.length).toBe(1);
  });
});
