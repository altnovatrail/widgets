// What the panel of solids shows of the state: the parts in order with their labels in both
// languages; a square painted, a thing chosen, a number written on the plan and the square chosen
// there, the cubes put on a wall, the building turned and the eye's view with its ring, the dots a
// supposition lays and the faces that break it, each as a part's look and a figure; the parts a
// tap acts on, the marks in their order, and what the keys' cursor says.
import { describe, expect, test } from "vitest";
import { solids } from "../../kinds/solids/index.ts";
import type { State } from "../../kinds/solids/kind.ts";
import type { Lesson } from "../../shell/widget.ts";
import { none } from "./answer.ts";
import { layout } from "./layout.ts";
import { panelMarks, type ShownPart, shown, tapped } from "./showing.ts";
import type { Language } from "./text.ts";
import { named } from "./vectors.fixture.ts";

const on = (
  file: string,
  state: Partial<State> = {},
  square: string | null = null,
  lang: Language = "en",
) => {
  const scene = named(file);
  const l = layout(scene, 640, lang);
  const now = shown(scene, { ...solids.start(scene), ...state }, l, lang, square);
  return { ...now, part: (id: string) => now.parts.find((p) => p.id === id) as ShownPart };
};

describe("the parts", () => {
  test("come in order: towers with their cubes, the arrow, views with their squares, the box", () => {
    const ids = on("solids-lesson-key").parts.map((p) => p.id);
    expect(ids.slice(0, 4)).toEqual(["back-1", "back-1-1", "back-2", "back-2-1"]);
    expect(ids.indexOf("arrow")).toBeLessThan(ids.indexOf("view-front"));
    expect(ids.indexOf("view-front")).toBe(ids.indexOf("view-front-1-1") - 1);
    expect(ids.slice(-4)).toEqual(["box", "box-a", "box-b", "box-c"]);
  });

  test("are labelled in the text language", () => {
    expect(on("solids-lesson-key").part("front-1").label).toBe("Front row, place 1, 3 cubes");
    expect(on("solids-lesson-key", {}, null, "ru").part("front-1").label).toBe(
      "Передний ряд, место 1, 3 кубика",
    );
    expect(on("solids-lesson-key").part("arrow").label).toBe("Front");
    expect(on("cubes-and-dice-zara-and-leo").part("leo-front-2").label).toBe(
      "Front row, place 2, 3 cubes",
    );
  });
});

describe("the plan given", () => {
  test("stands for the building: the plan, its squares and the arrow, then the view, then the box", () => {
    const { parts, part } = on("solids-plan-given");
    const ids = parts.map((p) => p.id);
    expect(ids.slice(0, 11)).toEqual([
      "plan",
      ...["back", "middle", "front"].flatMap((row) => [1, 2, 3].map((p) => `plan-${row}-${p}`)),
      "arrow",
    ]);
    expect(ids).not.toContain("back-2");
    expect(ids[11]).toBe("view-left");
    expect(part("plan-front-2")).toMatchObject({ label: "Front row, place 2: 5", look: "5" });
    expect(part("arrow").label).toBe("Front");
  });

  test("lays what makes a view on the squares of its towers", () => {
    const scene = named("solids-plan-given");
    const l = layout(scene, 640, "en");
    const makers = { ...none, makers: ["back-2"], faded: ["back-1"] };
    const looks = shown(scene, solids.start(scene), l, "en", null, makers).figures.map(
      (f) => f.look,
    );
    expect(looks.filter((look) => look === "maker")).toHaveLength(1);
    expect(looks.filter((look) => look === "plan-faded")).toHaveLength(1);
  });
});

