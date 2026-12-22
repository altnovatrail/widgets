// The plan of solids: the floor's squares seen from above at the brief's sizes — 36 by 36 on a
// phone, 108 by 72 for two rows of three, 56 on an iPad —, the back row at the top, the ground
// framed and the rest dotted, the numbers the state writes, the square chosen marked; each square
// its part and its label; on every scene vector that lays the plan; and the solver's answer
// written over what a square holds. The plan given in place of the building: every square framed,
// each tower's number, the arrow under the front row, and what makes a view on its squares.
import { describe, expect, test } from "vitest";
import { solids } from "../../kinds/solids/index.ts";
import type { Rows } from "../../kinds/solids/views.ts";
import { groundOf, layGivenPlan, layPlan, planAnswer, planMakers, planPart } from "./plan.ts";
import { SIZES } from "./sizes.ts";
import { named, vectors, within } from "./vectors.fixture.ts";

const phone = SIZES.phone;
const origin = { x: 10, y: 20 };

describe("the plan", () => {
  test("lays the key's floor of two rows of three at 36 by 36, 108 by 72, the back row at the top", () => {
    const scene = named("solids-cubes-plan");
    const plan = layPlan(scene.rows as Rows, scene.ground, {}, null, phone, origin, "en");
    expect(plan).toMatchObject({ id: "plan", label: "Plan" });
    expect(plan.box).toEqual({ x: 10, y: 20, width: 108, height: 72 });
    expect(plan.squares.map((q) => q.id)).toEqual([
      "plan-back-1",
      "plan-back-2",
      "plan-back-3",
      "plan-front-1",
      "plan-front-2",
      "plan-front-3",
    ]);
    expect(plan.squares[1]?.box).toEqual({ x: 46, y: 20, width: 36, height: 36 });
    expect(plan.squares[3]?.box).toEqual({ x: 10, y: 56, width: 36, height: 36 });
    const ipad = layPlan(scene.rows as Rows, scene.ground, {}, null, SIZES.ipad, origin, "en");
    expect(ipad.box).toEqual({ x: 10, y: 20, width: 168, height: 112 });
  });

  test("frames the five squares the statement names and dots the one it leaves out", () => {
    const scene = named("solids-cubes-plan");
    const plan = layPlan(scene.rows as Rows, scene.ground, {}, null, phone, origin, "en");
    expect(plan.squares.filter((q) => !q.ground).map((q) => q.square)).toEqual(["front-1"]);
    const looks = plan.figures.map((f) => f.look);
    expect(looks.filter((l) => l === "plan-square")).toHaveLength(1);
    expect(looks.filter((l) => l === "plan-square framed")).toHaveLength(5);
    // The dotted square is drawn first, so a framed neighbour's edge lies over it.
    expect(looks[0]).toBe("plan-square");
    // The class "ground" is a view's ground, filled with ink: no square of the plan wears it.
    expect(looks.flatMap((l) => l.split(" "))).not.toContain("ground");
    expect(plan.squares[3]?.label).toBe("Front row, place 1: not in the building");
    expect(groundOf([[1, 2]], "row")).toEqual(new Set(["front-1", "front-2"]));
  });

  test("writes the state's numbers on the ground and marks the square chosen", () => {
    const scene = named("solids-cubes-plan");
    const plan = layPlan(
      scene.rows as Rows,
      scene.ground,
      { "back-1": 2, "back-2": 1 },
      "back-3",
      phone,
      origin,
      "ru",
    );
    const numbers = plan.figures.filter((f) => f.look === "plan-number");
    expect(numbers.map((f) => (f.el === "text" ? [f.text, f.x, f.y, f.size] : null))).toEqual([
      ["2", 28, 38, 20],
      ["1", 64, 38, 20],
    ]);
    expect(plan.squares[0]).toMatchObject({ number: 2, label: "Задний ряд, место 1: 2" });
    expect(plan.squares[2]).toMatchObject({ number: null, label: "Задний ряд, место 3: пусто" });
    const chosen = plan.figures.filter((f) => f.look === "plan-chosen");
    expect(chosen).toHaveLength(1);
    expect(chosen[0]).toMatchObject({ x: 82 + 3.6, y: 20 + 3.6 });
    // A square off the ground is never marked, nor written on.
    const off = layPlan(scene.rows as Rows, scene.ground, {}, "front-1", phone, origin, "en");
    expect(off.figures.some((f) => f.look === "plan-chosen")).toBe(false);
  });

  test("writes the answer on each square of the ground that does not hold it, over a ground of its own", () => {
    const scene = named("solids-cubes-plan");
    const answer = { "back-1": 2, "back-2": 2, "back-3": 1, "front-1": 3, "front-2": 1 };
    const plan = layPlan(
      scene.rows as Rows,
      scene.ground,
      { "back-1": 2, "back-2": 1 },
      "back-2",
      phone,
      origin,
      "en",
    );
    const figures = planAnswer(plan, answer, phone);
    // The back left holds its 2; the front left is off the ground; the front right has no answer.
    expect(figures.map((f) => f.look)).toEqual([
      "plan-answer",
      "plan-number answer",
      "plan-answer",
      "plan-number answer",
      "plan-answer",
      "plan-number answer",
    ]);
    expect(figures[0]).toEqual({
      el: "rect",
      look: "plan-answer",
      x: 46 + 3.6,
      y: 20 + 3.6,
      width: 36 - 7.2,
      height: 36 - 7.2,
      rx: 0,
    });
    expect(figures[1]).toEqual({
      el: "text",
      look: "plan-number answer",
      x: 64,
      y: 38,
      size: 20,
      text: "2",
    });
    expect(figures.flatMap((f) => (f.el === "text" ? [f.text] : []))).toEqual(["2", "1", "1"]);
    expect(planAnswer(plan, {}, phone)).toEqual([]);
  });

  test("given, frames every square of three rows, writes each tower's number and lays the arrow under it", () => {
    const scene = named("solids-plan-given");
    const arrow = { sizes: phone.arrow, word: "Front" };
    const plan = layGivenPlan(scene.rows as Rows, arrow, phone, origin, "en");
    expect(plan.box).toEqual({ x: 10, y: 20, width: 108, height: 108 });
    expect(plan.squares.map((q) => q.square)).toEqual([
      ...["back-1", "back-2", "back-3"],
      ...["middle-1", "middle-2", "middle-3"],
      ...["front-1", "front-2", "front-3"],
    ]);
    const looks = plan.figures.map((f) => f.look);
    expect(looks.filter((l) => l === "plan-square framed")).toHaveLength(9);
    expect(plan.figures.flatMap((f) => (f.el === "text" ? [f.text] : []))).toEqual([
      ...["2", "4", "1", "3", "2", "1", "5"],
      "Front",
    ]);
    expect(looks.filter((l) => l === "arrow")).toHaveLength(2);
    expect(plan.squares[4]?.label).toBe("Middle row, place 2: none");
    expect(plan.squares[7]?.label).toBe("Front row, place 2: 5");
    // The arrow stands under the front row's middle, and the room holds the plan and the arrow.
    const tip = plan.arrow as { x: number; y: number; width: number; height: number };
    expect(tip.y).toBeGreaterThanOrEqual(plan.box.y + plan.box.height);
    expect(within(plan.box, plan.room)).toBe(true);
    expect(within(tip, plan.room)).toBe(true);
    const ru = layGivenPlan(scene.rows as Rows, null, phone, origin, "ru");
    expect(ru.arrow).toBeNull();
    expect(ru.room).toEqual(ru.box);
    expect(ru.squares[4]?.label).toBe("Средний ряд, место 2: пусто");
  });

  test("given, outlines the squares of the towers that make a view and veils the others", () => {
    const scene = named("solids-plan-given");
    const plan = layGivenPlan(scene.rows as Rows, null, phone, origin, "en");
    const drawn = planMakers(plan, ["back-2", "middle-1"], ["front-1"], phone);
    expect(drawn.map((f) => f.look)).toEqual(["maker", "maker", "plan-faded"]);
    expect(drawn[0]).toMatchObject({ x: 46 + 3.6, y: 20 + 3.6, width: 36 - 7.2 });
    expect(drawn[2]).toMatchObject({ x: 10, y: 92, width: 36, height: 36 });
    expect(planMakers(plan, [], [], phone)).toEqual([]);
  });

  test("lays every scene vector's plan within its box, each square a finger's size", {
    timeout: 60_000,
  }, () => {
    let laid = 0;
    for (const { scene } of vectors) {
      if (!scene.plan || scene.rows === null) continue;
      laid++;
      const filled = solids.start(scene).filled ?? {};
      for (const s of [phone, SIZES.ipad]) {
        const plan = layPlan(scene.rows, scene.ground, filled, null, s, origin, "en");
        for (const q of plan.squares) {
          expect(within(q.box, plan.box)).toBe(true);
          expect(q.box.width).toBeGreaterThanOrEqual(24);
          expect(q.id).toBe(planPart(q.square));
        }
      }
    }
    expect(laid).toBeGreaterThanOrEqual(2);
  });
});
