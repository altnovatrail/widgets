// What the panel of dots lays of a scene of sticks: the brief's sizes on a phone's panel and on the
// test host's, the bands that meet only at a corner, a touch in two going to the nearer stick, the
// cells inset clear of every band, the empty places a tap lays a stick on and what the panel says
// then, the sticks a state lays and the tally's numbers under the squares, the parts' words in both
// languages, a lattice too wide for a finger, and, on every scene vector of sticks at every width
// and every state it reaches, every part within the panel, each ID once, every outline held to the
// test host's reading and every target a finger's size.
import { describe, expect, test } from "vitest";
import type { State } from "../../kinds/dots/kind.ts";
import { overlap as polygonsOverlap } from "../../template/outline.ts";
import type { Box } from "../frame.ts";
import { hit, type Target, tapSaid, targets } from "./gesture.ts";
import { type Layout, layout } from "./layout.ts";
import { markFigures } from "./marks.ts";
import { heldOf, shownParts, stateLaid } from "./showing.ts";
import { type LaidPlace, laysOn, placeFigures, STICK_SIZES } from "./sticks.ts";
import { refusal } from "./text.ts";
import {
  expectOutlines,
  overlap,
  PANEL,
  sceneOf,
  sticksNamed,
  stickVectors,
  WIDTHS,
  within,
} from "./vectors.fixture.ts";

const key = sticksNamed("matchsticks-lesson-key");
const notebook = sticksNamed("matchsticks-lesson-key-notebook");
const riddle = sticksNamed("matchsticks-lesson-riddle");
const cases = sticksNamed("dots-sticks-cases");

const place = (l: Layout, name: string): LaidPlace =>
  l.sticks?.places.find((p) => p.name === name) as LaidPlace;
const partsAt = (l: Layout, scene: typeof key, state: State, lang: "en" | "ru" = "en") => {
  const held = heldOf(scene, state);
  return shownParts(l, held, stateLaid(l, held), lang);
};
/** The six places of squares 3 and 4, in the order the brief's state names them. */
const SIX = ["2.0-3.0", "2.1-3.1", "3.0-3.1", "3.0-4.0", "3.1-4.1", "4.0-4.1"];

describe("the brief's sizes", () => {
  test("on a phone's panel: the key's step 64, its sticks 56 by 6, their bands 24 by 48", () => {
    const l = layout(key, PANEL);
    expect(l.sticks?.pitch).toBe(64);
    expect(l.sticks?.box.width).toBe(256);
    expect(l.sticks?.box.x).toBeCloseTo((PANEL - 256) / 2);
    const upright = place(l, "1.0-1.1");
    expect(upright.box.width).toBeCloseTo(24);
    expect(upright.box.height).toBeCloseTo(48);
    const [body, head] = placeFigures(l.sticks as NonNullable<Layout["sticks"]>, upright, true);
    expect(body).toMatchObject({ el: "rect", look: "stick", width: 6, height: 56 });
    // The head stands at a standing stick's top, a little thicker than the stick.
    expect(head).toMatchObject({ el: "circle", look: "stick-head" });
    expect(head?.el === "circle" && head.r).toBeCloseTo(4.8);
    expect(head?.el === "circle" && head.cy).toBeLessThan(upright.from.y + 10);
    const across = place(l, "0.0-1.0");
    expect(across.box.width).toBeCloseTo(48);
    expect(across.box.height).toBeCloseTo(24);
    // An empty place is the dashed outline of a stick, with no head.
    expect(
      placeFigures(l.sticks as NonNullable<Layout["sticks"]>, place(l, "2.0-3.0"), false),
    ).toEqual([expect.objectContaining({ look: "empty-place", width: 56, height: 6 })]);
  });

  test("the riddle's big square at a step of 96, and an iPad's step of 112", () => {
    expect(layout(riddle, PANEL).sticks?.pitch).toBe(96);
    expect(layout(riddle, PANEL).sticks?.box.width).toBe(192);
    expect(layout(key, 640).sticks?.pitch).toBe(112);
    expect(layout(key, 640).sticks?.thick).toBe(STICK_SIZES.ipad.thick);
  });

  test("lays the row of options under the lattice past its hairline, and the tally's room above it", () => {
    const plain = layout(key, PANEL);
    const told = layout(notebook, PANEL);
    expect(plain.box?.box.y).toBeGreaterThan(plain.sticks?.bottom ?? 0);
    expect(told.box?.box.y).toBeGreaterThan(plain.box?.box.y ?? 0);
    expect(told.sticks?.tally).toBe(STICK_SIZES.phone.tally);
    expect(plain.sticks?.tally).toBeNull();
  });
});

