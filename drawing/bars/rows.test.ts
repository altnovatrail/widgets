// Where the panel of bars lays a scene of the mode of rows: the lesson's key at the brief's sizes
// on a phone's panel and at the test host's width, the key and its notebook at one place; rows of
// 11 to 20 in two lines of ten on a phone; spread rows; rows by kind with each group's run; the
// tints of things added and moved and the places left; the thing chosen to move; packs of ten, the
// boxes round lines of things, a line of a group's own, the plates dealt onto, the buttons of deal
// and pack with the options beside them and a group's copies; the years of rows that are
// ages; and, on every scene vector of the mode at every width and state, every part within the
// panel, none overlapping, each thing within its row and every target a finger's.
import { describe, expect, test } from "vitest";
import { countsOf, packedOf } from "../../kinds/bars/counts.ts";
import type { Scene } from "../../kinds/bars/kind.ts";
import { reckon } from "../cards/picture.ts";
import type { Box } from "../frame.ts";
import { PICTURES } from "../line/pictures.ts";
import { jsonIn } from "../vectors.fixture.ts";
import { type Figure, type Layout, SIZES, type Stamp, TARGET } from "./layout.ts";
import { cameOf, inRows, pickedFigures, ROW_SIZES, rowsLayout } from "./rows.ts";
import { copiesFigures, partsOf } from "./shown.ts";
import { copiesSaid, timeSaid } from "./text.ts";
import {
  folder,
  namedRows,
  overlap,
  PANEL,
  rowVectors,
  sceneOf,
  WIDTHS,
  within,
} from "./vectors.fixture.ts";

const laid = (scene: Scene, width: number, state: unknown = {}): Layout =>
  rowsLayout(scene, width, countsOf(scene, state), [], [], [], packedOf(scene, state));

/** The buttons and the options, in the keys' order, whether or not a tap acts on them. */
const controls = (l: Layout) => [
  ...l.groups.flatMap((g) => g.buttons.map((b) => ({ id: b.id, box: b.box }))),
  ...l.options.map((o) => ({ id: `option-${o.option.id}`, box: o.box })),
];

const groupIn = (l: Layout, id: string) => {
  const g = l.groups.find((one) => one.group.id === id);
  if (g === undefined) throw new Error(`no group ${id}`);
  return g;
};

const thingIn = (l: Layout, part: string) => {
  const t = l.things.find((one) => one.standing.part === part);
  if (t === undefined) throw new Error(`no thing ${part}`);
  return t;
};

const stamps = (figures: readonly Figure[]): Stamp[] =>
  figures.filter((f): f is Stamp => f.el === "stamp");
const looks = (figures: readonly Figure[]): string[] =>
  figures.flatMap((f) => (f.el === "stamp" ? [] : [f.look]));
const texts = (figures: readonly Figure[], look: string): string[] =>
  figures.flatMap((f) => (f.el === "text" && f.look === look ? [f.text] : []));
const cameIn = (l: Layout) =>
  Object.fromEntries(l.things.flatMap((t) => (t.came === null ? [] : [[t.standing.part, t.came]])));

describe("the key of the lesson", () => {
  const key = namedRows("bars-compare-key");
  const notebook = namedRows("bars-compare-notebook");

  test("is laid on a phone's panel at the brief's sizes", () => {
    const l = laid(key, PANEL);
    expect(l.device).toBe("phone");
    // The label's column 36 at the left, then the things 24 by 24 at a pitch of 26.
    expect(thingIn(l, "guests-1").picture).toEqual({ x: 38, y: 8, width: 24, height: 24 });
    expect(thingIn(l, "guests-2").picture.x).toBe(64);
    // The rows 40 apart, each cupcake under the guest it pairs with.
    expect(thingIn(l, "cupcakes-1").picture).toEqual({ x: 38, y: 48, width: 24, height: 24 });
    expect(thingIn(l, "cupcakes-4").picture.x).toBe(thingIn(l, "guests-4").picture.x);
    // A row's part is its column and its line of ten, the things 4 inside it.
    expect(groupIn(l, "guests").box).toEqual({ x: 1, y: 4, width: 296, height: 32 });
    expect(groupIn(l, "cupcakes").box).toEqual({ x: 1, y: 44, width: 296, height: 32 });
    // The plate's small figure at the cupcakes' left, the guests with none.
    expect(looks(l.figures).filter((look) => look.startsWith("h-plate")).length).toBeGreaterThan(0);
    expect(l.things.every((t) => t.came === null && t.strip.length === 0)).toBe(true);
    expect(l.left).toEqual([]);
    expect(l.bar).toBeNull();
    // The options as pills of 44 by 36, under the room the button of step 4 keeps.
    expect(l.options.map((o) => [o.option.id, o.box.width >= 44, o.box.height])).toEqual([
      ["3", true, 36],
      ["4", true, 36],
      ["7", true, 36],
      ["11", true, 36],
    ]);
    expect(l.options[0]?.box.y).toBe(76 + 6 + 36 + 10);
  });

  test("is laid on an iPad at the test host's width, things 28 at a pitch of 30", () => {
    const l = laid(key, 640);
    expect(l.device).toBe("ipad");
    expect(thingIn(l, "guests-1").picture).toEqual({ x: 39, y: 12, width: 28, height: 28 });
    expect(thingIn(l, "guests-2").picture.x - thingIn(l, "guests-1").picture.x).toBe(30);
    expect(thingIn(l, "cupcakes-1").picture.y - thingIn(l, "guests-1").picture.y).toBe(48);
    expect(l.options.every((o) => o.box.height === 44)).toBe(true);
  });

  test("lies where its notebook lies, the button of step 4 drawn there alone", () => {
    const k = laid(key, PANEL);
    expect(k.groups.flatMap((g) => g.buttons)).toEqual([]);
    for (const count of [4, 5, 7]) {
      const l = laid(notebook, PANEL, {
        counts: { guests: { rabbit: 7 }, cupcakes: { cupcake: count } },
      });
      expect(l.groups.map((g) => g.box)).toEqual(k.groups.map((g) => g.box));
      expect(l.things.slice(0, 11).map((t) => t.box)).toEqual(k.things.map((t) => t.box));
      expect(l.options.map((o) => o.box)).toEqual(k.options.map((o) => o.box));
      expect(l.height).toBe(k.height);
    }
    const button = groupIn(laid(notebook, PANEL), "cupcakes").buttons;
    expect(button.map((b) => [b.id, b.box])).toEqual([
      ["add-cupcakes-cupcake", { x: 127, y: 82, width: 44, height: 36 }],
    ]);
    expect(stamps(laid(notebook, PANEL).figures).some((s) => s.figures === PICTURES.cupcake)).toBe(
      true,
    );
  });

  test("lays the cupcakes added in the added tint, under the guests that waited", () => {
    const l = laid(notebook, PANEL, {
      counts: { guests: { rabbit: 7 }, cupcakes: { cupcake: 7 } },
    });
    expect(cameIn(l)).toEqual({
      "cupcakes-5": "added",
      "cupcakes-6": "added",
      "cupcakes-7": "added",
    });
    expect(thingIn(l, "cupcakes-7").picture.x).toBe(thingIn(l, "guests-7").picture.x);
    expect(looks(l.figures).filter((look) => look === "came added")).toHaveLength(3);
  });
});

