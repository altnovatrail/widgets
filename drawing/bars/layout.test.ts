// Where the panel of bars lays a scene of the mode of parts: the lesson's key at the brief's sizes on
// a phone's panel and at the test host's width; the key and its notebook at one place, a duck too
// many in the room kept past the bar's end; a bar of 15 to 20 in two lines of ten and the gap at
// the wrap, and lower lines past four; the fence closed, open and over heads; the buttons and their
// room; a group past its room; and, on every scene vector of the mode at every width and state,
// every part within the panel, no two groups, things, cells, gaps or targets overlapping, and
// every target a finger's.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { PICTURES } from "../../drawing/line/pictures.ts";
import { countsOf } from "../../kinds/bars/counts.ts";
import type { Scene, State } from "../../kinds/bars/kind.ts";
import type { Box } from "../frame.ts";
import { jsonIn } from "../vectors.fixture.ts";
import {
  barGrid,
  type Figure,
  HEADS_FENCE,
  inParts,
  type Layout,
  layout,
  oneMore,
  SIZES,
  STRIP_APART,
  type Stamp,
  TARGET,
} from "./layout.ts";
import { HEAD_FIGURES, PART_FIGURES } from "./parts.ts";
import { partsOf, shownFigures } from "./shown.ts";
import {
  folder,
  named,
  overlap,
  PANEL,
  sceneOf,
  vectors,
  WIDTHS,
  within,
} from "./vectors.fixture.ts";

const laid = (scene: Scene, width: number, state: unknown = {}): Layout =>
  layout(scene, width, countsOf(scene, state));

const groupIn = (l: Layout, id: string) => {
  const g = l.groups.find((one) => one.group.id === id);
  if (g === undefined) throw new Error(`no group ${id}`);
  return g;
};

const cellIn = (l: Layout, n: number) => {
  const c = l.bar?.cells.find((one) => one.n === n);
  if (c === undefined) throw new Error(`no cell ${n}`);
  return c;
};

const stamps = (l: Layout): Stamp[] => l.figures.filter((f): f is Stamp => f.el === "stamp");
const looks = (figures: readonly Figure[]): string[] =>
  figures.flatMap((f) => (f.el === "stamp" ? [] : [f.look]));
const inside = (b: Box, outer: Box) => within(b, outer);

/** The notebook's state with so many ducks behind the fence. */
const ducks = (count: number) => ({ counts: { yard: { dog: 1 }, fence: { duck: count } } });

