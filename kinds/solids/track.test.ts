// A die on its track: each roll against a die turned in the hand, face by face; the die supposed,
// its right face told by its top and its front; the reading of a track; the goals of a face and of
// the prints, and the moves on and back.
import { describe, expect, test } from "vitest";
import { solids } from "./index.ts";
import type { State } from "./kind.ts";
import { rolledTo, type Standing, supposedDie, turnedTo, type Way, ways } from "./track.ts";

const die = (more: object = {}) => ({ id: "die", top: 1, front: 2, right: 3, ...more });
const scene = (track: object, more: object = {}) => ({ dice: [die()], track, ...more });
const cards = (...numbers: number[]) => numbers.map((number) => ({ number }));
const at = { version: 0, seed: "0" };

const read = (input: unknown) => {
  const r = solids.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};
const errorsOf = (input: unknown) => {
  const r = solids.read(input);
  return r.ok ? [] : r.errors.map((e) => `${e.path}: ${e.message}`);
};
const trackOf = (...list: Way[]) => {
  const { track } = read(scene({ ways: list }));
  if (track === null) throw new Error("no track");
  return track;
};

/** The six faces of a die as they go round in a roll, worked out face by face. */
function byHand(stands: Standing, way: Way): Standing {
  const { top, front, right } = stands;
  const six = { top, front, right, bottom: 7 - top, back: 7 - front, left: 7 - right };
  const cameFrom = {
    right: { top: "left", front: "front", right: "top" },
    left: { top: "right", front: "front", right: "bottom" },
    front: { top: "back", front: "top", right: "right" },
    back: { top: "front", front: "bottom", right: "right" },
  } as const;
  const now = cameFrom[way];
  return { top: six[now.top], front: six[now.front], right: six[now.right] };
}

describe("a roll", () => {
  test("turns the faces as a die in the hand does, four rolls one way back to the first", () => {
    const start = { top: 1, front: 2, right: 3 };
    for (const way of ways) {
      let now: Standing = start;
      for (let i = 0; i < 4; i++) {
        const next = rolledTo(now, way);
        expect(next, way).toEqual(byHand(now, way));
        now = next;
      }
      expect(now).toEqual(start);
    }
    expect(rolledTo(rolledTo(start, "right"), "left")).toEqual(start);
  });

  test("of the lesson's die goes 4 on top, 6, then 2", () => {
    expect(trackOf("right", "right", "back").stands).toEqual([
      { top: 1, front: 2, right: 3 },
      { top: 4, front: 2, right: 1 },
      { top: 6, front: 2, right: 4 },
      { top: 2, front: 1, right: 4 },
    ]);
  });
});

describe("a die supposed", () => {
  const track = trackOf("right");

  test("has its right told by its top and its front, or is none", () => {
    expect(turnedTo(track, { top: 4, front: 2 })).toEqual({ top: 4, front: 2, right: 1 });
    // The mirror image of the scene's die would have 4 on its right.
    expect(turnedTo(track, { top: 1, front: 2 })).toEqual({ top: 1, front: 2, right: 3 });
    for (const [top, front] of [
      [1, 6],
      [2, 2],
      [0, 3],
      [7, 3],
    ] as const) {
      expect(turnedTo(track, { top, front })).toBeNull();
    }
  });

  test("breaks the roll by its faces that differ, and lies nowhere past the track", () => {
    expect(supposedDie(track, 1, { top: 3, front: 2 })).toEqual({
      square: 2,
      stands: { top: 3, front: 2, right: 6 },
      breaks: ["top", "right"],
    });
    expect(supposedDie(track, 1, { top: 4, front: 2 })?.breaks).toEqual([]);
    expect(supposedDie(track, 2, { top: 4, front: 2 })).toBeNull();
  });
});

