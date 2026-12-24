// What the solver's showings of solids lay, read off the scene: the answer — the thing of the box
// that answers, the view a goal asks painted in its grids to paint or asked, the plan's numbers
// and the dots of the face asked —, what makes a view from a side or from above, two showings of
// one version as one, and their marks; and what the panel draws of them — the towers outlined and
// faded, the squares of the answer over their grid, the numbers on the plan's squares, the dots on
// the flat face, the ring within the thing chosen.
import { describe, expect, test } from "vitest";
import { solids } from "../../kinds/solids/index.ts";
import type { State } from "../../kinds/solids/kind.ts";
import {
  answerShown,
  joined,
  makersShown,
  markBox,
  none,
  type Showing,
  showingMarks,
} from "./answer.ts";
import { countShown, hiddenShown } from "./counting.ts";
import { layout } from "./layout.ts";
import { markBox as panelMarkBox, type ShownPart, shown } from "./showing.ts";
import { named, within } from "./vectors.fixture.ts";

describe("the answer", () => {
  test("rings the thing that answers, and paints the view a goal asks in each grid of its side", () => {
    expect(answerShown(named("views-tall-one-at-back"))).toEqual({
      ...none,
      things: ["box-d"],
      squares: {
        q: ["1-1", "2-1", "2-2", "2-3", "3-1", "3-2"],
        front: ["1-1", "2-1", "2-2", "2-3", "3-1", "3-2"],
      },
    });
    expect(answerShown(named("solids-lesson-key-from-above"))).toEqual({
      ...none,
      things: ["box-c"],
      squares: { top: ["1-1", "1-2", "2-2", "3-1"] },
    });
  });

  test("outlines on a net the square asked and the one across from it", () => {
    const shows = answerShown(named("nets-3-key"));
    expect(shows).toEqual({
      ...none,
      things: ["box-umbrella"],
      makers: ["net-rocket", "net-umbrella"],
    });
    const scene = named("nets-3-key");
    const now = shown(
      scene,
      solids.start(scene),
      layout(scene, 640, "en"),
      "en",
      null,
      shows as Showing,
    );
    const outlined = now.figures.flatMap((f) => (f.look === "maker" && f.el === "rect" ? [f] : []));
    expect(outlined).toHaveLength(2);
    expect(
      within(outlined[0] as never, now.parts.find((p) => p.id === "net-rocket")?.box as never),
    ).toBe(true);
  });

  test("paints no grid of another side than the goal's, and none for a goal of a side, a building or a number", () => {
    expect(answerShown(named("solids-lesson-key"))).toEqual({ ...none, things: ["box-a"] });
    expect(answerShown(named("views-felipe-draws-nells-towers"))).toEqual({
      ...none,
      things: ["box-back"],
    });
    expect(answerShown(named("views-building-from-two-sides"))).toEqual({
      ...none,
      things: ["box-a"],
    });
    expect(answerShown(named("cubes-and-dice-hidden-cube"))).toEqual({
      ...none,
      things: ["box-8"],
    });
    expect(answerShown(named("cubes-and-dice-hidden-faces"))).toEqual({
      ...none,
      things: ["box-12"],
    });
  });

  test("lays the dots across on the flat face asked, beside the card ringed", () => {
    expect(answerShown(named("cubes-and-dice-die-bottom"))).toEqual({
      ...none,
      things: ["box-3"],
      dots: { bottom: 3 },
    });
  });

  test("writes each tower's height on its square where the goal is the plan, which no thing answers", () => {
    expect(answerShown(named("solids-cubes-plan"))).toEqual({
      ...none,
      plan: { "back-1": 2, "back-2": 2, "back-3": 1, "front-2": 1, "front-3": 1 },
    });
  });

  test("outlines the layers to lift, which no thing answers, lifted or not", () => {
    const scene = named("views-3-key-lift");
    const shows = answerShown(scene) as Showing;
    expect(shows).toEqual({ ...none, makers: ["layer-2"] });
    const l = layout(scene, 640, "en");
    for (const lifted of [[], [2]]) {
      const state = { ...solids.start(scene), lifted };
      const now = shown(scene, state, l, "en", null, shows);
      const layer = now.parts.find((p) => p.id === "layer-2");
      expect(now.figures.filter((f) => f.look === "maker")).toHaveLength(
        layer?.outline?.length ?? 0,
      );
      expect(now.parts).toEqual(shown(scene, state, l, "en", null).parts);
    }
  });

  test("outlines the squares to fold, which no thing answers, folded or not", () => {
    const scene = named("nets-3-key-walls");
    const shows = answerShown(scene) as Showing;
    const walls = ["net-rocket", "net-boat", "net-cat"];
    expect(shows).toEqual({ ...none, makers: walls });
    const l = layout(scene, 640, "en");
    for (const folded of [[], ["rocket", "boat", "cat"]]) {
      const state = { ...solids.start(scene), folded };
      const now = shown(scene, state, l, "en", null, shows);
      const outlined = now.figures.flatMap((f) =>
        f.look === "maker" && f.el === "rect" ? [f] : [],
      );
      expect(outlined).toHaveLength(3);
      for (const [i, id] of walls.entries()) {
        expect(outlined[i]).toMatchObject(now.parts.find((p) => p.id === id)?.box as object);
      }
      expect(now.parts).toEqual(shown(scene, state, l, "en", null).parts);
    }
  });

  test("is refused with no goal", () => {
    expect(answerShown(named("solids-lesson-fork"))).toBe("no-goal");
    expect(answerShown(named("solids-dice-fork"))).toBe("no-goal");
  });
});

