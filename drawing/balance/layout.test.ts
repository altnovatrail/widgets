// Where the panel of balance lays each part: the balances side by side at the brief's sizes on a
// phone's sheet and an iPad, one under another where they do not fit or a pan holds more than two
// lines of two; the beam tilted to the lower pan; the things on each pan, so many of each; the
// options as pills, the things' first and the words' from a line of their own; the row of the
// chain; the parts' IDs and labels; and every part within the panel, every target a finger's size,
// on every scene vector the kind reads at a phone's sheet and the test host's width.
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { balance } from "../../kinds/balance/index.ts";
import type { Scene } from "../../kinds/balance/kind.ts";
import { PAGE_WIDTH } from "../../template/host.ts";
import { overlap, within } from "../boxes.fixture.ts";
import type { Box } from "../frame.ts";
import { bounds } from "../line/shapes.ts";
import {
  BESIDE,
  beamFor,
  type Layout,
  layout,
  optionText,
  panCount,
  panelParts,
  panWidth,
  placed,
  SIZES,
} from "./layout.ts";

/** The sheet of the brief's phone of 390 CSS px, beside the tool bar. */
const SHEET = 306;

const folder = new URL("../../kinds/balance/vectors/", import.meta.url);

const read = (scene: unknown): Scene => {
  const r = balance.read(scene);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};

const vectors = readdirSync(folder)
  .filter((file) => file.endsWith(".json"))
  .sort()
  .flatMap((file) => {
    const vector = JSON.parse(readFileSync(new URL(file, folder), "utf8")) as { scene: unknown };
    const r = balance.read(vector.scene);
    return r.ok ? [{ file, scene: r.scene }] : [];
  });
const named = (file: string) => vectors.find((v) => v.file === `${file}.json`)?.scene as Scene;

const box = (l: Layout, id: string): Box => {
  const part = panelParts(named("balance-lesson-key"), l, "en").find((p) => p.id === id);
  if (part === undefined) throw new Error(`no part ${id}`);
  return part.box;
};

