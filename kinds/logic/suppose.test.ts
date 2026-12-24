import { describe, expect, test } from "vitest";
import { logic } from "./index.ts";
import type { Move, Scene, State } from "./kind.ts";
import { pairsSupposed, supposedOf, supposition } from "./suppose.ts";

const read = (input: unknown): Scene => {
  const r = logic.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};

const at = { version: 0, seed: "0" };

const play = (scene: Scene, state: State, ...moves: Move[]) =>
  moves.reduce((s, move) => {
    const played = logic.play(scene, s, move, at);
    if (!played.ok) throw new Error(played.reason);
    return played.state;
  }, state);

const refusal = (scene: Scene, state: State, move: unknown) => {
  const played = logic.play(scene, state, move as Move, at);
  return played.ok ? null : played.reason;
};

// The fork of the lesson who has what: four houses in a row, Una given in house 4, Mae not next to
// Una, Teo not next to Mae; a slot under each house, and no goal, which its answer's scene has.
const fork = read({
  who: [
    { id: "lio", name: "Lio" },
    { id: "mae", name: "Mae" },
    { id: "teo", name: "Teo" },
    { id: "una", name: "Una" },
  ],
  what: { row: { picture: "house", count: 4 } },
  given: { una: "4" },
  clues: [
    { id: "mae-not-next-una", who: "mae", "not-next-to": "una" },
    { id: "teo-not-next-mae", who: "teo", "not-next-to": "mae" },
  ],
  box: ["lio", "mae", "teo"],
  operations: { fill: { into: "what" }, suppose: {} },
});

// The table of the lesson's key, a supposition tried on it.
const key = read({
  who: [
    { id: "kit", name: "Kit" },
    { id: "remy", name: "Remy" },
    { id: "zuri", name: "Zuri" },
  ],
  what: [
    { id: "drum", picture: "drum" },
    { id: "kite", picture: "kite" },
    { id: "robot", picture: "robot" },
  ],
  clues: [
    { id: "zuri-kite", who: "zuri", has: "kite" },
    { id: "kit-no-robot", who: "kit", not: "robot" },
  ],
  table: true,
  box: ["kit", "remy", "zuri"],
  operations: { suppose: {} },
});

describe("what a supposition gives", () => {
  test("lays the fork's three options as the brief plays them", () => {
    expect(supposition(fork, { mae: "3" })).toEqual({
      laid: [["mae", "3"]],
      derived: [],
      breaks: {
        clue: "mae-not-next-una",
        rings: [
          ["mae", "3"],
          ["una", "4"],
        ],
        stranded: null,
      },
    });
    expect(supposition(fork, { mae: "2" })).toEqual({
      laid: [["mae", "2"]],
      derived: [],
      breaks: {
        clue: "teo-not-next-mae",
        rings: [
          ["teo", "1"],
          ["teo", "3"],
        ],
        stranded: "teo",
      },
    });
    expect(supposition(fork, { mae: "1" })).toEqual({
      laid: [["mae", "1"]],
      derived: [
        ["lio", "2"],
        ["teo", "3"],
      ],
      breaks: null,
    });
  });

  test("on a table rings the cell of the clue broken, or the cells of the name left with none, or derives the rest", () => {
    expect(supposition(key, { kit: "robot" }).breaks).toEqual({
      clue: "kit-no-robot",
      rings: [["kit", "robot"]],
      stranded: null,
    });
    expect(supposition(key, { remy: "kite" })).toEqual({
      laid: [["remy", "kite"]],
      derived: [["zuri", "kite"]],
      breaks: {
        clue: "zuri-kite",
        // The kite the clue gives Zuri, which Remy holds.
        rings: [["zuri", "kite"]],
        stranded: "zuri",
      },
    });
    expect(supposition(key, { zuri: "kite" })).toEqual({
      laid: [["zuri", "kite"]],
      derived: [
        ["kit", "drum"],
        ["remy", "robot"],
      ],
      breaks: null,
    });
    // Every name supposed: each clue held against the pairs alone, nothing left to derive.
    expect(supposition(key, { kit: "drum", remy: "robot", zuri: "kite" })).toEqual({
      laid: [
        ["kit", "drum"],
        ["remy", "robot"],
        ["zuri", "kite"],
      ],
      derived: [],
      breaks: null,
    });
    // A pair that leaves the rest open derives only the names with one thing left.
    expect(supposition(key, { kit: "drum" }).derived).toEqual([
      ["remy", "robot"],
      ["zuri", "kite"],
    ]);
  });

  test("derives nothing and breaks nothing past the limit of work", () => {
    expect(supposition(fork, { mae: "1" }, 0)).toEqual({
      laid: [["mae", "1"]],
      derived: [],
      breaks: null,
    });
    expect(supposition(fork, { mae: "2" }, 0).breaks).toBeNull();
    // A clue the pairs break by themselves needs no derivation.
    expect(supposition(fork, { mae: "3" }, 0).breaks?.clue).toBe("mae-not-next-una");
  });
});