describe("long rows", () => {
  const jars = namedRows("compare-groups-lollipop-jars");

  test("break into lines of ten on a phone, every row alike, so the columns stay", () => {
    const l = laid(jars, PANEL);
    expect(thingIn(l, "a-11").picture.x).toBe(thingIn(l, "a-1").picture.x);
    expect(thingIn(l, "a-11").picture.y - thingIn(l, "a-1").picture.y).toBe(40);
    // The second jar's row under the first's second line, its lollipops in the same columns.
    expect(thingIn(l, "b-1").picture.y - thingIn(l, "a-11").picture.y).toBe(40);
    expect(thingIn(l, "b-3").picture.x).toBe(thingIn(l, "a-13").picture.x);
    expect(groupIn(l, "a").box.height).toBe(40 + 24 + 8);
  });

  test("lie in one line on an iPad", () => {
    const l = laid(jars, 640);
    expect(thingIn(l, "a-13").picture.y).toBe(thingIn(l, "a-1").picture.y);
    expect(thingIn(l, "a-13").picture.x - thingIn(l, "a-1").picture.x).toBe(12 * 30);
  });

  test("lie closer on a panel narrower than the brief's, within it", () => {
    const l = laid(jars, 240);
    const pitch = thingIn(l, "a-2").picture.x - thingIn(l, "a-1").picture.x;
    expect(pitch).toBeLessThan(26);
    const ten = thingIn(l, "a-10").picture;
    expect(ten.x + ten.width).toBeLessThanOrEqual(240);
  });
});

describe("spread rows", () => {
  const riddle = namedRows("bars-compare-riddle");

  test("lay six cups over the whole width and seven saucers close together", () => {
    for (const width of [PANEL, 640]) {
      const l = laid(riddle, width);
      const on = l.device;
      const cups = l.things.filter((t) => t.standing.group === "cups").map((t) => t.picture);
      const saucers = l.things.filter((t) => t.standing.group === "saucers").map((t) => t.picture);
      const right = (boxes: Box[]) => Math.max(...boxes.map((b) => b.x + b.width));
      expect(right(cups)).toBeGreaterThan(right(saucers));
      const gap = (boxes: Box[]) => (boxes[1]?.x ?? 0) - (boxes[0]?.x ?? 0);
      // The cups' row reaches the panel's right: its last cup centred in the last of six equal
      // parts.
      const end = width - ROW_SIZES[on].edge - (gap(cups) - ROW_SIZES[on].thing) / 2;
      expect(right(cups)).toBeCloseTo(end, 6);
      expect(gap(cups)).toBeGreaterThan(40);
      // Never closer than the pitch, as the saucers' span of two fifths would lay them on a phone.
      expect(gap(saucers)).toBeGreaterThanOrEqual(ROW_SIZES[on].pitch);
    }
    expect(laid(riddle, PANEL).things.filter((t) => t.standing.group === "saucers").length).toBe(7);
  });
});

describe("rows by kind", () => {
  test("lay a row for each kind, group by group, a stroke under each group's run", () => {
    const l = laid(namedRows("compare-groups-green-and-red-apples"), PANEL);
    const row = (part: string) => thingIn(l, part).picture.y;
    // Green apples first, by their IDs: tree A's two then tree B's eight, one line of ten.
    expect(row("a-1")).toBe(row("b-8"));
    expect(thingIn(l, "b-1").picture.x - thingIn(l, "a-2").picture.x).toBe(26);
    // Red apples under them: A's six, then B's one.
    expect(row("a-3")).toBe(row("b-9"));
    expect(row("a-3") - row("a-1")).toBe(40);
    expect(thingIn(l, "a-3").picture.x).toBe(thingIn(l, "a-1").picture.x);
    // Two runs in each row, apart, with no labels: the trees have none.
    const runs = l.figures.filter((f) => f.el === "rect" && f.look === "run");
    expect(runs).toHaveLength(4);
    expect(texts(l.figures, "run-label")).toEqual([]);
    // The trees' shared holder at each row's left; a group's part round its things in both rows.
    expect(looks(l.figures).filter((look) => look === "h-tree").length).toBeGreaterThanOrEqual(2);
    const a = groupIn(l, "a").box;
    expect(within(thingIn(l, "a-1").box, a) && within(thingIn(l, "a-8").box, a)).toBe(true);
    expect(groupIn(l, "a").label).toBeNull();
  });

  test("write each group's label under its run, as the plates' A and B", () => {
    const l = laid(namedRows("bars-rows-kinds"), PANEL);
    expect(texts(l.figures, "run-label")).toEqual(["A", "B", "A", "B"]);
    expect(texts(l.figures, "group-label")).toEqual([]);
  });

  test("lay no stroke in a scene of one group", () => {
    const l = laid(namedRows("compare-groups-ducks-and-swans"), PANEL);
    expect(looks(l.figures)).not.toContain("run");
    expect(thingIn(l, "pond-7").picture.y - thingIn(l, "pond-1").picture.y).toBe(40);
  });

  test("give a group that holds nothing the first row's column, and lay no holder the groups do not share", () => {
    const scene = sceneOf({
      bars: {
        things: { duck: { picture: "duck" }, swan: { picture: "swan" } },
        groups: [
          { id: "a", holder: "pond", items: { duck: 2, swan: 1 } },
          { id: "b", holder: "yard", items: {} },
        ],
        rows: "aligned",
        by: "kind",
      },
    });
    const l = laid(scene, PANEL);
    expect(groupIn(l, "b").box).toEqual({ x: 1, y: 4, width: 36, height: 32 });
    expect(looks(l.figures).some((look) => look.startsWith("h-"))).toBe(false);
  });
});

