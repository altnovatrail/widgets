// What a view lays: the water, the numbers and the log on jugs and on a road, a number hidden asked
// in its place, a line the log held tinted, the answer's lines in green, a moment of a motion, and
// what each part says.
import { describe, expect, test } from "vitest";
import { proofJson, prove } from "../../cores/search.ts";
import { moves } from "../../kinds/moves/index.ts";
import type { Move, State } from "../../kinds/moves/kind.ts";
import { parts as kindParts } from "../../kinds/moves/parts.ts";
import type { JugScene, Scene } from "../../kinds/moves/scene.ts";
import type { Item, Over } from "./items.ts";
import { layout } from "./layout.ts";
import type { Seen } from "./rows.ts";
import { answerShown, NOTHING, nextShown, type Showing } from "./showings.ts";
import { answered, logRows, partsOf, showingMarks, shownItems, targetsOf } from "./shown.ts";
import { plain as named, noSolver, PLAIN, seenOf, textsOf, vectors } from "./vectors.fixture.ts";

const pour = (from: string, to: string) => ({ pour: { from, to } });
const key = named("moves-pouring-key");
const road = named("moves-motion-key");
const told = named("moves-pouring-followed");
const fork = named("moves-pouring-fork");

const items = (seen: Seen, over: Partial<Over> = {}): Item[] =>
  shownItems(seen, layout(seen.scene, 298), { ...PLAIN, ...over });
const looks = (all: readonly Item[], look: string): number =>
  all.filter((item) => "el" in item && item.look === look).length;
const lookOf = (seen: Seen, id: string, over: Partial<Over> = {}) =>
  partsOf(seen, layout(seen.scene, 298), { ...PLAIN, ...over }).find((p) => p.id === id);

/** The solver's answers from a state, of the best path alone. */
const solverOf = (scene: Scene, path: readonly Move[]) => (state: State) => () => {
  const from = seenOf(scene, path, state);
  return {
    ok: true,
    answers: { distance: path.length, best: from.trail?.moves ?? [] },
  } as never;
};

test("reports the kind's parts, each once and in its order, on every vector at every state", {
  timeout: 60_000,
}, () => {
  for (const { file, scene, states } of vectors) {
    const l = layout(scene, 298);
    for (const state of states) {
      const ids = partsOf({ scene, state }, l, PLAIN).map((part) => part.id);
      expect(ids, file).toEqual(kindParts(scene).map((part) => part.id));
    }
  }
});