describe("what the state shows", () => {
  test("a square painted, and a thing chosen", () => {
    const now = on("solids-lesson-key", { painted: { front: ["1-1"] }, chosen: "b" });
    expect(now.part("view-front-1-1").look).toBe("filled");
    expect(now.part("view-front-1-2").look).toBe("");
    expect(now.part("box-b").look).toBe("chosen");
    expect(now.figures.filter((f) => f.look === "square filled")).toHaveLength(1);
  });

  test("a number written on the plan and the square chosen there", () => {
    const now = on("solids-cubes-plan", { filled: { "back-1": 2 } }, "front-2");
    expect(now.part("plan-back-1").look).toBe("2");
    expect(now.part("plan-front-2").look).toBe("chosen");
    expect(now.figures.some((f) => f.look === "plan-chosen")).toBe(true);
    expect(
      now.figures.some((f) => f.el === "text" && f.look === "plan-number" && f.text === "2"),
    ).toBe(true);
  });

  test("the cubes put on a wall, its towers saying their cubes", () => {
    const now = on("cubes-and-dice-wall-one-longer", { added: { "front-2": 1, "front-4": 2 } });
    expect(now.part("front-4").look).toBe("2 cubes");
    expect(now.part("front-4-2").look).toBe("put on");
    expect(now.part("front-4").outline?.length).toBeGreaterThan(0);
    expect(now.part("front-2-2").label).toBe("Front row, place 2, cube 2 from the table, put on");
    expect(now.figures.some((f) => f.look.includes("added"))).toBe(true);
  });

  test("the building turned from the eye and the eye's view with its ring beside Ben's", () => {
    const front = on("solids-lesson-fork", { eye: "front" });
    expect(front.part("eye").label).toBe("The view from the eye: columns 1, 3 and 2");
    expect(front.figures.filter((f) => f.look === "ring")).toHaveLength(2);
    expect(front.parts.some((p) => p.id === "arrow")).toBe(true);
    const back = on("solids-lesson-fork", { eye: "back" });
    expect(back.figures.filter((f) => f.look === "ring")).toHaveLength(0);
    expect(back.parts.some((p) => p.id === "arrow")).toBe(false);
    expect(on("solids-lesson-fork").parts.some((p) => p.id === "eye")).toBe(false);
  });

  test("a supposition's dots on the flat face and the faces in sight that break it", () => {
    const now = on("solids-dice-fork", { supposed: { face: "bottom", dots: 3 } });
    expect(now.part("face-bottom").look).toBe("supposed 3 dots");
    expect(now.part("die-top").look).toBe("breaks the supposition");
    expect(now.part("die-front").look).toBe("");
    expect(now.figures.filter((f) => f.look === "ring")).toHaveLength(2);
    expect(on("solids-dice-fork").part("face-bottom").look).toBe("");
  });

  test("a cut taken, a layer lifted and what a layer holds then", () => {
    const now = on("solids-block-cases", { taken: ["well"], lifted: [3] });
    expect(now.part("cut-well").look).toBe("taken out");
    expect(now.part("cut-gate").look).toBe("");
    expect(now.part("layer-3").look).toBe("lifted");
    expect(now.part("layer-2").look).toBe("");
    expect(on("views-3-key").part("layer-2").label).toBe("Layer 2 from the table, 8 cubes");
    const cut = on("views-3-fork", { taken: ["front", "side"] });
    expect(cut.part("layer-2").label).toBe("Layer 2 from the table, 6 cubes");
    expect(cut.part("cut-front").label).toBe("The first tunnel");
    expect(on("solids-block-cases").part("arrow").label).toBe("Front");
  });

  test("a square folded by the face it stands on, and the cube so far", () => {
    const start = on("nets-3-key");
    expect(start.part("net-apple")).toMatchObject({ label: "Apple", look: "bottom" });
    expect(start.part("net-sun").look).toBe("");
    const now = on("nets-3-key", { folded: ["star", "sun", "cloud"] });
    expect(["star", "sun", "cloud"].map((id) => now.part(`net-${id}`).look)).toEqual([
      "back",
      "right",
      "top",
    ]);
    expect(now.part("folded").look).toContain("top: Cloud");
    const twice = on("nets-3-no-net", { folded: ["a", "b", "c", "e", "f"] });
    const looks = ["a", "b", "c", "e", "f"].map((id) => twice.part(`net-${id}`).look);
    expect(looks.filter((look) => look.includes(","))).toHaveLength(2);
    expect(twice.part("net-a").label).toBe("Square 1");
  });

  test("the whole net alone where a learner folds none", () => {
    const ids = on("nets-3-which-cube").parts.map((p) => p.id);
    expect(ids).not.toContain("folded");
    expect(ids[0]).toBe("net");
  });
});

describe("the marks", () => {
  test("name the parts a tap acts on; a look and a supposition none", () => {
    expect(tapped({ move: { paint: "view-front-1-1" } })).toEqual(["view-front-1-1"]);
    expect(tapped({ move: { choose: "b" } })).toEqual(["box-b"]);
    expect(tapped({ move: { fill: { at: "back-2", number: 2 } } })).toEqual([
      "plan-back-2",
      "box-2",
    ]);
    expect(tapped({ move: { add: "front-4" } })).toEqual(["front-4"]);
    expect(tapped({ move: { take: "well" } })).toEqual(["cut-well"]);
    expect(tapped({ move: { lift: 2 } })).toEqual(["layer-2"]);
    expect(tapped({ move: { fold: "star" } })).toEqual(["net-star"]);
    expect(tapped({ move: { look: "back" } })).toEqual([]);
    expect(tapped({ move: { suppose: { face: "bottom", dots: 3 } } })).toEqual([]);
  });

  test("lay the thing chosen first, then a lesson's parts, the highlights and the cursor", () => {
    const state = { painted: {}, chosen: "a", eye: null } as State;
    const lesson = { parts: ["front-1"] } as unknown as Lesson<State, never>;
    expect(panelMarks(state, lesson, ["arrow"], "box-b")).toEqual([
      { id: "box-a", kind: "chosen" },
      { id: "front-1", kind: "lesson" },
      { id: "arrow", kind: "highlight" },
      { id: "box-b", kind: "cursor" },
    ]);
    expect(panelMarks({ ...state, chosen: null }, undefined, [], undefined)).toEqual([]);
  });
});