describe("a row's column", () => {
  test("holds the holder's figure smaller with the label under it, a label alone, or the holder", () => {
    const l = laid(namedRows("compare-groups-most-chestnuts"), PANEL);
    const ben = groupIn(l, "ben");
    expect(ben.label?.size).toBeLessThanOrEqual(10);
    expect(ben.label?.x).toBe(1 + 18);
    expect(texts(l.figures, "group-label")).toEqual(["Noor", "Ben", "Cai", "Dev"]);
    // The label within its row, under the basket's figure.
    const label = ben.label as { y: number; size: number };
    expect(label.y + label.size / 2).toBeLessThanOrEqual(ben.box.y + ben.box.height);
    const alone = laid(
      sceneOf({
        bars: {
          things: { duck: { picture: "duck" } },
          groups: [
            { id: "a", label: "A long name of a group", items: { duck: 2 } },
            { id: "b", items: { duck: 3 } },
          ],
          rows: "aligned",
        },
      }),
      PANEL,
    );
    const a = groupIn(alone, "a").label;
    expect(a?.y).toBe(8 + 12);
    expect(a?.size).toBeLessThan(5);
    expect(groupIn(alone, "b").label).toBeNull();
  });
});

describe("a holder's small figure", () => {
  /** The left and right of a figure of a column's holder. */
  const across = (f: Figure): [number, number] => {
    if (f.el === "rect") return [f.x, f.x + f.width];
    if (f.el === "circle") return [f.cx - f.r, f.cx + f.r];
    if (f.el === "ellipse") return [f.cx - f.rx, f.cx + f.rx];
    if (f.el === "path") {
      const xs = [...f.d.matchAll(/[ML](-?[0-9.]+) /g)].map((m) => Number(m[1]));
      return [Math.min(...xs), Math.max(...xs)];
    }
    return [0, 0];
  };

  test.each([
    ["bars-compare-key", "plate", ["ellipse", "ellipse"]],
    ["bars-move-cases", "pond", ["ellipse"]],
    ["compare-groups-fewest-shells", "jar", ["rect", "rect"]],
    ["compare-groups-ines-gives-fruit", "basket", ["path", "rect"]],
    ["bars-compare-fork", "tree", ["rect", "circle"]],
    ["compare-groups-fewest-toys", "box", ["rect", "rect"]],
  ] as const)("of %s, a %s, keeps its own shape within the column", (file, holder, els) => {
    for (const width of WIDTHS) {
      const l = laid(namedRows(file), width);
      const left = l.groups[0]?.box.x ?? 0;
      const own = l.figures.filter((f) => f.el !== "stamp" && f.look.startsWith(`h-${holder}`));
      expect(own.map((f) => f.el).slice(0, els.length)).toEqual(els);
      for (const f of own) {
        const [from, to] = across(f);
        expect(from, `${holder} at ${width}`).toBeGreaterThanOrEqual(left);
        expect(to, `${holder} at ${width}`).toBeLessThanOrEqual(left + ROW_SIZES.phone.column);
      }
    }
  });
});

describe("things that came and places left", () => {
  const fork = namedRows("bars-compare-fork");
  const tries = {
    added: { counts: { a: { bird: 6 }, b: { bird: 6 } } },
    back: { counts: { a: { bird: 8 }, b: { bird: 2 } } },
    across: { counts: { a: { bird: 4 }, b: { bird: 6 } } },
  };

  test("read the fork's three tries off the counts: added, moved back, moved across", () => {
    expect(cameIn(laid(fork, PANEL, tries.added))).toEqual({ "b-5": "added", "b-6": "added" });
    expect(laid(fork, PANEL, tries.added).left).toEqual([]);
    const back = laid(fork, PANEL, tries.back);
    expect(cameIn(back)).toEqual({ "a-7": "moved", "a-8": "moved" });
    const b3 = groupIn(back, "b").slots[2] as Box;
    expect(back.left.map((ring) => ring.box.x)).toEqual([b3.x + 1, b3.x + 27]);
    const across = laid(fork, PANEL, tries.across);
    expect(cameIn(across)).toEqual({ "b-5": "moved", "b-6": "moved" });
    // A's two places left as faint rings where its fifth and sixth birds stood.
    expect(across.left).toEqual(
      ["a-5", "a-6"].map((part) => ({
        part,
        group: "a",
        box: thingIn(laid(fork, PANEL), part).picture,
      })),
    );
    expect(looks(across.figures).filter((look) => look === "place-left")).toHaveLength(2);
    expect(looks(across.figures).filter((look) => look === "came moved")).toHaveLength(2);
  });

  test("count the things moved first where a way leads, the rest added", () => {
    const counts = countsOf(fork, { counts: { a: { bird: 4 }, b: { bird: 7 } } });
    const l = rowsLayout(fork, PANEL, counts);
    expect(cameIn(l)).toEqual({ "b-5": "moved", "b-6": "moved", "b-7": "added" });
    const stood = l.things.map((t) => t.standing);
    expect([...cameOf(fork, countsOf(fork, {}), stood)]).toEqual([]);
  });

  test("count moved only what left a group a way leads from, and ring each kind gone", () => {
    const cases = namedRows("bars-move-cases");
    // A swan gone from A for a duck from B: a ring in each row, the duck and the swan moved.
    const swap = laid(cases, PANEL, {
      counts: { a: { duck: 4, swan: 0 }, b: { duck: 1, swan: 1 } },
    });
    expect(cameIn(swap)).toEqual({ "a-4": "moved", "b-2": "moved" });
    expect(swap.left).toHaveLength(2);
    // A state from outside with a duck gone from A, where no way leads from: C's duck more is
    // added.
    const one = sceneOf({
      bars: {
        things: { duck: { picture: "duck" } },
        groups: [
          { id: "a", items: { duck: 2 } },
          { id: "b", items: { duck: 3 } },
          { id: "c", items: { duck: 1 } },
        ],
        rows: "aligned",
      },
      operations: { move: [{ from: "b", to: "c" }] },
    });
    const l = laid(one, PANEL, { counts: { a: { duck: 1 }, b: { duck: 3 }, c: { duck: 2 } } });
    expect(cameIn(l)).toEqual({ "c-2": "added" });
  });

  test("count moved what a chain of ways passed on through a group whose count stays", () => {
    const chain = sceneOf({
      bars: {
        things: { duck: { picture: "duck" } },
        groups: [
          { id: "a", items: { duck: 6 } },
          { id: "b", items: { duck: 3 } },
          { id: "c", items: {} },
        ],
        rows: "aligned",
      },
      operations: {
        move: [
          { from: "a", to: "b" },
          { from: "b", to: "c" },
        ],
      },
    });
    const l = laid(chain, PANEL, { counts: { a: { duck: 3 }, b: { duck: 3 }, c: { duck: 3 } } });
    expect(cameIn(l)).toEqual({ "c-1": "moved", "c-2": "moved", "c-3": "moved" });
  });

  test("leave the places of things gone there and back, the net of each row", () => {
    const pies = namedRows("compare-groups-pies-there-and-back");
    const l = laid(pies, PANEL, { counts: { a: { pie: 5 }, b: { pie: 7 } } });
    expect(l.left).toHaveLength(4);
    expect(Object.values(cameIn(l))).toEqual(["moved", "moved", "moved", "moved"]);
  });

  test("are said with the thing: added or moved, in both languages", () => {
    const l = laid(fork, PANEL, tries.across);
    const parts = new Map(partsOf(l, fork, null, "en").map((p) => [p.id, p.label]));
    expect(parts.get("b-6")).toBe("bird, moved");
    expect(parts.get("b-4")).toBe("bird");
    const ru = new Map(partsOf(l, fork, null, "ru").map((p) => [p.id, p.label]));
    expect(ru.get("b-6")).toMatch(/, из перенесённых$/);
    const added = laid(fork, PANEL, tries.added);
    expect(partsOf(added, fork, null, "en").find((p) => p.id === "b-5")?.label).toBe("bird, added");
    expect(partsOf(added, fork, null, "ru").find((p) => p.id === "b-5")?.label).toMatch(
      /, из добавленных$/,
    );
  });
});