describe("the balances", () => {
  test("stand side by side on a phone's sheet at the brief's sizes", () => {
    const l = layout(named("balance-lesson-key"), SHEET, "en");
    expect(l.device).toBe("phone");
    expect(l.beside).toBe(true);
    const [one, two] = l.balances;
    expect(one?.box.width).toBe(130);
    expect((two?.pivot.x ?? 0) - (one?.pivot.x ?? 0)).toBe(149 + 8);
    expect(one?.pivot.y).toBe(two?.pivot.y);
    const pan = one?.pans[0];
    expect(pan?.box.width).toBe(56);
    expect(pan?.things[0]?.box.width).toBe(26);
    // The drum's pan, the left of balance 1, hangs 12 px below the teddy bear's.
    expect((one?.pans[0].rim.y ?? 0) - (one?.pans[1].rim.y ?? 0)).toBe(12);
    // On balance 2 the right pan is the lower.
    expect((two?.pans[1].rim.y ?? 0) - (two?.pans[0].rim.y ?? 0)).toBe(12);
    // Every balance, side by side, stands within the sheet.
    for (const b of l.balances)
      expect(within(b.box, { x: 0, y: 0, width: SHEET, height: l.height })).toBe(true);
  });

  test("grow on an iPad: a thing of 40 and a pan of 90", () => {
    const l = layout(named("balance-lesson-key"), PAGE_WIDTH, "en");
    expect(l.device).toBe("ipad");
    expect(l.beside).toBe(true);
    expect(l.balances[0]?.pans[0].box.width).toBe(90);
    expect(l.balances[0]?.pans[0].things[0]?.box.width).toBe(40);
    expect(panWidth(SIZES.ipad, 2)).toBe(90);
    expect(panWidth(SIZES.phone, 2)).toBe(56);
  });

  test("hang a level balance's pans level, its beam flat", () => {
    const l = layout(named("balance-hat-boot"), SHEET, "en");
    const [left, right] = l.balances[0]?.pans ?? [];
    expect(left?.hook.y).toBe(right?.hook.y);
  });

  test("stand one under another where a pan holds more than two lines of two", () => {
    const pic = (picture: string) => ({ picture });
    const scene = read({
      things: { teapot: pic("teapot"), cup: pic("cup"), spoon: pic("spoon") },
      balances: [
        { left: [{ thing: "teapot" }], right: [{ thing: "cup", count: 2 }], tilt: "level" },
        { left: [{ thing: "cup" }], right: [{ thing: "spoon", count: 6 }], tilt: "level" },
      ],
      options: ["teapot", "cup"],
      goal: { which: "heaviest" },
    });
    expect(panCount(scene.balances[1] as Scene["balances"][number], "right")).toBe(6);
    expect(BESIDE).toBe(4);
    const l = layout(scene, SHEET, "en");
    expect(l.beside).toBe(false);
    const [one, two] = l.balances;
    expect((two?.box.y ?? 0) > (one?.box.y ?? 0) + (one?.box.height ?? 0)).toBe(true);
    // Six spoons lie in two lines of three, in a pan wide enough for three.
    const spoons = two?.pans[1].things ?? [];
    expect(spoons.map((t) => t.id)).toEqual([1, 2, 3, 4, 5, 6].map((i) => `b2-right-spoon-${i}`));
    expect(new Set(spoons.map((t) => t.box.y)).size).toBe(2);
    expect(two?.pans[1].box.width).toBe(panWidth(SIZES.phone, 3));
    expect(two?.box.width).toBe(beamFor(SIZES.phone, 3));
  });

  test("stand one under another where three do not fit side by side", () => {
    const scene = read({
      things: {
        a: { bead: "red" },
        b: { bead: "blue" },
        c: { bead: "green" },
        d: { bead: "pink" },
      },
      balances: [
        { left: [{ thing: "a" }], right: [{ thing: "b" }], tilt: "left" },
        { left: [{ thing: "b" }], right: [{ thing: "c" }], tilt: "left" },
        { left: [{ thing: "c" }], right: [{ thing: "d" }], tilt: "left" },
      ],
      options: ["a", "d", "untold"],
      goal: { which: "heaviest" },
    });
    expect(layout(scene, SHEET, "en").beside).toBe(false);
    expect(layout(scene, PAGE_WIDTH, "en").beside).toBe(false);
    expect(layout(scene, 1000, "en").beside).toBe(true);
  });

  test("lay so many of a thing as its count, each copy a part", () => {
    const own = layout(named("balance-lesson-own"), SHEET, "en");
    const pan = own.balances[1]?.pans[1];
    expect(pan?.things.map((t) => t.id)).toEqual([
      "b2-right-basketball-1",
      "b2-right-basketball-2",
    ]);
    expect(pan?.things[0]?.box.y).toBe(pan?.things[1]?.box.y);
  });

  test("give way to rows where the scene lays a number on a pan or the row of options", () => {
    for (const name of ["shape-sums-star-plus-five", "shape-sums-lesson-key"]) {
      const l = layout(named(name), SHEET, "en");
      expect(l.rows, name).not.toBeNull();
      expect([l.balances, l.options, l.row], name).toEqual([[], [], null]);
      expect(l.figures).toBe(l.rows?.figures);
      expect(l.height).toBe(l.rows?.height);
    }
    expect(layout(named("balance-basket-apples"), SHEET, "en").rows).toBeNull();
  });

  test("draw the stand with its number, the beam, the strings and the dishes", () => {
    const l = layout(named("balance-lesson-key"), SHEET, "en");
    const looks = l.balances[0]?.figures.map((f) => f.look);
    expect(looks).toEqual([
      "stand",
      "stand",
      "number",
      ...["string", "string", "dish", "string", "string", "dish"],
      "beam",
      "pivot",
    ]);
    expect(l.balances[1]?.figures.find((f) => f.el === "text")).toMatchObject({ text: "2" });
  });
});

describe("the options", () => {
  test("lay the things' pills in a line and the words' in a second, as on the brief's phone", () => {
    const l = layout(named("balance-lesson-key"), SHEET, "en");
    const ys = l.options.map((o) => o.box.y);
    expect(new Set(ys.slice(0, 3)).size).toBe(1);
    expect(new Set(ys.slice(3)).size).toBe(1);
    expect((ys[3] ?? 0) > (ys[0] ?? 0)).toBe(true);
    for (const o of l.options) {
      expect(o.box.height).toBe(36);
      expect(o.box.width).toBeGreaterThanOrEqual(80);
    }
    const drum = l.options[0];
    expect(drum?.picture?.box.width).toBe(26);
    expect(drum?.lines.map((w) => (w.el === "text" ? w.text : ""))).toEqual(["drum"]);
    expect(l.options.map((o) => o.id)).toEqual(
      ["drum", "teddy-bear", "bell", "same", "untold"].map((o) => `option-${o}`),
    );
  });

  test("write a word's words as the scene gives them, else the interface's", () => {
    const key = named("balance-lesson-key");
    expect(optionText(key, "untold", "ru")).toBe("It cannot be told");
    const plain = named("balance-desk-paperclip");
    expect(optionText(plain, "untold", "en")).toBe("It cannot be told");
    expect(optionText(plain, "same", "ru")).toBe("Они весят одинаково");
    // A thing with no name shows its picture alone, centred in its pill.
    expect(optionText(plain, "key", "en")).toBeNull();
    const pill = layout(plain, SHEET, "en").options[0];
    expect(pill?.lines).toEqual([]);
    const middle = (b: Box) => b.x + b.width / 2;
    expect(middle(pill?.picture?.box as Box)).toBeCloseTo(middle(pill?.box as Box));
  });

  test("wrap words too long for a line within the panel, the pill growing", () => {
    const long = `${"Ж".repeat(14)} ${"Ж".repeat(14)}`;
    const scene = read({
      things: { a: { picture: "drum", name: "drum" }, b: { picture: "bell", name: "bell" } },
      balances: [{ left: [{ thing: "a" }], right: [{ thing: "b" }], tilt: "left" }],
      options: ["a", "b", "untold"],
      words: { untold: long },
      goal: { which: "heaviest" },
    });
    const l = layout(scene, SHEET, "en");
    const untold = l.options[2];
    expect(untold?.lines.length).toBe(2);
    expect(untold?.box.height).toBeGreaterThan(36);
    expect(untold?.box.width).toBeLessThanOrEqual(SHEET);
  });
});

