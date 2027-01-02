// The panel of solids laid from the scene and the width: the brief's sizes on a phone, the column of
// views right of the building, the room kept for a grid and for the plan so a later step moves no
// part, the eye's room beside the view a look is laid beside, the dice in their lines, the row of options
// under them; on every scene vector at a phone's panel and at 640, every part within the panel,
// every target a finger's size and apart from the others, every outline as the protocol asks, and
// no part moved by any state the vector plays but a tower of a wall, which grows within its room,
// a die that rolls and a tank's stone let down.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { solids } from "../../kinds/solids/index.ts";
import type { State } from "../../kinds/solids/kind.ts";
import { sides } from "../../kinds/solids/scene.ts";
import { outlineProblems } from "../../template/outline.ts";
import type { Box } from "../frame.ts";
import { targets } from "./gesture.ts";
import { layout, PANEL } from "./layout.ts";
import { type ShownPart, shown } from "./showing.ts";
import { named, read, vectors, within } from "./vectors.fixture.ts";

/** The panel of the brief's phone: its sheet of 306 less the room beside it. */
const PHONE = 298;

const partsOf = (file: string, width: number, state?: State) => {
  const scene = named(file.replace(/\.json$/, ""));
  const l = layout(scene, width, "en");
  return {
    l,
    parts: new Map(
      shown(scene, state ?? solids.start(scene), l, "en", null).parts.map((p) => [p.id, p]),
    ),
  };
};
const box = (parts: ReadonlyMap<string, ShownPart>, id: string): Box => {
  const found = parts.get(id);
  if (found === undefined) throw new Error(`no part ${id}`);
  return found.box;
};
const apart = (a: Box, b: Box) =>
  a.x + a.width <= b.x + 0.01 ||
  b.x + b.width <= a.x + 0.01 ||
  a.y + a.height <= b.y + 0.01 ||
  b.y + b.height <= a.y + 0.01;

/** Every state a vector's sequences play to, from its start. */
function statesOf(file: string): State[] {
  const vector = JSON.parse(
    readFileSync(new URL(`../../kinds/solids/vectors/${file}`, import.meta.url), "utf8"),
  ) as { sequences?: { state?: State }[][] };
  return (vector.sequences ?? []).flat().flatMap((step) => (step.state ? [step.state] : []));
}

describe("the brief's sizes", () => {
  test("lay the key on a phone: cubes of 26, the grid of squares of 26 right of it, the box of 64", () => {
    const { l, parts } = partsOf("solids-lesson-key.json", PHONE);
    expect(l.device).toBe("phone");
    expect(box(parts, "front-3-1").height).toBeCloseTo(26 * 1.5);
    expect(box(parts, "view-front-1-1")).toMatchObject({ width: 26, height: 26 });
    const building = l.building?.laid.box as Box;
    expect(building.x + building.width).toBeLessThan(box(parts, "view-front").x);
    expect(box(parts, "box-a")).toMatchObject({ width: 64, height: 64 });
    expect(box(parts, "box").y).toBeGreaterThan(building.y + building.height);
    expect(building.x).toBeGreaterThanOrEqual(PANEL.phone.side);
  });

  test("lay an iPad's: cubes of 44, squares of 36, cells of 96 by 88", () => {
    const { parts } = partsOf("solids-lesson-key.json", 640);
    expect(box(parts, "front-3-1").height).toBeCloseTo(44 * 1.5);
    expect(box(parts, "view-front-2-2")).toMatchObject({ width: 36, height: 36 });
    expect(box(parts, "box-b")).toMatchObject({ width: 96, height: 88 });
  });

  test("lay the plan's squares of 36 right of the building, 108 by 72", () => {
    const { parts } = partsOf("solids-cubes-plan.json", PHONE);
    expect(box(parts, "plan")).toMatchObject({ width: 108, height: 72 });
    expect(box(parts, "plan-back-2")).toMatchObject({ width: 36, height: 36 });
    expect(box(parts, "plan").x).toBeGreaterThan(box(parts, "back-3").x);
    expect(box(parts, "box-7")).toMatchObject({ width: 46, height: 40 });
  });

  test("break a line before a figure that would pass the panel: the fork's views under its building", () => {
    const { l, parts } = partsOf("solids-lesson-fork.json", PHONE);
    const building = l.building?.laid.box as Box;
    expect(box(parts, "view-ben").y).toBeGreaterThan(building.y + building.height);
    const wide = partsOf("solids-lesson-fork.json", 640);
    const tall = wide.l.building?.laid.box as Box;
    expect(box(wide.parts, "view-ben").y).toBeLessThan(tall.y + tall.height);
    expect(box(wide.parts, "view-ben").x).toBeGreaterThan(tall.x + tall.width);
  });
});