describe("the reading of a track", () => {
  test("lays its squares from the least place and the least row", () => {
    expect(trackOf("left", "front", "left").squares).toEqual([
      { x: 2, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 1 },
      { x: 0, y: 1 },
    ]);
  });

  test("refuses one that comes to a square twice, or to one the die hides", () => {
    expect(errorsOf(scene({ ways: ["right", "left"] }))).toEqual([
      "/track/ways/1: a square the track comes to once",
    ]);
    expect(errorsOf(scene({ ways: ["left", "back", "back"] }))).toEqual([
      "/track/ways: no square the die hides whole at the start",
    ]);
    const refused = ["/track/ways: a last square from which the die hides no print"];
    for (const ways of [
      ["front"],
      ["front", "right"],
      ["front", "front"],
      ["front", "front", "right"],
    ]) {
      expect(errorsOf(scene({ ways, prints: true })), String(ways)).toEqual(refused);
      expect(errorsOf(scene({ ways })), String(ways)).toEqual([]);
    }
    expect(errorsOf(scene({ ways: ["right"], log: false }))).toEqual(["/track/log: true"]);
    expect(errorsOf(scene({ ways: Array(7).fill("right") }))).toHaveLength(1);
  });

  test("takes one die in view, whose ID is no part of the track", () => {
    const ways = ["right"];
    expect(errorsOf({ dice: [die({ id: "roll-er" })], track: { ways } })).toEqual([
      "/dice/0/id: an ID that begins with no track or roll",
    ]);
    expect(errorsOf({ dice: [{ id: "low", face: 1 }], track: { ways } })).toEqual([
      "/dice: one die in view, which rolls along the track",
    ]);
    expect(errorsOf(scene({ ways }, { suppose: true }))).toEqual([]);
  });

  test("names what a goal lacks", () => {
    const track = { ways: ["right"] };
    const lands = (face: string, square: number) => ({ lands: { face, square } });
    const goal = (g: object, ...box: number[]) =>
      errorsOf(scene(track, { box: cards(...box), goal: g }));
    expect(goal(lands("top", 2), 4)).toEqual([]);
    expect(goal(lands("top", 1), 1)).toHaveLength(1);
    expect(goal(lands("side", 2), 1)).toHaveLength(1);
    expect(goal({ lands: 4 }, 4)).toHaveLength(1);
    expect(goal({ square: 9 }, 4)).toHaveLength(1);
    expect(goal(lands("top", 2), 5)).toEqual(["/box: a card of the dots, 4"]);
    expect(goal({ prints: true }, 5)).toEqual(["/box: a card of the prints added, 9"]);
    expect(goal({ seen: true }, 6)).toEqual(["/goal: a goal of a track: lands, prints, square"]);
  });
});

describe("the goals of a track", () => {
  test("read every face on a square, those out of sight too", () => {
    const at = (face: string) =>
      read(
        scene(
          { ways: ["right", "right", "back"] },
          { box: cards(1, 2, 3, 4, 5, 6), goal: { lands: { face, square: 4 } } },
        ),
      ).answer?.value;
    const faces = ["top", "front", "right", "bottom", "back", "left"];
    expect(faces.map(at)).toEqual([2, 1, 4, 5, 6, 3]);
  });

  test("add the prints of every square, the first and the last too", () => {
    const input = {
      dice: [die({ top: 4, front: 1, right: 5 })],
      track: { ways: ["right", "front", "front", "right", "right"] },
      box: cards(17, 20),
      goal: { prints: true },
    };
    expect(read(input).answer).toMatchObject({
      thing: "20",
      witness: { prints: [3, 5, 1, 2, 4, 5] },
    });
  });
});

describe("the moves of a track", () => {
  const own = read(
    scene(
      { ways: ["right", "right"] },
      {
        faces: [{ id: "low", of: "die", face: "bottom", label: "bottom" }],
        suppose: true,
      },
    ),
  );
  const start = solids.start(own);
  const play = (state: State, move: object) => solids.play(own, state, move as never, at);

  test("roll on and back a square at a time, a supposition cleared", () => {
    const supposed = play(start, { suppose: { front: 2, top: 3 } });
    expect(supposed).toMatchObject({ ok: true });
    const on = play(supposed.ok ? supposed.state : start, { roll: 2 });
    expect(on).toMatchObject({ ok: true, state: { square: 2, supposed: null } });
    expect(play(on.ok ? on.state : start, { roll: 1 })).toEqual({ ok: true, state: start });
    expect(play(start, { roll: 1 })).toEqual({ ok: false, reason: "not-next" });
    expect(play(start, { roll: 4 })).toEqual({ ok: false, reason: "no-square" });
    expect(play(start, { roll: "2" })).toEqual({ ok: false, reason: "not-a-move" });
  });

  test("refuse a state on no square, or of a die supposed past the last", () => {
    const notAState = { ok: false, reason: "not-a-state" };
    expect(play({ ...start, square: 4 }, { roll: 2 })).toEqual(notAState);
    const past = { ...start, square: 3, supposed: { top: 1, front: 2 } };
    expect(play(past, { roll: 2 })).toEqual(notAState);
  });

  test("list the squares next to the die's, and the dots of a flat face, no die supposed", () => {
    const listed = (square: number) =>
      solids.moves(own, { ...start, square }).filter((move) => "roll" in move);
    expect(listed(1)).toEqual([{ roll: 2 }]);
    expect(listed(2)).toEqual([{ roll: 1 }, { roll: 3 }]);
    expect(listed(3)).toEqual([{ roll: 2 }]);
    expect(solids.moves(own, start).filter((move) => "suppose" in move)).toHaveLength(6);
  });
});