describe("a fence in a row", () => {
  test("hides the things the scene gives behind it, each under a piece of fence", () => {
    const scene = sceneOf({
      bars: {
        things: { duck: { picture: "duck" } },
        groups: [
          { id: "a", holder: "fence", items: { duck: 2 } },
          { id: "b", items: { duck: 3 } },
        ],
        rows: "aligned",
      },
    });
    const l = laid(scene, PANEL);
    expect(l.things.map((t) => t.standing.hidden)).toEqual([true, true, false, false, false]);
    expect(stamps(l.figures).filter((s) => s.figures === PICTURES.duck)).toHaveLength(3);
    expect(looks(l.figures).filter((look) => look === "h-fence-ask")).toHaveLength(3);
    expect(pickedFigures(l, "a-1", scene)).toEqual([]);
  });
});

describe("the thing chosen to move", () => {
  test("lies on a violet disc, its picture laid again over it", () => {
    const scene = namedRows("compare-groups-ducks-swim-across");
    const l = laid(scene, PANEL);
    const [disc, picture] = pickedFigures(l, "b-2", scene);
    const duck = thingIn(l, "b-2").picture;
    expect(disc).toEqual({
      el: "circle",
      look: "picked",
      cx: duck.x + 12,
      cy: duck.y + 12,
      r: 13,
    });
    expect(picture?.el === "stamp" && picture.box).toEqual(duck);
    expect(pickedFigures(l, null, scene)).toEqual([]);
    expect(pickedFigures(l, "c-1", scene)).toEqual([]);
  });
});

describe("every scene vector of the mode of rows", () => {
  const cases = rowVectors.flatMap(({ file, scene, states }) =>
    WIDTHS.flatMap((width) => states.map((state, i) => ({ file, scene, width, state, i }))),
  );

  test("is a scene of the mode of rows", { timeout: 60_000 }, () => {
    expect(rowVectors.length).toBeGreaterThanOrEqual(25);
    expect(rowVectors.every(({ scene }) => inRows(scene))).toBe(true);
  });

  test.each(cases)(
    "$file at $width, state $i: every part within the panel, none overlapping",
    ({ scene, width, state }) => {
      const l = laid(scene, width, state);
      const panel = { x: 0, y: 0, width, height: l.height };
      const parts = partsOf(l, scene, null, "en");
      expect(new Set(parts.map((p) => p.id)).size).toBe(parts.length);
      for (const p of parts) {
        expect(within(p.box, panel), `${p.id} ${JSON.stringify(p.box)}`).toBe(true);
        expect(p.label, p.id).not.toBe("");
      }
      const apart = (boxes: readonly Box[], what: string) => {
        boxes.forEach((a, i) => {
          for (const b of boxes.slice(i + 1)) expect(overlap(a, b), what).toBe(false);
        });
      };
      apart([...l.things.map((t) => t.box), ...l.left.map((p) => p.box)], "things and places left");
      apart(
        l.boxes.map((b) => b.box),
        "boxes",
      );
      // A box is round the things it packs, and round no other.
      for (const b of l.boxes) {
        const inside = l.things.filter((t) => within(t.box, b.box));
        expect(inside, `packed-${b.n}`).toHaveLength(b.count);
        expect(l.things.filter((t) => overlap(t.box, b.box))).toEqual(inside);
      }
      apart(
        l.targets.map((t) => t.box),
        "targets",
      );
      if (scene.by === "group") {
        apart(
          l.groups.flatMap((g) => [g.box, ...g.lines]),
          "rows",
        );
      }
      for (const t of l.things) {
        const row = groupIn(l, t.standing.group);
        const inRow = [row.box, ...row.lines].some((box) => within(t.box, box));
        expect(inRow, t.standing.part).toBe(true);
        // A thing's box is the link's place: 24 by 24 at least on a phone and on an iPad.
        expect(t.box.width >= TARGET && t.box.height >= TARGET, t.standing.part).toBe(true);
      }
      for (const t of l.targets) {
        expect(t.box.width >= TARGET && t.box.height >= TARGET, t.id).toBe(true);
        for (const g of l.groups) expect(overlap(t.box, g.box), t.id).toBe(false);
        expect(t.box.height).toBeGreaterThanOrEqual(SIZES[l.device].button.height);
      }
    },
  );
});