describe("jugs", () => {
  test("lay the water, what each takes and holds, and the log's numbers", () => {
    const seen = seenOf(key, [{ fill: "big" }, pour("big", "small")]);
    const all = items(seen);
    expect(textsOf(all, "takes")).toEqual(["3 L", "8 L"]);
    expect(textsOf(all, "level")).toEqual(["3 L", "5 L"]);
    expect(looks(all, "water")).toBe(2);
    expect(looks(items(seenOf(key)), "water")).toBe(0);
    expect(textsOf(all, "num")).toEqual(["0", "0", "0", "8", "3", "5"]);
    // The signs: each jug in the head, then the big one filled, then poured into the small one.
    expect(textsOf(all, "sign-face")).toEqual(["3", "8", "8", "8", "3"]);
    expect(textsOf(items(seenOf(named("moves-pouring-named")), { lang: "ru" }), "takes")).toEqual([
      ...["A · 7 л", "B · 4 л", "C · 3 л"],
    ]);
    const rain = seenOf(named("moves-pouring-rain-bucket"), [
      { fill: "jug" },
      pour("jug", "bucket"),
    ]);
    expect(lookOf(rain, "jug-bucket")).toMatchObject({ label: "bucket, 10 L", look: "9 L" });
    expect(lookOf(rain, "log.2")?.look).toBe("7 L jug → bucket, 10 L: 0 L, 9 L");
    expect(lookOf(rain, "jug-jug", { lang: "ru" })?.label).toBe("кувшин 7 л");
  });

  test("tint the last line and the one it repeats, never at a moment of a motion", () => {
    const seen = seenOf(key, [{ fill: "big" }, { empty: "big" }]);
    expect(looks(items(seen), "row-same")).toBe(2);
    const moment = { at: [0, 4], way: null, back: 0 };
    expect(looks(items(seen, { moment }), "row-same")).toBe(0);
    expect(looks(items(seenOf(key, [{ fill: "big" }])), "row-same")).toBe(0);
  });

  test("ask a number a step hides in its place, and report no part of it", () => {
    const seen = seenOf(key, [{ fill: "big" }]);
    const hidden = new Set(["level-big", "log.1.big"]);
    const all = items(seen, { hidden });
    expect(textsOf(all, "level")).toEqual(["0 L", "?"]);
    expect(textsOf(all, "num")).toEqual(["0", "0", "0", "?"]);
    expect(lookOf(seen, "level-big", { hidden })).toBeUndefined();
    expect(lookOf(seen, "jug-big", { hidden })?.look).toBe("");
    expect(lookOf(seen, "log.1", { hidden })?.look).toBe("tap → 8 L jug: 0 L, ?");
  });

  test("ask the number after the moves told, blank until the learner gets there", () => {
    const all = items(seenOf(told, [{ fill: "ten" }]));
    expect(textsOf(all, "num")).toEqual(["0", "0", "10", "0", "?"]);
    const done = items(seenOf(told, (told as JugScene).goal?.asks === "after" ? toldMoves() : []));
    expect(textsOf(done, "num").slice(-2)).toEqual(["2", "4"]);
  });

  test("fill each way's own log as it is laid", () => {
    const seen = seenOf(fork, [{ lay: "small-first" }]);
    const l = layout(fork, 298);
    expect(l.logs.map((log) => logRows(seen, log, {}).length)).toEqual([9, 1]);
    expect(lookOf(seen, "way-small-first")).toMatchObject({ label: "Start with the 3", look: "8" });
    expect(lookOf(seen, "way-big-first.1")?.look).toBe("");
    // The first line of the way is written, and the rest as the motion comes to them.
    const moment = { at: [3, 0], way: "small-first", back: 7 };
    expect(logRows(seen, l.logs[0] as never, { moment })).toHaveLength(2);
    expect(logRows(seen, l.logs[1] as never, { moment })).toHaveLength(1);
  });

  test("take a tap on the tap, the jugs and the sink where the scene plays them, and on ways to lay", () => {
    const ids = (scene: Scene, played: Move[] = []) =>
      targetsOf(seenOf(scene, played), layout(scene, 298)).map(({ id }) => id);
    expect(ids(key)).toEqual(["tap", "jug-small", "jug-big", "sink"]);
    expect(ids(named("moves-pouring-three-jugs"))).toEqual(["jug-nine", "jug-five", "jug-four"]);
    expect(ids(named("moves-jugs-look"))).toEqual([]);
    expect(ids(fork, [{ lay: "big-first" }])).toEqual(["way-small-first"]);
    expect(ids(road)).toEqual(["minute"]);
    expect(ids(named("moves-road-look"))).toEqual([]);
  });

  test("say the part chosen", () => {
    expect(lookOf(seenOf(key), "jug-big", { chosen: ["jug-big"] })).toMatchObject({
      label: "8 L jug",
      look: "0 L, chosen",
    });
    expect(lookOf(seenOf(key), "tap", { lang: "ru", chosen: ["tap"] })?.look).toBe("выбрано");
  });
});

const toldMoves = (): readonly Move[] => {
  const { goal } = told as JugScene;
  return goal?.asks === "after" ? goal.moves : [];
};