describe("the move", () => {
  test("starts with nothing supposed, a member only of a scene that plays suppose", () => {
    expect(logic.start(fork)).toEqual({ pairs: {}, chosen: null, supposed: null });
    expect(logic.start(read({ ...without(fork), operations: {} }))).toEqual({ chosen: null });
  });

  test("keeps the pairs under supposed, the names sorted, and changes nothing else", () => {
    const filled = play(fork, logic.start(fork), { fill: { at: "1", thing: "lio" } });
    const s = play(fork, filled, { suppose: { pairs: { teo: "3", mae: "1" } } });
    expect(s).toEqual({
      pairs: { lio: "1" },
      chosen: null,
      supposed: { pairs: { mae: "1", teo: "3" } },
    });
    expect(JSON.stringify(s.supposed)).toBe('{"pairs":{"mae":"1","teo":"3"}}');
    // The same again leaves it; another takes its place; a fill and a choice keep it.
    expect(play(fork, s, { suppose: { pairs: { mae: "1", teo: "3" } } })).toEqual(s);
    expect(play(fork, s, { suppose: { pairs: { mae: "2" } } }).supposed).toEqual({
      pairs: { mae: "2" },
    });
    const kept = play(fork, s, { fill: { at: "2", thing: "teo" } }, { choose: "mae" });
    expect(kept).toEqual({
      pairs: { lio: "1", teo: "2" },
      chosen: "mae",
      supposed: { pairs: { mae: "1", teo: "3" } },
    });
    expect(play(key, logic.start(key), { suppose: { pairs: { kit: "drum" } } })).toEqual({
      chosen: null,
      supposed: { pairs: { kit: "drum" } },
    });
  });

  test("refuses what names no pairs, a member the groups lack, a pair given and a thing twice", () => {
    const s = logic.start(fork);
    for (const [move, reason] of [
      [{ suppose: null }, "no-pairs"],
      [{ suppose: { pairs: {} } }, "no-pairs"],
      [{ suppose: { pairs: { mae: 1 } } }, "no-pairs"],
      [{ suppose: { pairs: { mae: "1" }, more: 1 } }, "no-pairs"],
      [{ suppose: { pairs: ["mae", "1"] } }, "no-pairs"],
      [{ suppose: { pairs: { mae: "5" } } }, "no-member"],
      [{ suppose: { pairs: { ivo: "1" } } }, "no-member"],
      [{ suppose: { pairs: { una: "3" } } }, "given"],
      [{ suppose: { pairs: { mae: "4" } } }, "given"],
      [{ suppose: { pairs: { mae: "1", teo: "1" } } }, "twice"],
    ] as const) {
      expect(refusal(fork, s, move), JSON.stringify(move)).toBe(reason);
    }
  });

  test("stands on a scene whose clues some match fits, or the scene is refused", () => {
    const scene = {
      ...without(fork),
      clues: [{ id: "una-not-right", who: "una", "not-at": ["4"] }],
      operations: { suppose: {} },
    };
    const r = logic.read(scene);
    expect(r.ok ? [] : r.errors).toEqual([
      {
        path: "/clues",
        message: "clues that some match fits, within the core of constraints' limit of work",
      },
    ]);
  });

  test("is no move the search lists", () => {
    const moves = logic.moves(fork, logic.start(fork));
    expect(moves.some((move) => "suppose" in move)).toBe(false);
    expect(logic.hasGoal(fork)).toBe(false);
  });
});

describe("a state from outside", () => {
  test("counts as none what names no pairs the scene takes, and a supposition where it plays none", () => {
    expect(supposedOf(fork, { chosen: null, supposed: { pairs: { mae: "2" } } })).toEqual({
      mae: "2",
    });
    for (const supposed of [null, 3, { pairs: { mae: "4" } }, { queue: ["mae"] }]) {
      expect(supposedOf(fork, { chosen: null, supposed }), JSON.stringify(supposed)).toBeNull();
    }
    expect(supposedOf(fork, null)).toBeNull();
    const none = read({ ...without(fork), operations: {} });
    expect(supposedOf(none, { chosen: null, supposed: { pairs: { mae: "2" } } })).toBeNull();
    // A supposition the state holds from outside is read as the kind would keep it.
    const outside = { pairs: {}, chosen: null, supposed: { pairs: { mae: "4" } } } as State;
    expect(play(fork, outside, { choose: "lio" }).supposed).toBeNull();
  });

  test("pairsSupposed reads the pairs the names sorted", () => {
    expect(pairsSupposed(fork, { pairs: { teo: "3", lio: "2" } })).toEqual({ lio: "2", teo: "3" });
  });
});

// The fork's scene as given, for a scene of it with other operations.
function without(scene: Scene): object {
  return {
    who: scene.who,
    what: { row: scene.row },
    given: Object.fromEntries(scene.given),
    clues: [
      { id: "mae-not-next-una", who: "mae", "not-next-to": "una" },
      { id: "teo-not-next-mae", who: "teo", "not-next-to": "mae" },
    ],
    box: scene.box,
  };
}
