// The parts of a scene of tree as the kind gives them from the scene and a state, which a module's
// gate holds a step's names to, against those the panel reports on a phone's sheet, the test host
// and an iPad, at the start and at every state the vector's sequences reach: the same IDs in the
// same order on every scene vector of every mode; and every part the lesson of coins taps or hints.
import { describe, expect, test } from "vitest";
import type { State } from "../../kinds/tree/kind.ts";
import { parts } from "../../kinds/tree/parts.ts";
import { PAGE_WIDTH } from "../../template/host.ts";
import { laidFor, partsAt } from "./modes.ts";
import {
  casesVectors,
  coinVectors,
  matchVectors,
  named,
  namedCoins,
  PANEL,
  placeVectors,
  vectors,
} from "./vectors.fixture.ts";

const ids = (list: readonly { readonly id: string }[]): string[] => list.map((p) => p.id);

describe("the parts of the kind", () => {
  test.each(
    [...vectors, ...coinVectors, ...placeVectors, ...matchVectors, ...casesVectors].map(
      ({ file, scene, states }) => [file, scene, states] as const,
    ),
  )("are those the panel reports at every state of %s", (_file, scene, states) => {
    for (const width of [PANEL, PAGE_WIDTH, 1024]) {
      for (const state of states) {
        const panel = partsAt(laidFor(scene, width, state), scene, state, "en");
        expect(ids(parts(scene, [], state)), `${width} ${JSON.stringify(state)}`).toEqual(
          ids(panel),
        );
      }
    }
  });

  test("name the key's groups, things, root, rides and numbers, and its leaves once a ride is grown", () => {
    const key = named("tree-lesson-key");
    const start = parts(key);
    expect(ids(start)).toEqual([
      "level-1",
      "level-1.bus",
      "level-1.ship",
      "level-1.car",
      "level-2",
      "level-2.kite",
      "level-2.drum",
      "root",
      "bus",
      "ship",
      "car",
      "option-3",
      "option-5",
      "option-6",
      "option-12",
    ]);
    expect(new Set(start.map((p) => p.of))).toEqual(
      new Set(["group", "choice", "root", "node", "option"]),
    );
    // A node not laid has no part: the leaves come with the rides grown, under their ride.
    expect(ids(start)).not.toContain("bus.kite");
    const grown = ids(parts(key, [], { grown: ["bus", "car", "root", "ship"] }));
    expect(grown.slice(grown.indexOf("bus"), grown.indexOf("option-3"))).toEqual([
      "bus",
      "bus.kite",
      "bus.drum",
      "ship",
      "ship.kite",
      "ship.drum",
      "car",
      "car.kite",
      "car.drum",
    ]);
    // Step 4's scene is grown whole from its start; no step hides a node or a group.
    expect(ids(parts(named("tree-lesson-key-rule")))).toContain("car.drum");
    expect(parts(key, ["bus", "level-1"])).toEqual(start);
  });

  test("name the riddle's root alone, Шкатулка's tree grown, and the fork's leaves in the order its state lays", () => {
    expect(ids(parts(named("tree-lesson-riddle")))).toEqual([
      "level-1",
      "level-1.frog",
      "level-1.duck",
      "level-2",
      "level-2.kite",
      "level-2.drum",
      "level-2.balloon",
      "level-2.bell",
      "root",
      "option-2",
      "option-4",
      "option-6",
      "option-8",
    ]);
    const box = ids(parts(named("tree-lesson-box"), [], { grown: ["duck", "frog", "root"] }));
    expect(box).toEqual(
      expect.arrayContaining(["frog", "frog.kite", "frog.drum", "frog.balloon", "frog.bell"]),
    );
    const fork = named("tree-lesson-fork");
    const after: State = { grown: ["ada", "bo", "cy", "root"], order: "after" };
    const leaves = ids(parts(fork, [], after)).filter((id) => id.includes("."));
    expect(leaves).toEqual([
      "group.ada",
      "group.bo",
      "group.cy",
      "group.di",
      "ada.bo",
      "ada.cy",
      "ada.di",
      "bo.cy",
      "bo.di",
      "cy.di",
    ]);
  });

  test("give a leaf its tick cell after it where the scene asks one, but a leaf that repeats a way", () => {
    const stickers = named("enumeration-two-of-five-stickers");
    const state: State = { grown: ["heart", "root"] };
    const heart = ids(parts(stickers, [], state));
    expect(heart.slice(heart.indexOf("heart.moon"), heart.indexOf("heart.moon") + 2)).toEqual([
      "heart.moon",
      "tick:heart.moon",
    ]);
    // A heart with a star is the star with a heart: no tick cell, as the panel lays "=" there.
    expect(heart).toContain("heart.star");
    expect(heart).not.toContain("tick:heart.star");
    expect(heart).toEqual(ids(partsAt(laidFor(stickers, PANEL, state), stickers, state, "en")));
    // The key lays no tick cells.
    expect(ids(parts(named("tree-lesson-key-rule"))).some((id) => id.startsWith("tick:"))).toBe(
      false,
    );
  });

  test("name the coins' goods and tags, holders and coins, strip, tray and slots, whatever the state", () => {
    const key = namedCoins("tree-coins-key");
    const all = parts(key);
    expect(ids(all)).toEqual([
      "good-boat",
      "tag-boat",
      "holder-purse",
      "purse.1",
      "purse.2",
      "purse.3",
      "purse.4",
      "purse.5",
      "purse.6",
      "tray",
      "tray.1",
      "tray.2",
      "tray.3",
      "tray.4",
      "tray.5",
      "tray.6",
      "option-2",
      "option-3",
      "option-4",
      "option-6",
    ]);
    expect(parts(key, [], { taken: { purse: [5, 2, 1] } })).toEqual(all);
    const strip = coinVectors.find(({ scene }) => (scene.coins?.strip ?? []).length > 0);
    const value = strip?.scene.coins?.strip?.[0];
    expect(ids(parts(strip?.scene ?? key))).toContain(`strip-${value}`);
  });

  test("name every part the lesson of coins taps or hints: the tags, the coins, the hand, the tray and the numbers", () => {
    const lesson = (file: string, state: State = {}) => ids(parts(namedCoins(file), [], state));
    expect(lesson("tree-coins-riddle")).toEqual([
      "good-car",
      "tag-car",
      "holder-hand",
      "hand.1",
      "hand.2",
      "hand.3",
      "hand.4",
      "option-2",
      "option-3",
      "option-4",
    ]);
    expect(lesson("tree-coins-box")).toEqual(lesson("tree-coins-riddle"));
    // The fork's number, its coin of 2 in the tray by the view: a scene of coins keeps its parts
    // at every state, the tray and the numbers among them.
    const fork = lesson("tree-coins-fork", { taken: { hand: [2] } });
    for (const id of ["hand.1", "tray", "option-2", "option-3", "option-4"]) {
      expect(fork, id).toContain(id);
    }
    expect(lesson("tree-coins-key")).toEqual(
      expect.arrayContaining(["tag-boat", "tray", "purse.1", "purse.6", "option-6"]),
    );
  });
});
