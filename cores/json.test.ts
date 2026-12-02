import { describe, expect, test } from "vitest";
import { array, integer, isObject, map, object, pointer, string } from "./json.ts";
import type { SceneError } from "./kind.ts";

describe("pointer", () => {
  test("escapes ~ and / in a member's name, as JSON Pointer has it", () => {
    expect(pointer("", "a/b~c")).toBe("/a~1b~0c");
    expect(pointer("/walls", 2)).toBe("/walls/2");
  });
});

describe("isObject", () => {
  test("takes an object as JSON has one, with no prototype too", () => {
    expect(isObject({})).toBe(true);
    expect(isObject(Object.create(null))).toBe(true);
  });

  test("refuses an array, null, a primitive and an instance of a class", () => {
    for (const value of [[], null, 1, "a", new Map(), new Date(0)]) {
      expect(isObject(value)).toBe(false);
    }
  });
});

describe("object", () => {
  test("names each missing member and each one the schema does not allow", () => {
    const errors: SceneError[] = [];
    expect(object({ b: 1, c: 2 }, "/x", errors, ["a"], ["b"])).toBeUndefined();
    expect(errors).toEqual([
      { path: "/x", message: 'the member "a" is missing' },
      { path: "/x/c", message: "no member of this name is allowed here" },
    ]);
  });

  test("names a member too many and still gives the object, so that the rest is read", () => {
    const errors: SceneError[] = [];
    expect(object({ a: 1, c: 2 }, "", errors, ["a"])).toEqual({ a: 1, c: 2 });
    expect(errors).toEqual([{ path: "/c", message: "no member of this name is allowed here" }]);
  });

  test("gives the object when its members are right", () => {
    const errors: SceneError[] = [];
    expect(object({ a: 1 }, "", errors, ["a"], ["b"])).toEqual({ a: 1 });
    expect(errors).toEqual([]);
  });

  test("refuses a value that is no object", () => {
    const errors: SceneError[] = [];
    expect(object([1], "/y", errors, [])).toBeUndefined();
    expect(errors).toEqual([{ path: "/y", message: "an object" }]);
  });
});

describe("map", () => {
  test("takes any member names and refuses what is no object", () => {
    const errors: SceneError[] = [];
    expect(map({ any: 1 }, "", errors)).toEqual({ any: 1 });
    expect(map("no", "/m", errors)).toBeUndefined();
    expect(errors).toEqual([{ path: "/m", message: "an object" }]);
  });
});

describe("integer", () => {
  test("takes a whole number within its bounds", () => {
    const errors: SceneError[] = [];
    expect(integer(3, "", errors, 1, 3)).toBe(3);
    expect(errors).toEqual([]);
  });

  test("refuses a fraction, a number out of bounds and a string", () => {
    for (const value of [1.5, 0, 4, "2"]) {
      const errors: SceneError[] = [];
      expect(integer(value, "/n", errors, 1, 3)).toBeUndefined();
      expect(errors).toEqual([{ path: "/n", message: "a whole number from 1 to 3" }]);
    }
  });
});

describe("string", () => {
  test("takes a string the pattern matches, or one of a list", () => {
    const errors: SceneError[] = [];
    expect(string("ab", "", errors, /^a.$/, "two letters")).toBe("ab");
    expect(string("red", "", errors, ["red"], "a colour")).toBe("red");
    expect(errors).toEqual([]);
  });

  test("refuses another string, or no string, with what it should be", () => {
    const errors: SceneError[] = [];
    expect(string("b", "/s", errors, /^a$/, "the letter a")).toBeUndefined();
    expect(string(1, "/t", errors, ["red"], "a colour")).toBeUndefined();
    const global = /^a$/g;
    expect([string("a", "", errors, global, "a"), string("a", "", errors, global, "a")]).toEqual([
      "a",
      "a",
    ]);
    expect(errors).toEqual([
      { path: "/s", message: "the letter a" },
      { path: "/t", message: "a colour" },
    ]);
  });
});

describe("array", () => {
  test("takes an array within its counts", () => {
    const errors: SceneError[] = [];
    expect(array([1, 2], "", errors, 2, 2)).toEqual([1, 2]);
    expect(array([], "", errors)).toEqual([]);
    expect(errors).toEqual([]);
  });

  test("refuses too few or too many items, and what is no array", () => {
    const errors: SceneError[] = [];
    array([1], "/a", errors, 2, 2);
    array({}, "/b", errors, 1);
    array([1, 2, 3], "/c", errors, 1, 2);
    expect(errors).toEqual([
      { path: "/a", message: "an array of exactly 2 items" },
      { path: "/b", message: "an array of at least 1 items" },
      { path: "/c", message: "an array of 1 to 2 items" },
    ]);
  });
});
