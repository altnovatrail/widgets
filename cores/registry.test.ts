import { describe, expect, test } from "vitest";
import type { SceneError } from "./kind.ts";
import {
  checkRegistry,
  dispatch,
  inRegistryOrder,
  readGoal,
  readPart,
  takeName,
} from "./registry.ts";

describe("checkRegistry", () => {
  test("takes a major.minor version and new snake_case names", () => {
    expect(() =>
      checkRegistry("k", "1.0", [{ name: "paint" }, { name: "fill_all" }]),
    ).not.toThrow();
  });

  test("refuses a version that is not major.minor", () => {
    expect(() => checkRegistry("k", "1", [])).toThrow('the version of k is "major.minor": 1');
    expect(() => checkRegistry("k", "01.2", [])).toThrow("major.minor");
  });

  test("refuses a name given twice or not in snake_case", () => {
    expect(() => checkRegistry("k", "1.0", [{ name: "a" }, { name: "a" }])).toThrow(
      "an operation's or a goal's name is new and in snake_case: a",
    );
    expect(() => checkRegistry("k", "1.0", [{ name: "Paint" }])).toThrow("snake_case: Paint");
  });
});

describe("takeName", () => {
  test("adds a new name and names what it refuses", () => {
    const taken = new Set(["marks"]);
    takeName(taken, "path", "a member of the state");
    expect([...taken]).toEqual(["marks", "path"]);
    expect(() => takeName(taken, "path", "a member of the state")).toThrow(
      "a member of the state is new and in snake_case: path",
    );
    expect(() => takeName(taken, "9x", "a counter's name")).toThrow("a counter's name is new");
  });
});

describe("readPart", () => {
  test("gives the options read", () => {
    const errors: SceneError[] = [];
    expect(readPart(() => 3, {}, "/operations/a", errors)).toEqual({ options: 3 });
    expect(errors).toEqual([]);
  });

  test("keeps the part's own error alone", () => {
    const errors: SceneError[] = [];
    const read = (_: unknown, path: string, errs: SceneError[]) => {
      errs.push({ path, message: "own" });
      return undefined;
    };
    expect(readPart(read, {}, "/operations/a", errors)).toBeUndefined();
    expect(errors).toEqual([{ path: "/operations/a", message: "own" }]);
  });

  test("names an error where the part names none", () => {
    const errors: SceneError[] = [];
    expect(readPart(() => undefined, {}, "/goal/g", errors)).toBeUndefined();
    expect(errors).toEqual([{ path: "/goal/g", message: "parameters the kind cannot read" }]);
  });
});

describe("readGoal", () => {
  const goals = new Map([["reach", { name: "reach" }]]);
  const read = (_: { name: string }, value: unknown) => value;

  test("is null where the scene has no goal", () => {
    const errors: SceneError[] = [];
    expect(readGoal(undefined, goals, errors, read)).toBeNull();
    expect(errors).toEqual([]);
  });

  test("reads the one goal named", () => {
    const errors: SceneError[] = [];
    expect(readGoal({ reach: { at: 2 } }, goals, errors, read)).toEqual({
      goal: { name: "reach" },
      options: { at: 2 },
    });
    expect(errors).toEqual([]);
  });

  test("refuses no map, more than one goal and a name the kind has not", () => {
    const errors: SceneError[] = [];
    expect(readGoal([], goals, errors, read)).toBeNull();
    expect(readGoal({ reach: {}, other: {} }, goals, errors, read)).toBeNull();
    expect(readGoal({}, goals, errors, read)).toBeNull();
    expect(readGoal({ other: {} }, goals, errors, read)).toBeNull();
    expect(errors.map((e) => e.path)).toEqual(["/goal", "/goal", "/goal", "/goal/other"]);
    expect(errors.slice(1).map((e) => e.message)).toEqual([
      "one goal, by its name",
      "one goal, by its name",
      "no goal of the kind has this name",
    ]);
  });

  test("reads nothing where what the goal reads against did not read", () => {
    const errors: SceneError[] = [];
    expect(readGoal({ reach: {} }, goals, errors, undefined)).toBeNull();
    expect(errors).toEqual([]);
  });

  test("names an error where the goal's parameters do not read", () => {
    const errors: SceneError[] = [];
    expect(readGoal({ reach: {} }, goals, errors, () => undefined)).toBeNull();
    expect(errors).toEqual([{ path: "/goal/reach", message: "parameters the kind cannot read" }]);
  });
});

describe("inRegistryOrder", () => {
  test("keeps the registry's order, not the scene's", () => {
    const ops = [{ name: "a" }, { name: "b" }, { name: "c" }];
    const chosen = new Map<string, unknown>([
      ["c", 3],
      ["a", 1],
    ]);
    expect(inRegistryOrder(ops, chosen)).toEqual([
      { op: { name: "a" }, options: 1 },
      { op: { name: "c" }, options: 3 },
    ]);
  });
});

describe("dispatch", () => {
  const a = { name: "a" };
  const b = { name: "b" };
  const known = new Map([
    ["a", a],
    ["b", b],
  ]);
  const allowed = [{ op: a, options: 7 }];
  const play = (op: { name: string }, options: unknown, held: unknown) =>
    ({ ok: true, state: { op: op.name, options, held } }) as const;

  test("plays the move by the operation it names, with the scene's options", () => {
    expect(dispatch(allowed, known, { a: [1, 2] }, play)).toEqual({
      ok: true,
      state: { op: "a", options: 7, held: [1, 2] },
    });
  });

  test("refuses a move of no member or of two", () => {
    expect(dispatch(allowed, known, {}, play)).toEqual({ ok: false, reason: "not-a-move" });
    expect(dispatch(allowed, known, { a: 1, b: 2 }, play)).toEqual({
      ok: false,
      reason: "not-a-move",
    });
  });

  test("tells an operation the scene does not allow from one the kind does not have", () => {
    expect(dispatch(allowed, known, { b: 1 }, play)).toEqual({
      ok: false,
      reason: "op-not-in-scene",
    });
    expect(dispatch(allowed, known, { z: 1 }, play)).toEqual({ ok: false, reason: "unknown-op" });
  });
});
