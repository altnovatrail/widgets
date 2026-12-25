// The parts of a scene of solids as the kind gives them from the scene alone: each named by what it
// is, a tower and a cube only where a face of it is in sight from the front; the row of options and its things
// left out where a lesson's step hides them, and nothing else hidden, whatever it names.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { hiddenOf } from "./count.ts";
import { solids } from "./index.ts";
import type { Scene } from "./kind.ts";
import { lookLevels, parts, viewGrid } from "./parts.ts";

const named = (file: string): Scene => {
  const url = new URL(`vectors/${file}.json`, import.meta.url);
  const r = solids.read((JSON.parse(readFileSync(url, "utf8")) as { scene: unknown }).scene);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};
const ids = (scene: Scene) => parts(scene).map((p) => p.id);

describe("the parts of the kind", () => {
  test("are the key's towers that hold a cube, its cubes in sight, the arrow, the grid and the box", () => {
    const key = named("solids-lesson-key");
    const all = ids(key);
    expect(all.filter((id) => /^(back|front)-\d$/.test(id))).toEqual([
      "back-1",
      "back-2",
      "front-1",
      "front-3",
    ]);
    // No cube stands on the front middle square, so it is no part.
    expect(all).not.toContain("front-2");
    expect(all).toContain("back-1-1");
    expect(all).toContain("arrow");
    expect(all.filter((id) => id.startsWith("view-front-"))).toHaveLength(9);
    expect(all.slice(-4)).toEqual(["box", "box-a", "box-b", "box-c"]);
    const of = new Map(parts(key).map((p) => [p.id, p.of]));
    expect(
      ["back-1", "back-1-1", "arrow", "view-front", "view-front-2-3", "box", "box-c"].map((id) =>
        of.get(id),
      ),
    ).toEqual(["tower", "cube", "arrow", "view", "square", "box", "thing"]);
  });

  test("leave out a cube no face of which is in sight", () => {
    const scene = named("cubes-and-dice-hidden-cube");
    const hidden = hiddenOf(scene.rows ?? []);
    expect(hidden.length).toBeGreaterThan(0);
    for (const cube of hidden) expect(ids(scene)).not.toContain(cube);
  });

  test("lay the grid from above of the key's step 4, beside the view given from the front", () => {
    const above = ids(named("solids-lesson-key-from-above"));
    expect(above).toContain("view-top-3-2");
    expect(above).toContain("view-front-1-3");
  });

  test("lay a view looked beside at the building's tallest, a view asked with no squares", () => {
    const fork = named("solids-lesson-fork");
    const ben = fork.views[0];
    if (ben === undefined) throw new Error("no view");
    expect(lookLevels(fork, ben)).toBe(3);
    expect(viewGrid(ben, fork.rows, lookLevels(fork, ben))).toEqual({ columns: 3, levels: 3 });
    expect(ids(fork)).not.toContain("eye");
    const asked = ids(named("views-tall-one-at-back"));
    // Сам asks the view from the front as a dashed box, "q", beside an empty grid to paint.
    expect(asked.filter((id) => id.startsWith("view-q"))).toEqual(["view-q"]);
    expect(asked.filter((id) => id.startsWith("view-front-"))).toHaveLength(9);
  });

  test("name a wall's places, the plan's squares, the dice and the flat faces", () => {
    const of = (file: string) => new Map(parts(named(file)).map((p) => [p.id, p.of]));
    const wall = of("cubes-and-dice-wall-one-longer");
    expect([...wall].filter(([, what]) => what === "tower").length).toBeGreaterThan(0);
    const plan = of("solids-cubes-plan");
    expect(plan.get("plan")).toBe("plan");
    expect([...plan.values()]).toContain("floor");
    const dice = of("solids-dice-fork");
    expect([...dice.values()]).toEqual(expect.arrayContaining(["die", "die-face", "flat"]));
  });

  test("name the middle row of three, and on a plan given its squares in place of the towers", () => {
    const three = ids(named("solids-three-rows"));
    expect(three.filter((id) => /^middle-\d$/.test(id))).toEqual(["middle-1", "middle-3"]);
    const given = parts(named("solids-plan-given"));
    expect(given.slice(0, 2)).toEqual([
      { id: "plan", of: "plan" },
      { id: "plan-back-1", of: "floor" },
    ]);
    expect(given[10]).toEqual({ id: "arrow", of: "arrow" });
    expect(given.filter((p) => p.of === "tower" || p.of === "cube")).toEqual([]);
    expect(given.filter((p) => p.of === "square")).toHaveLength(15);
  });

  test("leave out the row of options, or a thing of it, that a step hides, and hide nothing else", () => {
    const key = named("solids-lesson-key");
    const all = ids(key);
    const without = (...gone: string[]) => all.filter((id) => !gone.includes(id));
    const hiding = (hidden: string[]) => parts(key, hidden).map((p) => p.id);
    expect(hiding(["box"])).toEqual(without("box", "box-a", "box-b", "box-c"));
    expect(hiding(["box-b"])).toEqual(without("box-b"));
    expect(hiding(["box-a", "box-c"])).toEqual(without("box-a", "box-c"));
    // Every thing hidden takes the box with it.
    expect(hiding(["box-a", "box-b", "box-c"])).toEqual(without("box", "box-a", "box-b", "box-c"));
    expect(hiding(["back-1", "view-front", "arrow", "box-z", "boxes"])).toEqual(all);
    const cards = named("solids-cubes-plan");
    expect(parts(cards, ["box-3"]).map((p) => p.id)).not.toContain("box-3");
    expect(parts(cards, ["box-3"]).map((p) => p.id)).toContain("box");
  });

  test("leave out a button a step hides, each by its own name", () => {
    const sawn = named("views-4-key");
    expect(ids(sawn)).toContain("saw");
    expect(parts(sawn, ["saw", "box"]).map((p) => p.id)).toEqual(
      ids(sawn).filter((id) => id !== "saw" && !id.startsWith("box")),
    );
    const rolled = named("nets-4-key");
    expect(parts(rolled, ["roll"]).map((p) => p.id)).toEqual(
      ids(rolled).filter((id) => id !== "roll"),
    );
  });
});