describe("the pairs", () => {
  test("draw a line from the foot of each upper thing to the head of the lower it joins, under the pictures", () => {
    const key = namedRows("bars-compare-key");
    const l = rowsLayout(
      key,
      PANEL,
      countsOf(key, {}),
      [],
      [
        ["guests-1", "cupcakes-1"],
        ["guests-3", "cupcakes-2"],
      ],
    );
    const lines = l.figures.filter((f) => f.el === "path" && f.look === "pair");
    expect(lines).toHaveLength(2);
    const at = (f: Figure) => (f.el === "path" ? f.d : "");
    const upper = thingIn(l, "guests-3").picture;
    const lower = thingIn(l, "cupcakes-2").picture;
    expect(at(lines[1] as Figure)).toBe(
      `M${upper.x + upper.width / 2} ${upper.y + upper.height} L${lower.x + lower.width / 2} ${lower.y}`,
    );
    expect(l.figures.indexOf(lines[0] as Figure)).toBeLessThan(
      l.figures.findIndex((f) => f.el === "stamp"),
    );
    expect(l.pairs).toEqual([
      ["guests-1", "cupcakes-1"],
      ["guests-3", "cupcakes-2"],
    ]);
    expect(laid(key, PANEL).figures.some((f) => f.el === "path" && f.look === "pair")).toBe(false);
  });

  test("say each thing a line joins as paired", () => {
    const key = namedRows("bars-compare-key");
    const l = rowsLayout(key, PANEL, countsOf(key, {}), [], [["guests-1", "cupcakes-1"]]);
    const label = (id: string) => partsOf(l, key, null, "en").find((p) => p.id === id)?.label;
    expect(label("guests-1")).toBe("rabbit, paired");
    expect(label("cupcakes-1")).toBe("cupcake, paired");
    expect(label("guests-2")).toBe("rabbit");
  });
});

describe("the rows by kind as parts", () => {
  test("are each kind's row, by the kind's ID, round its things, before the groups", () => {
    const scene = namedRows("compare-groups-green-and-red-apples");
    const l = laid(scene, PANEL);
    expect(l.rows.map((r) => r.id)).toEqual(["green-apple", "red-apple"]);
    const green = l.rows[0]?.box as Box;
    expect(within(thingIn(l, "a-1").box, green) && within(thingIn(l, "b-8").box, green)).toBe(true);
    const ids = partsOf(l, scene, null, "ru").map((p) => [p.id, p.label]);
    expect(ids.slice(0, 2)).toEqual([
      ["green-apple", expect.stringMatching(/^Ряд: /)],
      ["red-apple", expect.stringMatching(/^Ряд: /)],
    ]);
    expect(laid(namedRows("bars-compare-key"), PANEL).rows).toEqual([]);
  });
});

