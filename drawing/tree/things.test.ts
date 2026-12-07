// A thing of tree as it is drawn: a friend with no picture by a name tag whose name fits its width,
// on two lines where it is long and has a space; a picture, a shape and a bead as line draws them.
import { describe, expect, test } from "vitest";
import { maxName } from "../../kinds/line/things.ts";
import { bounds, VIEW } from "../line/shapes.ts";
import { thingFigures } from "../line/thing.ts";
import { nameTagFigures, tagLines, treeThingFigures } from "./things.ts";

const within = (name: string) => {
  for (const f of nameTagFigures(name)) {
    const b = bounds(f);
    expect([b.x0 >= 0, b.y0 >= 0, b.x1 <= VIEW, b.y1 <= VIEW], `${name} ${f.look}`).toEqual([
      true,
      true,
      true,
      true,
    ]);
  }
};

describe("a name tag", () => {
  test("is a white tag under a red band with the name in the middle", () => {
    const [tag, band, name] = nameTagFigures("Bo");
    expect([tag?.look, band?.look]).toEqual(["card", "p-red"]);
    expect(name?.el === "text" && [name.look, name.text, name.x, name.y, name.size]).toEqual([
      "figure",
      "Bo",
      50,
      58,
      30,
    ]);
  });

  test("keeps a name of up to ten characters on one line, as large as fits", () => {
    expect(tagLines("  Elif ")).toEqual(["Elif"]);
    expect(tagLines("Anna Maria")).toEqual(["Anna Maria"]);
    const long = nameTagFigures("Maximilian");
    expect(long.filter((f) => f.el === "text")).toHaveLength(1);
    expect(long[2]?.el === "text" && long[2].size).toBeLessThan(30);
  });

  test("splits a longer name at the space nearest its middle, on two lines", () => {
    expect(tagLines("Mary Ann Smith")).toEqual(["Mary Ann", "Smith"]);
    expect(tagLines("Jo Anna-Louise")).toEqual(["Jo", "Anna-Louise"]);
    expect(tagLines("Bartholomewson")).toEqual(["Bartholomewson"]);
    const lines = nameTagFigures("Mary Ann Smith").filter((f) => f.el === "text");
    expect(lines.map((f) => f.el === "text" && f.text)).toEqual(["Mary Ann", "Smith"]);
  });

  test("lies within its square at every length a name may have", () => {
    for (const name of ["M", "Bo", "Elif", "Mary Ann Smith", "x".repeat(maxName), "Ab ".repeat(8)])
      within(name);
  });
});

describe("a thing", () => {
  test("with a name and no picture is its name tag", () => {
    expect(treeThingFigures({ name: "Noor" })).toEqual(nameTagFigures("Noor"));
  });

  test("with a picture, a shape or a bead is drawn as line draws it, a friend's name aside", () => {
    expect(treeThingFigures({ picture: "cat", name: "Bo" })).toEqual(
      thingFigures({ picture: "cat" }),
    );
    expect(treeThingFigures({ shape: "heart", color: "red" })).toEqual(
      thingFigures({ shape: "heart", color: "red" }),
    );
    expect(treeThingFigures({ bead: "blue" })).toEqual(thingFigures({ bead: "blue" }));
  });
});