describe("the row of the chain", () => {
  test("lays its places 36 square with a gap of 16 between, 140 wide, under the options", () => {
    const l = layout(named("balance-lesson-key"), SHEET, "en");
    expect(l.row?.box.width).toBe(140);
    expect(l.row?.places.map((p) => p.box.width)).toEqual([36, 36, 36]);
    expect(l.row?.gaps.map((g) => [g.id, g.box.width])).toEqual([
      ["order-1-2", 16],
      ["order-2-3", 16],
    ]);
    const last = l.options.at(-1)?.box as Box;
    expect((l.row?.box.y ?? 0) > last.y + last.height).toBe(true);
    // The ">" between two places is drawn within its gap.
    const signs = l.figures.filter((f) => f.look === "sign");
    expect(signs).toHaveLength(4);
    for (const [i, sign] of signs.entries()) {
      const b = bounds(sign);
      const gap = l.row?.gaps[Math.floor(i / 2)]?.box as Box;
      expect(within({ x: b.x0, y: b.y0, width: b.x1 - b.x0, height: b.y1 - b.y0 }, gap)).toBe(true);
    }
  });

  test("is not laid where the scene has none, and moves nothing above it where it has", () => {
    const key = named("balance-lesson-key");
    const none = layout({ ...key, places: 0 }, SHEET, "en");
    expect(none.row).toBeNull();
    const laid = layout(key, SHEET, "en");
    expect(none.options.map((o) => o.box)).toEqual(laid.options.map((o) => o.box));
    expect(none.height).toBeLessThan(laid.height);
  });

  test("hidden by a step that names a place or a gap of it, takes no room and moves nothing", () => {
    const key = named("balance-lesson-key");
    for (const width of [SHEET, PAGE_WIDTH, 1024]) {
      const laid = layout(key, width, "en");
      const all = new Map(panelParts(key, laid, "en").map((p) => [p.id, p.box]));
      for (const id of ["order-1", "order-3", "order-1-2"]) {
        const hidden = layout(key, width, "en", [id]);
        expect(hidden.row, id).toBeNull();
        const s = SIZES[laid.device];
        expect(hidden.height).toBe(laid.height - s.section - s.place);
        expect(hidden.figures.filter((f) => f.look === "sign" || f.look === "place")).toEqual([]);
        const shown = panelParts(key, hidden, "en");
        expect(shown.some((p) => p.id.startsWith("order-"))).toBe(false);
        for (const part of shown) expect(part.box, part.id).toEqual(all.get(part.id));
      }
      // A part the row does not have, or of another kind, hides nothing.
      expect(layout(key, width, "en", ["order-4", "b1", "order-3-4"]).row).toEqual(laid.row);
    }
  });
});