describe("the key of the lesson", () => {
  const key = named("bars-lesson-key");

  test("is laid on a phone's panel at the brief's sizes", () => {
    const l = laid(key, PANEL);
    expect(l.device).toBe("phone");
    // The yard's one dog and the fence's room for eight ducks side by side, nine at a pitch of 32.
    expect(groupIn(l, "yard").box).toEqual({ x: 2, y: 8, width: 32, height: 54 });
    expect(groupIn(l, "fence").box).toEqual({ x: 40, y: 8, width: 256, height: 54 });
    const dog = l.things[0];
    expect(dog?.picture).toEqual({ x: 2, y: 12, width: 32, height: 32 });
    // The dog's strip of four cells 12 high under its picture, 7 wide so that two dogs' strips
    // side by side stay apart at the pitch of 32; a duck's two cells the brief's 8.
    expect(dog?.strip).toEqual(
      [0, 1, 2, 3].map((k) => ({ x: 4 + 7 * k, y: 46, width: 7, height: 12 })),
    );
    const duck = laid(named("bars-lesson-notebook"), PANEL, ducks(1)).things[1];
    expect(duck?.strip.map((c) => c.width)).toEqual([8, 8]);
    // The bar of 10 in one line at a pitch of 21, each cell 19 by 24.
    const bar = l.bar;
    expect(bar?.cells.map((c) => c.box.x)).toEqual(
      Array.from({ length: 10 }, (_, i) => 3 + 21 * i),
    );
    expect(cellIn(l, 1).box).toEqual({ x: 3, y: 121, width: 19, height: 24 });
    expect(bar?.box).toEqual({ x: 3, y: 121, width: 208, height: 24 });
    // A gap's frame 12 wide, centred between its cells, over their edges by 5.
    const four = bar?.gaps.find((g) => g.from === 4);
    expect(four?.box).toEqual({ x: 66 + 19 + 1 - 6, y: 121, width: 12, height: 24 });
    expect(bar?.gaps.map((g) => g.from)).toEqual(Array.from({ length: 9 }, (_, i) => i + 1));
    // The options 3, 5 and 6 as pills of 44 by 36, under the bar; the panel 224 high, as the
    // brief has it, so that the sheet keeps it under the statement.
    expect(l.options.map((o) => [o.option.id, o.box.width >= 44, o.box.height])).toEqual([
      ["3", true, 36],
      ["5", true, 36],
      ["6", true, 36],
    ]);
    expect(Math.round(l.height)).toBe(224);
  });

  test("is laid on an iPad at the test host's width, the things 40 and the bar at a pitch of 30", () => {
    const l = laid(key, 640);
    expect(l.device).toBe("ipad");
    expect(l.things[0]?.picture.width).toBe(SIZES.ipad.thing);
    expect(groupIn(l, "fence").box.width).toBe(8 * SIZES.ipad.pitch + 2 * SIZES.ipad.pad.x);
    expect(cellIn(l, 2).box.x - cellIn(l, 1).box.x).toBe(30);
    expect(cellIn(l, 1).box.height).toBe(32);
    expect(l.options.every((o) => o.box.height === 44)).toBe(true);
  });

  test("hides what is behind the fence under its planks and its '?', the fence closed", () => {
    const l = laid(key, PANEL);
    const fence = groupIn(l, "fence").box;
    expect(looks(l.figures)).toContain("h-fence-ask");
    // No thing is drawn on the fence's box: it hides the ducks the statement asks for.
    expect(stamps(l).filter((s) => overlap(s.box, fence))).toEqual([]);
  });

  test("keeps the room of the fence's button that step 4 taps, drawn there alone", () => {
    const notebook = named("bars-lesson-notebook");
    const k = laid(key, PANEL);
    // Up to the five ducks the button puts: the three of the answer and two too many.
    for (const count of [0, 1, 3, 5]) {
      const l = laid(notebook, PANEL, ducks(count));
      expect(l.groups.map((g) => g.box)).toEqual(k.groups.map((g) => g.box));
      expect(l.bar?.cells.slice(0, 10).map((c) => c.box)).toEqual(k.bar?.cells.map((c) => c.box));
      expect(l.bar?.gaps).toEqual(k.bar?.gaps);
      expect(l.options.map((o) => o.box)).toEqual(k.options.map((o) => o.box));
      expect(l.height).toBe(k.height);
    }
    expect(k.groups.flatMap((g) => g.buttons)).toEqual([]);
    const button = groupIn(laid(notebook, PANEL), "fence").buttons;
    expect(button.map((b) => [b.id, b.box])).toEqual([
      ["add-fence-duck", { x: 146, y: 68, width: 44, height: 36 }],
    ]);
  });
});