describe("what makes a view", () => {
  test("from a side: each column's tower, the others faded", () => {
    expect(makersShown(named("solids-lesson-key"), "front")).toEqual({
      ...none,
      makers: ["front-1", "back-2", "front-3"],
      faded: ["back-1"],
    });
    // Ben stood behind: the low tower at the back left makes his right column, the front right
    // tower none.
    expect(makersShown(named("solids-lesson-fork"), "back")).toEqual({
      ...none,
      makers: ["back-3", "front-2", "back-1"],
      faded: ["front-3"],
    });
  });

  test("from above: every tower, none faded", () => {
    expect(makersShown(named("solids-lesson-key"), "top")).toEqual({
      ...none,
      makers: ["back-1", "back-2", "front-1", "front-3"],
    });
  });

  test("with no side given, the goal's view or the side that answers it", () => {
    expect(makersShown(named("solids-lesson-key"), undefined)).toEqual({
      ...none,
      makers: ["front-3", "back-2", "front-1"],
      faded: ["back-1"],
    });
    expect(makersShown(named("views-felipe-draws-nells-towers"), undefined)).toEqual({
      ...none,
      makers: ["back-3", "back-2", "back-1"],
      faded: ["front-1"],
    });
  });

  test("on a plan given, the towers of three rows that make the view from the goal's side", () => {
    expect(makersShown(named("solids-plan-given"), undefined)).toEqual({
      ...none,
      makers: ["back-2", "middle-1", "front-2"],
      faded: ["back-1", "back-3", "middle-3", "front-1"],
    });
  });

  test("is refused with no building drawn in depth, and with no side where the goal names none", () => {
    expect(makersShown(named("cubes-and-dice-die-bottom"), "front")).toBe("no-building");
    expect(makersShown(named("cubes-and-dice-wall-of-four"), "front")).toBe("no-building");
    expect(makersShown(named("views-building-from-two-sides"), "front")).toBe("no-building");
    expect(makersShown(named("solids-lesson-fork"), undefined)).toBe("no-side");
    expect(makersShown(named("cubes-and-dice-hidden-cube"), undefined)).toBe("no-side");
  });
});

describe("two showings of one version", () => {
  test("lay what either lays, a tower outlined by either faded by neither", () => {
    const front = makersShown(named("solids-lesson-key"), "front") as Showing;
    const left = makersShown(named("solids-lesson-key"), "left") as Showing;
    const answer = answerShown(named("solids-lesson-key")) as Showing;
    const both = joined(joined(front, left), answer);
    expect(both.things).toEqual(["box-a"]);
    expect(new Set(both.makers)).toEqual(new Set(["front-1", "back-2", "front-3", "back-1"]));
    expect(both.faded).toEqual([]);
    expect(joined(answer, none)).toEqual(answer);
    const top = answerShown(named("solids-lesson-key-from-above")) as Showing;
    expect(joined(top, { ...none, squares: { top: ["1-1"] } }).squares).toEqual({ top: ["1-1"] });
  });

  test("lay the hidden cube once, the count and the answer beside it", () => {
    const scene = named("solids-cubes-key");
    const hidden = hiddenShown(scene, "front") as Showing;
    const count = countShown(scene, "front") as Showing;
    const all = joined(joined(hidden, count), answerShown(scene) as Showing);
    expect(all).toEqual({ ...count, things: ["box-7"] });
    expect(all.out).toEqual(["back-2-1"]);
    const plan = answerShown(named("solids-cubes-plan")) as Showing;
    expect(joined(plan, { ...none, plan: { "back-1": 3 }, dots: { bottom: 3 } })).toEqual({
      ...plan,
      plan: { ...plan.plan, "back-1": 3 },
      dots: { bottom: 3 },
    });
  });

  test("mark the thing that answers within the ring of the thing chosen", () => {
    expect(showingMarks({ ...none, things: ["box-a"], makers: ["front-1"] })).toEqual([
      { id: "box-a", kind: "answer" },
    ]);
    const cell = { x: 100, y: 200, width: 56, height: 56 };
    const chosen = panelMarkBox("box-a", cell, "chosen");
    const answer = markBox("box-a", cell, "answer");
    expect(answer.x - chosen.x).toBe(4);
    expect(chosen.x + chosen.width - (answer.x + answer.width)).toBe(4);
    expect(within(answer, cell)).toBe(true);
    expect(markBox("front-1", cell, "highlight")).toEqual(
      panelMarkBox("front-1", cell, "highlight"),
    );
  });
});