describe("a road", () => {
  test("lays the paces, the gap, a point for each minute and the button", () => {
    const seen = seenOf(road, [{ minute: 2 }]);
    const all = items(seen);
    expect(textsOf(all, "pace")).toEqual(["Dog: 7 m each minute →", "Cat: 5 m each minute ←"]);
    expect(textsOf(all, "gap")).toEqual(["60 m"]);
    expect(looks(all, "step")).toBe(6);
    expect(textsOf(all, "button-face")).toEqual(["+1 minute"]);
    expect(lookOf(seen, "mover-dog")).toMatchObject({ label: "Dog", look: "14 m" });
    expect(lookOf(seen, "log.2")?.look).toBe("14 m, 10 m, 60 m");
    expect(lookOf(seen, "log.2.gap")).toMatchObject({
      label: "line 2, between them",
      look: "60 m",
    });
  });

  test("shows the last lines once they are more than its room, by their minutes", () => {
    const seen = seenOf(named("moves-motion-fork"), [{ minute: 14 }]);
    expect(textsOf(items(seen), "log-n")).toEqual(["11", "12", "13", "14"]);
    expect(lookOf(seen, "log.3")?.label).toBe("line 14");
  });

  test("asks the gap a step hides, and says what a minute does at the tutor's showing", () => {
    const hidden = new Set(["gap"]);
    expect(textsOf(items(seenOf(road), { hidden }), "gap")).toEqual(["?"]);
    const showing: Showing = { ...NOTHING, minute: true };
    expect(textsOf(items(seenOf(road), { showing }), "minute-said")).toEqual([
      "Closer by 7 + 5 = 12 m each minute",
    ]);
  });

  test("told in kilometres says them and hours wherever it says metres and minutes", () => {
    const far = named("moves-motion-bus-lorry-still-apart");
    const seen = seenOf(far, [{ minute: 4 }]);
    const over = { lang: "ru", showing: { ...NOTHING, minute: true } } as const;
    const all = items(seen, over);
    expect(textsOf(all, "pace")).toEqual(["Автобус: 40 км в час →", "Грузовик: 50 км в час ←"]);
    expect(textsOf(all, "gap")).toEqual(["60 км"]);
    expect(textsOf(all, "button-face")).toEqual(["+1 час"]);
    expect(textsOf(all, "log-head")).toEqual(["ч"]);
    expect(lookOf(seen, "minute")).toMatchObject({ label: "+1 hour" });
    expect(lookOf(seen, "log.1")?.look).toBe("160 km, 200 km, 60 km");
    const first = { ...seen, state: moves.start(far) };
    expect(textsOf(items(first, over), "minute-said")).toEqual(["Ближе на 40 + 50 = 90 км за час"]);
  });

  test("of a riddle lays its numbers, the one chosen ringed and said, and no log", () => {
    const riddle = named("moves-motion-riddle");
    const seen = seenOf(riddle, [{ choose: 6 }]);
    const all = items(seen);
    expect(textsOf(all, "option-face")).toEqual(["4", "6", "12", "90"]);
    expect([looks(all, "option-chosen"), looks(all, "log"), looks(all, "button")]).toEqual([
      1, 0, 0,
    ]);
    expect(lookOf(seen, "number-6")).toMatchObject({ label: "6", look: "chosen" });
    expect(lookOf(seen, "number-4")?.look).toBe("");
    expect(looks(items(seenOf(riddle)), "option-chosen")).toBe(0);
    const ids = targetsOf(seen, layout(riddle, 298)).map(({ id }) => id);
    expect(ids).toEqual(["number-4", "number-6", "number-12", "number-90"]);
  });

  test("stands between two minutes at a moment, the lines not reached yet not written", () => {
    const seen = seenOf(road, [{ minute: 3 }]);
    const moment = { at: [0.5], way: null, back: 2 };
    expect(textsOf(items(seen, { moment }), "log-n")).toEqual(["0", "1"]);
    expect(looks(items(seen, { moment }), "step")).toBe(2);
  });
});

test("the log says how many moves were made, those that left it among them", () => {
  const minutes = seenOf(named("moves-motion-fork"), [{ minute: 14 }]);
  expect(lookOf(minutes, "log")?.look).toBe("14");
  const loops = Array.from({ length: 5 }, () => [{ fill: "big" }, { empty: "big" }]).flat();
  expect(lookOf(seenOf(key, loops), "log")?.look).toBe("10");
  expect(lookOf(seenOf(key), "log")?.look).toBe("");
});