describe("the notebook's drawing", () => {
  const notebook = named("bars-lesson-notebook");

  test("opens the fence: its planks behind the ducks, no '?', each duck drawn", () => {
    const l = laid(notebook, PANEL, ducks(5));
    expect(looks(l.figures)).not.toContain("h-fence-ask");
    expect(looks(l.figures)).toContain("h-fence");
    const duck = PICTURES.duck;
    // Five ducks behind the fence, and the one on its button.
    expect(stamps(l).filter((s) => s.figures === duck)).toHaveLength(6);
    // The button's face: its "+" and the duck it adds.
    const button = groupIn(l, "fence").buttons[0];
    expect(stamps(l).some((s) => s.figures === duck && inside(s.box, button?.box as Box))).toBe(
      true,
    );
  });

  test("lays the ducks too many past the bar's end, dashed, on its line up to the button's most", () => {
    const l = laid(notebook, PANEL, ducks(5));
    expect(l.bar?.cells.map((c) => c.over)).toEqual([
      ...Array.from({ length: 10 }, () => false),
      ...Array.from({ length: 4 }, () => true),
    ]);
    // On the bar's line, past its tenth cell: the line of 14 a phone keeps.
    expect(cellIn(l, 14).box.y).toBe(cellIn(l, 1).box.y);
    expect(cellIn(l, 11).box.x).toBe(cellIn(l, 10).box.x + 21);
    expect(looks(l.figures).filter((look) => look === "cell over")).toHaveLength(4);
    // No gap past the bar's end, and the part of the whole its own cells alone.
    expect(l.bar?.gaps.at(-1)?.from).toBe(9);
    expect(l.bar?.box).toEqual(laid(notebook, PANEL).bar?.box);
  });

  test("moves what lies under a group grown past its room", () => {
    // The notebook with no most to its button, so that a fence may take nine ducks.
    const json = jsonIn(folder, "bars-lesson-notebook");
    const free = sceneOf({ ...json, operations: { add: [{ to: "fence", thing: "duck" }] } });
    const at = laid(free, PANEL, ducks(5));
    const past = laid(free, PANEL, ducks(9));
    // Nine ducks and the dog are ten things: the fence goes to a line of its own.
    expect(groupIn(past, "fence").box.y).toBeGreaterThan(groupIn(at, "fence").box.y);
    expect(cellIn(past, 1).box.y).toBeGreaterThan(cellIn(at, 1).box.y);
  });
});