describe("packs of ten, boxes and copies", () => {
  const lemons = namedRows("bars-packs-lemons");
  const eggs = namedRows("bars-pack-eggs");

  test("lay a pack five places wide, its ten small in two rows, the packs before the ones", () => {
    for (const width of WIDTHS) {
      const l = laid(lemons, width);
      const g = ROW_SIZES[l.device];
      const pack = thingIn(l, "a-p1");
      const one = thingIn(l, "a-1");
      expect(pack.standing.ten).toBe(true);
      expect(pack.picture.height).toBe(Math.min(g.thing, pack.picture.height));
      // Two packs fill a phone's line of ten; on an iPad four lie in its line of twenty.
      const pitch = thingIn(l, "a-p2").picture.x - pack.picture.x;
      expect(pitch).toBe(5 * g.pitch);
      expect(pack.picture.width).toBe(4 * g.pitch + g.thing);
      const inside = stamps(l.figures).filter((f) => within(f.box, pack.picture));
      expect(inside).toHaveLength(10);
      expect(one.picture.y).toBeGreaterThanOrEqual(pack.picture.y);
    }
    // Five packs and eight ones lie as thirty-three places: four lines of a phone, two of an iPad.
    const phone = groupIn(laid(lemons, PANEL), "a");
    expect(phone.box.height).toBe(3 * ROW_SIZES.phone.row + ROW_SIZES.phone.thing + 8);
    const ipad = groupIn(laid(lemons, 640), "a");
    expect(ipad.box.height).toBe(ROW_SIZES.ipad.row + ROW_SIZES.ipad.thing + 8);
  });

  test("lay a pack chosen to move again under a violet veil of its box", () => {
    const move = namedRows("bars-packs-move");
    const l = laid(move, PANEL);
    const box = thingIn(l, "a-p1").picture;
    const figures = pickedFigures(l, "a-p1", move);
    expect(stamps(figures)).toHaveLength(10);
    expect(figures.at(-1)).toEqual({
      el: "rect",
      look: "picked",
      x: box.x,
      y: box.y,
      width: box.width,
      height: box.height,
      rx: 4,
    });
  });

  test("lay no tint of how a pack came and no ring of a place a pack left", () => {
    const move = namedRows("bars-packs-move");
    const l = laid(move, PANEL, { counts: { a: { lemon: 24 }, b: { lemon: 22 } } });
    expect(cameIn(l)).toEqual({});
    expect(l.left).toEqual([]);
    expect(thingIn(l, "b-p2").standing.ten).toBe(true);
  });

  test("say a pack as a pack of ten, in both languages", () => {
    const l = laid(lemons, PANEL);
    const label = (lang: "en" | "ru") =>
      partsOf(l, lemons, null, lang).find((p) => p.id === "a-p1")?.label;
    expect(label("en")).toBe("lemon, pack of ten");
    expect(label("ru")).toMatch(/, десяток$/);
  });

  test("draw a box round each line packed, in place, the things so far at its end", () => {
    for (const width of WIDTHS) {
      const plain = laid(eggs, width);
      for (const packed of [0, 1, 4]) {
        const l = laid(eggs, width, { packed });
        expect(l.boxes.map((b) => b.count)).toEqual([6, 6, 6, 4].slice(0, packed));
        expect(texts(l.figures, "tally")).toEqual(["6", "12", "18", "22"].slice(0, packed));
        // Nothing moves, whatever is packed.
        expect(l.height).toBe(plain.height);
        expect(l.things).toEqual(plain.things);
        expect(l.targets).toEqual(plain.targets);
        const parts = partsOf(l, eggs, null, "en").map((p) => p.id);
        expect(parts.filter((id) => id.startsWith("packed-"))).toHaveLength(packed);
      }
    }
    // The last box keeps the size of the others, its two empty places faint rings within it.
    const l = laid(eggs, PANEL, { packed: 4 });
    expect(new Set(l.boxes.map((b) => b.box.width)).size).toBe(1);
    expect(looks(l.figures).filter((look) => look === "place-left")).toHaveLength(2);
    const said = (id: string, lang: "en" | "ru") => {
      const part = partsOf(l, eggs, null, lang).find((p) => p.id === id);
      return [part?.label, part?.look];
    };
    expect(said("packed-4", "en")).toEqual(["box 4, egg, 4", "counted 22"]);
    expect(said("pack", "ru")[0]).toMatch(/^уложить в коробку по 6: /);
    expect(said("undo", "en")[0]).toBe("undo");
    expect(said("undo", "ru")[0]).toBe("отменить");
  });

  test("lay the options beside the buttons that pack, their places kept by what a step hides", () => {
    const key = namedRows("equal-groups-2-key");
    const all = ["option-3", "option-4", "option-5", "option-22"];
    for (const width of WIDTHS) {
      const l = laid(key, width);
      const laidOut = controls(l);
      const tops = new Set(laidOut.map((t) => t.box.y));
      expect(laidOut.map((t) => t.id)).toEqual(["pack", "undo", ...all]);
      expect(tops.size).toBe(1);
      const [first, last] = [laidOut[0]?.box, laidOut.at(-1)?.box];
      const right = (last?.x ?? 0) + (last?.width ?? 0);
      expect((first?.x ?? 0) + right).toBeCloseTo(width, 6);
      const without = (hidden: readonly string[]) =>
        rowsLayout(key, width, countsOf(key, {}), [], [], hidden);
      const buttons = without(all);
      expect(controls(buttons)).toEqual(laidOut.slice(0, 2));
      expect(buttons.height).toBe(l.height);
      const options = without(["pack"]);
      expect(controls(options)).toEqual(laidOut.slice(2));
      expect(options.height).toBe(l.height);
      // With neither shown the line takes no room, and no thing moves.
      const bare = without(["pack", ...all]);
      expect(controls(bare)).toEqual([]);
      expect(bare.height).toBeLessThan(l.height);
      expect(bare.things).toEqual(l.things);
    }
  });

  test("lay the options under the buttons where they take more than one line beside them", () => {
    const long = ["thirty", "forty", "fifty", "sixty"].map((label) => ({ id: label, label }));
    const scene = sceneOf({
      bars: {
        things: { egg: { picture: "egg" } },
        groups: [{ id: "a", items: { egg: 12 } }],
        rows: "aligned",
        options: long,
      },
      operations: { pack: { thing: "egg", size: 6 } },
    });
    const l = laid(scene, PANEL);
    const [pack, undo, first] = controls(l).map((t) => t.box);
    expect(pack?.y).toBe(undo?.y);
    expect(first?.y).toBeGreaterThan((pack?.y ?? 0) + (pack?.height ?? 0));
    const bare = rowsLayout(scene, PANEL, countsOf(scene, {}), [], [], ["pack"]);
    // The buttons hidden, the options stay where they were.
    expect(bare.options.map((o) => o.box)).toEqual(l.options.map((o) => o.box));
    expect(bare.height).toBe(l.height);
  });

  test("lay a row in lines of its own on a phone and on an iPad alike", () => {
    const riddle = namedRows("equal-groups-2-riddle");
    for (const width of WIDTHS) {
      const l = laid(riddle, width);
      const line = (k: number) =>
        l.things.filter((t) => t.box.y === thingIn(l, `peaches-${k}`).box.y).length;
      expect([1, 6, 11, 16, 21].map(line)).toEqual([5, 5, 5, 5, 1]);
      expect(looks(l.figures)).not.toContain("tally");
    }
    // Two classes in lines of ten: the rows apart by more than their lines are.
    const l = laid(namedRows("equal-groups-lake-boats"), PANEL);
    const top = (id: string) => thingIn(l, id).box.y;
    expect(top("b-1") - top("a-11")).toBeGreaterThan(top("a-11") - top("a-1"));
  });

  test("lay a plate dealt onto as wide as the row it takes, and moves no thing as it fills", () => {
    const fork = namedRows("equal-groups-2-fork");
    for (const width of WIDTHS) {
      const dealt = laid(fork, width, { dealt: 8 });
      const plates = dealt.figures.filter((f) => f.el === "rect" && f.look === "h-plate");
      expect(plates).toHaveLength(3);
      for (const [i, id] of ["a", "b", "c"].entries()) {
        const plate = plates[i] as Box;
        for (const t of dealt.things.filter((one) => one.standing.group === id)) {
          expect(within(t.box, plate), t.standing.part).toBe(true);
        }
      }
      // Everything on the plates was dealt there: no tint lies over them.
      expect(looks(dealt.figures)).not.toContain("came added");
      const empty = laid(fork, width);
      expect(empty.figures.filter((f) => f.el === "rect" && f.look === "h-plate")).toEqual(plates);
      expect(empty.targets).toEqual(dealt.targets);
      expect(empty.height).toBe(dealt.height);
    }
  });

  test("lay a plate dealt onto under all its things in spread rows, and by lines in bands", () => {
    const dealing = (rows: string, to: readonly string[]) =>
      sceneOf({
        bars: {
          things: { cherry: { picture: "cherry" } },
          groups: [
            { id: "from", items: { cherry: 24 } },
            ...to.map((id) => ({ id, holder: "plate", items: {} })),
          ],
          rows,
        },
        operations: { deal: { to } },
      });
    for (const [rows, to, lines] of [
      ["spread", ["a", "b", "c"], 1],
      ["bands", ["a", "b"], 2],
    ] as const) {
      const scene = dealing(rows, to);
      const l = laid(scene, PANEL, { dealt: 24 / to.length });
      const plates = l.figures.filter((f) => f.el === "rect" && f.look === "h-plate") as Box[];
      expect(plates).toHaveLength(to.length * lines);
      for (const t of l.things) {
        const under = plates.filter((plate) => overlap(plate, t.box));
        expect(under, t.standing.part).toHaveLength(1);
        expect(within(t.box, under[0] as Box), t.standing.part).toBe(true);
      }
      plates.forEach((a, i) => {
        for (const b of plates.slice(i + 1)) expect(overlap(a, b)).toBe(false);
      });
    }
  });

  test("lay the buttons of deal and pack under the rows, a finger's target each", () => {
    const pears = namedRows("bars-deal-pears");
    for (const [scene, id, sign] of [
      [pears, "deal", "÷"],
      [eggs, "pack", "+"],
    ] as const) {
      const l = laid(scene, PANEL);
      const button = l.targets.find((t) => t.id === id);
      expect(button?.box.width).toBeGreaterThanOrEqual(TARGET);
      expect(button?.box.height).toBeGreaterThanOrEqual(TARGET);
      // The button that takes a box back lies beside pack's, an arrow alone.
      expect(looks(l.figures).filter((look) => look === "button-undo")).toHaveLength(
        id === "pack" ? 1 : 0,
      );
      expect(texts(l.figures, "button-face")).toEqual([sign]);
      const lowest = Math.max(...l.groups.map((g) => g.box.y + g.box.height));
      expect(button?.box.y).toBeGreaterThan(lowest);
    }
    expect(looks(laid(eggs, PANEL).figures)).toContain("pack-icon button-icon");
    expect(partsOf(laid(pears, PANEL), pears, null, "en").find((p) => p.id === "deal")?.label).toBe(
      "deal out, one each: pear",
    );
  });

  test("write how many a group stands for under its things, by its holder's noun", () => {
    const plates = namedRows("bars-copies-plates");
    const box = namedRows("equal-groups-pencil-boxes-five");
    for (const width of WIDTHS) {
      const l = laid(plates, width);
      expect(looks(l.figures)).not.toContain("group-label");
      expect(copiesFigures(l, "en")).toMatchObject([{ text: "5 plates" }]);
      expect(copiesFigures(l, "ru")).toMatchObject([{ text: "5 тарелок" }]);
      // The words lie in their row's box, clear of its things and of the next row.
      const [a, b] = [groupIn(l, "a"), groupIn(l, "b")];
      const { y = 0, size = 0 } = a.copies ?? {};
      expect(size).toBeGreaterThanOrEqual(13);
      const things = l.things.filter((t) => t.standing.group === "a").map((t) => t.picture);
      expect(y - size / 2).toBeGreaterThanOrEqual(Math.max(...things.map((p) => p.y + p.height)));
      expect(y + size / 2).toBeLessThanOrEqual(a.box.y + a.box.height);
      expect(a.box.y + a.box.height).toBeLessThanOrEqual(b.box.y);
      expect(b.copies).toBeNull();
      const one = laid(box, width);
      expect(copiesFigures(one, "ru")).toMatchObject([{ text: "5 коробок" }]);
      const own = groupIn(one, "box").box;
      expect(own.y + own.height).toBeLessThanOrEqual(one.height);
    }
  });

  test("keep the words of its copies within the panel, and count groups where none is held", () => {
    const json = jsonIn(folder, "bars-copies-plates") as { bars: { groups: object[] } };
    const [, plate] = json.bars.groups;
    const at = (group: object) =>
      laid(
        sceneOf({ ...json, bars: { ...json.bars, groups: [group, plate] }, goal: undefined }),
        PANEL,
      );
    const one = at({ id: "a", label: "A", items: { cake: 1 }, copies: 10 });
    expect(texts(one.figures, "group-label")).toEqual(["A"]);
    const [words] = copiesFigures(one, "ru") as unknown as [
      { text: string; x: number; size: number },
    ];
    expect(words.text).toBe("10 групп");
    expect(words.x - (reckon(words.text) * words.size) / 2).toBeGreaterThanOrEqual(0);
    expect(copiesSaid(3, "tree", "ru")).toBe("3 дерева");
    expect(copiesSaid(3, "box", "en")).toBe("3 boxes");
  });

  test("say how many a group stands for with its name", () => {
    const plates = namedRows("bars-copies-plates");
    const l = laid(plates, PANEL);
    const label = (lang: "en" | "ru") =>
      partsOf(l, plates, null, lang).find((p) => p.id === "a")?.label;
    expect(label("en")).toBe("Plate, 5 plates in all");
    expect(label("ru")).toBe("Тарелка, всего 5 тарелок");
    expect(partsOf(l, plates, null, "en").find((p) => p.id === "b")?.label).toBe("Plate");
  });
});