test("two jugs of the same litres have each its own sign in the log", () => {
  const largest = named("moves-pouring-largest");
  expect(textsOf(items(seenOf(largest)), "sign-face")).toEqual(["Б", "В", "19"]);
});

describe("the answer", () => {
  const shownOf = (seen: Seen, solver: (s: State) => () => never = () => noSolver as never) => {
    const showing = answerShown(seen, solver(seen.state));
    if (typeof showing === "string") throw new Error(showing);
    return showing;
  };

  test("lays the lines still to make under those made, and rings the litres measured", () => {
    const seen = seenOf(key, [{ fill: "big" }]);
    const path = [pour("big", "small"), { empty: "small" }, pour("big", "small")];
    const showing = shownOf(seen, solverOf(key, path));
    const all = items(seen, { showing });
    expect(textsOf(all, "answer")).toEqual(["3", "5", "0", "5", "3", "2"]);
    const l = layout(key, 298);
    expect(answered(seen, l, showing)).toEqual(["log.4.big"]);
    expect(lookOf(seen, "log.4.big", { showing })?.look).toBe("2 L, answer");
    expect(showingMarks(seen, l, { ...PLAIN, showing })).toEqual([
      { id: "log.4.big", kind: "answer" },
    ]);
    expect(showingMarks(seen, l, PLAIN)).toEqual([]);
  });

  test("rings no jug the amount is not asked in", () => {
    const { proof } = { proof: proofJson(prove(moves, { ...jsonOf("moves-pouring-named") }, "0")) };
    expect(proof).toMatchObject({ key: 5 });
    const scene = named("moves-pouring-named");
    const seen = seenOf(scene, [], { holds: { a: 5, b: 0, c: 2 } });
    const showing: Showing = { ...NOTHING, answer: { path: [] } };
    expect(answered(seen, layout(scene, 298), showing)).toEqual(["log.0.a"]);
  });

  test("fills the moves told", () => {
    const seen = seenOf(told, [{ fill: "ten" }]);
    const showing = shownOf(seen);
    expect(textsOf(items(seen, { showing }), "answer")).toEqual(["6", "4", "6", "0", "2", "4"]);
    expect(answered(seen, layout(told, 298), showing)).toEqual(["log.4.ten"]);
  });

  test("runs the minutes to the meeting, and rings the gap at the minute asked", () => {
    const start = seenOf(road);
    const path = Array.from({ length: 7 }, () => ({ minute: 1 }));
    const met = shownOf(start, solverOf(road, path));
    expect(answered(start, layout(road, 298), met)).toEqual(["log.3"]);
    const apart = named("moves-motion-apart");
    const seen = seenOf(apart, [{ minute: 2 }]);
    const showing = shownOf(seen);
    expect(textsOf(items(seen, { showing }), "answer")).toHaveLength(12);
    expect(answered(seen, layout(apart, 298), showing)).toEqual(["log.6.gap"]);
    expect(answered(seen, layout(apart, 298), NOTHING)).toEqual([]);
  });

  test("rings the parts of the next move, and says so", () => {
    const seen = seenOf(told, [{ fill: "ten" }]);
    const next = nextShown(seen, noSolver) as Showing;
    const marks = showingMarks(seen, layout(told, 298), { ...PLAIN, showing: next }).map(
      ({ id }) => id,
    );
    expect(marks).toEqual(["jug-ten", "jug-four"]);
    expect(lookOf(seen, "jug-four", { showing: next })?.look).toBe("0 L, next");
  });
});

function jsonOf(file: string): object {
  const { goal, jugs, log, moves: played } = named(file) as JugScene;
  if (goal?.asks !== "amount") throw new Error("an amount");
  return {
    jugs: jugs.map(({ id, capacity, holds }) => ({ id, capacity, holds })),
    moves: played,
    log,
    goal: { amount: { litres: goal.litres, ...(goal.in === null ? {} : { in: goal.in }) } },
  };
}