describe("the bar", () => {
  test("lies on a phone at 21 up to 14 cells and in lines of ten at 28 past them, at 30 on an iPad", () => {
    expect(barGrid(14, "phone")).toEqual({ perLine: 14, pitch: 21 });
    expect(barGrid(15, "phone")).toEqual({ perLine: 10, pitch: 28 });
    expect(barGrid(20, "phone")).toEqual({ perLine: 10, pitch: 28 });
    expect(barGrid(20, "ipad")).toEqual({ perLine: 20, pitch: 30 });
  });

  test("of 16 on a phone is two lines of ten, the gap at the wrap framed past the line's end", () => {
    const fork = named("bars-lesson-fork");
    const l = laid(fork, PANEL);
    expect(cellIn(l, 2).box.x - cellIn(l, 1).box.x).toBe(28);
    expect(cellIn(l, 1).box.width).toBe(26);
    expect(cellIn(l, 11).box.x).toBe(cellIn(l, 1).box.x);
    expect(cellIn(l, 11).box.y).toBeGreaterThan(cellIn(l, 10).box.y);
    const wrap = l.bar?.gaps.find((g) => g.from === 10)?.box as Box;
    const ten = cellIn(l, 10).box;
    expect(wrap).toEqual({ x: ten.x + ten.width + 1 - 6, y: ten.y, width: 12, height: 24 });
    expect(wrap.x + wrap.width).toBeLessThanOrEqual(PANEL);
    // The fork's three cats run to 18, past the end on the second line.
    const three = laid(fork, PANEL, { counts: { fence: { cat: 3, hen: 3 } } });
    expect(cellIn(three, 18).over).toBe(true);
    expect(cellIn(three, 18).box.y).toBe(cellIn(three, 11).box.y);
    expect(three.height).toBe(l.height);
  });

  test("lies in lower lines on a phone past four, the numbers and the counts in steps clear of the next line", () => {
    const barred = (whole: number, width: number) =>
      laid(
        sceneOf({
          bars: {
            things: { hen: { picture: "hen", parts: 2, part: "leg" } },
            groups: [{ id: "yard", items: { hen: 1 } }],
            whole,
            fill: true,
          },
        }),
        width,
      );
    const lineOf = (l: Layout) =>
      Math.round((cellIn(l, 21).box.y - cellIn(l, 1).box.y) * (l.device === "phone" ? 5 : 10));
    const { step } = SIZES.phone.bar;
    for (const [whole, cell, line] of [
      [40, 24, 528],
      [41, 16, 408],
      [100, 16, 408],
    ] as const) {
      const l = barred(whole, PANEL);
      expect(cellIn(l, 1).box.height, String(whole)).toBe(cell);
      expect(lineOf(l), String(whole)).toBe(line);
      expect(l.bar?.gaps[0]?.box.height).toBe(cell);
      expect(cellIn(l, 1).step.y + step / 2).toBeLessThan(cellIn(l, 11).box.y);
    }
    // The room kept past the end makes a fifth line of a whole of 38, before anything joins.
    const joined = named("legs-and-ears-ladybirds-under-a-leaf");
    expect(oneMore(joined)).toBe(6);
    expect(cellIn(laid(joined, PANEL), 1).box.height).toBe(16);
    // On an iPad every bar keeps its height.
    const [short, long] = [barred(40, 640), barred(100, 640)];
    expect(cellIn(long, 1).box.height).toBe(SIZES.ipad.bar.cell);
    expect(lineOf(long)).toBe(lineOf(short));
  });

  test("keeps past its end the room of one thing more of what is added or grown, none where nothing is", () => {
    expect(oneMore(named("bars-lesson-notebook"))).toBe(2);
    expect(oneMore(named("bars-lesson-key"))).toBe(2);
    expect(oneMore(named("bars-lesson-fork"))).toBe(2);
    expect(oneMore(named("legs-and-ears-cows-behind-fence"))).toBe(4);
    expect(oneMore(named("legs-and-ears-cows-in-field"))).toBe(0);
    // The riddle's bar of 12 and a hen's two socks past it in one line on a phone, and the
    // key's 10 and a duck's two alike, no line under either kept empty.
    const riddle = laid(named("bars-lesson-riddle"), PANEL);
    const key = laid(named("bars-lesson-key"), PANEL);
    const under = (l: Layout) => (l.options[0]?.box.y ?? 0) - (l.bar?.box.y ?? 0);
    expect(under(key)).toBe(under(riddle));
  });

  test("of 16 on an iPad is one line", () => {
    const l = laid(named("bars-lesson-fork"), 640);
    expect(cellIn(l, 16).box.y).toBe(cellIn(l, 1).box.y);
  });

  test("is laid closer on a panel narrower than the brief's, within it", () => {
    const l = laid(named("bars-lesson-key"), 240);
    const pitch = cellIn(l, 2).box.x - cellIn(l, 1).box.x;
    expect(pitch).toBeLessThan(21);
    expect(cellIn(l, 10).box.x + cellIn(l, 10).box.width).toBeLessThanOrEqual(240);
  });
});

