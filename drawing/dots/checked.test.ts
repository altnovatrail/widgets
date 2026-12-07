// What a check lays on the panel of dots: on the lesson's fork, the squares A and C with a small
// square in each corner and no ring, B ringed at its second side and D, with no square corner, at
// its own; a band of four equal sides and no square corner ringed at its first corner; each side's
// steps on its pill in the scene's order, a slanted side's in two lines; and nothing for a band the
// panel does not lay.
import { describe, expect, test } from "vitest";
import { checks } from "../../kinds/dots/kind.ts";
import type { Point } from "../frame.ts";
import { checksLaid } from "./checked.ts";
import { CHECK_SIZES } from "./lattice.ts";
import { layout, pathOf } from "./layout.ts";
import { bandsNamed, PANEL } from "./vectors.fixture.ts";

const fork = bandsNamed("dots-lesson-fork");
const l = layout(fork, PANEL);
const laidOn = (checked: string[]) => checksLaid(l, checks(fork, { checked }));
const looks = (figures: readonly { look: string }[]) => figures.map((f) => f.look);

describe("a check on the fork", () => {
  test("lays a square in each corner of A and of C, rings nothing, and writes each side's steps", () => {
    const laid = laidOn(["c", "a"]);
    expect(looks(laid.figures)).toEqual([
      ...Array(8).fill("steps-pill"),
      ...Array(8).fill("square-corner"),
    ]);
    expect(laid.steps.map((s) => (s.words.el === "text" ? s.words.text : ""))).toEqual([
      "2",
      "2",
      "2",
      "2",
      ...Array(4).fill(["1↔", "1↕"]).flat(),
    ]);
    const pill = laid.figures[0];
    expect(laid.steps[0]?.room).toBe(pill?.el === "rect" ? pill.width : 0);
  });

  test("lays A's first corner square along its sides, as wide as the device has it", () => {
    const a = l.lattice?.bands[0];
    const at = a?.corners[0] as Point;
    const k = CHECK_SIZES.phone.corner;
    expect(laidOn(["a"]).figures.find((f) => f.look === "square-corner")).toEqual({
      el: "path",
      look: "square-corner",
      d: pathOf(
        [at, { x: at.x + k, y: at.y }, { x: at.x + k, y: at.y + k }, { x: at.x, y: at.y + k }],
        true,
      ),
    });
  });

  test("rings B's second side, its first of another length, round both its ends", () => {
    const laid = laidOn(["b"]);
    expect(looks(laid.figures).filter((look) => look === "square-corner")).toHaveLength(4);
    const ring = laid.figures.find((f) => f.look === "breaks");
    if (ring?.el !== "path") throw new Error("no ring");
    const side = l.lattice?.bands[1]?.sides[1];
    const r = CHECK_SIZES.phone.sideRing;
    // The side runs down: the ring passes beside it, r to the right and r to the left.
    expect(ring.d).toContain(`M${Math.round(((side?.from.x ?? 0) - r) * 100) / 100} `);
    expect(ring.d.match(/A/g)).toHaveLength(2);
    expect(laid.steps.map((s) => (s.words.el === "text" ? s.words.text : ""))).toEqual([
      "3",
      "1",
      "3",
      "1",
    ]);
  });

  test("lays no square on D, with no square corner, and rings its second side", () => {
    const laid = laidOn(["d"]);
    expect(looks(laid.figures).filter((look) => look === "square-corner")).toEqual([]);
    expect(looks(laid.figures).filter((look) => look === "breaks")).toHaveLength(1);
  });
});

describe("a check elsewhere", () => {
  test("rings the first corner of a band of four equal sides with no square corner", () => {
    const scene = bandsNamed("figure-counting-bands-leaning-squares");
    const lean = layout(scene, PANEL);
    const laid = checksLaid(lean, checks(scene, { checked: ["green"] }));
    const green = lean.lattice?.bands.find((b) => b.id === "green");
    const at = green?.corners[0] as Point;
    expect(laid.figures.find((f) => f.look === "breaks")).toEqual({
      el: "circle",
      look: "breaks",
      cx: at.x,
      cy: at.y,
      r: CHECK_SIZES.phone.ring,
    });
  });

  test("lays nothing for a band the panel does not lay", () => {
    const other = layout(bandsNamed("figure-counting-bands-leaning-squares"), PANEL);
    expect(checksLaid(other, checks(fork, { checked: ["a"] }))).toEqual({ figures: [], steps: [] });
  });
});