describe("grade 2's lesson of views", () => {
  const steps = ["views-2-key.json", "views-2-key-from-the-right.json"] as const;

  test("lays the plan given and its two grids abreast on one ground, on a phone at squares of 30 and 24", () => {
    for (const [width, plan, square] of [
      [PHONE, 30, 24],
      [390, 36, 26],
      [640, 56, 36],
    ] as const) {
      const { l, parts } = partsOf(steps[1], width);
      expect(box(parts, "plan-back-3").width).toBeCloseTo(plan);
      const [left, right] = ["view-left-1-1", "view-right-1-1"].map((id) => box(parts, id));
      expect(left?.width).toBeCloseTo(square);
      expect(right?.y).toBeCloseTo(left?.y ?? 0);
      expect(right?.x).toBeGreaterThan(left?.x ?? 0);
      const given = l.given?.box as Box;
      expect(box(parts, "view-left").x).toBeGreaterThan(given.x + given.width);
      expect(l.building).toBeNull();
    }
  });

  test("keeps the room of step 4's grid from step 1, so no part of the steps before moves", () => {
    for (const width of [PHONE, 390, 640]) {
      const before = partsOf(steps[0], width);
      const after = partsOf(steps[1], width);
      for (const [id, part] of before.parts) {
        expect(box(after.parts, id), `${width} ${id}`).toEqual(part.box);
      }
      expect(after.l.height).toBe(before.l.height);
    }
    // The room is as high as the caption its side's word takes, in more lines than the grid's beside.
    const { rows } = named("views-2-key");
    const words = { arrow: "Front", left: "Left", right: "From the right side" };
    const given = { building: { rows }, plan: "given", words };
    const paint = (from: string) => ({ id: from, from, paint: true });
    const step = layout(read({ ...given, views: [paint("left")], room: ["right"] }), PHONE, "en");
    const next = layout(read({ ...given, views: ["left", "right"].map(paint) }), PHONE, "en");
    expect(step.height).toBe(next.height);
    expect(step.given?.box).toEqual(next.given?.box);
  });

  test("lays the fork's two views beside its building on a phone, cubes of 22 and squares of 16", () => {
    const { l, parts } = partsOf("views-2-fork.json", PHONE);
    const building = l.building?.laid.box as Box;
    expect(box(parts, "front-3-1").height).toBeCloseTo(22 * 1.5);
    expect(box(parts, "view-ben-1-1").width).toBeCloseTo(16);
    expect(box(parts, "view-ben").x).toBeGreaterThan(building.x + building.width);
    expect(l.eye?.box.x).toBeGreaterThan(box(parts, "view-ben").x);
    const russian = read({
      building: { rows: named("views-2-fork").rows },
      views: [{ id: "ben", shows: [2, 5, 3], label: "Картинка Бена" }],
      words: { arrow: "Спереди" },
      look: "ben",
    });
    const inRussian = layout(russian, PHONE, "ru");
    expect(inRussian.height).toBeCloseTo(l.height);
    const captions = inRussian.views[0]?.laid.figures.flatMap((f) =>
      f.el === "text" ? f.text : [],
    );
    expect(captions).toEqual(["Картинка", "Бена"]);
  });

  test("keeps the phone's sizes where the line holds them, and falls back to them where no size does", () => {
    const own = partsOf("views-2-friend-sits-opposite.json", PHONE);
    expect(box(own.parts, "view-back-1-1").width).toBeCloseTo(26);
    const cat = partsOf("views-2-cat-on-the-shelf-looks-down.json", PHONE);
    expect(box(cat.parts, "view-top-1-1").width).toBeCloseTo(24);
    // Four grids beside a plan pass a phone's line at any size: they stand one under another.
    const paint = (from: string) => ({ id: from, from, paint: true });
    const scene = read({
      building: { rows: [[1, 2]] },
      plan: "given",
      views: ["front", "back", "left", "right"].map(paint),
      words: { front: "Front", back: "Back", left: "Left", right: "Right" },
    });
    const l = layout(scene, PHONE, "en");
    expect(l.sizes.square).toBe(26);
    expect(new Set(l.views.map((v) => v.at.y)).size).toBe(4);
  });
});