describe("rows that are ages", () => {
  const gap = namedRows("bars-ages-gap");
  const gran = namedRows("bars-ages-gran");

  test("tint each candle a year puts in every row, and ring the places of those gone back", () => {
    const on = laid(gap, PANEL, { years: 4 });
    expect(cameIn(on)).toEqual({
      ...Object.fromEntries([12, 13, 14, 15].map((n) => [`mia-${n}`, "added"])),
      ...Object.fromEntries([6, 7, 8, 9].map((n) => [`tom-${n}`, "added"])),
    });
    const back = laid(gap, PANEL, { years: -2 });
    expect(cameIn(back)).toEqual({});
    expect(back.left).toHaveLength(4);
    expect(back.things).toHaveLength(12);
  });

  test("keep the buttons in their place while an age in packs takes more lines and fewer", () => {
    const old = sceneOf({
      bars: {
        things: { ten: { picture: "candle", packs: true } },
        groups: [{ id: "gran", items: { ten: 52 } }],
        rows: "aligned",
      },
      operations: { year: { most: 10 } },
    });
    for (const width of WIDTHS) {
      const now = laid(old, width).targets.map((t) => t.box);
      for (const years of [-12, 4, 7, 8, 10]) {
        expect(laid(old, width, { years }).targets.map((t) => t.box)).toEqual(now);
      }
    }
  });

  test("lay the buttons apart round the time, at one place whatever the years within the room", () => {
    for (const width of WIDTHS) {
      const now = laid(gap, width);
      const on = laid(gap, width, { years: 4 });
      const boxes = (l: Layout) => l.targets.map((t) => [t.id, t.box]);
      expect(boxes(on)).toEqual(boxes(now));
      expect(now.time?.years).toBe(0);
      expect(on.time).toEqual({ ...now.time, years: 4 });
      expect(laid(gap, width, { years: -3 }).time?.years).toBe(-3);
      const [back, year] = ["year-back", "year"].map((id) => now.targets.find((t) => t.id === id));
      const [from, to] = [(back?.box.x ?? 0) + (back?.box.width ?? 0), year?.box.x ?? 0];
      expect(now.time?.x).toBeCloseTo((from + to) / 2);
      // The longest time in either language, 50 years ago, fits between the buttons.
      const size = now.time?.size ?? 0;
      for (const lang of ["en", "ru"] as const) {
        for (let years = -50; years <= 50; years++) {
          expect(reckon(timeSaid(years, lang)) * size).toBeLessThanOrEqual(to - from);
        }
      }
      for (const t of [back, year]) {
        expect(t?.box.width).toBeGreaterThanOrEqual(TARGET);
        expect(t?.box.height).toBeGreaterThanOrEqual(TARGET);
      }
      expect(texts(now.figures, "button-face")).toEqual(["−1", "+1"]);
    }
    expect(laid(namedRows("bars-compare-key"), PANEL).time).toBeNull();
  });

  test("keep the time where a step hides the buttons, on a low line with no option under it", () => {
    const fork = namedRows("ages-2-fork");
    const key = namedRows("ages-2-key-years");
    const without = (scene: Scene, width: number, hidden: readonly string[], years: number) =>
      rowsLayout(scene, width, countsOf(scene, { years }), [], [], hidden);
    for (const width of WIDTHS) {
      const full = without(fork, width, [], 3);
      const low = without(fork, width, ["year"], 3);
      expect(controls(low)).toEqual([]);
      expect(low.targets).toEqual([]);
      expect(looks(low.figures)).not.toContain("button");
      expect(low.things).toEqual(full.things);
      expect(low.height).toBeLessThan(full.height);
      const { years, y, size } = low.time ?? { years: 0, y: 0, size: 0 };
      expect(years).toBe(3);
      // Under the rows and within the panel, and at one place as the years pass.
      expect(y - size / 2).toBeGreaterThan(
        Math.max(...low.groups.map((g) => g.box.y + g.box.height)),
      );
      expect(y + size / 2).toBeLessThan(low.height);
      expect(without(fork, width, ["year"], 0).time).toEqual({ ...low.time, years: 0 });
      // An option shown under the line keeps its place, and the line its height.
      const shown = without(key, width, ["year"], 4);
      const whole = without(key, width, [], 4);
      expect(controls(shown)).toEqual(controls(whole).slice(2));
      expect([shown.height, shown.time]).toEqual([whole.height, whole.time]);
    }
  });

  test("lay an old age in packs of ten, the tenth of its ones a pack more", () => {
    const parts = (years: number) =>
      laid(gran, PANEL, { years })
        .things.filter((t) => t.standing.group === "gran")
        .map((t) => t.standing.part);
    expect(parts(8)).toHaveLength(6 + 9);
    expect(parts(9)).toEqual([1, 2, 3, 4, 5, 6, 7].map((n) => `gran-p${n}`));
  });
});

