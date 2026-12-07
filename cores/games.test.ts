import { readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { type Game, type GameGraph, gameGraph, gameProof, line, reply } from "./games.ts";
import { canonicalKey } from "./key.ts";
import type { Json } from "./kind.ts";
import { moveWork } from "./search.ts";

// A bag for the tests alone: balls of a few colours, drawn one at a time without looking, the bag
// giving the colour the child least wants. The state is how many of each colour are out, the
// colours in the scene's order, a colour with none out left out. The goal is k balls of a colour
// named, k of one colour, any, or one of each colour.
interface Bag {
  readonly balls: readonly (readonly [string, number])[];
  readonly goal: { readonly k: number; readonly of?: string } | { readonly each: true };
}
type Out = { readonly [colour: string]: number };
type Draw = { readonly draw: 1 };

const draw: Draw = { draw: 1 };
const big = { states: 10_000, work: Number.MAX_SAFE_INTEGER };

function bag(scene: Bag): Game<Out, Draw> {
  return {
    moves: () => [draw],
    answers: (state) =>
      scene.balls
        .filter(([colour, count]) => (state[colour] ?? 0) < count)
        .map(([colour]) => ({
          answer: colour,
          state: Object.fromEntries(
            scene.balls
              .map(([c]): [string, number] => [c, (state[c] ?? 0) + (c === colour ? 1 : 0)])
              .filter(([, n]) => n > 0),
          ),
        })),
    meets: (state) => {
      const goal = scene.goal;
      if ("each" in goal) {
        return scene.balls.every(([colour]) => (state[colour] ?? 0) > 0);
      }
      const counts = goal.of === undefined ? Object.values(state) : [state[goal.of] ?? 0];
      return counts.some((n) => n >= goal.k);
    },
  };
}

function solved<State extends Json, Move extends Json>(
  game: Game<State, Move>,
  start: State,
  limits = big,
): GameGraph<State, Move> {
  const result = gameGraph(game, start, limits);
  if (!result.ok) {
    throw new Error(`undecided: ${result.passes}`);
  }
  return result.graph;
}

// The brief's scenes of the lesson "Sure to get".
const riddle = bag({
  balls: [
    ["green", 4],
    ["yellow", 2],
  ],
  goal: { k: 1, of: "yellow" },
});
const key = bag({
  balls: [
    ["red", 4],
    ["blue", 3],
    ["yellow", 2],
  ],
  goal: { k: 1, of: "blue" },
});
const fork = bag({
  balls: [
    ["red", 4],
    ["green", 2],
    ["white", 1],
  ],
  goal: { k: 2 },
});
const short = bag({
  balls: [
    ["red", 3],
    ["blue", 2],
  ],
  goal: { k: 3, of: "blue" },
});

const steps = (...colours: string[]): Json[] => colours.map((answer) => ({ move: draw, answer }));

describe("the value of a bag and the bag's line", () => {
  test("the riddle: four green, then a yellow must come — 5", () => {
    expect(gameProof(solved(riddle, {}))).toEqual({
      key: 5,
      witness: { line: steps("green", "green", "green", "green", "yellow") },
      ends: [{ green: 4, yellow: 1 }],
    });
  });

  test("the key: four red and two yellow, then a blue — 7", () => {
    expect(gameProof(solved(key, {}))).toEqual({
      key: 7,
      witness: { line: steps("red", "red", "red", "red", "yellow", "yellow", "blue") },
      ends: [{ red: 4, blue: 1, yellow: 2 }],
    });
  });

  test("the fork: one of each colour, then the fourth must match — 4", () => {
    expect(gameProof(solved(fork, {}))).toEqual({
      key: 4,
      witness: { line: steps("red", "green", "white", "red") },
      ends: [{ red: 2, green: 1, white: 1 }],
    });
  });

  test("one of each colour", () => {
    const each = bag({
      balls: [
        ["red", 2],
        ["blue", 1],
      ],
      goal: { each: true },
    });
    expect(gameProof(solved(each, {}))).toMatchObject({
      key: 3,
      witness: { line: steps("red", "red", "blue") },
    });
  });

  test("a goal the bag can keep to the last ball is unreachable, the graph by layers", () => {
    const graph = solved(short, {});
    expect(gameProof(graph)).toEqual({
      key: "unreachable",
      witness: { layers: [1, 2, 3, 3, 2, 1] },
      ends: [],
    });
    expect(graph.nodes.every((node) => node.value === "unreachable" && node.best === null)).toBe(
      true,
    );
    expect(line(graph, {})).toBeUndefined();
  });

  test("a start that meets the goal is worth 0, with no step", () => {
    expect(gameProof(solved(key, { blue: 1 }))).toEqual({
      key: 0,
      witness: { line: [] },
      ends: [{ blue: 1 }],
    });
  });

  test("two runs give one graph and one proof", () => {
    const one = solved(key, {});
    const two = solved(key, {});
    expect(two.nodes).toEqual(one.nodes);
    expect(two.layers).toEqual(one.layers);
    expect(two.work).toBe(one.work);
    expect(gameProof(two)).toEqual(gameProof(one));
  });

  test("every state has its value, the line from it as long", () => {
    const graph = solved(key, {});
    expect(graph.nodes).toHaveLength(5 * 4 * 3);
    expect(graph.at({ red: 4, yellow: 2 })?.value).toBe(1);
    expect(graph.at({ red: 2 })?.value).toBe(5);
    expect(graph.at({ blue: 2 })?.value).toBe(0);
    for (const node of graph.nodes) {
      expect(line(graph, node.state)?.steps).toHaveLength(node.value as number);
    }
    expect(line(graph, { red: 3, yellow: 2 })).toEqual({
      steps: steps("red", "blue"),
      end: { red: 4, blue: 1, yellow: 2 },
    });
  });
});

describe("the bag's answer", () => {
  const graph = solved(key, {});

  test("is the colour of the greatest value, the first in the scene's order on a tie", () => {
    expect(reply(graph, {}, draw)).toEqual({ answer: "red", state: { red: 1 } });
    expect(reply(graph, { red: 4 }, draw)).toEqual({
      answer: "yellow",
      state: { red: 4, yellow: 1 },
    });
    expect(reply(graph, { red: 4, yellow: 2 }, draw)).toEqual({
      answer: "blue",
      state: { red: 4, blue: 1, yellow: 2 },
    });
  });

  test("once the goal is met, every answer is worth 0 and the first colour left comes", () => {
    expect(reply(graph, { blue: 1 }, draw)).toEqual({
      answer: "red",
      state: { red: 1, blue: 1 },
    });
    expect(reply(graph, { red: 4, blue: 1 }, draw)?.answer).toBe("blue");
  });

  test("is none where the state or the move is not the game's", () => {
    expect(reply(graph, { red: 9 }, draw)).toBeUndefined();
    expect(reply(graph, { red: 0.5 }, draw)).toBeUndefined();
    expect(reply(graph, {}, { draw: 2 } as unknown as Draw)).toBeUndefined();
    expect(reply(graph, {}, { draw: 1.5 } as unknown as Draw)).toBeUndefined();
    expect(reply(graph, { red: 4, blue: 3, yellow: 2 }, draw)).toBeUndefined();
    expect(graph.at({ red: 4, blue: 3, yellow: 2 })?.next).toEqual([]);
    expect(line(graph, { red: 9 })).toBeUndefined();
  });
});

// A game with a loop for the tests alone: from 0 a risky move answered by the goal, 1, or by 2,
// whence the child is sent back to 0, and a safe move to 3, one move from the goal. Where safe is
// left out, the adversary keeps the child in the loop though the goal is in the graph.
type Spot = number;
type Step = "risky" | "safe" | "go" | "back" | "also";
function loop(safe: boolean, also = false): Game<Spot, Step> {
  const ways: Record<string, readonly (readonly [Step, readonly Spot[]])[]> = {
    0: [["risky", [1, 2]], ...(safe ? [["safe", [3]] as const] : [])],
    2: [["back", [0]]],
    3: [["go", [1]], ...(also ? [["also", [1, 1]] as const] : [])],
  };
  return {
    moves: (spot) => (ways[spot] ?? []).map(([step]) => step),
    answers: (spot, step) =>
      (ways[spot]?.find(([s]) => s === step)?.[1] ?? []).map((to) => ({ answer: to, state: to })),
    meets: (spot) => spot === 1,
  };
}

describe("a game with a loop", () => {
  test("the child's best move is the first of the least value, the risky one past it", () => {
    const graph = solved(loop(true), 0);
    expect(graph.nodes.map((node) => [node.state, node.value, node.best])).toEqual([
      [0, 2, 1],
      [1, 0, null],
      [2, 3, 0],
      [3, 1, 0],
    ]);
    expect(reply(graph, 0, "risky")).toEqual({ answer: 2, state: 2 });
    expect(gameProof(graph)).toEqual({
      key: 2,
      witness: {
        line: [
          { move: "safe", answer: 3 },
          { move: "go", answer: 1 },
        ],
      },
      ends: [1],
    });
  });

  test("of two moves of one value the first is best, two answers into one state counted apart", () => {
    const graph = solved(loop(true, true), 3);
    expect(graph.at(3)?.best).toBe(0);
    expect(graph.at(3)?.next[1]?.answers).toEqual([
      { answer: 1, to: 1 },
      { answer: 1, to: 1 },
    ]);
  });

  test("a loop the adversary keeps the child in is unreachable, though the goal is in the graph", () => {
    const graph = solved(loop(false), 0);
    expect(graph.at(1)?.value).toBe(0);
    expect(graph.at(0)?.value).toBe("unreachable");
    expect(graph.at(2)?.value).toBe("unreachable");
    expect(reply(graph, 0, "risky")).toEqual({ answer: 2, state: 2 });
    expect(gameProof(graph)).toEqual({
      key: "unreachable",
      witness: { layers: [1, 2] },
      ends: [],
    });
  });

  test("a move one of whose answers leads to a dead end is worth nothing, the next one best", () => {
    const dead: Game<Spot, Step> = {
      moves: (spot) => (spot === 0 ? ["risky", "safe"] : []),
      answers: (_, step) =>
        (step === "risky" ? [1, 4] : [1]).map((to) => ({ answer: to, state: to })),
      meets: (spot) => spot === 1,
    };
    const graph = solved(dead, 0);
    expect(graph.at(4)?.value).toBe("unreachable");
    expect(graph.at(0)).toMatchObject({ value: 1, best: 1 });
    expect(reply(graph, 0, "risky")).toEqual({ answer: 4, state: 4 });
  });
});

describe("the limits", () => {
  const one = bag({ balls: [["red", 1]], goal: { k: 1 } });
  const work =
    (canonicalKey({}).length + moveWork) * 2 + canonicalKey({ red: 1 }).length + moveWork;

  test("count each move listed and each answer given, by its state's key", () => {
    expect(solved(one, {}).work).toBe(work);
    expect(gameGraph(one, {}, { states: 2, work })).toMatchObject({ ok: true });
    expect(gameGraph(one, {}, { states: 2, work: work - 1 })).toEqual({
      ok: false,
      undecided: "limit",
      passes: "work",
    });
    // Within the limit once the start's move is listed, past it once its answer is given.
    const listed = canonicalKey({}).length + moveWork;
    expect(gameGraph(one, {}, { states: 2, work: listed })).toMatchObject({ passes: "work" });
  });

  test("stop the graph past the states, and past the work before the answers are asked for", () => {
    expect(gameGraph(key, {}, { states: 59, work: big.work })).toEqual({
      ok: false,
      undecided: "limit",
      passes: "states",
    });
    expect(gameGraph(key, {}, { states: 60, work: big.work })).toMatchObject({ ok: true });
    let asked = 0;
    const counted: Game<Out, Draw> = {
      ...one,
      answers: (state, move) => {
        asked++;
        return one.answers(state, move);
      },
    };
    expect(gameGraph(counted, {}, { states: 2, work: 1 })).toMatchObject({ passes: "work" });
    expect(asked).toBe(0);
  });

  test("throw where a limit is no whole number from 1", () => {
    expect(() => gameGraph(one, {}, { states: 0, work: 1 })).toThrow(RangeError);
    expect(() => gameGraph(one, {}, { states: 1, work: 1.5 })).toThrow(/limit of work/);
  });
});

describe("the schema of vectors", () => {
  const schema = JSON.parse(readFileSync(new URL("./vector.schema.json", import.meta.url), "utf8"));
  const proof = new Ajv2020({ strict: true, strictTypes: false }).compile({
    ...schema.properties.proof,
    $defs: schema.$defs,
  });

  test("takes every form of proof the core gives", () => {
    for (const graph of [solved(key, {}), solved(short, {}), solved(key, { blue: 1 })]) {
      const json = gameProof(graph);
      expect(proof(json), JSON.stringify(proof.errors)).toBe(true);
    }
  });

  test("refuses a line that names an ask, a step short of its answer and a line beside a path", () => {
    const wrong: Json[] = [
      { key: 1, asks: "fewest", witness: { line: steps("blue") }, ends: [{ blue: 1 }] },
      { key: 1, witness: { line: [{ move: draw }] }, ends: [{ blue: 1 }] },
      { key: 1, witness: { line: [], path: [] }, ends: [{ blue: 1 }] },
      { key: 1, witness: { line: steps("blue") }, ends: [] },
      { key: -1, witness: { line: [] }, ends: [{}] },
    ];
    for (const json of wrong) {
      expect(proof(json), JSON.stringify(json)).toBe(false);
    }
  });
});