describe("heads over a fence", () => {
  const fork = named("bars-lesson-fork");

  test("show a head alike for each kind, the fence's planks over their lower part, strips seen", () => {
    const l = laid(fork, PANEL, { counts: { fence: { cat: 2, hen: 4 } } });
    const heads = stamps(l).filter((s) => s.figures === HEAD_FIGURES);
    expect(heads).toHaveLength(6);
    expect(looks(l.figures)).not.toContain("h-fence-ask");
    // Two heads grown, four plain: their strips four and two cells, each a sock.
    expect(l.things.map((t) => t.strip.length)).toEqual([4, 4, 2, 2, 2, 2]);
    // Sixteen socks in the strips, and the one on the button.
    expect(stamps(l).filter((s) => s.figures === PART_FIGURES.leg)).toHaveLength(17);
    const plank = l.figures.find((f) => f.el === "path" && f.look === "h-fence");
    const head = l.things[0]?.picture as Box;
    expect(plank?.el === "path" && plank.d.includes(`${head.y + HEADS_FENCE * head.height}`)).toBe(
      true,
    );
  });

  test("grow by the button «+2» with a leg's figure under the fence", () => {
    const l = laid(fork, PANEL);
    const [button] = groupIn(l, "fence").buttons;
    expect(button?.id).toBe("grow-fence");
    expect(button?.move).toEqual({ grow: { in: "fence", more: 2, part: "leg" } });
    expect(
      l.figures.some((f) => f.el === "text" && f.look === "button-face" && f.text === "+2"),
    ).toBe(true);
    expect(
      stamps(l).some((s) => s.figures === PART_FIGURES.leg && inside(s.box, button?.box as Box)),
    ).toBe(true);
  });

  test("keep the room of the button a step hides, so the key's cells and gaps stand where the notebook lays them", () => {
    const [key, notebook] = [named("legs-and-ears-2-key"), named("legs-and-ears-2-notebook")];
    for (const width of WIDTHS) {
      const at = (scene: Scene, state: State, hidden: readonly string[] = []) =>
        layout(scene, width, countsOf(scene, state), [], hidden);
      const marked = at(key, {}, [
        "grow-fence",
        ...["4", "6", "8", "14"].map((n) => `option-${n}`),
      ]);
      const counted = at(notebook, { counts: { fence: { rabbit: 4, hen: 6 } } });
      expect(groupIn(marked, "fence").buttons).toEqual([]);
      expect(groupIn(counted, "fence").buttons).toHaveLength(1);
      expect(marked.options).toEqual([]);
      for (const l of [marked, counted]) {
        expect(l.bar?.cells.slice(0, 28).map((c) => c.box)).toEqual(
          at(notebook, {}).bar?.cells.map((c) => c.box),
        );
        expect(l.things.map((t) => t.picture)).toEqual(
          at(notebook, {}).things.map((t) => t.picture),
        );
      }
    }
  });

  test("keep no room for a button or a line of cells no head of the scene ever takes", () => {
    const riddle = laid(named("legs-and-ears-2-riddle"), PANEL);
    const box = laid(named("legs-and-ears-2-box"), PANEL);
    expect(oneMore(named("legs-and-ears-2-riddle"))).toBe(0);
    expect(oneMore(named("legs-and-ears-2-box"))).toBe(2);
    const { button } = SIZES.phone;
    expect(cellIn(box, 1).box.y - cellIn(riddle, 1).box.y).toBe(button.above + button.height);
    // The numbers right under the bar's three lines, as near its foot as any bar's.
    const l = SIZES.phone;
    const foot = cellIn(riddle, 30).step.y + 0.6 * l.bar.step;
    expect((riddle.options[0]?.box.y ?? 0) - foot).toBeCloseTo(l.option.above, 5);
    expect(riddle.height).toBeLessThan(300);
  });

  test("lie in lines as even as they go: ten in fives on a phone, eleven in six and five", () => {
    const rows = (count: number, width: number): number[] => {
      const json = jsonIn(folder, "bars-lesson-fork") as {
        bars: { groups: [{ heads: object }, ...object[]] };
      };
      const [fence, ...rest] = json.bars.groups;
      const heads = { count, kinds: ["hen", "cat"] };
      const bars = { ...json.bars, whole: 2 * count + 2, groups: [{ ...fence, heads }, ...rest] };
      const at = laid(sceneOf({ ...json, bars }), width);
      const tops = at.things.map((t) => t.picture.y);
      return [...new Set(tops)].map((y) => tops.filter((top) => top === y).length);
    };
    expect(rows(9, PANEL)).toEqual([9]);
    expect(rows(10, PANEL)).toEqual([5, 5]);
    expect(rows(11, PANEL)).toEqual([6, 5]);
    expect(rows(12, PANEL)).toEqual([6, 6]);
    expect(rows(12, 640)).toEqual([12]);
  });

  test("take no more lines for the room their group keeps than its places fill", () => {
    const json = jsonIn(folder, "legs-and-ears-2-key") as { bars: { groups: [object] } };
    const [fence] = json.bars.groups;
    const heads = { count: 3, kinds: ["hen", "rabbit"] };
    const bars = { ...json.bars, whole: 8, groups: [{ ...fence, heads, room: 12 }] };
    const { slots } = groupIn(laid(sceneOf({ ...json, bars, goal: undefined }), PANEL), "fence");
    const tops = slots.map((slot) => slot.y);
    expect([...new Set(tops)].map((y) => tops.filter((top) => top === y).length)).toEqual([6, 6]);
  });
});