describe("rows of the new limits", () => {
  test("lay six groups of 24 things within the panel, each row in lines", () => {
    const scene = sceneOf({
      bars: {
        things: { duck: { picture: "duck" } },
        groups: ["a", "b", "c", "d"].map((id) => ({ id, items: { duck: 24 } })),
        rows: "aligned",
      },
    });
    for (const width of WIDTHS) {
      const l = laid(scene, width);
      const lines = l.device === "phone" ? 3 : 2;
      expect(groupIn(l, "a").box.height).toBe(
        (lines - 1) * ROW_SIZES[l.device].row + ROW_SIZES[l.device].thing + 8,
      );
      for (const t of l.things) expect(t.box.x + t.box.width).toBeLessThanOrEqual(width);
    }
  });
});

describe("rows in bands", () => {
  const key = namedRows("compare-groups-2-key");
  const give = namedRows("compare-groups-2-give");
  const fork = namedRows("compare-groups-2-fork");

  test("lay ten things a line, every row's first line, then the lines past ten under a hairline", () => {
    for (const width of [PANEL, 640]) {
      const l = laid(key, width);
      const y = (part: string) => thingIn(l, part).picture.y;
      const x = (part: string) => thingIn(l, part).picture.x;
      expect(y("ann-10")).toBe(y("ann-1"));
      expect(y("ben-1")).toBeGreaterThan(y("ann-10"));
      expect(y("ann-11")).toBeGreaterThan(y("ben-1"));
      expect([x("ben-6"), x("ann-11")]).toEqual([x("ann-6"), x("ann-1")]);
      expect(looks(l.figures).filter((look) => look === "band")).toHaveLength(1);
      expect(texts(l.figures, "group-label")).toEqual(["Ann", "Ben"]);
      expect(texts(l.figures, "group-label again")).toEqual(["Ann"]);
      // A row's part is its first line, its other lines boxes a tap lands in.
      expect(groupIn(l, "ann").box.y).toBeLessThan(y("ann-1"));
      expect(groupIn(l, "ann").lines).toHaveLength(1);
      expect(groupIn(l, "ben").lines).toEqual([]);
    }
  });

  test("lay the steps that pair and that give alike, the place a shell left keeping its part and box", () => {
    const before = laid(key, PANEL);
    const l = laid(give, PANEL, { counts: { ann: { shell: 13 }, ben: { shell: 7 } } });
    expect(l.left).toEqual([
      { part: "ann-14", group: "ann", box: thingIn(before, "ann-14").picture },
    ]);
    const parts = partsOf(l, give, null, "en");
    expect(parts.find((p) => p.id === "ann-14")).toMatchObject({
      label: "empty place",
      box: thingIn(before, "ann-14").box,
    });
    expect(parts.map((p) => p.id).indexOf("ben-1")).toBe(
      parts.map((p) => p.id).indexOf("ann-14") + 1,
    );
    expect(partsOf(l, give, null, "ru").find((p) => p.id === "ann-14")?.label).toBe("пустое место");
    expect(l.options.map((o) => o.box)).toEqual(before.options.map((o) => o.box));
  });

  test("lay packs of ten over packs and ones over ones, whatever the packs moved", () => {
    const at = (raj: number, eva: number) =>
      laid(fork, PANEL, { counts: { raj: { crayon: raj }, eva: { crayon: eva } } });
    const l = at(36, 16);
    expect(thingIn(l, "raj-p1").picture.width).toBe(50);
    expect(thingIn(l, "raj-p2").picture.x - thingIn(l, "raj-p1").picture.x).toBe(52);
    expect(thingIn(l, "eva-1").picture.x).toBe(thingIn(l, "raj-1").picture.x);
    for (const [raj, eva] of [
      [26, 26],
      [16, 36],
      [46, 6],
    ] as const) {
      const next = at(raj, eva);
      expect(next.height).toBe(l.height);
      for (const part of ["raj-1", "eva-6"]) {
        expect(thingIn(next, part).box).toEqual(thingIn(l, part).box);
      }
    }
    // Six packs go on in a second line, the ones of every row under it.
    const six = laid(namedRows("compare-groups-lemon-box-given"), PANEL, {
      counts: { lila: { lemon: 18 }, jonas: { lemon: 63 } },
    });
    expect(thingIn(six, "jonas-p6").picture.x).toBe(thingIn(six, "jonas-p1").picture.x);
    expect(thingIn(six, "lila-1").picture.y).toBeGreaterThan(thingIn(six, "jonas-p6").picture.y);
  });
});