describe("the parts", () => {
  test("are named in the style of the kind's names, in order", () => {
    const l = layout(named("balance-lesson-own"), SHEET, "en");
    const ids = panelParts(named("balance-lesson-own"), l, "en").map((p) => p.id);
    expect(ids).toEqual([
      "b1",
      "b1-left",
      "b1-left-teddy-bear",
      "b1-right",
      "b1-right-basketball",
      "b2",
      "b2-left",
      "b2-left-robot",
      "b2-right",
      "b2-right-basketball-1",
      "b2-right-basketball-2",
      "option-robot",
      "option-basketball",
      "option-teddy-bear",
      "option-same",
      "option-untold",
      "order-1",
      "order-1-2",
      "order-2",
      "order-2-3",
      "order-3",
    ]);
  });

  test("are labelled in the text language: a pan by how it hangs, a thing by its word", () => {
    const scene = named("balance-lesson-key");
    const labels = (lang: "en" | "ru") =>
      Object.fromEntries(
        panelParts(scene, layout(scene, SHEET, lang), lang).map((p) => [p.id, p.label]),
      );
    expect(labels("en")).toMatchObject({
      b1: "Balance 1",
      "b1-left": "Balance 1, left pan, lower",
      "b1-right": "Balance 1, right pan, higher",
      "b1-right-teddy-bear": "teddy bear",
      "option-same": "They weigh the same",
      "order-2": "Place 2",
      "order-2-3": "Between places 2 and 3",
    });
    expect(labels("ru")).toMatchObject({
      b2: "Весы 2",
      "b2-right": "Весы 2, правая чаша, ниже",
      "option-untold": "It cannot be told",
      "order-1": "Место 1",
      "order-1-2": "Между местами 1 и 2",
    });
    const level = named("balance-hat-boot");
    const parts = panelParts(level, layout(level, SHEET, "ru"), "ru");
    expect(parts.find((p) => p.id === "b1-left")?.label).toBe("Весы 1, левая чаша, вровень");
  });

  test("keep their boxes whatever the language of the labels", () => {
    const scene = named("balance-lesson-own");
    const boxes = (lang: "en" | "ru") =>
      panelParts(scene, layout(scene, SHEET, lang), lang).map((p) => p.box);
    expect(boxes("ru")).toEqual(boxes("en"));
    expect(box(layout(named("balance-lesson-key"), SHEET, "en"), "order-1").width).toBe(36);
  });
});

describe("every scene vector", () => {
  for (const width of [SHEET, PAGE_WIDTH]) {
    test(`lays every part within the panel, apart and a finger's size, at ${width} CSS px`, {
      timeout: 60_000,
    }, () => {
      expect(vectors.length).toBeGreaterThan(40);
      for (const { file, scene } of vectors) {
        for (const lang of ["en", "ru"] as const) {
          const l = layout(scene, width, lang);
          const panel = { x: 0, y: 0, width, height: l.height };
          const parts = panelParts(scene, l, lang);
          const ids = parts.map((p) => p.id);
          expect(new Set(ids).size, file).toBe(ids.length);
          for (const p of parts) expect(within(p.box, panel), `${file} ${p.id}`).toBe(true);
          for (const f of l.figures) {
            const b = bounds(f);
            const fb = { x: b.x0, y: b.y0, width: b.x1 - b.x0, height: b.y1 - b.y0 };
            expect(within(fb, panel, 0.5), `${file} ${f.look}`).toBe(true);
          }
          // What a tap chooses is at least 36 by 36, past the 24 by 24 a target needs.
          for (const target of [...l.options, ...(l.row?.places ?? [])]) {
            expect(target.box.width, `${file} ${target.id}`).toBeGreaterThanOrEqual(36);
            expect(target.box.height, `${file} ${target.id}`).toBeGreaterThanOrEqual(36);
          }
          const apart = [
            ...l.balances,
            ...l.options,
            ...(l.row?.places ?? []),
            ...(l.row?.gaps ?? []),
          ];
          for (const [i, a] of apart.entries()) {
            for (const b of apart.slice(i + 1))
              expect(overlap(a.box, b.box), `${file} ${a.id} ${b.id}`).toBe(false);
          }
          for (const b of l.balances) {
            // The beam's middle runs through both hooks; no thing reaches up to its lower edge.
            const [h0, h1] = [b.pans[0].hook, b.pans[1].hook];
            const beamAt = (x: number) => h0.y + ((x - h0.x) * (h1.y - h0.y)) / (h1.x - h0.x);
            const half = SIZES[l.device].beamWidth / 2;
            for (const pan of b.pans) {
              for (const [i, t] of pan.things.entries()) {
                const under = Math.max(beamAt(t.box.x), beamAt(t.box.x + t.box.width)) + half;
                expect(t.box.y, `${file} ${t.id} under the beam`).toBeGreaterThanOrEqual(under);
                expect(
                  t.box.x >= pan.box.x && t.box.x + t.box.width <= pan.box.x + pan.box.width,
                  `${file} ${t.id}`,
                ).toBe(true);
                for (const u of pan.things.slice(i + 1))
                  expect(overlap(t.box, u.box), `${file} ${t.id}`).toBe(false);
              }
            }
          }
          expect(placed(l).length).toBe(
            l.balances.reduce((n, b) => n + b.pans[0].things.length + b.pans[1].things.length, 0) +
              l.options.filter((o) => o.picture !== null).length,
          );
        }
      }
    });
  }
});