describe("heads told by cards", () => {
  const trains = named("legs-and-ears-short-and-long-trains");

  test("lie in a plain frame, each a card of its number over as many plain cells", () => {
    const l = laid(trains, PANEL, { counts: { trains: { long: 2 } } });
    expect(stamps(l).map((s) => s.figures.map((f) => ("text" in f ? f.text : f.look)))).toEqual(
      [5, 5, 3, 3, 3, 3, 3, 3, 3].map((n) => ["card", String(n)]),
    );
    expect(l.things.map((t) => t.strip.length)).toEqual([5, 5, 3, 3, 3, 3, 3, 3, 3]);
    const seen = looks(l.figures);
    expect(seen.filter((look) => look === "strip")).toHaveLength(31);
    expect(seen.filter((look) => look === "cards-frame")).toHaveLength(1);
    expect(seen.some((look) => look.startsWith("h-"))).toBe(false);
    for (const t of l.things) expect(inside(t.box, groupIn(l, "trains").box)).toBe(true);
  });

  test("grow by a button of its number alone, no part drawn on it", () => {
    const [button] = groupIn(laid(trains, PANEL), "trains").buttons;
    expect(button?.id).toBe("grow-trains");
    const figures = laid(trains, PANEL).figures.filter(
      (f) => f.el === "text" && f.look === "button-face",
    );
    expect(figures).toEqual([
      expect.objectContaining({
        text: "+2",
        x: (button?.box.x ?? 0) + (button?.box.width ?? 0) / 2,
      }),
    ]);
  });
});

describe("a fence that things join, with things given behind it", () => {
  test("hides each thing given under a piece of the fence with its '?', the added seen", () => {
    const scene = sceneOf({
      bars: {
        things: { duck: { picture: "duck", parts: 2, part: "leg" } },
        groups: [{ id: "fence", holder: "fence", items: { duck: 2 }, room: 4 }],
        whole: 8,
        fill: true,
      },
      operations: { add: [{ to: "fence", thing: "duck" }] },
    });
    const l = laid(scene, PANEL, { counts: { fence: { duck: 3 } } });
    expect(l.things.map((t) => t.standing.hidden)).toEqual([true, true, false]);
    expect(looks(l.figures).filter((look) => look === "h-fence-ask")).toHaveLength(2);
    expect(stamps(l).filter((s) => s.figures === PICTURES.duck)).toHaveLength(2);
    // A hidden thing's part is its whole slot under the fence.
    expect(l.things[0]?.box.width).toBe(SIZES.phone.pitch);
  });
});

describe("strips side by side", () => {
  test("stay apart at every width, however many parts a thing has", { timeout: 60_000 }, () => {
    for (const { file, scene, states } of vectors) {
      for (const width of WIDTHS) {
        for (const state of states) {
          const l = layout(scene, width, countsOf(scene, state));
          const strips = l.things
            .filter((t) => t.strip.length > 0)
            .map((t) => ({ y: t.strip[0]?.y, left: t.strip[0]?.x ?? 0, right: t.strip.at(-1) }));
          for (const a of strips) {
            for (const b of strips) {
              if (a === b || a.y !== b.y || b.left < a.left) continue;
              const end = (a.right?.x ?? 0) + (a.right?.width ?? 0);
              expect(b.left - end, file).toBeGreaterThanOrEqual(STRIP_APART - 0.01);
            }
          }
        }
      }
    }
  });
});

