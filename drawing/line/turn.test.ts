// What a touch and a key mean on a line of gears: a gear chosen, then a way of the panel marking
// it, the keys along the gears and down to the panel, every target on the phone's sheet; and what
// a supposition of the ways lays — each way faded on its gear's hub, the first gear that breaks the
// rule ringed, the labels saying both. Each move made is one the rules take or refuse with their
// code.
import { describe, expect, test } from "vitest";
import { line } from "../../kinds/line/index.ts";
import type { Move, Scene } from "../../kinds/line/kind.ts";
import type { State } from "../../kinds/line/line.ts";
import { gearFigures, PANEL, shownGears } from "./gears.ts";
import { itemStep, keyTap, release, tapItem } from "./gesture.ts";
import { layout, TARGET } from "./layout.ts";
import { itemId, itemLabel, pastPlaces, picture, placeLabel, stageParts } from "./picture.ts";
import { moveParts } from "./showing.ts";
import { BREAK_OUT, waysBreak } from "./suppose.ts";
import { refusal, text } from "./text.ts";
import { turnMove, turnOnGear, turnOnWay } from "./turn.ts";

const scene = (input: unknown): Scene => {
  const read = line.read(input);
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return read.scene;
};

// The key of the lesson of alternation: six gears, gear 1 turning clockwise, gear 6 apart.
const key = (operations: Record<string, unknown> = { turn: {} }, vertical = false) =>
  scene({
    line: {
      places: 6,
      first: 1,
      vertical,
      gears: { driver: 1, way: "clockwise", apart: [5] },
    },
    operations,
  });

const start: State = { posts: [], turns: {} };

const played = (s: Scene, state: State, move: Move) => {
  const taken = line.play(s, state, move, { version: 0, seed: "0" });
  return taken.ok ? taken.state : taken.reason;
};

/** The index of a way of the panel among the keys' items, past the gears. */
const panelItem = (s: Scene, way: string) => s.line.places + PANEL.indexOf(way as never);

describe("a tap on a line of gears", () => {
  test("chooses a gear, lets it go tapped again, and chooses another in its stead", () => {
    const shown = picture(key(), start);
    expect(turnOnGear(shown, 3, undefined)).toEqual({ picked: 3 });
    expect(turnOnGear(shown, 3, 3)).toEqual({ picked: null });
    expect(turnOnGear(shown, 4, 3)).toEqual({ picked: 4 });
    // As an item of the keys' sequence, a gear by its index.
    expect(tapItem(shown, 2, undefined)).toEqual({ picked: 3 });
    expect(keyTap(shown, 2, true, undefined)).toEqual({ picked: 3 });
  });

  test("marks the way tapped on the gear chosen, and with none says to tap a gear first", () => {
    const s = key();
    const shown = picture(s, start);
    const marked = turnOnWay(shown, "anticlockwise", 2);
    expect(marked).toEqual({ move: turnMove(2, "anticlockwise"), picked: null });
    expect(played(s, start, marked.move as Move)).toEqual({
      posts: [],
      turns: { "2": "anticlockwise" },
    });
    expect(turnOnWay(shown, "still", undefined)).toEqual({ pickFirst: true });
    expect(tapItem(shown, panelItem(s, "still"), 6)).toEqual({
      move: turnMove(6, "still"),
      picked: null,
    });
    expect(tapItem(shown, s.line.places + PANEL.length, 6)).toEqual({});
  });

  test("chooses the driver whose way is given as any gear, its mark refused by the rules", () => {
    const s = key();
    const shown = picture(s, start);
    expect(tapItem(shown, 0, undefined)).toEqual({ picked: 1 });
    const meant = tapItem(shown, panelItem(s, "clockwise"), 1);
    expect(played(s, start, meant.move as Move)).toBe("given");
    expect(refusal("given", "en", "gears")).toBe("The way this gear turns is given.");
    expect(refusal("given", "ru", "gears")).toBe("Как крутится эта шестерня, уже дано.");
    expect(refusal("no-place", "en", "gears")).toBe("There is no such gear.");
    expect(refusal("no-ways", "ru", "gears")).toBe("Догадка — направление для каждой шестерни.");
    // Off the gears a code keeps its words for a line of things, and one with none the general.
    expect(refusal("given", "en")).toBe("The row gives that place its thing.");
    expect(refusal("first", "en", "gears")).toBe("The first in the line passes nobody.");
  });

  test("does nothing where the scene lets the learner mark no way", () => {
    const s = key({});
    const shown = picture(s, start);
    expect(shown.turn).toBe(false);
    expect(tapItem(shown, 2, undefined)).toEqual({});
    expect(tapItem(shown, panelItem(s, "still"), 3)).toEqual({});
    // Its keys stay on the gears: the panel takes no mark.
    expect(pastPlaces(shown)).toBe(0);
    expect(itemStep("row", s.line.places, pastPlaces(shown), 2, "ArrowDown", 2)).toBeUndefined();
  });

  test("lands on the gear or the way under the finger on the phone's sheet, each a target of 24 or more", () => {
    for (const vertical of [false, true]) {
      const s = key({ turn: {} }, vertical);
      const shown = picture(s, start);
      const l = layout(s.line, 298);
      l.spots.forEach((spot, i) => {
        expect(release(shown, l, spot.at, spot.at, 1)).toEqual({ picked: spot.number, focus: i });
      });
      l.ways?.cells.forEach((cell, i) => {
        expect(cell.width).toBeGreaterThanOrEqual(TARGET);
        expect(cell.height).toBeGreaterThanOrEqual(TARGET);
        const centre = { x: cell.x + cell.width / 2, y: cell.y + cell.height / 2 };
        expect(release(shown, l, centre, centre, 1, 3)).toEqual({
          move: turnMove(3, PANEL[i] as never),
          picked: null,
          focus: s.line.places + i,
        });
      });
    }
  });
});