describe("what the panel draws of a showing", () => {
  const on = (file: string, showing: Showing, state: Partial<State> = {}) => {
    const scene = named(file);
    const l = layout(scene, 640, "en");
    const now = shown(scene, { ...solids.start(scene), ...state }, l, "en", null, showing);
    return { ...now, part: (id: string) => now.parts.find((p) => p.id === id) as ShownPart };
  };

  test("fades the towers a view does not show, and outlines those that make it along their faces", () => {
    const scene = named("solids-lesson-key");
    const plain = on("solids-lesson-key", none);
    const made = on("solids-lesson-key", makersShown(scene, "front") as Showing);
    const faded = made.figures.filter((f) => f.look.split(" ").includes("faded"));
    // The low tower at the back left shows only the corner of its top.
    expect(faded.length).toBeGreaterThan(0);
    expect(faded.every((f) => f.look === "cube-top faded")).toBe(true);
    const outlined = made.figures.filter((f) => f.look === "maker");
    const polygons = ["front-1", "back-2", "front-3"].flatMap((id) => made.part(id).outline ?? []);
    expect(outlined).toHaveLength(polygons.length);
    // Nothing moves: every part stands where it stood with no showing.
    expect(made.parts).toEqual(plain.parts);
    expect(plain.figures.some((f) => f.look === "maker" || f.look.includes("faded"))).toBe(false);
  });

  test("paints the squares of an answer over the very squares of the grid, and over a view asked", () => {
    const scene = named("views-tall-one-at-back");
    const now = on("views-tall-one-at-back", answerShown(scene) as Showing);
    const painted = now.figures.filter((f) => f.look === "answer-square");
    expect(painted).toHaveLength(12);
    const boxes = painted.map((f) =>
      f.el === "rect" ? { x: f.x, y: f.y, width: f.width, height: f.height } : undefined,
    );
    for (const square of ["1-1", "2-3", "3-2"]) {
      expect(boxes).toContainEqual(now.part(`view-front-${square}`).box);
    }
    const asked = now.part("view-q").box;
    expect(boxes.filter((b) => b !== undefined && within(b, asked))).toHaveLength(6);
  });

  test("writes the plan's answer over what the learner wrote, a square that holds it left as it is", () => {
    const scene = named("solids-cubes-plan");
    const showing = answerShown(scene) as Showing;
    const now = on("solids-cubes-plan", showing, { filled: { "back-1": 2, "back-2": 1 } });
    const texts = now.figures.flatMap((f) =>
      f.el === "text" && f.look === "plan-number answer" ? [{ x: f.x, y: f.y, text: f.text }] : [],
    );
    // The back left holds its 2 already; the back middle's 1 is covered, and 2 written over it.
    expect(texts.map((t) => t.text)).toEqual(["2", "1", "1", "1"]);
    const covers = now.figures.filter((f) => f.look === "plan-answer");
    expect(covers).toHaveLength(4);
    const square = now.part("plan-back-2").box;
    expect(texts[0]).toMatchObject({
      x: square.x + square.width / 2,
      y: square.y + square.height / 2,
    });
    const cover = covers[0];
    expect(cover?.el === "rect" && within(cover, square)).toBe(true);
    const looks = now.figures.map((f) => f.look);
    expect(looks.lastIndexOf("plan-number")).toBeLessThan(looks.indexOf("plan-answer"));
    expect(now.parts).toEqual(
      on("solids-cubes-plan", none, { filled: { "back-1": 2, "back-2": 1 } }).parts,
    );
  });

  test('lays the answer\'s dots on the flat face in place of its "?", and of dots supposed', () => {
    const scene = named("cubes-and-dice-die-bottom");
    const now = on("cubes-and-dice-die-bottom", answerShown(scene) as Showing);
    expect(now.figures.filter((f) => f.look === "die-dot answer")).toHaveLength(3);
    expect(now.figures.some((f) => f.look === "flat-ask")).toBe(false);
    expect(on("cubes-and-dice-die-bottom", none).figures.some((f) => f.look === "flat-ask")).toBe(
      true,
    );
    // A supposition's dots give way to the answer's, and its rings with them; the part still
    // says what the state holds.
    const fork = on(
      "solids-dice-fork",
      { ...none, dots: { bottom: 1 } },
      { supposed: { face: "bottom", dots: 6 } },
    );
    expect(fork.figures.filter((f) => f.look === "die-dot answer")).toHaveLength(1);
    expect(fork.figures.some((f) => f.look === "die-dot faded")).toBe(false);
    expect(fork.figures.some((f) => f.look === "ring")).toBe(false);
    expect(
      on("solids-dice-fork", none, { supposed: { face: "bottom", dots: 6 } }).figures.filter(
        (f) => f.look === "ring",
      ),
    ).toHaveLength(2);
    expect(fork.part("face-bottom").look).toBe("supposed 6 dots");
  });
});
