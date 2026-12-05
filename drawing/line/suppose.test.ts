// A supposition on the stage, worked out in Node: the supposed things at the things' corners, the
// ring where the part breaks, and what each place's label says of it.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { line } from "../../kinds/line/index.ts";
import type { Scene } from "../../kinds/line/kind.ts";
import { PAGE_WIDTH } from "../../template/host.ts";
import { layout } from "./layout.ts";
import { picture, placeLabel, stageParts } from "./picture.ts";
import { BREAK_OUT, SUPPOSED, supposedLaid, supposedSide } from "./suppose.ts";

const PHONE_SHEET = 298;

const vector = (name: string): Scene => {
  const read = line.read(
    (
      JSON.parse(
        readFileSync(new URL(`../../kinds/line/vectors/${name}.json`, import.meta.url), "utf8"),
      ) as { scene: unknown }
    ).scene,
  );
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return read.scene;
};

const necklace = vector("patterns-fork");

describe("a supposition on the stage", () => {
  const shownOf = (part: readonly string[] | null) =>
    picture(necklace, { posts: [], filled: {}, supposed: part === null ? null : { part } });

  test("lays the part's things at the corners of the things it is held against", () => {
    const l = layout(necklace.line, PHONE_SHEET);
    const laid = supposedLaid(shownOf(["red", "blue"]), l);
    expect(laid.things.map(({ thing }) => thing)).toEqual([
      { bead: "red" },
      { bead: "blue" },
      { bead: "red" },
    ]);
    const side = supposedSide(l.thing);
    expect(side).toBe(Math.max(SUPPOSED.least, Math.round(l.thing * SUPPOSED.share)));
    const top = l.spots[0];
    const first = laid.things[0];
    // The first place stands at the ring's top: its supposed thing up and to the right of it.
    expect(first?.at.x).toBeCloseTo((top?.at.x ?? 0) + l.thing / 2 - side / 10, 6);
    expect(first?.at.y).toBeCloseTo((top?.at.y ?? 0) - l.thing / 2 + side / 10, 6);
    expect(first?.disc).toBe(side / 2 + 2);
    expect(laid.breaks).toEqual({ at: l.spots[2]?.at, r: l.thing / 2 + BREAK_OUT });
  });

  test("goes round to the place to fill with no ring where every given thing agrees", () => {
    const laid = supposedLaid(
      shownOf(["red", "blue", "yellow", "yellow"]),
      layout(necklace.line, PAGE_WIDTH),
    );
    expect(laid.things).toHaveLength(7);
    expect(laid.breaks).toBeUndefined();
    expect(supposedLaid(shownOf(null), layout(necklace.line, PAGE_WIDTH))).toEqual({ things: [] });
  });

  test("says where the part breaks in a place's label, and changes its look", () => {
    const shown = shownOf(["red", "blue", "yellow"]);
    expect(placeLabel(shown, 4, "en")).toBe("Place 4: yellow, the part supposed puts here: red");
    expect(placeLabel(shown, 4, "ru")).toBe("Место 4: жёлтая, часть-догадка ставит сюда: красная");
    const parts = stageParts(shown, layout(necklace.line, PAGE_WIDTH), "en");
    expect(parts.find((part) => part.id === "4")?.look).toBe("break");
    expect(parts.find((part) => part.id === "3")?.look).toBe("");
  });

  test("says where the part agrees, so a part that goes round is heard as one", () => {
    const shown = shownOf(["red", "blue", "yellow", "yellow"]);
    expect(placeLabel(shown, 1, "en")).toBe("Place 1: red, the part supposed agrees");
    expect(placeLabel(shown, 7, "ru")).toBe("Место 7: жёлтая, часть-догадка совпадает");
    expect(placeLabel(shown, 8, "en")).not.toContain("supposed");
    expect(placeLabel(shownOf(null), 1, "en")).toBe("Place 1: red");
  });

  test("is no supposition where the scene does not play it", () => {
    const row = vector("patterns-riddle");
    expect(picture(row, { posts: [], supposed: { part: ["blue"] } }).supposed).toBeNull();
  });
});
