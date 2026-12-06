// What every panel of one SVG works out alike: the keys' cursor, what a screen reader is told of
// the part it reaches, the showings kept by the version they were made at, and a mark kept within
// the panel.
import { describe, expect, test } from "vitest";
import { cursorSaid, cursorStep, inPanel, type Kept, keptAt, keptWith } from "./panel.ts";

describe("the keys' cursor", () => {
  test("moves along what a tap acts on, stopping at its ends", () => {
    expect(cursorStep(6, 0, "ArrowRight")).toBe(1);
    expect(cursorStep(6, 0, "ArrowDown")).toBe(1);
    expect(cursorStep(6, 5, "ArrowRight")).toBe(5);
    expect(cursorStep(6, 3, "ArrowLeft")).toBe(2);
    expect(cursorStep(6, 0, "ArrowUp")).toBe(0);
    expect(cursorStep(6, 3, "Home")).toBe(0);
    expect(cursorStep(6, 3, "End")).toBe(5);
  });

  test("stays for any other key, and where a tap acts on nothing", () => {
    expect(cursorStep(6, 3, "a")).toBeUndefined();
    expect(cursorStep(6, 3, "Enter")).toBeUndefined();
    expect(cursorStep(0, 0, "ArrowRight")).toBeUndefined();
    expect(cursorStep(0, 0, "End")).toBeUndefined();
  });

  test("tells a screen reader the part it reaches by its label, and its look where it has one", () => {
    expect(cursorSaid({ label: "A: blue", look: "chosen" })).toBe("A: blue, chosen");
    expect(cursorSaid({ label: "A: blue", look: "" })).toBe("A: blue");
    expect(cursorSaid(undefined)).toBe("");
  });
});

describe("the showings kept", () => {
  const joined = (before: readonly string[], showing: readonly string[]) => [...before, ...showing];

  test("lie beside those of the same version, by the kind's joining", () => {
    const first = keptWith(undefined, ["run"], 3, joined);
    expect(first).toEqual({ shown: ["run"], version: 3 });
    expect(keptWith(first, ["answer"], 3, joined)).toEqual({
      shown: ["run", "answer"],
      version: 3,
    });
  });

  test("give way to a showing made at another version", () => {
    const kept: Kept<readonly string[]> = { shown: ["run"], version: 3 };
    expect(keptWith(kept, ["answer"], 4, joined)).toEqual({ shown: ["answer"], version: 4 });
  });

  test("are laid at the version they were made at alone", () => {
    const kept: Kept<readonly string[]> = { shown: ["run"], version: 3 };
    expect(keptAt(kept, 3)).toEqual(["run"]);
    expect(keptAt(kept, 4)).toBeUndefined();
    expect(keptAt(kept, undefined)).toBeUndefined();
    expect(keptAt(undefined, 3)).toBeUndefined();
    expect(keptAt(undefined, undefined)).toBeUndefined();
  });
});

describe("a mark at the panel's edge", () => {
  const panel = { width: 298, height: 120 };

  test("is kept within the panel, half its stroke inside each edge, its corners as they were", () => {
    expect(inPanel({ x: -9, y: -4, width: 60, height: 50, r: 20 }, panel)).toEqual({
      x: 1.5,
      y: 1.5,
      width: 49.5,
      height: 44.5,
      r: 20,
    });
    expect(inPanel({ x: 250, y: 90, width: 60, height: 40 }, panel)).toEqual({
      x: 250,
      y: 90,
      width: 46.5,
      height: 28.5,
    });
  });

  test("stays as it is where it lies inside", () => {
    const inside = { x: 20, y: 20, width: 40, height: 40, r: 8 };
    expect(inPanel(inside, panel)).toEqual(inside);
  });
});