describe("a strip of six parts", () => {
  test("lies in two lines of three under its thing, a duck's two in one", () => {
    const scene = named("bars-ladybirds-hide");
    for (const width of WIDTHS) {
      const l = layout(
        scene,
        width,
        countsOf(scene, { counts: { yard: { duck: 4 }, bush: { ladybird: 4 } } }),
      );
      const s = SIZES[l.device];
      const bug = l.things.find((t) => t.standing.part === "bush-1");
      const duck = l.things.find((t) => t.standing.part === "yard-1");
      const lines = (t: typeof bug) => [...new Set(t?.strip.map((cell) => cell.y))];
      expect(lines(bug)).toHaveLength(2);
      expect(bug?.strip.slice(3).map((cell) => cell.x)).toEqual(
        bug?.strip.slice(0, 3).map((cell) => cell.x),
      );
      // The cells keep the brief's width: six side by side would be under five on a phone.
      expect(bug?.strip[0]?.width).toBe(s.strip.width);
      expect(lines(duck)).toHaveLength(1);
      // The part's box is its picture and its own strip, within its slot.
      expect(bug?.box.height).toBe(s.thing + s.strip.gap + 2 * s.strip.height);
      expect(duck?.box.height).toBe(s.thing + s.strip.gap + s.strip.height);
    }
  });

  test("lies on the fence under each of twelve heads, in two lines of heads on a phone", () => {
    const scene = named("bars-heads-ladybirds");
    const state = { counts: { fence: { hen: 7, ladybird: 5 } } };
    const l = layout(scene, PANEL, countsOf(scene, state));
    expect(new Set(l.things.map((t) => t.picture.y)).size).toBe(2);
    expect(l.things.map((t) => t.strip.length)).toEqual([
      ...Array.from({ length: 5 }, () => 6),
      ...Array.from({ length: 7 }, () => 2),
    ]);
    expect(
      new Set(layout(scene, 640, countsOf(scene, state)).things.map((t) => t.picture.y)),
    ).toHaveLength(1);
  });
});

describe("groups", () => {
  test("lie in lines of the panel's width, labelled over their holder, a tree's trunk below", () => {
    const l = laid(named("bars-no-goal"), PANEL);
    const [tree, plate, basket, pond] = l.groups;
    expect(tree?.box.y).toBe(plate?.box.y);
    expect(basket?.box.y).toBeGreaterThan((tree?.box.y ?? 0) + (tree?.box.height ?? 0));
    expect(pond?.box.width).toBe(SIZES.phone.pitch);
    expect(tree?.label).toEqual({ x: 82, y: 8 + 0.75 * 12, size: 12 });
    // The tree's line keeps the trunk's room under its things.
    expect((tree?.box.height ?? 0) - 2 * SIZES.phone.pad.y - SIZES.phone.thing).toBe(
      SIZES.phone.holder.trunk,
    );
  });

  test("are as wide as their buttons, and write a long label smaller", () => {
    const scene = sceneOf({
      bars: {
        things: {
          duck: { picture: "duck", parts: 2, part: "leg" },
          hen: { picture: "hen", parts: 2, part: "leg" },
        },
        groups: [{ id: "a", label: "The farmer's back yard", items: { duck: 1 } }],
        options: [
          { id: "1", label: "One duck and a hen" },
          { id: "2", label: "2" },
        ],
      },
      operations: {
        add: [
          { to: "a", thing: "duck" },
          { to: "a", thing: "hen" },
        ],
      },
    });
    const l = laid(scene, PANEL);
    const a = groupIn(l, "a");
    expect(a.box.width).toBe(2 * 44 + 6);
    expect(a.buttons.map((b) => b.id)).toEqual(["add-a-duck", "add-a-hen"]);
    expect(a.label?.size).toBeLessThan(12);
    expect(l.options[0]?.box.width).toBeGreaterThan(44);
  });
});