describe("the room kept", () => {
  test("for the grid from above: the key's steps 1 to 3 and its step 4 lay the building, the front grid and the box alike", () => {
    const before = partsOf("solids-lesson-key.json", PHONE);
    const after = partsOf("solids-lesson-key-from-above.json", PHONE);
    for (const id of [
      "front-1",
      "back-2-1",
      "arrow",
      "view-front-1-1",
      "view-front-3-3",
      "box-c",
    ]) {
      expect(box(after.parts, id), id).toEqual(box(before.parts, id));
    }
    expect(after.l.height).toBe(before.l.height);
  });

  test("for the plan: the count's key and its step of the plan lay the building and the box alike", () => {
    const before = partsOf("solids-cubes-key.json", PHONE);
    const after = partsOf("solids-cubes-plan.json", PHONE);
    for (const id of ["back-1", "front-3-1", "box-1", "box-7"]) {
      expect(box(after.parts, id), id).toEqual(box(before.parts, id));
    }
    expect(before.parts.has("plan")).toBe(false);
  });

  test("for the eye's view beside the view looked at, from every side, the building turned within its room", () => {
    const scene = named("solids-lesson-fork");
    for (const width of [PHONE, 640]) {
      const l = layout(scene, width, "en");
      const start = shown(scene, solids.start(scene), l, "en", null);
      for (const eye of sides) {
        const state = { ...solids.start(scene), eye };
        const now = new Map(shown(scene, state, l, "en", null).parts.map((p) => [p.id, p.box]));
        for (const p of start.parts) {
          // A look turns the building: its towers keep their parts where the eye sees them.
          if (p.id.startsWith("view-")) expect(now.get(p.id), `${eye} ${p.id}`).toEqual(p.box);
          else if (p.id !== "arrow" && now.has(p.id)) {
            expect(within(now.get(p.id) as Box, l.building?.laid.box as Box, 0.01)).toBe(true);
          }
        }
        expect(within(now.get("eye") as Box, l.eye?.box as Box)).toBe(true);
        expect(now.get("eye")?.y).toBe(
          box(new Map(start.parts.map((p) => [p.id, p])), "view-ben").y,
        );
      }
    }
  });

  test("keeps no room for a grid a view of the scene lays from the same side", () => {
    const scene = read({
      building: { rows: [[1, 2]] },
      views: [{ id: "top", from: "top", paint: true }],
      words: { top: "From above" },
      room: ["top"],
    });
    const l = layout(scene, PHONE, "en");
    expect(l.views).toHaveLength(1);
    expect(l.height).toBe(layout({ ...scene, room: [] }, PHONE, "en").height);
  });
});

describe("the dice and the box", () => {
  test("lay the fork's die and its flat face in a line, and the box under them past a hairline", () => {
    const { l, parts } = partsOf("solids-dice-fork.json", PHONE);
    expect(l.building).toBeNull();
    expect(l.dice).toBe(PANEL.phone.top);
    const die = box(parts, "die");
    expect(box(parts, "face-bottom").x).toBeGreaterThan(die.x + die.width);
    expect(box(parts, "box").y).toBeGreaterThan(die.y + die.height);
    expect(parts.get("die-top")?.outline).toHaveLength(1);
  });

  test("leave every part shown where it lies with nothing hidden, the panel ending above a box hidden whole", () => {
    for (const file of ["solids-lesson-riddle", "solids-cubes-plan", "solids-dice-fork"]) {
      const scene = named(file);
      const start = solids.start(scene);
      const all = layout(scene, PHONE, "en");
      const parts = (hidden: string[]) =>
        shown(scene, start, layout(scene, PHONE, "en", hidden), "en", null).parts;
      const boxes = new Map(parts([]).map((p) => [p.id, p.box]));
      const first = scene.box[0]?.id ?? "";
      for (const hidden of [["box"], [`box-${first}`]]) {
        for (const p of parts(hidden)) expect(p.box, `${file} ${p.id}`).toEqual(boxes.get(p.id));
      }
      expect(layout(scene, PHONE, "en", [`box-${first}`]).height).toBe(all.height);
      const none = layout(scene, PHONE, "en", ["box"]);
      expect(none.box).toBeNull();
      expect(none.height, file).toBeLessThan(all.height);
      expect(none.height).toBeLessThan(all.box?.box.y ?? 0);
    }
  });

  test("end the panel under its figures where the scene has no box", () => {
    const scene = read({ building: { rows: [[1]] } });
    const l = layout(scene, PHONE, "en");
    expect(l.box).toBeNull();
    expect(l.height).toBeCloseTo(
      (l.building?.laid.box.y ?? 0) + (l.building?.laid.box.height ?? 0) + PANEL.phone.bottom,
    );
  });
});