describe("the bands and the cells", () => {
  const l = layout(cases, PANEL);

  test("meet only at a corner, a touch in two going to the nearer stick", () => {
    const list = targets(cases, l, null);
    const [top, side] = [place(l, "2.0-3.0"), place(l, "3.0-3.1")];
    expect(polygonsOverlap(top.band, side.band)).toBe(false);
    // Both bands' boxes reach into the corner by the point they share.
    expect(overlap(top.box, side.box)).toBe(true);
    const corner = top.to;
    expect(hit(list, { x: corner.x - 10, y: corner.y + 9 })?.id).toBe("2.0-3.0");
    expect(hit(list, { x: corner.x - 9, y: corner.y + 10 })?.id).toBe("3.0-3.1");
  });

  test("are a cell for each square of the lattice, inset by half a band, clear of every band", () => {
    const cells = l.sticks?.cells ?? [];
    expect(cells.map((c) => c.id)).toEqual(["cell-0.0", "cell-1.0", "cell-2.0"]);
    const pitch = l.sticks?.pitch ?? 0;
    expect(cells[0]?.box.width).toBeCloseTo(pitch - 24);
    for (const c of cells) {
      for (const p of l.sticks?.places ?? [])
        expect(overlap(c.box, p.box), `${c.id} ${p.name}`).toBe(false);
    }
  });
});

describe("a tap", () => {
  const l = layout(key, PANEL);
  const start: State = { laid: [] };

  test("lays a stick on an empty place: the six places top to bottom, before the box, a place laid still one", () => {
    const list = targets(key, l, null);
    expect(list.map((t) => [t.id, t.move])).toEqual([
      ["2.0-3.0", { lay: "2.0-3.0" }],
      ["3.0-4.0", { lay: "3.0-4.0" }],
      ["3.0-3.1", { lay: "3.0-3.1" }],
      ["4.0-4.1", { lay: "4.0-4.1" }],
      ["2.1-3.1", { lay: "2.1-3.1" }],
      ["3.1-4.1", { lay: "3.1-4.1" }],
    ]);
    expect(list[0]?.shape).toEqual(place(l, "2.0-3.0").band);
    expect(targets(key, l, null)).toEqual(list);
    const riddleList = targets(riddle, layout(riddle, PANEL), null);
    expect(riddleList.every((t) => t.id.startsWith("box-"))).toBe(true);
  });

  test("says the place as it stands, or why a stick lies there already, in both languages", () => {
    const target = targets(key, l, null)[0] as Target;
    const after = partsAt(l, key, { laid: ["2.0-3.0"] });
    expect(tapSaid(target, after, undefined, "en")).toBe("Place 2.0-3.0, stick laid");
    expect(tapSaid(target, partsAt(l, key, start), undefined, "en")).toBe("Place 2.0-3.0, empty");
    expect(tapSaid(target, after, "taken", "en")).toBe("A stick lies there already.");
    expect(refusal("taken", "ru")).toBe("Здесь уже лежит палочка.");
    const ru = partsAt(l, key, { laid: ["2.0-3.0"] }, "ru");
    expect(ru.find((p) => p.id === "2.0-3.0")).toMatchObject({
      label: "Место 2.0-3.0",
      look: "палочка положена",
    });
    expect(ru.find((p) => p.id === "0.0-1.0")).toMatchObject({
      label: "Палочка 0.0-1.0",
      look: "",
    });
    expect(ru.find((p) => p.id === "cell-1.0")?.label).toBe("Клетка 1.0");
  });

  test("is no target where a band is shorter than a finger: a lattice of 13 on a phone", () => {
    const wide = sceneOf({
      lattice: { across: 13, down: 2 },
      sticks: ["0.0-1.0"],
      empty: ["11.0-12.0"],
      operations: { lay: {} },
    });
    const narrow = layout(wide, PANEL);
    expect(narrow.lays).toBe(false);
    expect(laysOn(narrow.sticks as NonNullable<Layout["sticks"]>)).toBe(false);
    expect(targets(wide, narrow, null)).toEqual([]);
    expect(narrow.sticks?.places.map((p) => p.name)).toEqual(["0.0-1.0", "11.0-12.0"]);
    const roomy = layout(wide, 640);
    expect(roomy.lays).toBe(true);
    expect(targets(wide, roomy, null).map((t) => t.id)).toEqual(["11.0-12.0"]);
    // A panel too narrow for any lattice still lays one, its bands within their steps.
    const tiny = layout(wide, 40);
    expect(tiny.lays).toBe(false);
    expectOutlines(partsAt(tiny, wide, {}), "a panel of 40");
  });

  test("marks the cursor on a place along its band", () => {
    const parts = partsAt(l, key, start);
    const [mark] = markFigures([{ id: "2.0-3.0", kind: "cursor" }], parts, l, l.height);
    expect(mark).toMatchObject({ el: "path", look: "mark cursor" });
  });
});