describe("every scene vector of the mode of parts", () => {
  const cases = vectors.flatMap(({ file, scene, states }) =>
    WIDTHS.flatMap((width) => states.map((state, i) => ({ file, scene, width, state, i }))),
  );

  test("is a scene of the mode of parts", { timeout: 60_000 }, () => {
    expect(vectors.length).toBeGreaterThanOrEqual(30);
    expect(vectors.every(({ scene }) => inParts(scene))).toBe(true);
  });

  test.each(cases)(
    "$file at $width, state $i: every part within the panel, none overlapping",
    ({ scene, width, state }) => {
      const l = layout(scene, width, countsOf(scene, state));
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
      apart(
        l.groups.map((g) => g.box),
        "groups",
      );
      apart(
        l.things.map((t) => t.box),
        "things",
      );
      apart(l.bar?.cells.map((c) => c.box) ?? [], "cells");
      apart(l.bar?.gaps.map((g) => g.box) ?? [], "gaps");
      apart(
        l.targets.map((t) => t.box),
        "targets",
      );
      for (const t of l.things) {
        const g = groupIn(l, t.standing.group);
        expect(within(t.box, g.box), t.standing.part).toBe(true);
      }
      for (const t of l.targets) {
        expect(t.box.width >= TARGET && t.box.height >= TARGET, t.id).toBe(true);
      }
      // What a tap acts on lies apart from the groups, the bar and every other target.
      for (const t of l.targets) {
        for (const g of l.groups) expect(overlap(t.box, g.box), t.id).toBe(false);
        if (l.bar !== null) expect(overlap(t.box, l.bar.box), t.id).toBe(false);
      }
    },
  );
});

describe("the limits of the mode of parts", () => {
  test("lay a bar of 100 in lines of ten on a phone and of twenty on an iPad, within the panel", () => {
    const scene = sceneOf({
      bars: {
        things: { cow: { picture: "cow", parts: 4, part: "leg" } },
        groups: [{ id: "field", holder: "yard", items: { cow: 24 } }],
        whole: 100,
        fill: true,
      },
    });
    expect(barGrid(100, "phone")).toEqual({ perLine: 10, pitch: 28 });
    expect(barGrid(100, "ipad")).toEqual({ perLine: 20, pitch: 30 });
    for (const width of WIDTHS) {
      const l = laid(scene, width);
      const bar = l.bar;
      if (bar === null) throw new Error("no bar");
      const lines = new Set(bar.cells.filter((c) => !c.over).map((c) => c.box.y));
      expect(lines.size).toBe(l.device === "phone" ? 10 : 5);
      for (const c of bar.cells) {
        expect(c.box.x + c.box.width, String(c.n)).toBeLessThanOrEqual(width);
        expect(c.box.width).toBeGreaterThanOrEqual(TARGET - 6);
      }
      for (const p of partsOf(l, scene, null, "en")) {
        expect(within(p.box, { x: 0, y: 0, width, height: l.height }), p.id).toBe(true);
      }
    }
  });

  test("tint the bar of six groups each in its own tint", () => {
    const scene = sceneOf({
      bars: {
        things: { hen: { picture: "hen", parts: 2, part: "leg" } },
        groups: ["a", "b", "c", "d", "e", "f"].map((id) => ({ id, items: { hen: 1 } })),
        whole: 12,
        fill: true,
      },
    });
    const l = laid(scene, PANEL);
    expect(l.groups.map((g) => g.n)).toEqual([1, 2, 3, 4, 5, 6]);
    const tints = shownFigures(l, scene, null).flatMap((f) => (f.el === "stamp" ? [] : [f.look]));
    expect(new Set(tints)).toEqual(new Set([1, 2, 3, 4, 5, 6].map((n) => `tint tint-${n}`)));
    const css = readFileSync(new URL("./style.css", import.meta.url), "utf8");
    for (const n of [5, 6]) expect(css).toContain(`.tint-${n} {`);
  });
});