describe("the parts of a building drawn in depth", () => {
  test("give no part to a cube wholly hidden, and their faces in sight as the outline", () => {
    const { parts } = partsOf("solids-cubes-key.json", PHONE);
    expect(parts.has("back-2-1")).toBe(false);
    expect(parts.has("back-2-2")).toBe(true);
    expect(parts.get("back-2")?.outline?.length).toBeGreaterThan(0);
  });

  test("give a wall's place past the row's end a part of its own, its target", () => {
    const scene = named("cubes-and-dice-wall-one-longer");
    const l = layout(scene, PHONE, "en");
    const { parts } = partsOf("cubes-and-dice-wall-one-longer.json", PHONE);
    const place = l.wall?.laid.places.find((p) => p.id === "front-4");
    expect(box(parts, "front-4")).toEqual(place?.box);
    expect(parts.get("front-4")?.outline).toBeUndefined();
    expect(parts.get("front-4")?.label).toBe("Front row, place 4, 0 cubes");
  });
});

describe("on every scene vector", () => {
  for (const width of [PHONE, 640]) {
    test(`at ${width}: every part within the panel, every target 24 by 24 and apart, every outline as asked`, {
      timeout: 60_000,
    }, () => {
      for (const { file, scene } of vectors) {
        const l = layout(scene, width, "en");
        const panel = { x: 0, y: 0, width, height: l.height };
        const start = shown(scene, solids.start(scene), l, "en", null);
        for (const p of start.parts) {
          expect(within(p.box, panel, 0.01), `${file} ${p.id}`).toBe(true);
          expect(p.label, `${file} ${p.id}`).not.toBe("");
          expect(outlineProblems(p.id, p.box, p.outline ?? []), `${file} ${p.id}`).toEqual([]);
        }
        const all = targets(scene, l);
        for (const [i, t] of all.entries()) {
          expect(t.box.width, `${file} ${t.id}`).toBeGreaterThanOrEqual(24);
          expect(t.box.height, `${file} ${t.id}`).toBeGreaterThanOrEqual(24);
          for (const u of all.slice(i + 1)) {
            // A cut and a layer take a touch on their faces in sight, as their boxes overlap.
            if (t.faces !== undefined && u.faces !== undefined) continue;
            expect(apart(t.box, u.box), `${file} ${t.id} ${u.id}`).toBe(true);
          }
        }
      }
    });

    test(`at ${width}: no state a vector plays moves a part, but a tower of a wall, what a layer lifts, a die that rolls, a stone and two faces laid flat`, {
      timeout: 60_000,
    }, () => {
      for (const { file, scene } of vectors) {
        const l = layout(scene, width, "en");
        const before = new Map(
          shown(scene, solids.start(scene), l, "en", null).parts.map((p) => [p.id, p.box]),
        );
        for (const state of statesOf(file)) {
          for (const p of shown(scene, state, l, "en", null).parts) {
            if (scene.wall !== null && /^front-\d/.test(p.id)) continue;
            if (scene.block !== null && /^(layer|cube|cut)-/.test(p.id)) continue;
            if (scene.track !== null && /^die(-|$)/.test(p.id)) continue;
            // The stone goes into the tank; the layer lifted out is no part before.
            if (scene.tank !== null && /^(stone|water-layer)$/.test(p.id)) continue;
            // Two faces of a box lie flat where the words stood that ask for them.
            if (scene.cuboid !== null && p.id === "flat") continue;
            if (p.id === "eye" || (state.eye ?? "front") !== "front") continue;
            expect(p.box, `${file} ${p.id}`).toEqual(before.get(p.id));
          }
        }
      }
    });
  }
});
