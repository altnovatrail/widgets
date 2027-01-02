import { describe, expect, test } from "vitest";
import type {
  BoardScene,
  BoatScene,
  JugScene,
  RoadScene,
  Scene,
  ThingsScene,
  TrainScene,
} from "../../kinds/moves/scene.ts";
import { act, barWords, movedParts, movedSaid, refused, states, undoes } from "./gesture.ts";
import { layout } from "./layout.ts";
import { isOwn } from "./ownPanel.ts";
import { partsOf } from "./shown.ts";
import { moverName, paceSaid } from "./text.ts";
import { plain as named, PLAIN, plainOf as sceneOf, seenOf, vectors } from "./vectors.fixture.ts";

const pour = (from: string, to: string) => ({ pour: { from, to } });
const key = named("moves-pouring-key");
const dry = named("moves-pouring-three-jugs");
const fork = named("moves-pouring-fork");
const road = named("moves-motion-key");
const told = named("moves-pouring-followed");

describe("a tap", () => {
  test("on two parts is one move, from the first to the second", () => {
    expect(act(key, "jug-big", "tap", "en")).toEqual({ move: { fill: "big" } });
    expect(act(key, "tap", "jug-big", "en")).toEqual({ move: { fill: "big" } });
    expect(act(key, "sink", "jug-big", "en")).toEqual({ move: { empty: "big" } });
    expect(act(key, "jug-small", "jug-big", "en")).toEqual({ move: pour("big", "small") });
  });

  test("on a number of a riddle's row chooses it, and on the button of a road runs a minute", () => {
    const riddle = named("moves-motion-riddle");
    expect(act(riddle, "number-12", undefined, "en")).toEqual({ move: { choose: 12 } });
    expect(act(named("moves-motion-key"), "minute", undefined, "en")).toEqual({
      move: { minute: 1 },
    });
    expect(movedParts({ move: { choose: 12 } })).toEqual(["number-12"]);
    expect([undoes(riddle), barWords(riddle, "en")]).toEqual([false, []]);
  });

  test("on the first chooses it and says what to tap next, and on it again lets it go", () => {
    expect(act(key, "tap", undefined, "en")).toEqual({
      choose: "tap",
      says: "Which jug to fill? Tap it.",
    });
    expect(act(key, "jug-big", undefined, "ru")).toEqual({
      choose: "jug-big",
      says: "Куда вылить? Нажми на кувшин или на раковину.",
    });
    expect(act(dry, "jug-nine", undefined, "en")).toMatchObject({
      says: "Which jug to pour it into? Tap it.",
    });
    expect(act(key, "jug-big", "jug-big", "en")).toEqual({ choose: undefined, says: "" });
  });

  test("on a jug first says only what the scene plays", () => {
    const jugs = [
      { id: "small", capacity: 3 },
      { id: "big", capacity: 8 },
    ];
    const says = (...moves: string[]) => {
      const scene = sceneOf({ jugs, tap: true, moves });
      const act1 = act(scene, "jug-big", undefined, "en");
      if (!("says" in act1)) throw new Error("a choice");
      // The line under the panel keeps room for it.
      expect(barWords(scene, "en")).toContain(act1.says);
      return act1.says;
    };
    expect(says("fill")).toBe("Tap the water tap to fill it.");
    expect(says("empty")).toBe("Tap the sink to empty it.");
    expect(says("fill", "empty")).toBe("Fill it at the tap or empty it at the sink.");
    expect(says("fill", "pour")).toBe("Which jug to pour it into? Tap it.");
    expect(says("empty", "pour")).toBe("Where to pour it? Tap a jug or the sink.");
  });

  test("on the sink first says to tap a jug, whatever was chosen but a jug", () => {
    for (const chosen of [undefined, "tap"]) {
      expect(act(key, "sink", chosen, "en")).toEqual({
        choose: undefined,
        says: "First tap the jug to empty.",
      });
    }
  });

  test("on another jug chooses it where the scene pours none", () => {
    const fills = sceneOf({
      jugs: [
        { id: "a", capacity: 3 },
        { id: "b", capacity: 5 },
      ],
      tap: true,
      moves: ["fill", "empty"],
    });
    expect(act(fills, "jug-a", "jug-b", "en")).toMatchObject({ choose: "jug-a" });
  });

  test("on a way lays it, and on the button runs a minute", () => {
    expect(act(fork, "way-big-first", undefined, "en")).toEqual({ move: { lay: "big-first" } });
    expect(act(road, "minute", undefined, "en")).toEqual({ move: { minute: 1 } });
  });

  test("lands on the parts a move goes between", () => {
    expect(movedParts({ move: { fill: "big" } })).toEqual(["tap", "jug-big"]);
    expect(movedParts({ move: { empty: "big" } })).toEqual(["jug-big", "sink"]);
    expect(movedParts({ move: pour("big", "small") })).toEqual(["jug-big", "jug-small"]);
    expect(movedParts({ move: { lay: "one" } })).toEqual(["way-one"]);
    expect(movedParts({ move: { minute: 4 } })).toEqual(["minute"]);
    expect([states({ minute: 4 }), states({ fill: "big" })]).toEqual([4, 1]);
  });
});