describe("what a state lays", () => {
  const l = layout(notebook, PANEL);
  const laidAt = (laid: string[]) => stateLaid(l, heldOf(notebook, { laid }));
  const looks = (laid: string[]) => laidAt(laid).sticks.map((d) => d.look);

  test("a stick on each place laid, the others dashed, the scene's own in the layout", () => {
    expect(looks([]).filter((look) => look === "empty-place")).toHaveLength(6);
    expect(looks(["2.0-3.0"]).filter((look) => look === "empty-place")).toHaveLength(5);
    expect(looks(["2.0-3.0"]).filter((look) => look === "stick-head")).toHaveLength(1);
    expect(l.figures.filter((d) => d.look === "stick")).toHaveLength(7);
  });

  test("the tally's numbers under each whole square, as the kind counts them", () => {
    const numbers = (laid: string[]) =>
      laidAt(laid).sticks.flatMap((d) => (d.el === "text" ? [d] : []));
    expect(numbers([]).map((d) => d.text)).toEqual(["4", "7"]);
    const all = numbers(SIX);
    expect(all.map((d) => d.text)).toEqual(["4", "7", "10", "13"]);
    const s = l.sticks as NonNullable<Layout["sticks"]>;
    expect(all.map((d) => (d.el === "text" ? d.x : 0))).toEqual(
      [0, 1, 2, 3].map((i) => s.box.x + (i + 0.5) * s.pitch),
    );
    for (const d of all) {
      expect(d.el === "text" && d.y).toBeGreaterThan(s.box.y + s.box.height + s.half);
      expect(d.el === "text" && d.y + d.size / 2).toBeLessThanOrEqual(s.bottom);
    }
    // No tally where the scene asks none, and no number past the lattice's cells.
    expect(
      stateLaid(layout(key, PANEL), heldOf(key, { laid: SIX })).sticks.some((d) => d.el === "text"),
    ).toBe(false);
  });
});

describe("every scene vector of sticks", () => {
  const ID = /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,63}$/;

  test("lays every part within the panel, each ID once, every outline as the host reads it, every target a finger's size", {
    timeout: 60_000,
  }, () => {
    for (const { file, scene, states } of stickVectors) {
      for (const width of WIDTHS) {
        const l = layout(scene, width);
        for (const state of states) {
          const at = `${file} at ${width}`;
          const held = heldOf(scene, state);
          const laid = stateLaid(l, held);
          const parts = shownParts(l, held, laid, "en");
          const panel: Box = { x: 0, y: 0, width, height: laid.height };
          const ids = parts.map((p) => p.id);
          expect(new Set(ids).size, at).toBe(ids.length);
          for (const part of parts) {
            expect(part.id, at).toMatch(ID);
            expect(within(part.box, panel), `${at}: ${part.id}`).toBe(true);
          }
          expectOutlines(parts, at);
          for (const t of targets(scene, l, null)) {
            expect(Math.min(t.box.width, t.box.height), `${at}: ${t.id}`).toBeGreaterThanOrEqual(
              24,
            );
          }
        }
      }
    }
  });

  test("that lays a stick by a tap keeps its taps at the test host's width and on a phone's panel", {
    timeout: 60_000,
  }, () => {
    for (const { file, scene } of stickVectors) {
      if (!scene.plays.has("lay")) continue;
      expect(layout(scene, 640).lays, file).toBe(true);
      expect(layout(scene, PANEL).lays, file).toBe(true);
    }
  });
});