describe("the keys on a line of gears", () => {
  test("go along the gears, down to the panel of ways, along it and back up", () => {
    const s = key();
    const shown = picture(s, start);
    const n = s.line.places;
    const ways = pastPlaces(shown);
    expect(ways).toBe(3);
    expect(itemStep("row", n, ways, 2, "ArrowRight", 2)).toBe(3);
    expect(itemStep("row", n, ways, 2, "ArrowDown", 2)).toBe(n);
    expect(itemStep("row", n, ways, n, "ArrowRight", 2)).toBe(n + 1);
    expect(itemStep("row", n, ways, n + 2, "ArrowRight", 2)).toBe(n + 2);
    expect(itemStep("row", n, ways, n + 1, "ArrowUp", 2)).toBe(2);
    // A column goes along its gears by Up and Down, and to the panel by Right.
    expect(itemStep("upright", n, ways, 2, "ArrowUp", 2)).toBe(3);
    expect(itemStep("upright", n, ways, 2, "ArrowRight", 2)).toBe(n);
  });

  test("name each way of the panel as its part does", () => {
    const s = key();
    const shown = picture(s, start);
    const l = layout(s.line, 640);
    const parts = new Map(stageParts(shown, l, "en").map((p) => [p.id, p.label]));
    PANEL.forEach((way, i) => {
      const id = itemId(shown, s.line.places + i);
      expect(id).toBe(`way-${way}`);
      expect(itemLabel(shown, s.line.places + i, "en")).toBe(parts.get(id));
    });
    expect(itemId(shown, 0)).toBe("1");
    expect(itemLabel(shown, 1, "ru")).toBe("Шестерня 2");
  });

  test("say what a tap or Enter does on the gears, in both languages", () => {
    for (const lang of ["en", "ru"] as const) {
      const said = text(lang);
      expect(said.gearChosen(said.gear("B"))).toContain(said.gear("B"));
      expect(said.gearFirst.length).toBeGreaterThan(0);
      expect(said.gearKeys.length).toBeGreaterThan(0);
    }
  });
});

describe("a mark's parts on a line of gears", () => {
  test("are the gear and the way of the panel, as a tap plays it", () => {
    const shown = picture(key(), start);
    const stage = (move: unknown) => ({ move: move as Move, state: start });
    expect(moveParts(shown, stage({ turn: { at: 3, way: "still" } }))).toEqual(["3", "way-still"]);
    expect(moveParts(shown, stage({ turn: { at: 9, way: "back" } }))).toEqual([]);
    expect(moveParts(shown, stage({ turn: null }))).toEqual([]);
  });
});

describe("the gears' ways supposed", () => {
  const fork = scene({
    line: { places: 6, first: 1, gears: { driver: 1, way: "clockwise", apart: [3] } },
    operations: { turn: {}, suppose: {} },
  });
  const supposed = (ways: readonly string[], turns: Record<string, string> = {}): State => ({
    posts: [],
    turns,
    supposed: { ways: [...ways] },
  });
  const alike = ["clockwise", "clockwise", "clockwise", "clockwise", "clockwise", "clockwise"];
  const kept = ["clockwise", "anticlockwise", "clockwise", "still", "still", "still"];

  test("lay each way faded on its gear's hub, a way marked in its stead", () => {
    const shown = picture(fork, supposed(kept, { "2": "clockwise" }));
    const l = layout(fork.line, 640);
    const gears = shownGears(shown.gears, l);
    expect(gears.map((gear) => gear.supposed)).toEqual(kept);
    const looks = gears.map((gear) => gearFigures(gear).map((drawn) => drawn.look));
    expect(looks[0]).toContain("turn-supposed");
    expect(looks[3]).toContain("turn-supposed-head");
    // A gear marked shows its mark, not the way supposed.
    expect(looks[1]).toContain("turn-mark");
    expect(looks[1]).not.toContain("turn-supposed");
    expect(waysBreak(shown, l)).toBeUndefined();
  });

  test("ring the first gear that breaks the rule, its label and look saying so", () => {
    const shown = picture(fork, supposed(alike));
    const l = layout(fork.line, 298);
    const ring = waysBreak(shown, l);
    expect(ring).toEqual({ at: l.spots[1]?.at, r: (l.gear?.outer ?? 0) + BREAK_OUT });
    expect(placeLabel(shown, 2, "en")).toBe(
      "Gear 2: supposed clockwise, the ways supposed break the rule here",
    );
    expect(placeLabel(shown, 3, "ru")).toBe(
      "Шестерня 3: догадка: по часовой стрелке, не касается следующей",
    );
    const looks = new Map(stageParts(shown, l, "en").map((p) => [p.id, p.look]));
    expect(looks.get("2")).toBe("break");
    expect(looks.get("1")).toBe("");
  });

  test("lay nothing where the scene does not suppose, or on a line with no gears", () => {
    const s = key();
    const shown = picture(s, supposed(alike));
    expect(shown.gears?.supposed).toBeNull();
    expect(waysBreak(shown, layout(s.line, 640))).toBeUndefined();
    const things = scene({ line: { places: 3 }, operations: { post: {} } });
    expect(waysBreak(picture(things, start), layout(things.line, 640))).toBeUndefined();
  });
});