describe("what the panel says", () => {
  const saidAfter = (scene: Scene, ...played: Parameters<typeof seenOf>[1] & object) => {
    const seen = seenOf(scene, played);
    const l = layout(scene, 298);
    const log = l.logs.at(-1);
    if (log === undefined) throw new Error("a log");
    return movedSaid(seen, log, partsOf(seen, l, PLAIN), "en");
  };

  test("of a move is the line it wrote, for a screen reader alone", () => {
    expect(saidAfter(key, { fill: "big" })).toEqual({
      words: "line 1, tap → 8 L jug: 0 L, 8 L",
      seen: false,
    });
    expect(saidAfter(road, { minute: 1 }).words).toBe("line 1, 7 m, 5 m, 72 m");
    expect(saidAfter(fork, { lay: "big-first" }).words).toBe("Start with the 5, 6");
  });

  test("of a line the log held already is that, for the eye too, and the move stands", () => {
    expect(saidAfter(key, { fill: "big" }, { empty: "big" })).toEqual({
      words: "The log has this line already: #0.",
      seen: true,
    });
  });

  test("of a line the log has pushed out of sight is that it had it, by its number", () => {
    const short = { ...key, log: 2 };
    const back = [
      { fill: "big" },
      { fill: "small" },
      { empty: "big" },
      { empty: "small" },
    ] as const;
    expect(saidAfter(short, ...back).words).toBe("The log had this line before: #0.");
    expect(saidAfter(key, ...back).words).toBe("The log has this line already: #0.");
  });

  test("of a move off those told is that the list has another", () => {
    expect(saidAfter(told, { fill: "four" })).toMatchObject({ seen: true });
    expect(saidAfter(told, { fill: "ten" }).words).toBe("line 1, tap → 10 L jug: 10 L, 0 L");
  });

  test("of a refusal is why, in both languages, for every code a tap may bring", () => {
    for (const lang of ["en", "ru"] as const) {
      const words = [
        ...["empty", "full"].map((r) => refused(key, r, lang)),
        ...["met", "road-ends", "too-long"].map((r) => refused(road, r, lang)),
      ];
      expect(new Set(words).size).toBe(5);
      expect(words).not.toContain("");
    }
    expect(refused(key, "no-jug", "en")).toBe("");
    expect(refused(road, "no-number", "en")).toBe("");
    const hours = named("moves-motion-bus-lorry-still-apart");
    expect(refused(hours, "too-long", "en")).toBe("That is 60 hours already.");
    expect(refused(hours, "too-long", "ru")).toBe("Прошло уже 60 часов.");
  });

  test("keeps the room of its words on every scene a tap may be refused on", {
    timeout: 60_000,
  }, () => {
    for (const { file, scene } of vectors) {
      if (isOwn(scene)) {
        // A rest written and a view changed are never refused a tap.
        const moved = scene.mode === "days" ? scene.meet : scene.moves.length > 0;
        expect(undoes(scene), file).toBe(moved);
        if (barWords(scene, "ru").length > 0) expect(moved, file).toBe(true);
        continue;
      }
      const some = barWords(scene, "ru").length > 0;
      const plays = {
        jugs: () => (scene as JugScene).moves.length > 0,
        road: () => (scene as RoadScene).minute,
        boat: () => (scene as BoatScene).cross,
        things: () => (scene as ThingsScene).turn,
        train: () => (scene as TrainScene).second,
        board: () => (scene as BoardScene).wipe,
      };
      expect(some, file).toBe(plays[scene.mode]());
      expect(undoes(scene), file).toBe(some);
    }
    expect(barWords(dry, "en")).not.toContain("Which jug to fill? Tap it.");
    expect(barWords(told, "en")).toContain("The list has another move here. Undo takes you back.");
  });

  test("of jugs with names calls none a jug: a bucket may be among them", () => {
    const rain = named("moves-pouring-rain-bucket");
    expect(refused(rain, "full", "en")).toBe("It is full.");
    expect(refused(rain, "full", "ru")).toBe("Здесь уже полно.");
    expect(refused(rain, "empty", "ru")).toBe("Здесь пусто.");
    expect(refused(key, "full", "ru")).toBe("Этот кувшин полный.");
    const says = (scene: JugScene | RoadScene, part: string) => {
      const does = act(scene, part, undefined, "ru");
      return "says" in does ? does.says : "";
    };
    expect(says(rain, "jug-bucket")).toBe("Куда вылить? Нажми туда.");
    expect(says(key, "jug-big")).toBe("Куда вылить? Нажми на кувшин или на раковину.");
    expect(says(named("moves-pouring-sea-water"), "jug-a")).toBe("Куда перелить? Нажми туда.");
    for (const lang of ["en", "ru"] as const) {
      expect(barWords(rain, lang).join(" ")).not.toMatch(/jug|кувшин/i);
    }
  });

  test("names a mover as the scene does, or by its picture, and says a late start", () => {
    const [car] = (named("moves-motion-before") as RoadScene).road.movers;
    expect(moverName(car, "ru")).toBe("Машина");
    const [, bicycle] = (named("moves-motion-late") as RoadScene).road.movers;
    expect(paceSaid(bicycle, { clock: null, unit: "m" }, "ru")).toBe(
      "Велосипед: 100 м в минуту, ждёт 4 мин →",
    );
    expect(paceSaid(bicycle, { clock: null, unit: "m" }, "en")).toBe(
      "Bicycle: 100 m each minute, waits 4 min →",
    );
    expect(paceSaid(bicycle, { clock: null, unit: "km" }, "en")).toBe(
      "Bicycle: 100 km each hour, waits 4 h →",
    );
    expect(paceSaid(bicycle, { clock: null, unit: "km" }, "ru")).toBe(
      "Велосипед: 100 км в час, ждёт 4 ч →",
    );
  });
});
